import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { CallId } from '@deepseek-ai/dsh-llm'
import SystemPrompt from '@deepseek-ai/dsh-system-prompt'
import ToolRuntime, { type ToolExecutionResult } from '@deepseek-ai/dsh-tools'
import DocumentParseService from '@deepseek-ai/dsh-docparse'
import type { DirectoryScanResult, DocumentFormat, ParsedDocument } from '@deepseek-ai/dsh-docparse'
import * as ToolDocParse from '@deepseek-ai/dsh-tool-docparse'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/** A minimal text adapter: one known metadata entry, outline item, and paragraph. */
function textFormat(): DocumentFormat {
  return {
    id: 'text',
    extensions: ['txt'],
    requiresWholeFile: false,
    async *parse() {
      yield { type: 'metadata', value: { title: 't' } }
      yield { type: 'outline', items: [{ level: 1, text: 'H' }] }
      yield { type: 'block', block: { kind: 'paragraph', inline: [{ text: 'hello' }] } }
    },
  }
}

/** Mount the real tool registry, the seam, a fake format, and tool-docparse. */
async function mountTools(config: ToolDocParse.Config = {}): Promise<{
  ctx: Context
  fiber: Awaited<ReturnType<Context['plugin']>>
  call: (name: string, args: unknown) => Promise<ToolExecutionResult>
}> {
  const ctx = new Context()
  await ctx.plugin(SystemPrompt)
  await ctx.plugin(ToolRuntime)
  await ctx.plugin(DocumentParseService, {
    maxBlocks: 10, maxBlockChars: 1000, maxFiles: 10,
    maxFileBytes: 64 * 1024 * 1024, maxInflatedBytes: 256 * 1024 * 1024,
  })
  ctx.docparse.registerFormat(textFormat())
  const fiber = await ctx.plugin(ToolDocParse, config)
  let counter = 0
  const call = (name: string, args: unknown) => ctx.tools.execute({
    signal: new AbortController().signal, callId: CallId(`call-${++counter}`), name, arguments: args,
  })
  return { ctx, fiber, call }
}

let tmpDir = ''
let realFile = ''
let scanDir = ''

beforeAll(async () => {
  tmpDir = await mkdtemp(join(tmpdir(), 'tool-docparse-'))
  realFile = join(tmpDir, 'real.txt')
  await writeFile(realFile, 'hello')
  scanDir = await mkdtemp(join(tmpdir(), 'tool-docparse-scan-'))
  await writeFile(join(scanDir, 'a.txt'), 'one')
})

afterAll(async () => {
  await rm(tmpDir, { recursive: true, force: true })
  await rm(scanDir, { recursive: true, force: true })
})

describe('tool-docparse registration', () => {
  it('registers both tools by default and unregisters them on dispose', async () => {
    const { ctx, fiber } = await mountTools()
    const names = () => ctx.tools.schemas().map(s => s.name)
    expect(names()).toContain('parse_document')
    expect(names()).toContain('scan_documents')
    await fiber.dispose()
    expect(names()).not.toContain('parse_document')
    expect(names()).not.toContain('scan_documents')
  })

  it('registers only the enabled tools', async () => {
    const { ctx, fiber } = await mountTools({ parse: true, scan: false })
    const names = ctx.tools.schemas().map(s => s.name)
    expect(names).toContain('parse_document')
    expect(names).not.toContain('scan_documents')
    await fiber.dispose()
  })

  it('has no default export (namespace plugin export shape)', () => {
    expect('default' in ToolDocParse).toBe(false)
  })
})

describe('tool-docparse execution through the real registry', () => {
  it('executes parse_document and returns the canonical ParsedDocument value', async () => {
    const { call } = await mountTools()
    const out = await call('parse_document', { path: realFile })
    expect(out.isError).toBe(false)
    if (out.isError) throw new Error(`unexpected failure: ${out.error.message}`)
    const value = out.value as unknown as ParsedDocument
    expect(value.file).toEqual({ path: realFile, format: 'text', detectedBy: 'extension', sizeBytes: 5 })
    expect(value.metadata).toEqual({ title: 't' })
    expect(value.outline).toEqual([{ level: 1, text: 'H' }])
    expect(value.blocks).toEqual([{ kind: 'paragraph', inline: [{ text: 'hello' }] }])
    expect(value.chunk).toEqual({ offset: 0, nextOffset: 1, hasMore: false })
    expect(value.truncated).toBe(false)
  })

  it('rejects a negative maxBlocks at the tool layer before calling the seam', async () => {
    const { call } = await mountTools()
    const out = await call('parse_document', { path: realFile, maxBlocks: -1 })
    expect(out.isError).toBe(true)
    if (!out.isError) throw new Error('expected a tool-layer validation failure')
    expect(out.error.message).toBe('tool-docparse: maxBlocks must be a positive integer')
  })

  it('executes scan_documents and returns the canonical DirectoryScanResult value', async () => {
    const { call } = await mountTools()
    const out = await call('scan_documents', { directory: scanDir, maxFiles: 1 })
    expect(out.isError).toBe(false)
    if (out.isError) throw new Error(`unexpected failure: ${out.error.message}`)
    const value = out.value as unknown as DirectoryScanResult
    expect(value.root).toBe(scanDir)
    expect(value.totals).toEqual({ files: 1, parsed: 1, failed: 0, totalBytes: 3 })
    expect(value.files).toHaveLength(1)
    expect(value.files[0]).toMatchObject({ format: 'text', status: 'ok', summary: 'H', path: join(scanDir, 'a.txt') })
    expect(value.truncated).toBe(false)
  })
})
