import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { DocumentParseOptions, ParseEvent } from '@deepseek-ai/dsh-docparse'
import { parseDocx } from '../src/parsers/docx.ts'
import { makeDocx } from './helpers/make-fixtures.ts'

async function collect(path: string, signal?: AbortSignal, options?: DocumentParseOptions): Promise<ParseEvent[]> {
  const events: ParseEvent[] = []
  for await (const event of parseDocx(path, signal, options)) events.push(event)
  return events
}

let tmpDir = ''
let docx = ''
let invalidDocx = ''

beforeAll(async () => {
  tmpDir = await mkdtemp(join(tmpdir(), 'docparse-docx-'))
  docx = join(tmpDir, 'sample.docx')
  invalidDocx = join(tmpDir, 'invalid.docx')
  await writeFile(docx, makeDocx())
  await writeFile(invalidDocx, Buffer.from('not a docx at all', 'latin1'))
})

afterAll(async () => {
  await rm(tmpDir, { recursive: true, force: true })
})

describe('parseDocx', () => {
  it('streams metadata, a heading outline, then heading/paragraph/table blocks', async () => {
    const events = await collect(docx)

    expect(events[0]).toEqual({ type: 'metadata', value: {} })

    const outline = events.find((event): event is Extract<ParseEvent, { type: 'outline' }> => event.type === 'outline')
    expect(outline).toEqual({ type: 'outline', items: [{ level: 1, text: 'Title' }] })

    const blocks = events
      .filter((event): event is Extract<ParseEvent, { type: 'block' }> => event.type === 'block')
      .map(event => event.block)

    expect(blocks).toEqual([
      { kind: 'heading', level: 1, text: 'Title' },
      { kind: 'paragraph', inline: [{ text: 'bold text', bold: true }] },
      { kind: 'table', headers: ['a', 'b'], rows: [['1', '2']] },
    ])
  })

  it('rejects with code inflated-too-large when maxInflatedBytes is tiny', async () => {
    await expect(collect(docx, undefined, { maxInflatedBytes: 1 })).rejects.toMatchObject({ code: 'inflated-too-large' })
  })

  it('parses when maxInflatedBytes exceeds the declared uncompressed size', async () => {
    const events = await collect(docx, undefined, { maxInflatedBytes: 1_000_000 })
    expect(events[0]).toEqual({ type: 'metadata', value: {} })
  })

  it('rejects a non-zip buffer with code malformed-document', async () => {
    await expect(collect(invalidDocx)).rejects.toMatchObject({ code: 'malformed-document' })
  })

  it('rethrows a non-abort read failure unchanged', async () => {
    await expect(collect(join(tmpDir, 'missing.docx'))).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('rejects with code cancelled when the signal aborts the read', async () => {
    const controller = new AbortController()
    controller.abort()
    await expect(collect(docx, controller.signal)).rejects.toMatchObject({ code: 'cancelled' })
  })
})
