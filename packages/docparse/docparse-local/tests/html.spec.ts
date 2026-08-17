import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import type { DocumentBlock, ParseEvent } from '@deepseek-ai/dsh-docparse'
import { parseHtml } from '../src/parsers/html.ts'

const fixture = fileURLToPath(new URL('./fixtures/sample.html', import.meta.url))

async function collect(path: string, signal?: AbortSignal): Promise<ParseEvent[]> {
  const events: ParseEvent[] = []
  for await (const event of parseHtml(path, signal)) events.push(event)
  return events
}

describe('parseHtml', () => {
  it('streams metadata, a heading outline, then structured blocks in document order', async () => {
    const events = await collect(fixture)

    expect(events[0]).toEqual({ type: 'metadata', value: {} })

    const outline = events.find((event): event is Extract<ParseEvent, { type: 'outline' }> => event.type === 'outline')
    expect(outline).toEqual({
      type: 'outline',
      items: [
        { level: 1, text: 'Chapter' },
        { level: 2, text: 'Section' },
      ],
    })

    const blocks = events
      .filter((event): event is Extract<ParseEvent, { type: 'block' }> => event.type === 'block')
      .map(event => event.block)

    expect(blocks).toEqual<DocumentBlock[]>([
      { kind: 'heading', level: 1, text: 'Chapter' },
      {
        kind: 'paragraph',
        inline: [
          { text: 'Intro with ' },
          { text: 'bold', bold: true },
          { text: ', ' },
          { text: 'italic', italic: true },
          { text: ', and a ' },
          { text: 'link', link: 'https://example.com' },
          { text: '.' },
        ],
      },
      { kind: 'heading', level: 2, text: 'Section' },
      {
        kind: 'list',
        ordered: false,
        items: [
          { text: 'first', depth: 1 },
          { text: 'second', depth: 1 },
          { text: 'nested', depth: 2 },
        ],
      },
      {
        kind: 'list',
        ordered: true,
        items: [
          { text: 'one', depth: 1 },
          { text: 'two', depth: 1 },
        ],
      },
      { kind: 'table', headers: ['a', 'b'], rows: [['1', '2']] },
      { kind: 'code', language: 'ts', text: 'const x = 1' },
    ])
  })

  it('drops script and style contents from every block', async () => {
    const events = await collect(fixture)
    const blocks = events
      .filter((event): event is Extract<ParseEvent, { type: 'block' }> => event.type === 'block')
      .map(event => event.block)

    const allText = JSON.stringify(blocks)
    expect(allText).not.toContain('secret')
    expect(allText).not.toContain('color: red')
  })

  it('rejects with code cancelled when the signal aborts the read', async () => {
    const controller = new AbortController()
    controller.abort()
    await expect(collect(fixture, controller.signal)).rejects.toMatchObject({ code: 'cancelled' })
  })
})
