import mammoth from 'mammoth'
import type { DocumentParseOptions, ParseEvent } from '@deepseek-ai/dsh-docparse'
import { DocumentParseError } from '@deepseek-ai/dsh-docparse'
import { parseHtmlBlocks } from '../html-blocks.ts'
import { guardZipInflation, readDocumentBuffer } from '../io.ts'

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
  const buffer = await readDocumentBuffer(path, signal)
  guardZipInflation(path, new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength), options)
  const html = await mammoth.convertToHtml({ buffer }).catch((cause: unknown) => {
    throw new DocumentParseError(`cannot parse DOCX: ${path}`, 'malformed-document', cause)
  })
  const { blocks, outline } = parseHtmlBlocks(html.value)
  yield { type: 'metadata', value: {} }
  yield { type: 'outline', items: outline }
  for (const block of blocks) yield { type: 'block', block }
}
