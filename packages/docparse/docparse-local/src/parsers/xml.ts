import { createReadStream } from 'node:fs'
import { SaxesParser } from 'saxes'
import type { DocumentBlock, OutlineItem, ParseEvent } from '@deepseek-ai/dsh-docparse'
import { DocumentParseError, paragraph, span } from '@deepseek-ai/dsh-docparse'

/**
 * Stream a UTF-8 XML file into paragraph blocks and an element-path outline.
 * The file is read incrementally with a saxes SAX parser: each open tag pushes
 * the element path onto the outline and flushes pending parent text, each close
 * tag flushes its element text as a paragraph, so element content is separated
 * from surrounding text.
 * @param path - absolute path of the UTF-8 XML file to parse.
 * @param signal - optional cancellation signal forwarded to the read stream.
 * @returns an async sequence of parse events: empty metadata, an
 * element-path outline, then one paragraph block per non-blank text run.
 */
export async function* parseXml(path: string, signal?: AbortSignal): AsyncIterable<ParseEvent> {
  const blocks: DocumentBlock[] = []
  const outline: OutlineItem[] = []
  const stack: string[] = []
  let text = ''
  const parser = new SaxesParser()

  const flush = (): void => {
    const value = text.trim()
    text = ''
    if (value === '') return
    blocks.push(paragraph([span(value)]))
  }

  parser.on('opentag', (tag) => {
    flush()
    stack.push(tag.name)
    outline.push({ level: stack.length, text: stack.join('/') })
  })
  parser.on('text', (chunk) => { text += chunk })
  parser.on('closetag', () => {
    flush()
    stack.pop()
  })
  parser.on('error', (err) => {
    throw new DocumentParseError(`malformed XML in ${path}`, 'malformed-document', err)
  })

  try {
    for await (const chunk of createReadStream(path, { encoding: 'utf8', signal })) {
      // `encoding: 'utf8'` guarantees string chunks, but ReadStream's async iterator is untyped.
      parser.write(chunk as string)
    }
    parser.close()
  } catch (cause) {
    if (signal?.aborted) throw new DocumentParseError(`parse cancelled: ${path}`, 'cancelled', cause)
    throw cause
  }

  yield { type: 'metadata', value: {} }
  yield { type: 'outline', items: outline }
  for (const block of blocks) yield { type: 'block', block }
}
