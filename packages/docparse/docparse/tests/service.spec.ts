import { Context } from '@deepseek-ai/cordis'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import DocumentParseService from '../src/service.ts'
import { DocumentParseError } from '../src/index.ts'
import type { DocumentBlock, DocumentFormat, ParsedDocument } from '../src/index.ts'

function textFormat(id: 'text' | 'markdown', blocks: DocumentBlock[]): DocumentFormat {
  return {
    id, extensions: id === 'text' ? ['txt'] : ['md'], requiresWholeFile: false,
    async *parse() {
      yield { type: 'metadata', value: { title: 't' } }
      yield { type: 'outline', items: [{ level: 1, text: 'H' }] }
      for (const block of blocks) yield { type: 'block', block }
    },
  }
}

async function withService(run: (ctx: Context, svc: DocumentParseService) => Promise<void>): Promise<void> {
  const ctx = new Context()
  const svc = new DocumentParseService(ctx, { maxBlocks: 2, maxBlockChars: 40, maxFiles: 10, maxFileBytes: 64, maxInflatedBytes: 128 })
  await run(ctx, svc)
}

describe('DocumentParseService', () => {
  it('registers formats, rejects duplicates, and unregisters on dispose', async () => {
    await withService(async (_ctx, svc) => {
      const dispose = svc.registerFormat(textFormat('text', []))
      expect(svc.formats()).toEqual(['text'])
      expect(() => svc.registerFormat(textFormat('text', []))).toThrow(/already registered/)
      dispose()
      expect(svc.formats()).toEqual([])
    })
  })

  it('rejects a registration whose extension collides with another format', async () => {
    await withService(async (_ctx, svc) => {
      svc.registerFormat(textFormat('text', []))
      const colliding: DocumentFormat = { ...textFormat('markdown', []), extensions: ['txt', 'md'] }
      expect(() => svc.registerFormat(colliding)).toThrow(/extension "txt"/)
    })
  })

  it('assembles the requested window with chunk bookkeeping', async () => {
    await withService(async (_ctx, svc) => {
      svc.registerFormat(textFormat('text', [
        { kind: 'paragraph', inline: [{ text: 'a'.repeat(30) }] },
        { kind: 'paragraph', inline: [{ text: 'b'.repeat(20) }] },
        { kind: 'paragraph', inline: [{ text: 'c' }] },
        { kind: 'paragraph', inline: [{ text: 'd' }] },
      ]))
      const out: ParsedDocument = await svc.parse({ path: '/x.txt', blockOffset: 1, maxBlocks: 2, maxBlockChars: 40 })
      expect(out.file).toEqual({ path: '/x.txt', format: 'text', detectedBy: 'extension', sizeBytes: 0 })
      expect(out.chunk).toEqual({ offset: 1, nextOffset: 3, hasMore: true })
      expect(out.stats).toEqual({ charCount: 21, blockCount: 2 })
      expect(out.truncated).toBe(false)
    })
  })

  it('splits an oversized block and flags truncation', async () => {
    await withService(async (_ctx, svc) => {
      svc.registerFormat(textFormat('text', [
        { kind: 'paragraph', inline: [{ text: 'a'.repeat(30) }] },
        { kind: 'paragraph', inline: [{ text: 'b' }] },
      ]))
      const out: ParsedDocument = await svc.parse({ path: '/x.txt', blockOffset: 0, maxBlocks: 2, maxBlockChars: 10 })
      expect(out.blocks).toHaveLength(1)
      expect(out.truncated).toBe(true)
      expect(out.chunk).toEqual({ offset: 0, nextOffset: 1, hasMore: true })
    })
  })

  it('includes an atomic oversized block only as the first block', async () => {
    await withService(async (_ctx, svc) => {
      svc.registerFormat(textFormat('text', [
        { kind: 'quote', text: 'q'.repeat(20) },
        { kind: 'paragraph', inline: [{ text: 'a'.repeat(30) }] },
      ]))
      const first: ParsedDocument = await svc.parse({ path: '/x.txt', blockOffset: 0, maxBlockChars: 10 })
      expect(first.blocks.map(b => b.kind)).toEqual(['quote'])
      expect(first.truncated).toBe(true)
      const second: ParsedDocument = await svc.parse({ path: '/x.txt', blockOffset: 1, maxBlockChars: 10 })
      expect(second.blocks.map(b => b.kind)).toEqual(['paragraph'])
      expect(second.truncated).toBe(true)
    })
  })

  it('detects by extension and fails an explicit unknown format', async () => {
    await withService(async (_ctx, svc) => {
      svc.registerFormat(textFormat('text', []))
      expect((await svc.detectFormat('/x.txt')).id).toBe('text')
      await expect(svc.parse({ path: '/x.txt', format: 'markdown' }))
        .rejects.toMatchObject({ code: 'format-unavailable' })
    })
  })

  it('aborts a parse when the signal fires', async () => {
    await withService(async (_ctx, svc) => {
      const controller = new AbortController()
      svc.registerFormat({
        id: 'text', extensions: ['txt'], requiresWholeFile: false,
        async *parse(_path, signal) {
          yield { type: 'metadata', value: {} }
          yield { type: 'outline', items: [] }
          yield { type: 'block', block: { kind: 'paragraph', inline: [{ text: 'x' }] } }
          controller.abort()
          yield { type: 'block', block: { kind: 'paragraph', inline: [{ text: 'y' }] } }
          void signal
        },
      })
      await expect(svc.parse({ path: '/x.txt' }, controller.signal)).rejects.toMatchObject({ code: 'cancelled' })
    })
  })

  it('scan isolates per-file failures, skips unrecognizable files, and caps at maxFiles', async () => {
    await withService(async (_ctx, svc) => {
      const dir = await mkdtemp(join(tmpdir(), 'docparse-'))
      try {
        await writeFile(join(dir, 'good.txt'), 'hello')
        await writeFile(join(dir, 'bad.md'), 'content')
        await writeFile(join(dir, 'mystery.zzz'), 'x')
        svc.registerFormat(textFormat('text', [{ kind: 'paragraph', inline: [{ text: 'hello' }] }]))
        svc.registerFormat({
          id: 'markdown', extensions: ['md'], requiresWholeFile: false,
          async *parse() {
            yield { type: 'metadata', value: {} }
            yield { type: 'outline', items: [] }
            throw new DocumentParseError('boom', 'parse-failed')
          },
        })

        const result = await svc.scan({ directory: dir })
        const byPath = new Map(result.files.map(file => [file.path, file]))
        expect(byPath.get(join(dir, 'good.txt'))).toMatchObject({ format: 'text', status: 'ok' })
        expect(byPath.get(join(dir, 'bad.md'))).toMatchObject({ format: 'markdown', status: 'error', error: 'boom' })
        expect(byPath.has(join(dir, 'mystery.zzz'))).toBe(false)
        expect(result.totals).toEqual({ files: 3, parsed: 1, failed: 2, totalBytes: 5 })
        expect(result.truncated).toBe(false)

        const capped = await svc.scan({ directory: dir, maxFiles: 1 })
        expect(capped.truncated).toBe(true)
      } finally {
        await rm(dir, { recursive: true, force: true })
      }
    })
  })
})
