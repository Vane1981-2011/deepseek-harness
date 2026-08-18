import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { DocumentBlock, DocumentParseOptions, ParseEvent } from '@deepseek-ai/dsh-docparse'
import { parseOdt } from '../src/parsers/odt.ts'
import { makeOdt, makeOdtWithContent } from './helpers/make-fixtures.ts'

async function collect(path: string, signal?: AbortSignal, options?: DocumentParseOptions): Promise<ParseEvent[]> {
  const events: ParseEvent[] = []
  for await (const event of parseOdt(path, signal, options)) events.push(event)
  return events
}

const ODT_NS = 'xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0"'

/** Wrap arbitrary ODT body markup in a complete content.xml document. */
function content(body: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?><office:document-content ${ODT_NS} office:version="1.2"><office:body><office:text>${body}</office:text></office:body></office:document-content>`
}

/** The block events a parse produced, in order. */
function blockEvents(events: ParseEvent[]): DocumentBlock[] {
  return events
    .filter((event): event is Extract<ParseEvent, { type: 'block' }> => event.type === 'block')
    .map(event => event.block)
}

let bodyCounter = 0
/** Assemble an ODT package from `body` markup, write it, and collect its events. */
async function collectBody(body: string): Promise<ParseEvent[]> {
  const path = join(tmpDir, `body-${bodyCounter++}.odt`)
  await writeFile(path, makeOdtWithContent(content(body)))
  return collect(path)
}

let tmpDir = ''
let odt = ''
let invalidOdt = ''

beforeAll(async () => {
  tmpDir = await mkdtemp(join(tmpdir(), 'docparse-odt-'))
  odt = join(tmpDir, 'sample.odt')
  invalidOdt = join(tmpDir, 'invalid.odt')
  await writeFile(odt, makeOdt())
  await writeFile(invalidOdt, Buffer.from('not an odt at all', 'latin1'))
})

afterAll(async () => {
  await rm(tmpDir, { recursive: true, force: true })
})

describe('parseOdt', () => {
  it('streams metadata, a heading outline, then heading/paragraph/table blocks', async () => {
    const events = await collect(odt)

    expect(events[0]).toEqual({ type: 'metadata', value: {} })

    const outline = events.find((event): event is Extract<ParseEvent, { type: 'outline' }> => event.type === 'outline')
    expect(outline).toEqual({ type: 'outline', items: [{ level: 1, text: 'Title' }] })

    const blocks = events
      .filter((event): event is Extract<ParseEvent, { type: 'block' }> => event.type === 'block')
      .map(event => event.block)

    expect(blocks).toEqual([
      { kind: 'heading', level: 1, text: 'Title' },
      { kind: 'paragraph', inline: [{ text: 'bold', bold: true }, { text: 'italic', italic: true }] },
      { kind: 'table', headers: ['a', 'b'], rows: [['1', '2']] },
    ])
  })

  it('rejects with code inflated-too-large when maxInflatedBytes is tiny', async () => {
    await expect(collect(odt, undefined, { maxInflatedBytes: 1 })).rejects.toMatchObject({ code: 'inflated-too-large' })
  })

  it('rejects with code cancelled when the signal aborts the read', async () => {
    const controller = new AbortController()
    controller.abort()
    await expect(collect(odt, controller.signal)).rejects.toMatchObject({ code: 'cancelled' })
  })

  it('rejects a non-zip buffer with code malformed-document', async () => {
    await expect(collect(invalidOdt)).rejects.toMatchObject({ code: 'malformed-document' })
  })

  it('rejects an ODT package missing content.xml with code malformed-document', async () => {
    const path = join(tmpDir, 'missing-content.odt')
    await writeFile(path, makeOdtWithContent())
    await expect(collect(path)).rejects.toMatchObject({ code: 'malformed-document' })
  })

  it('drops empty heading, paragraph, and table elements', async () => {
    const events = await collectBody('<text:h></text:h><text:p></text:p><table:table></table:table>')

    expect(events[0]).toEqual({ type: 'metadata', value: {} })
    expect(events[1]).toEqual({ type: 'outline', items: [] })
    expect(blockEvents(events)).toEqual([])
  })

  it('defaults the heading level to 1 when outline-level is absent, zero, or non-numeric', async () => {
    const events = await collectBody('<text:h>Default</text:h><text:h text:outline-level="0">Zero</text:h><text:h text:outline-level="abc">Abc</text:h>')

    const outline = events.find((event): event is Extract<ParseEvent, { type: 'outline' }> => event.type === 'outline')
    expect(outline).toEqual({ type: 'outline', items: [
      { level: 1, text: 'Default' },
      { level: 1, text: 'Zero' },
      { level: 1, text: 'Abc' },
    ] })
    expect(blockEvents(events)).toEqual([
      { kind: 'heading', level: 1, text: 'Default' },
      { kind: 'heading', level: 1, text: 'Zero' },
      { kind: 'heading', level: 1, text: 'Abc' },
    ])
  })

  it('reads a span without a style-name as a plain span', async () => {
    const events = await collectBody('<text:p><text:span>plain</text:span></text:p>')

    expect(blockEvents(events)).toEqual([
      { kind: 'paragraph', inline: [{ text: 'plain' }] },
    ])
  })

  it('drops a span outside a heading or paragraph', async () => {
    const events = await collectBody('<text:span>orphan</text:span>')

    expect(blockEvents(events)).toEqual([])
  })

  it('drops heading and span text inside a table but outside a cell', async () => {
    const events = await collectBody('<table:table><text:h>H</text:h><text:span>S</text:span></table:table>')

    expect(blockEvents(events)).toEqual([])
  })

  it('drops bare text outside a heading or paragraph', async () => {
    const events = await collectBody('bare text')

    expect(blockEvents(events)).toEqual([])
  })

  it('drops table-header-rows, rows, and cells that have no table ancestor', async () => {
    const events = await collectBody([
      '<table:table-header-rows><table:table-row><table:table-cell>x</table:table-cell></table:table-row></table:table-header-rows>',
      '<table:table-row><table:table-cell>y</table:table-cell></table:table-row>',
      '<table:table-cell>z</table:table-cell>',
    ].join(''))

    expect(blockEvents(events)).toEqual([])
  })

  it('uses the first row of a headerless table as its headers', async () => {
    const events = await collectBody([
      '<table:table>',
      '<table:table-row><table:table-cell>h1</table:table-cell><table:table-cell>h2</table:table-cell></table:table-row>',
      '<table:table-row><table:table-cell>r1</table:table-cell><table:table-cell>r2</table:table-cell></table:table-row>',
      '</table:table>',
    ].join(''))

    expect(blockEvents(events)).toEqual([
      { kind: 'table', headers: ['h1', 'h2'], rows: [['r1', 'r2']] },
    ])
  })

  it('rejects mismatched content.xml tags with code malformed-document', async () => {
    const path = join(tmpDir, 'mismatched.odt')
    await writeFile(path, makeOdtWithContent(content('<text:p><text:h>x</text:p></text:h>')))
    await expect(collect(path)).rejects.toMatchObject({ code: 'malformed-document' })
  })

  it('rejects truncated content.xml with code malformed-document', async () => {
    const path = join(tmpDir, 'truncated.odt')
    const truncated = `<?xml version="1.0" encoding="UTF-8"?><office:document-content ${ODT_NS} office:version="1.2"><office:body><office:text><text:p>x`
    await writeFile(path, makeOdtWithContent(truncated))
    await expect(collect(path)).rejects.toMatchObject({ code: 'malformed-document' })
  })
})
