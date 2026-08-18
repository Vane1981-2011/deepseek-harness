import type { ParseEvent } from '@deepseek-ai/dsh-docparse'
import { parseHtmlBlocks } from '../html-blocks.ts'
import { readDocumentText } from '../io.ts'

/**
 * Parse a whole UTF-8 HTML file into structured document blocks and a heading
 * outline. The file is read in full (`requiresWholeFile`), then parsed with
 * parse5 and blockified; script/style/template and metadata subtrees are
 * dropped.
 * @param path - absolute path of the UTF-8 HTML file to parse.
 * @param signal - optional cancellation signal forwarded to the whole-file read.
 * @returns an async sequence of parse events: empty metadata, a heading
 * outline, then one block per block-level structure in document order.
 */
export async function* parseHtml(path: string, signal?: AbortSignal): AsyncIterable<ParseEvent> {
  const html = await readDocumentText(path, signal)
  const { blocks, outline } = parseHtmlBlocks(html)
  yield { type: 'metadata', value: {} }
  yield { type: 'outline', items: outline }
  for (const block of blocks) yield { type: 'block', block }
}
