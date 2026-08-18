import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import ExcelJS from 'exceljs'
import type { DocumentParseOptions, ParseEvent } from '@deepseek-ai/dsh-docparse'
import { parseXlsx } from '../src/parsers/xlsx.ts'

async function collect(path: string, signal?: AbortSignal, options?: DocumentParseOptions): Promise<ParseEvent[]> {
  const events: ParseEvent[] = []
  for await (const event of parseXlsx(path, signal, options)) events.push(event)
  return events
}

/** Build a two-sheet workbook: Alpha has a header plus three rows, Beta a header plus one row. */
async function makeXlsx(): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook()
  const alpha = workbook.addWorksheet('Alpha')
  alpha.addRow(['h1', 'h2'])
  alpha.addRow(['a1', 'a2'])
  alpha.addRow(['b1', 'b2'])
  alpha.addRow(['c1', 'c2'])
  const beta = workbook.addWorksheet('Beta')
  beta.addRow(['k1', 'k2'])
  beta.addRow(['v1', 'v2'])
  // exceljs types writeBuffer()'s result as an ArrayBuffer-backed Buffer; it returns a Node Buffer at runtime.
  return workbook.xlsx.writeBuffer() as unknown as Promise<Buffer>
}

let tmpDir = ''
let xlsx = ''
let invalidXlsx = ''
let raggedXlsx = ''

beforeAll(async () => {
  tmpDir = await mkdtemp(join(tmpdir(), 'docparse-xlsx-'))
  xlsx = join(tmpDir, 'sample.xlsx')
  invalidXlsx = join(tmpDir, 'invalid.xlsx')
  raggedXlsx = join(tmpDir, 'ragged.xlsx')
  await writeFile(xlsx, await makeXlsx())
  await writeFile(invalidXlsx, Buffer.from('not an xlsx at all', 'latin1'))

  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('Ragged')
  sheet.addRow(['a', 'b', 'c'])
  sheet.addRow(['d'])
  await writeFile(raggedXlsx, await workbook.xlsx.writeBuffer() as unknown as Buffer)
})

afterAll(async () => {
  await rm(tmpDir, { recursive: true, force: true })
})

describe('parseXlsx', () => {
  it('streams sheet-name metadata and one table block per worksheet', async () => {
    const events = await collect(xlsx)

    expect(events[0]).toEqual({ type: 'metadata', value: { sheetNames: ['Alpha', 'Beta'] } })

    const outline = events.find((event): event is Extract<ParseEvent, { type: 'outline' }> => event.type === 'outline')
    expect(outline).toEqual({ type: 'outline', items: [] })

    const blocks = events
      .filter((event): event is Extract<ParseEvent, { type: 'block' }> => event.type === 'block')
      .map(event => event.block)

    expect(blocks).toEqual([
      { kind: 'table', headers: ['h1', 'h2'], rows: [['a1', 'a2'], ['b1', 'b2'], ['c1', 'c2']] },
      { kind: 'table', headers: ['k1', 'k2'], rows: [['v1', 'v2']] },
    ])
  })

  it('rejects with code inflated-too-large when maxInflatedBytes is tiny', async () => {
    await expect(collect(xlsx, undefined, { maxInflatedBytes: 1 })).rejects.toMatchObject({ code: 'inflated-too-large' })
  })

  it('rejects with code cancelled when the signal aborts the read', async () => {
    const controller = new AbortController()
    controller.abort()
    await expect(collect(xlsx, controller.signal)).rejects.toMatchObject({ code: 'cancelled' })
  })

  it('rejects a non-zip buffer with code malformed-document', async () => {
    await expect(collect(invalidXlsx)).rejects.toMatchObject({ code: 'malformed-document' })
  })

  it('renders cells missing from a short row as empty strings', async () => {
    const events = await collect(raggedXlsx)
    const blocks = events
      .filter((event): event is Extract<ParseEvent, { type: 'block' }> => event.type === 'block')
      .map(event => event.block)

    expect(blocks).toEqual([
      { kind: 'table', headers: ['a', 'b', 'c'], rows: [['d', '', '']] },
    ])
  })
})
