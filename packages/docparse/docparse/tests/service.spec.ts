import { Context } from '@deepseek-ai/cordis'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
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

/** A real file the fake adapters never open; parse/scan stat it for size and existence. */
let tmpDir = ''
let realFile = ''

beforeAll(async () => {
  tmpDir = await mkdtemp(join(tmpdir(), 'docparse-'))
  realFile = join(tmpDir, 'real.txt')
  await writeFile(realFile, 'hello')
})

afterAll(async () => {
  await rm(tmpDir, { recursive: true, force: true })
})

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

  it('removes a format contributed by a plugin fiber when that fiber is disposed (HMR safety)', async () => {
    const ctx = new Context()
    const svc = new DocumentParseService(ctx, { maxBlocks: 2, maxBlockChars: 40, maxFiles: 10, maxFileBytes: 64, maxInflatedBytes: 128 })
    expect(ctx.docparse.formats()).toEqual([])
    const fiber = await ctx.plugin({
      apply(childCtx) {
        childCtx.docparse.registerFormat(textFormat('text', []))
      },
    })
    expect(svc.formats()).toEqual(['text'])
    await fiber.dispose()
    expect(svc.formats()).toEqual([])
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
      const out: ParsedDocument = await svc.parse({ path: realFile, blockOffset: 1, maxBlocks: 2, maxBlockChars: 40 })
      expect(out.file).toEqual({ path: realFile, format: 'text', detectedBy: 'extension', sizeBytes: 5 })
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
      const out: ParsedDocument = await svc.parse({ path: realFile, blockOffset: 0, maxBlocks: 2, maxBlockChars: 10 })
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
      const first: ParsedDocument = await svc.parse({ path: realFile, blockOffset: 0, maxBlockChars: 10 })
      expect(first.blocks.map(b => b.kind)).toEqual(['quote'])
      expect(first.truncated).toBe(true)
      const second: ParsedDocument = await svc.parse({ path: realFile, blockOffset: 1, maxBlockChars: 10 })
      expect(second.blocks.map(b => b.kind)).toEqual(['paragraph'])
      expect(second.truncated).toBe(true)
    })
  })

  it('detects by extension and fails an explicit unknown format', async () => {
    await withService(async (_ctx, svc) => {
      svc.registerFormat(textFormat('text', []))
      expect((await svc.detectFormat(realFile)).id).toBe('text')
      await expect(svc.parse({ path: realFile, format: 'markdown' }))
        .rejects.toMatchObject({ code: 'format-unavailable' })
    })
  })

  it('rejects a missing file with file-not-found', async () => {
    await withService(async (_ctx, svc) => {
      svc.registerFormat(textFormat('text', []))
      await expect(svc.parse({ path: join(tmpDir, 'missing.txt') }))
        .rejects.toMatchObject({ code: 'file-not-found' })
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
      await expect(svc.parse({ path: realFile }, controller.signal)).rejects.toMatchObject({ code: 'cancelled' })
    })
  })

  it('collects warning events into the returned warnings array', async () => {
    await withService(async (_ctx, svc) => {
      svc.registerFormat({
        id: 'text', extensions: ['txt'], requiresWholeFile: false,
        async *parse() {
          yield { type: 'metadata', value: {} }
          yield { type: 'outline', items: [] }
          yield { type: 'warning', warning: { code: 'scanned-page', message: 'page 1 has no extractable text', location: 'page 1' } }
          yield { type: 'block', block: { kind: 'paragraph', inline: [{ text: 'x' }] } }
        },
      })
      const out: ParsedDocument = await svc.parse({ path: realFile })
      expect(out.warnings).toEqual([{ code: 'scanned-page', message: 'page 1 has no extractable text', location: 'page 1' }])
    })
  })

  it('scan filters by registered extension by default, honors patterns, and caps at maxFiles', async () => {
    await withService(async (_ctx, svc) => {
      const dir = await mkdtemp(join(tmpdir(), 'docparse-scan-'))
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

        // (a) default: the unregistered `.zzz` extension is filtered out before detection.
        const byDefault = await svc.scan({ directory: dir })
        const defaultPaths = new Map(byDefault.files.map(file => [file.path, file]))
        expect(defaultPaths.get(join(dir, 'good.txt'))).toMatchObject({ format: 'text', status: 'ok' })
        expect(defaultPaths.get(join(dir, 'bad.md'))).toMatchObject({ format: 'markdown', status: 'error', error: 'boom' })
        expect(defaultPaths.has(join(dir, 'mystery.zzz'))).toBe(false)
        expect(byDefault.totals).toEqual({ files: 2, parsed: 1, failed: 1, totalBytes: 5 })
        expect(byDefault.truncated).toBe(false)

        // (b) an explicit '*' pattern attempts every file; the undetectable mystery.zzz fails with no entry.
        const all = await svc.scan({ directory: dir, patterns: ['*'] })
        const allPaths = new Map(all.files.map(file => [file.path, file]))
        expect(allPaths.get(join(dir, 'good.txt'))).toMatchObject({ format: 'text', status: 'ok' })
        expect(allPaths.get(join(dir, 'bad.md'))).toMatchObject({ format: 'markdown', status: 'error', error: 'boom' })
        expect(allPaths.has(join(dir, 'mystery.zzz'))).toBe(false)
        expect(all.totals).toEqual({ files: 3, parsed: 1, failed: 2, totalBytes: 5 })
        expect(all.truncated).toBe(false)

        const capped = await svc.scan({ directory: dir, maxFiles: 1 })
        expect(capped.truncated).toBe(true)
      } finally {
        await rm(dir, { recursive: true, force: true })
      }
    })
  })
})
