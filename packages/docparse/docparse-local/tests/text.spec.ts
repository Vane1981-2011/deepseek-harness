import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import type { ParseEvent } from '@deepseek-ai/dsh-docparse'
import { parseText } from '../src/parsers/text.ts'

const fixture = fileURLToPath(new URL('./fixtures/plain.txt', import.meta.url))

describe('parseText', () => {
  it('streams an empty metadata object and outline before blank-line-separated paragraphs', async () => {
    const events: ParseEvent[] = []
    for await (const event of parseText(fixture)) events.push(event)

    expect(events[0]).toEqual({ type: 'metadata', value: {} })
    expect(events[1]).toEqual({ type: 'outline', items: [] })

    const blocks = events
      .filter((event): event is Extract<ParseEvent, { type: 'block' }> => event.type === 'block')
      .map(event => event.block)
    expect(blocks).toEqual([
      { kind: 'paragraph', inline: [{ text: 'Line one' }] },
      { kind: 'paragraph', inline: [{ text: 'Second line with (no) markup' }] },
      { kind: 'paragraph', inline: [{ text: '# hash is literal text here' }] },
    ])
  })
})
