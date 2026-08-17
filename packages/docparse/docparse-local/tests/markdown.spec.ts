import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import type { DocumentBlock, ParseEvent } from '@deepseek-ai/dsh-docparse'
import { parseMarkdown } from '../src/parsers/markdown.ts'

const fixture = fileURLToPath(new URL('./fixtures/sample.md', import.meta.url))

async function collect(path: string): Promise<ParseEvent[]> {
  const events: ParseEvent[] = []
  for await (const event of parseMarkdown(path)) events.push(event)
  return events
}

describe('parseMarkdown', () => {
  it('streams metadata, outline, then structured blocks in document order', async () => {
    const events = await collect(fixture)

    expect(events[0]).toEqual({ type: 'metadata', value: {} })

    const outline = events.find((event): event is Extract<ParseEvent, { type: 'outline' }> => event.type === 'outline')
    expect(outline).toEqual({
      type: 'outline',
      items: [
        { level: 1, text: 'Chapter One' },
        { level: 2, text: 'Section' },
      ],
    })

    const blocks = events
      .filter((event): event is Extract<ParseEvent, { type: 'block' }> => event.type === 'block')
      .map(event => event.block)

    expect(blocks).toEqual<DocumentBlock[]>([
      { kind: 'heading', level: 1, text: 'Chapter One' },
      {
        kind: 'paragraph',
        inline: [
          { text: 'Intro with ' },
          { text: 'bold', bold: true },
          { text: ', ' },
          { text: 'italic', italic: true },
          { text: ', ' },
          { text: 'code', code: true },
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
      { kind: 'quote', text: 'quoted' },
      { kind: 'code', language: 'ts', text: 'const x: number = 1\n' },
      { kind: 'table', headers: ['a', 'b'], rows: [['1', '2']] },
      { kind: 'image', alt: 'alt text', src: 'img.png' },
    ])
  })
})
