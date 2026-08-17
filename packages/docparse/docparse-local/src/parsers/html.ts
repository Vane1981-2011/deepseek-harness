import { readFile } from 'node:fs/promises'
import { parse } from 'parse5'
import type { DocumentBlock, OutlineItem, ParseEvent } from '@deepseek-ai/dsh-docparse'
import { DocumentParseError } from '@deepseek-ai/dsh-docparse'
import { blockifyHtml } from '../html-blocks.ts'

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
  let html: string
  try {
    html = await readFile(path, { encoding: 'utf8', signal })
  } catch (cause) {
    if (signal?.aborted) throw new DocumentParseError(`parse cancelled: ${path}`, 'cancelled', cause)
    throw cause
  }
  const document = parse(html)
  const blocks: DocumentBlock[] = []
  const outline: OutlineItem[] = []
  blockifyHtml(document.childNodes, block => blocks.push(block), item => outline.push(item))
  yield { type: 'metadata', value: {} }
  yield { type: 'outline', items: outline }
  for (const block of blocks) yield { type: 'block', block }
}
