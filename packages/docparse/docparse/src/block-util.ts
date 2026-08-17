/**
 * Pure block utilities for the document parsing capability seam: span/paragraph
 * constructors, the rendered-character budget unit, block splitting, and
 * one-line previews.
 * @module @deepseek-ai/dsh-docparse/block-util
 */

import { assertNever } from '@deepseek-ai/dsh-llm'
import type { DocumentBlock, InlineSpan } from './types.ts'

/**
 * Build a plain inline span.
 * @param text - the visible run text.
 * @param flags - optional formatting flags (bold, italic, code, link).
 * @returns the span.
 */
export function span(text: string, flags: { bold?: boolean; italic?: boolean; code?: boolean; link?: string } = {}): InlineSpan {
  return { text, ...flags }
}

/**
 * Build a paragraph block from inline spans.
 * @param inline - the spans forming the paragraph.
 * @returns the paragraph block.
 */
export function paragraph(inline: readonly InlineSpan[]): DocumentBlock {
  return { kind: 'paragraph', inline }
}

/**
 * Rendered character count of one block, the unit consumed from a window's char budget.
 * @param block - the block to measure.
 * @returns the character count.
 */
export function blockChars(block: DocumentBlock): number {
  switch (block.kind) {
    case 'heading': return block.text.length
    case 'paragraph': return block.inline.reduce((n, s) => n + s.text.length, 0)
    case 'list': return block.items.reduce((n, i) => n + i.text.length, 0)
    case 'code': return block.text.length
    case 'quote': return block.text.length
    case 'table': return block.headers.join('\t').length + block.rows.reduce((n, r) => n + r.join('\t').length, 0)
    case 'image': return (block.alt ?? '').length
    case 'page-break': return 0
    case 'json': return JSON.stringify(block.value).length
    case 'raw': return block.text.length
    default: assertNever(block)
  }
}

/**
 * Split the first `budget` characters off a splittable block, or return null for
 * atomic kinds (heading, quote, image, page-break, object-rooted json). The head
 * is a valid block of at most `budget` characters; callers pass a non-negative
 * budget below the block's full size.
 * @param block - the block to split.
 * @param budget - the character budget for the head.
 * @returns the head block, or null when the block is atomic.
 */
export function splitBlock(block: DocumentBlock, budget: number): { head: DocumentBlock } | null {
  switch (block.kind) {
    case 'paragraph': {
      const inline: InlineSpan[] = []
      let left = budget
      for (const s of block.inline) {
        if (left <= 0) break
        const cut = s.text.slice(0, left)
        inline.push({ ...s, text: cut })
        left -= cut.length
      }
      return { head: { kind: 'paragraph', inline } }
    }
    case 'code': return { head: { ...block, text: block.text.slice(0, budget) } }
    case 'raw': return { head: { kind: 'raw', text: block.text.slice(0, budget) } }
    case 'table': {
      const rows: string[][] = []
      let left = budget - block.headers.join('\t').length
      if (left < 0) return { head: { kind: 'table', headers: block.headers, rows: [] } }
      for (const row of block.rows) {
        const cost = row.join('\t').length
        if (cost > left) break
        rows.push(row)
        left -= cost
      }
      return { head: { kind: 'table', headers: block.headers, rows } }
    }
    case 'list': {
      const items: { text: string; depth: number }[] = []
      let left = budget
      for (const item of block.items) {
        if (item.text.length > left) break
        items.push(item)
        left -= item.text.length
      }
      return { head: { kind: 'list', ordered: block.ordered, items } }
    }
    case 'json': return Array.isArray(block.value)
      ? { head: { kind: 'json', value: block.value.slice(0, countFitting(block.value, budget)) } }
      : null
    case 'heading':
    case 'quote':
    case 'image':
    case 'page-break':
      return null
    default: assertNever(block)
  }
}

/** Number of leading array elements whose JSON rendering fits in `budget` characters. */
function countFitting(values: unknown[], budget: number): number {
  let left = budget
  let n = 0
  for (const value of values) {
    const cost = JSON.stringify(value).length
    if (cost > left) break
    left -= cost
    n++
  }
  return n
}

/**
 * One-line preview of a block for scan summaries.
 * @param block - the block to preview.
 * @returns the preview string.
 */
export function blockPreview(block: DocumentBlock): string {
  switch (block.kind) {
    case 'heading': return block.text
    case 'paragraph': return block.inline.map(s => s.text).join('').slice(0, 80)
    case 'code': return `code block${block.language ? ` (${block.language})` : ''}`
    case 'table': return `${block.rows.length} rows x ${block.headers.length} cols`
    case 'json': return Array.isArray(block.value) ? `JSON array of ${block.value.length} elements` : 'JSON object'
    case 'page-break': return `page ${block.page}`
    case 'image': return `image${block.alt ? `: ${block.alt}` : ''}`
    case 'list': return `list of ${block.items.length} items`
    case 'quote': return block.text.slice(0, 80)
    case 'raw': return block.text.slice(0, 80)
    default: assertNever(block)
  }
}
