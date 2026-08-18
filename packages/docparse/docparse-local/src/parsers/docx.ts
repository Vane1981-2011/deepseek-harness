import { readFile } from 'node:fs/promises'
import mammoth from 'mammoth'
import { parse } from 'parse5'
import type { DocumentBlock, DocumentParseOptions, OutlineItem, ParseEvent } from '@deepseek-ai/dsh-docparse'
import { DocumentParseError } from '@deepseek-ai/dsh-docparse'
import { blockifyHtml } from '../html-blocks.ts'
import { zipUncompressedSize } from '../zip-util.ts'

/**
 * Parse a whole DOCX file into structured document blocks and a heading
 * outline. The file is read in full (`requiresWholeFile`), its declared
 * inflated size is checked against `options.maxInflatedBytes` before any entry
 * is decompressed, then mammoth converts the package to HTML and parse5
 * blockifies the result.
 * @param path - absolute path of the DOCX file to parse.
 * @param signal - optional cancellation signal forwarded to the whole-file read.
 * @param options - optional per-parse limits; `maxInflatedBytes` rejects archives whose declared uncompressed total exceeds it.
 * @returns an async sequence of parse events: empty metadata, a heading
 * outline, then one block per block-level structure in document order.
 */
export async function* parseDocx(path: string, signal?: AbortSignal, options?: DocumentParseOptions): AsyncIterable<ParseEvent> {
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
  const html = await mammoth.convertToHtml({ buffer }).catch((cause: unknown) => {
    throw new DocumentParseError(`cannot parse DOCX: ${path}`, 'malformed-document', cause)
  })
  const document = parse(html.value)
  const blocks: DocumentBlock[] = []
  const outline: OutlineItem[] = []
  blockifyHtml(document.childNodes, block => blocks.push(block), item => outline.push(item))
  yield { type: 'metadata', value: {} }
  yield { type: 'outline', items: outline }
  for (const block of blocks) yield { type: 'block', block }
}
