import { createReadStream } from 'node:fs'
import { createInterface } from 'node:readline/promises'
import type { DocumentBlock, ParseEvent } from '@deepseek-ai/dsh-docparse'
import { paragraph } from '@deepseek-ai/dsh-docparse'

/**
 * Stream a UTF-8 text file as blank-line-separated paragraph blocks.
 * @param path - absolute path of the UTF-8 text file to parse.
 * @param signal - optional cancellation signal forwarded to the read stream.
 * @returns an async sequence of parse events: one empty metadata, one empty outline, then one paragraph block per blank-line-separated run.
 */
export async function* parseText(path: string, signal?: AbortSignal): AsyncIterable<ParseEvent> {
  yield { type: 'metadata', value: {} }
  yield { type: 'outline', items: [] }
  const lines = createInterface({ input: createReadStream(path, { signal }), crlfDelay: Infinity })
  let buf: string[] = []
  const flush = (): DocumentBlock | null => {
    const text = buf.join('\n').trimEnd()
    buf = []
    return text === '' ? null : paragraph([{ text }])
  }
  for await (const line of lines) {
    if (line.trim() === '') {
      const block = flush()
      if (block !== null) yield { type: 'block', block }
    } else buf.push(line)
  }
  const tail = flush()
  if (tail !== null) yield { type: 'block', block: tail }
}
