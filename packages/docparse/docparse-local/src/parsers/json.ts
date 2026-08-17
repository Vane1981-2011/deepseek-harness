import { readFile } from 'node:fs/promises'
import type { ParseEvent } from '@deepseek-ai/dsh-docparse'
import { DocumentParseError } from '@deepseek-ai/dsh-docparse'

/**
 * Parse a whole UTF-8 JSON file into `json` blocks. A root object yields one
 * json block holding the entire value, with metadata carrying its scalar
 * top-level keys (strings, numbers, booleans); a root array yields one json
 * block per element and empty metadata. Malformed JSON throws a
 * `malformed-document` error.
 * @param path - absolute path of the UTF-8 JSON file to parse.
 * @param signal - optional cancellation signal forwarded to the whole-file read.
 * @returns an async sequence of parse events: metadata, an empty outline, then json blocks.
 */
export async function* parseJson(path: string, signal?: AbortSignal): AsyncIterable<ParseEvent> {
  let text: string
  try {
    text = await readFile(path, { encoding: 'utf8', signal })
  } catch (cause) {
    if (signal?.aborted) throw new DocumentParseError(`parse cancelled: ${path}`, 'cancelled', cause)
    throw cause
  }
  let root: unknown
  try {
    root = JSON.parse(text)
  } catch (cause) {
    // JSON.parse throws only a SyntaxError on malformed input; wrap it as the seam's typed error so callers route on code.
    throw new DocumentParseError(`malformed JSON in ${path}`, 'malformed-document', cause)
  }
  if (Array.isArray(root)) {
    yield { type: 'metadata', value: {} }
    yield { type: 'outline', items: [] }
    for (const element of root) yield { type: 'block', block: { kind: 'json', value: element } }
    return
  }
  const metadata = isRecord(root) ? scalarMetadata(root) : {}
  yield { type: 'metadata', value: metadata }
  yield { type: 'outline', items: [] }
  yield { type: 'block', block: { kind: 'json', value: root } }
}

/** True for a non-null JSON object; JSON.parse only produces plain objects, arrays, scalars, and null. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

/** Shallow copy of a record's scalar-valued (string/number/boolean) keys, the JSON metadata subset. */
function scalarMetadata(record: Record<string, unknown>): Record<string, unknown> {
  const metadata: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(record)) {
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      metadata[key] = value
    }
  }
  return metadata
}
