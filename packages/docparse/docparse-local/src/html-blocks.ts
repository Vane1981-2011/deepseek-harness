import { parse } from 'parse5'
import type { DefaultTreeAdapterMap } from 'parse5'
import type { DocumentBlock, InlineSpan, OutlineItem } from '@deepseek-ai/dsh-docparse'
import { paragraph, span } from '@deepseek-ai/dsh-docparse'

type ChildNode = DefaultTreeAdapterMap['childNode']
type Element = DefaultTreeAdapterMap['element']
type TextNode = DefaultTreeAdapterMap['textNode']

/** Element names whose subtrees carry no visible document text. */
const SKIPPED = new Set(['script', 'style', 'template', 'noscript', 'head', 'title', 'meta', 'link', 'base'])

/**
 * Walk a parse5 HTML subtree and emit one block per block-level structure
 * (headings, paragraphs, lists, tables, quotes, code, images), feeding heading
 * entries into `addOutline` and skipping non-visible subtrees (script, style,
 * and metadata). Inline formatting is collapsed into `InlineSpan` flags by
 * `spansFromChildren`; whitespace-only text at block level is dropped.
 * @param body - the child nodes to walk (typically `document.childNodes`).
 * @param emit - callback receiving each assembled block in document order.
 * @param addOutline - callback receiving one outline item per heading.
 * @returns nothing; results are delivered through `emit` and `addOutline`.
 */
export function blockifyHtml(body: ChildNode[], emit: (block: DocumentBlock) => void, addOutline: (item: OutlineItem) => void): void {
  for (const node of body) blockifyNode(node, emit, addOutline)
}

/**
 * Parse a whole HTML string into document blocks and a heading outline. The
 * parse5 document's child nodes are fed through `blockifyHtml`, collecting the
 * blocks and outline the whole-document HTML adapters (docx, html) stream.
 * @param html - the complete HTML document string.
 * @returns the blocks and outline in document order.
 */
export function parseHtmlBlocks(html: string): { blocks: DocumentBlock[]; outline: OutlineItem[] } {
  const document = parse(html)
  const blocks: DocumentBlock[] = []
  const outline: OutlineItem[] = []
  blockifyHtml(document.childNodes, block => blocks.push(block), item => outline.push(item))
  return { blocks, outline }
}

/** Dispatch one child node: block structures emit, containers recurse, and block-level text becomes a paragraph. */
function blockifyNode(node: ChildNode, emit: (block: DocumentBlock) => void, addOutline: (item: OutlineItem) => void): void {
  if (isTextNode(node)) {
    const value = node.value
    if (value.trim() !== '') emit(paragraph([span(value)]))
    return
  }
  if (!isElement(node)) return // comment and doctype nodes carry no text

  const tag = node.tagName
  if (SKIPPED.has(tag)) return

  switch (tag) {
    case 'h1': case 'h2': case 'h3': case 'h4': case 'h5': case 'h6': {
      const level = Number(tag.slice(1))
      const text = plainText(node)
      emit({ kind: 'heading', level, text })
      addOutline({ level, text })
      return
    }
    case 'pre': {
      const language = codeLanguage(node)
      const text = plainText(node)
      emit(language === undefined ? { kind: 'code', text } : { kind: 'code', language, text })
      return
    }
    case 'p':
      emit(paragraph(spansFromChildren(node.childNodes)))
      return
    case 'ul':
    case 'ol':
      emit(listBlock(node, tag === 'ol'))
      return
    case 'table':
      emit(tableBlock(node))
      return
    case 'blockquote':
      emit({ kind: 'quote', text: plainText(node) })
      return
    case 'img':
      emit(imageBlock(node))
      return
    default:
      for (const child of node.childNodes) blockifyNode(child, emit, addOutline)
  }
}

/** Concatenate the visible text of a node's descendants, ignoring markup. */
function plainText(node: ChildNode): string {
  if (isTextNode(node)) return node.value
  if (!isElement(node)) return ''
  let out = ''
  for (const child of node.childNodes) out += plainText(child)
  return out
}

/** Collect one element's children into formatted spans, merging adjacent plain text under the active flags. */
function spansFromChildren(children: ChildNode[]): InlineSpan[] {
  const spans: InlineSpan[] = []
  let text = ''
  let bold = false
  let italic = false
  let code = false
  let link: string | undefined
  const flush = (): void => {
    if (text === '') return
    const flags: { bold?: boolean; italic?: boolean; code?: boolean; link?: string } = {}
    if (bold) flags.bold = true
    if (italic) flags.italic = true
    if (code) flags.code = true
    if (link !== undefined) flags.link = link
    spans.push(span(text, flags))
    text = ''
  }
  const walk = (nodes: ChildNode[]): void => {
    for (const node of nodes) {
      if (isTextNode(node)) {
        text += node.value
        continue
      }
      if (!isElement(node)) continue
      switch (node.tagName) {
        case 'strong':
        case 'b': flush(); bold = true; walk(node.childNodes); flush(); bold = false; break
        case 'em':
        case 'i': flush(); italic = true; walk(node.childNodes); flush(); italic = false; break
        case 'code': flush(); code = true; walk(node.childNodes); flush(); code = false; break
        case 'a': {
          flush()
          const previous = link
          link = attr(node, 'href')
          walk(node.childNodes)
          flush()
          link = previous
          break
        }
        case 'br': text += '\n'; break
        case 'script': case 'style': case 'template': case 'noscript': break
        default: walk(node.childNodes)
      }
    }
  }
  walk(children)
  flush()
  return spans
}

/** Read one element's attribute value, or undefined when absent. */
function attr(element: Element, name: string): string | undefined {
  return element.attrs.find(a => a.name === name)?.value
}

/** Language tag from a `pre` element's `language-*` class, or undefined. */
function codeLanguage(pre: Element): string | undefined {
  const classValue = attr(pre, 'class')
  if (classValue === undefined) return undefined
  return /language-([\w+-]+)/.exec(classValue)?.[1]
}

/** Assemble one ul/ol element into a list block, tracking nested-list item depth. */
function listBlock(list: Element, ordered: boolean): DocumentBlock {
  const items: { text: string; depth: number }[] = []
  const collect = (listNode: Element, depth: number): void => {
    for (const child of listNode.childNodes) {
      if (!isElement(child) || child.tagName !== 'li') continue
      items.push({ text: listItemText(child), depth })
      for (const nested of child.childNodes) {
        if (isElement(nested) && (nested.tagName === 'ul' || nested.tagName === 'ol')) collect(nested, depth + 1)
      }
    }
  }
  collect(list, 1)
  return { kind: 'list', ordered, items }
}

/** The visible text of an li, excluding any nested list subtree. */
function listItemText(li: Element): string {
  let out = ''
  for (const child of li.childNodes) {
    if (isElement(child) && (child.tagName === 'ul' || child.tagName === 'ol')) continue
    out += plainText(child)
  }
  return out
}

/** Assemble one table element into headers and body rows. */
function tableBlock(table: Element): DocumentBlock {
  const headers: string[] = []
  const rows: string[][] = []
  for (const child of table.childNodes) {
    if (!isElement(child)) continue
    if (child.tagName === 'thead') {
      for (const row of child.childNodes) {
        if (!isElement(row) || row.tagName !== 'tr') continue
        for (const cell of row.childNodes) {
          if (isElement(cell) && cell.tagName === 'th') headers.push(plainText(cell))
        }
      }
    } else if (child.tagName === 'tbody') {
      for (const row of child.childNodes) {
        if (!isElement(row) || row.tagName !== 'tr') continue
        const cells: string[] = []
        for (const cell of row.childNodes) {
          if (isElement(cell) && cell.tagName === 'td') cells.push(plainText(cell))
        }
        rows.push(cells)
      }
    }
  }
  return { kind: 'table', headers, rows }
}

/** Build an image block from an img element's alt and src attributes. */
function imageBlock(img: Element): DocumentBlock {
  const alt = attr(img, 'alt')
  const src = attr(img, 'src')
  return { kind: 'image', ...(alt === undefined ? {} : { alt }), ...(src === undefined ? {} : { src }) }
}

function isElement(node: ChildNode): node is Element {
  return 'tagName' in node
}

function isTextNode(node: ChildNode): node is TextNode {
  return node.nodeName === '#text'
}
