import { fileURLToPath } from 'node:url'
import { parse } from 'parse5'
import { describe, expect, it } from 'vitest'
import type { DocumentBlock, OutlineItem, ParseEvent } from '@deepseek-ai/dsh-docparse'
import { blockifyHtml } from '../src/html-blocks.ts'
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

function blockify(html: string): { blocks: DocumentBlock[]; outline: OutlineItem[] } {
  const document = parse(html)
  const blocks: DocumentBlock[] = []
  const outline: OutlineItem[] = []
  blockifyHtml(document.childNodes, block => blocks.push(block), item => outline.push(item))
  return { blocks, outline }
}

describe('blockifyHtml', () => {
  it('emits a paragraph for a bare non-whitespace text node under a container', () => {
    expect(blockify('<div>bare text</div>').blocks).toEqual([
      { kind: 'paragraph', inline: [{ text: 'bare text' }] },
    ])
  })

  it('drops whitespace-only text nodes between block children', () => {
    expect(blockify('<div>\n  <p>kept</p>\n</div>').blocks).toEqual([
      { kind: 'paragraph', inline: [{ text: 'kept' }] },
    ])
  })

  it('ignores a comment node at block level', () => {
    expect(blockify('<!-- x --><p>p</p>').blocks).toEqual([
      { kind: 'paragraph', inline: [{ text: 'p' }] },
    ])
  })

  it('walks a div container and emits its block children with an outline entry', () => {
    expect(blockify('<div><h2>Inner</h2><p>para</p></div>')).toEqual({
      blocks: [
        { kind: 'heading', level: 2, text: 'Inner' },
        { kind: 'paragraph', inline: [{ text: 'para' }] },
      ],
      outline: [{ level: 2, text: 'Inner' }],
    })
  })

  it('emits a quote block for a blockquote, dropping a comment inside it', () => {
    expect(blockify('<blockquote>quoted<!-- hidden --></blockquote>').blocks).toEqual([
      { kind: 'quote', text: 'quoted' },
    ])
  })

  it('emits a code block without a language for a pre lacking a language-* class', () => {
    expect(blockify('<pre>const y = 2</pre><pre class="plain">const z = 3</pre>').blocks).toEqual([
      { kind: 'code', text: 'const y = 2' },
      { kind: 'code', text: 'const z = 3' },
    ])
  })

  it('emits an image block with alt and src when both are present', () => {
    expect(blockify('<img alt="a logo" src="logo.png">').blocks).toEqual([
      { kind: 'image', alt: 'a logo', src: 'logo.png' },
    ])
  })

  it('emits an image block with neither alt nor src when both are absent', () => {
    expect(blockify('<img>').blocks).toEqual([
      { kind: 'image' },
    ])
  })

  it('collapses strong, i, code, and br into formatted spans', () => {
    expect(blockify('<p>a<strong>bold</strong><i>ital</i><code>cd</code>x<br>y</p>').blocks).toEqual([
      {
        kind: 'paragraph',
        inline: [
          { text: 'a' },
          { text: 'bold', bold: true },
          { text: 'ital', italic: true },
          { text: 'cd', code: true },
          { text: 'x\ny' },
        ],
      },
    ])
  })

  it('drops the link flag for an anchor without an href', () => {
    expect(blockify('<p><a>plain anchor</a></p>').blocks).toEqual([
      { kind: 'paragraph', inline: [{ text: 'plain anchor' }] },
    ])
  })

  it('drops script, style, template, and noscript contents inside a paragraph', () => {
    expect(blockify('<p>a<script>s</script><style>y</style><template>t</template><noscript>n</noscript>b</p>').blocks).toEqual([
      { kind: 'paragraph', inline: [{ text: 'ab' }] },
    ])
  })

  it('recurses into a span wrapper inside a paragraph', () => {
    expect(blockify('<p>a<span>b</span>c</p>').blocks).toEqual([
      { kind: 'paragraph', inline: [{ text: 'abc' }] },
    ])
  })

  it('ignores a comment inside a paragraph', () => {
    expect(blockify('<p>a<!-- hidden -->b</p>').blocks).toEqual([
      { kind: 'paragraph', inline: [{ text: 'ab' }] },
    ])
  })

  it('skips a non-li element directly under a list', () => {
    expect(blockify('<ul><span>s</span><li>a</li></ul>').blocks).toEqual([
      { kind: 'list', ordered: false, items: [{ text: 'a', depth: 1 }] },
    ])
  })

  it('collects a nested ordered list and keeps inline span text in an item', () => {
    expect(blockify('<ul><li>a<span>inline</span></li><li>b<ol><li>c</li></ol></li></ul>').blocks).toEqual([
      {
        kind: 'list',
        ordered: false,
        items: [
          { text: 'ainline', depth: 1 },
          { text: 'b', depth: 1 },
          { text: 'c', depth: 2 },
        ],
      },
    ])
  })

  it('assembles a table ignoring comments, non-row, and non-cell children', () => {
    expect(blockify('<table><!-- c0 --><thead><tr><th>h</th><td>x</td></tr><!-- c1 --></thead><tbody><tr><td>1</td><th>z</th></tr><!-- c2 --></tbody><tfoot><tr><td>q</td></tr></tfoot></table>').blocks).toEqual([
      { kind: 'table', headers: ['h'], rows: [['1']] },
    ])
  })
})
