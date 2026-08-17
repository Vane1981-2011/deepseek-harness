import { createReadStream } from 'node:fs'
import { Parser } from 'csv-parse'
import type { ParseEvent } from '@deepseek-ai/dsh-docparse'

/**
 * Stream a UTF-8 CSV file into one table block: the first row becomes
 * `headers` and every remaining row a body row. Quoted fields are parsed with
 * csv-parse, so embedded commas and newlines stay inside their field value.
 * @param path - absolute path of the UTF-8 CSV file to parse.
 * @param signal - optional cancellation signal forwarded to the read stream.
 * @returns an async sequence of parse events: one empty metadata, one empty outline, then one table block holding the whole grid.
 */
export async function* parseCsv(path: string, signal?: AbortSignal): AsyncIterable<ParseEvent> {
  yield { type: 'metadata', value: {} }
  yield { type: 'outline', items: [] }
  const parser = new Parser({ columns: false, relax_column_count: true })
  createReadStream(path, { signal }).pipe(parser)
  const rows: string[][] = []
  // csv-parse's Node Transform async iterator is untyped, but `columns: false` guarantees string[] records.
  for await (const record of parser) rows.push(record as string[])
  const [headers = [], ...body] = rows
  yield { type: 'block', block: { kind: 'table', headers, rows: body } }
}
