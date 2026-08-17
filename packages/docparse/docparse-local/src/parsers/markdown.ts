import { readFile } from 'node:fs/promises'
import MarkdownIt from 'markdown-it'
import type { Token } from 'markdown-it'
import type { DocumentBlock, InlineSpan, OutlineItem, ParseEvent } from '@deepseek-ai/dsh-docparse'
import { span } from '@deepseek-ai/dsh-docparse'

/**
 * Parse a whole Markdown file into structured document blocks and an outline.
 * @param path - absolute path of the UTF-8 Markdown file to parse.
 * @param signal - optional cancellation signal forwarded to the whole-file read.
 * @returns an async sequence of parse events: one empty metadata, one outline, then one block per Markdown structure in document order.
 */
export async function* parseMarkdown(path: string, signal?: AbortSignal): AsyncIterable<ParseEvent> {
  const src = await readFile(path, { encoding: 'utf8', signal })
  const tokens = new MarkdownIt().parse(src, {})
  const blocks: DocumentBlock[] = []
  const outline: OutlineItem[] = []

  let i = 0
  while (i < tokens.length) {
    const token = tokens[i]
    if (token === undefined) break
    switch (token.type) {
      case 'heading_open': {
        const level = Number(token.tag.slice(1))
        const text = plainText(nextInline(tokens, i))
        blocks.push({ kind: 'heading', level, text })
        outline.push({ level, text })
        i += 3
        break
      }
      case 'paragraph_open': {
        const inline = nextInline(tokens, i)
        const children = inline.children ?? []
        const images = children.filter(child => child.type === 'image')
        if (children.some(child => child.type !== 'image')) {
          blocks.push({ kind: 'paragraph', inline: spansFromInline(inline) })
        }
        for (const image of images) blocks.push(imageBlock(image))
        i += 3
        break
      }
      case 'fence': {
        const language = token.info.split(/\s+/)[0] ?? ''
        if (language === '') blocks.push({ kind: 'code', text: token.content })
        else blocks.push({ kind: 'code', language, text: token.content })
        i += 1
        break
      }
      case 'bullet_list_open':
      case 'ordered_list_open': {
        const ordered = token.type === 'ordered_list_open'
        const result = parseList(tokens, i, ordered)
        blocks.push(result.block)
        i = result.nextIndex
        break
      }
      case 'blockquote_open': {
        const result = parseQuote(tokens, i)
        blocks.push(result.block)
        i = result.nextIndex
        break
      }
      case 'table_open': {
        const result = parseTable(tokens, i)
        blocks.push(result.block)
        i = result.nextIndex
        break
      }
      default:
        i += 1
    }
  }

  yield { type: 'metadata', value: {} }
  yield { type: 'outline', items: outline }
  for (const block of blocks) yield { type: 'block', block }
}

/** The inline token immediately after an open token; markdown-it always pairs them. */
function nextInline(tokens: readonly Token[], index: number): Token {
  const inline = tokens[index + 1]
  if (inline === undefined || inline.type !== 'inline') throw new Error('markdown-it token stream missing inline child')
  return inline
}

/** Map one inline token's children into formatted spans, merging adjacent plain text under the active flags. */
function spansFromInline(inline: Token): InlineSpan[] {
  const spans: InlineSpan[] = []
  let text = ''
  let bold = false
  let italic = false
  let link: string | undefined
  const flush = (): void => {
    if (text === '') return
    const flags: { bold?: boolean; italic?: boolean; link?: string } = {}
    if (bold) flags.bold = true
    if (italic) flags.italic = true
    if (link !== undefined) flags.link = link
    spans.push(span(text, flags))
    text = ''
  }
  for (const child of inline.children ?? []) {
    switch (child.type) {
      case 'strong_open': flush(); bold = true; break
      case 'strong_close': flush(); bold = false; break
      case 'em_open': flush(); italic = true; break
      case 'em_close': flush(); italic = false; break
      case 'link_open': flush(); link = attr(child, 'href'); break
      case 'link_close': flush(); link = undefined; break
      case 'code_inline': flush(); spans.push(span(child.content, { code: true })); break
      case 'text': text += child.content; break
      case 'softbreak':
      case 'hardbreak': text += '\n'; break
      default: break
    }
  }
  flush()
  return spans
}

/** Concatenate the visible text of an inline token's descendants, ignoring markup. */
function plainText(inline: Token): string {
  let out = ''
  const walk = (tokens: Token[]): void => {
    for (const token of tokens) {
      if (token.type === 'text' || token.type === 'code_inline' || token.type === 'image') out += token.content
      else if (token.children) walk(token.children)
    }
  }
  walk(inline.children ?? [])
  return out
}

/** Read a token attribute as a string, or undefined when absent. */
function attr(token: Token, name: string): string | undefined {
  const value = token.attrGet(name)
  return typeof value === 'string' ? value : typeof value === 'number' ? String(value) : undefined
}

/** Build an image block; markdown-it keeps the alt text in content, not the alt attribute, until render. */
function imageBlock(image: Token): DocumentBlock {
  const alt = image.content === '' ? undefined : image.content
  const src = attr(image, 'src')
  return { kind: 'image', ...(alt === undefined ? {} : { alt }), ...(src === undefined ? {} : { src }) }
}

/** Collect the items of one list token range into a list block, resolving item depth from list nesting. */
function parseList(tokens: readonly Token[], start: number, ordered: boolean): { block: DocumentBlock; nextIndex: number } {
  const items: { text: string; depth: number }[] = []
  let depth = 0
  let current: { text: string; depth: number } | null = null
  const pushCurrent = (): void => {
    if (current !== null) {
      items.push(current)
      current = null
    }
  }
  let i = start
  for (; i < tokens.length; i++) {
    const token = tokens[i]
    if (token === undefined) break
    if (token.type === 'bullet_list_open' || token.type === 'ordered_list_open') {
      depth++
    } else if (token.type === 'bullet_list_close' || token.type === 'ordered_list_close') {
      depth--
      if (depth === 0) {
        i++
        break
      }
    } else if (token.type === 'list_item_open') {
      pushCurrent()
      current = { text: '', depth }
    } else if (token.type === 'list_item_close') {
      pushCurrent()
    } else if (token.type === 'inline') {
      if (current !== null) current.text += plainText(token)
    }
  }
  pushCurrent()
  return { block: { kind: 'list', ordered, items }, nextIndex: i }
}

/** Collect the inner text of one blockquote token range into a quote block. */
function parseQuote(tokens: readonly Token[], start: number): { block: DocumentBlock; nextIndex: number } {
  const parts: string[] = []
  let i = start + 1
  for (; i < tokens.length; i++) {
    const token = tokens[i]
    if (token === undefined) break
    if (token.type === 'blockquote_close') {
      i++
      break
    }
    if (token.type === 'inline') parts.push(plainText(token))
  }
  return { block: { kind: 'quote', text: parts.join('\n') }, nextIndex: i }
}

/** Assemble one table token range into headers and body rows. */
function parseTable(tokens: readonly Token[], start: number): { block: DocumentBlock; nextIndex: number } {
  const headers: string[] = []
  const rows: string[][] = []
  let inBody = false
  let currentRow: string[] | null = null
  let i = start + 1
  for (; i < tokens.length; i++) {
    const token = tokens[i]
    if (token === undefined) break
    switch (token.type) {
      case 'tbody_open': inBody = true; break
      case 'tbody_close': inBody = false; break
      case 'tr_open': if (inBody) currentRow = []; break
      case 'tr_close':
        if (currentRow !== null) {
          rows.push(currentRow)
          currentRow = null
        }
        break
      case 'th_open': headers.push(plainText(nextInline(tokens, i))); break
      case 'td_open': if (currentRow !== null) currentRow.push(plainText(nextInline(tokens, i))); break
      case 'table_close':
        i++
        return { block: { kind: 'table', headers, rows }, nextIndex: i }
      default: break
    }
  }
  return { block: { kind: 'table', headers, rows }, nextIndex: i }
}
