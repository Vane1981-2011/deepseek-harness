import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { DocumentBlock, DocumentWarning, ParseEvent } from '@deepseek-ai/dsh-docparse'
import { parsePdf } from '../src/parsers/pdf.ts'
import { makePdf } from './helpers/make-pdf.ts'

async function collect(path: string): Promise<ParseEvent[]> {
  const events: ParseEvent[] = []
  for await (const event of parsePdf(path)) events.push(event)
  return events
}

function blocks(events: ParseEvent[]): DocumentBlock[] {
  return events
    .filter((event): event is Extract<ParseEvent, { type: 'block' }> => event.type === 'block')
    .map(event => event.block)
}

function warnings(events: ParseEvent[]): DocumentWarning[] {
  return events
    .filter((event): event is Extract<ParseEvent, { type: 'warning' }> => event.type === 'warning')
    .map(event => event.warning)
}

let tmpDir = ''
let helloPdf = ''
let blankPdf = ''
let invalidPdf = ''

beforeAll(async () => {
  tmpDir = await mkdtemp(join(tmpdir(), 'docparse-pdf-'))
  helloPdf = join(tmpDir, 'hello.pdf')
  blankPdf = join(tmpDir, 'blank.pdf')
  invalidPdf = join(tmpDir, 'invalid.pdf')
  await writeFile(helloPdf, makePdf('Hello PDF'))
  await writeFile(blankPdf, makePdf(null))
  await writeFile(invalidPdf, Buffer.from('not a pdf at all', 'latin1'))
})

afterAll(async () => {
  await rm(tmpDir, { recursive: true, force: true })
})

describe('parsePdf', () => {
  it('emits page-count metadata, a page break, then a paragraph with the extracted text', async () => {
    const events = await collect(helloPdf)

    expect(events[0]).toEqual({ type: 'metadata', value: { pageCount: 1 } })

    const pageBlocks = blocks(events)
    expect(pageBlocks[0]).toEqual({ kind: 'page-break', page: 1 })
    expect(pageBlocks.some(block => block.kind === 'paragraph' && block.inline.map(span => span.text).join('').includes('Hello PDF'))).toBe(true)
  })

  it('reports a page with no extractable text as a scanned-page warning after its page break', async () => {
    const events = await collect(blankPdf)

    expect(blocks(events)).toEqual([{ kind: 'page-break', page: 1 }])
    expect(warnings(events)).toEqual([{
      code: 'scanned-page',
      message: 'page 1 has no extractable text (likely a scanned image)',
      location: 'page 1',
    }])
  })

  it('rejects a truncated or invalid buffer with code malformed-document', async () => {
    await expect(collect(invalidPdf)).rejects.toMatchObject({ code: 'malformed-document' })
  })
})
