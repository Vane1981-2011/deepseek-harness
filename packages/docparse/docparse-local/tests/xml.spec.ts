import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import type { ParseEvent } from '@deepseek-ai/dsh-docparse'
import { parseXml } from '../src/parsers/xml.ts'

const fixture = fileURLToPath(new URL('./fixtures/sample.xml', import.meta.url))

async function collect(path: string, signal?: AbortSignal): Promise<ParseEvent[]> {
  const events: ParseEvent[] = []
  for await (const event of parseXml(path, signal)) events.push(event)
  return events
}

describe('parseXml', () => {
  it('streams metadata, an element-path outline, then paragraph blocks in document order', async () => {
    const events = await collect(fixture)

    expect(events[0]).toEqual({ type: 'metadata', value: {} })

    const outline = events.find((event): event is Extract<ParseEvent, { type: 'outline' }> => event.type === 'outline')
    expect(outline).toEqual({
      type: 'outline',
      items: [
        { level: 1, text: 'root' },
        { level: 2, text: 'root/title' },
        { level: 2, text: 'root/section' },
      ],
    })

    const blocks = events
      .filter((event): event is Extract<ParseEvent, { type: 'block' }> => event.type === 'block')
      .map(event => event.block)

    expect(blocks).toEqual([
      { kind: 'paragraph', inline: [{ text: 'Intro' }] },
      { kind: 'paragraph', inline: [{ text: 'Section body' }] },
    ])
  })

  it('rejects with code cancelled when the signal aborts the stream', async () => {
    const controller = new AbortController()
    controller.abort()
    await expect(collect(fixture, controller.signal)).rejects.toMatchObject({ code: 'cancelled' })
  })
})
