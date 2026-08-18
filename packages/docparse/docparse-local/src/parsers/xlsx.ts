import { readFile } from 'node:fs/promises'
import ExcelJS from 'exceljs'
import type { Worksheet } from 'exceljs'
import type { DocumentParseOptions, ParseEvent } from '@deepseek-ai/dsh-docparse'
import { DocumentParseError } from '@deepseek-ai/dsh-docparse'
import { zipUncompressedSize } from '../zip-util.ts'

/**
 * Parse a whole XLSX workbook into one table block per worksheet and a
 * sheet-name listing. The file is read in full (`requiresWholeFile`), its
 * declared inflated size is checked against `options.maxInflatedBytes` before
 * any entry is decompressed, then exceljs loads the workbook; the first row of
 * each worksheet becomes the table headers and every remaining row a body row,
 * with empty cells rendered as empty strings.
 * @param path - absolute path of the XLSX file to parse.
 * @param signal - optional cancellation signal forwarded to the whole-file read.
 * @param options - optional per-parse limits; `maxInflatedBytes` rejects archives whose declared uncompressed total exceeds it.
 * @returns an async sequence of parse events: sheet-name metadata, an empty
 * outline, then one table block per worksheet in workbook order.
 */
export async function* parseXlsx(path: string, signal?: AbortSignal, options?: DocumentParseOptions): AsyncIterable<ParseEvent> {
  let buffer: Buffer
  try {
    buffer = await readFile(path, { signal })
  } catch (cause) {
    if (signal?.aborted) throw new DocumentParseError(`parse cancelled: ${path}`, 'cancelled', cause)
    throw cause
  }
  const inflated = zipUncompressedSize(new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength))
  if (options?.maxInflatedBytes !== undefined && inflated > options.maxInflatedBytes) {
    throw new DocumentParseError(`inflated content of ${path} is ${inflated} bytes, above maxInflatedBytes ${options.maxInflatedBytes}`, 'inflated-too-large')
  }
  const workbook = new ExcelJS.Workbook()
  try {
    // exceljs types load()'s input as an ArrayBuffer-backed Buffer; the Node Buffer it hands JSZip is a Uint8Array.
    await workbook.xlsx.load(buffer as unknown as ArrayBuffer)
  } catch (cause) {
    throw new DocumentParseError(`cannot parse XLSX: ${path}`, 'malformed-document', cause)
  }
  yield { type: 'metadata', value: { sheetNames: workbook.worksheets.map(sheet => sheet.name) } }
  yield { type: 'outline', items: [] }
  for (const sheet of workbook.worksheets) {
    const { headers, rows } = worksheetTable(sheet)
    yield { type: 'block', block: { kind: 'table', headers, rows } }
  }
}

/** Read one worksheet as a header row plus body rows of cell text. */
function worksheetTable(sheet: Worksheet): { headers: string[]; rows: string[][] } {
  const raw: Map<number, string>[] = []
  let columnCount = 0
  sheet.eachRow((row) => {
    const cells = new Map<number, string>()
    row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      cells.set(colNumber, cell.text)
      if (colNumber > columnCount) columnCount = colNumber
    })
    raw.push(cells)
  })
  const materialize = (cells: Map<number, string>): string[] => {
    const text: string[] = []
    for (let col = 1; col <= columnCount; col++) text.push(cells.get(col) ?? '')
    return text
  }
  const [headerCells = new Map<number, string>(), ...bodyCells] = raw
  return { headers: materialize(headerCells), rows: bodyCells.map(materialize) }
}
