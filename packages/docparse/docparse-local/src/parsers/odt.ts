import { readFile } from 'node:fs/promises'
import { strFromU8, unzipSync } from 'fflate'
import type { Unzipped } from 'fflate'
import { SaxesParser } from 'saxes'
import type { SaxesTagPlain } from 'saxes'
import type { DocumentBlock, DocumentParseOptions, InlineSpan, OutlineItem, ParseEvent } from '@deepseek-ai/dsh-docparse'
import { DocumentParseError, paragraph, span } from '@deepseek-ai/dsh-docparse'
import { zipUncompressedSize } from '../zip-util.ts'

/** One open element's state while walking content.xml. */
type Frame =
  | HeadingFrame
  | ParagraphFrame
  | SpanFrame
  | TableFrame
  | RowFrame
  | CellFrame
  | OtherFrame

interface HeadingFrame { readonly kind: 'heading'; readonly level: number; spans: InlineSpan[]; buffer: string; bold: boolean; italic: boolean }
interface ParagraphFrame { readonly kind: 'paragraph'; spans: InlineSpan[]; buffer: string; bold: boolean; italic: boolean }
interface SpanFrame { readonly kind: 'span'; readonly previousBold: boolean; readonly previousItalic: boolean }
interface TableFrame { readonly kind: 'table'; inHeader: boolean; sawHeader: boolean; headers: string[]; rows: string[][] }
interface RowFrame { readonly kind: 'row'; readonly cells: string[] }
interface CellFrame { readonly kind: 'cell'; text: string }
interface OtherFrame { readonly kind: 'other' }

/**
 * Parse a whole ODT file into structured document blocks and a heading outline.
 * The file is read in full (`requiresWholeFile`), its declared inflated size is
 * checked against `options.maxInflatedBytes` before any entry is decompressed,
 * then `content.xml` is unzipped and walked with a saxes SAX parser: `text:h`
 * becomes a heading plus outline item, `text:p` a paragraph with bold/italic
 * spans, and `table:table` a table block.
 * @param path - absolute path of the ODT file to parse.
 * @param signal - optional cancellation signal forwarded to the whole-file read.
 * @param options - optional per-parse limits; `maxInflatedBytes` rejects archives whose declared uncompressed total exceeds it.
 * @returns an async sequence of parse events: empty metadata, a heading
 * outline, then one block per block-level structure in document order.
 */
export async function* parseOdt(path: string, signal?: AbortSignal, options?: DocumentParseOptions): AsyncIterable<ParseEvent> {
  let buffer: Buffer
  try {
    buffer = await readFile(path, { signal })
  } catch (cause) {
    if (signal?.aborted) throw new DocumentParseError(`parse cancelled: ${path}`, 'cancelled', cause)
    throw cause
  }
  const inflated = zipUncompressedSize(new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength))
  if (options?.maxInflatedBytes !== undefined && inflated > options.maxInflatedBytes) {
    throw new DocumentParseError(`inflated content of ${path} is ${inflated} bytes, above maxInflatedBytes ${options.maxInflatedBytes}`, 'inflated-too-large')
  }
  let entries: Unzipped
  try {
    entries = unzipSync(new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength))
  } catch (cause) {
    // fflate throws a raw FlateError when the bytes are not a valid zip; surface it through the seam's closed malformed-document code.
    throw new DocumentParseError(`malformed ODT in ${path}`, 'malformed-document', cause)
  }
  const content = entries['content.xml']
  if (content === undefined) {
    throw new DocumentParseError(`ODT package ${path} has no content.xml entry`, 'malformed-document')
  }
  const { blocks, outline } = parseContentXml(strFromU8(content), path)
  yield { type: 'metadata', value: {} }
  yield { type: 'outline', items: outline }
  for (const block of blocks) yield { type: 'block', block }
}

/** Walk content.xml with saxes, emitting heading/paragraph/table blocks and outline items. */
function parseContentXml(xml: string, path: string): { blocks: DocumentBlock[]; outline: OutlineItem[] } {
  const blocks: DocumentBlock[] = []
  const outline: OutlineItem[] = []
  const stack: Frame[] = []
  const parser = new SaxesParser()

  parser.on('opentag', (tag) => {
    const inTable = stack.some(frame => frame.kind === 'table')
    switch (tag.name) {
      case 'text:h':
        stack.push(inTable ? { kind: 'other' } : { kind: 'heading', level: headingLevel(tag), spans: [], buffer: '', bold: false, italic: false })
        break
      case 'text:p':
        stack.push(inTable ? { kind: 'other' } : { kind: 'paragraph', spans: [], buffer: '', bold: false, italic: false })
        break
      case 'text:span': {
        if (inTable) { stack.push({ kind: 'other' }); break }
        const inline = topInline(stack)
        if (inline === undefined) { stack.push({ kind: 'other' }); break }
        flushInline(inline)
        stack.push({ kind: 'span', previousBold: inline.bold, previousItalic: inline.italic })
        inline.bold = styleHas(tag, 'Bold')
        inline.italic = styleHas(tag, 'Italic')
        break
      }
      case 'table:table':
        stack.push({ kind: 'table', inHeader: false, sawHeader: false, headers: [], rows: [] })
        break
      case 'table:table-header-rows': {
        const table = topTable(stack)
        if (table !== undefined) { table.inHeader = true; table.sawHeader = true }
        stack.push({ kind: 'other' })
        break
      }
      case 'table:table-row':
        stack.push({ kind: 'row', cells: [] })
        break
      case 'table:table-cell':
        stack.push({ kind: 'cell', text: '' })
        break
      default:
        stack.push({ kind: 'other' })
    }
  })

  parser.on('text', (chunk) => {
    if (stack.some(frame => frame.kind === 'table')) {
      const cell = topCell(stack)
      if (cell !== undefined) cell.text += chunk
      return
    }
    const inline = topInline(stack)
    if (inline !== undefined) inline.buffer += chunk
  })

  parser.on('closetag', (tag) => {
    const frame = stack.pop()
    switch (tag.name) {
      case 'text:h': {
        if (frame !== undefined && frame.kind === 'heading') {
          flushInline(frame)
          const text = frame.spans.map(s => s.text).join('').trim()
          if (text !== '') {
            blocks.push({ kind: 'heading', level: frame.level, text })
            outline.push({ level: frame.level, text })
          }
        }
        break
      }
      case 'text:p': {
        if (frame !== undefined && frame.kind === 'paragraph') {
          flushInline(frame)
          if (frame.spans.map(s => s.text).join('').trim() !== '') blocks.push(paragraph(frame.spans))
        }
        break
      }
      case 'text:span': {
        if (frame !== undefined && frame.kind === 'span') {
          const inline = topInline(stack)
          if (inline !== undefined) {
            flushInline(inline)
            inline.bold = frame.previousBold
            inline.italic = frame.previousItalic
          }
        }
        break
      }
      case 'table:table': {
        if (frame !== undefined && frame.kind === 'table') {
          if (frame.headers.length > 0 || frame.rows.length > 0) {
            blocks.push({ kind: 'table', headers: frame.headers, rows: frame.rows })
          }
        }
        break
      }
      case 'table:table-header-rows': {
        const table = topTable(stack)
        if (table !== undefined) table.inHeader = false
        break
      }
      case 'table:table-row': {
        if (frame !== undefined && frame.kind === 'row') {
          const table = topTable(stack)
          if (table !== undefined) {
            if (table.inHeader) table.headers.push(...frame.cells)
            else if (!table.sawHeader && table.headers.length === 0) table.headers.push(...frame.cells)
            else table.rows.push(frame.cells)
          }
        }
        break
      }
      case 'table:table-cell': {
        if (frame !== undefined && frame.kind === 'cell') {
          const row = topRow(stack)
          if (row !== undefined) row.cells.push(frame.text.trim())
        }
        break
      }
      default:
        break
    }
  })

  parser.on('error', (err) => {
    throw new DocumentParseError(`malformed ODT content.xml in ${path}`, 'malformed-document', err)
  })

  try {
    parser.write(xml)
    parser.close()
  } catch (cause) {
    if (cause instanceof DocumentParseError) throw cause
    throw new DocumentParseError(`malformed ODT content.xml in ${path}`, 'malformed-document', cause)
  }

  return { blocks, outline }
}

/** Append the pending text run of an inline frame as a span with its active flags. */
function flushInline(frame: HeadingFrame | ParagraphFrame): void {
  if (frame.buffer === '') return
  const flags: { bold?: boolean; italic?: boolean } = {}
  if (frame.bold) flags.bold = true
  if (frame.italic) flags.italic = true
  frame.spans.push(span(frame.buffer, flags))
  frame.buffer = ''
}

/** Innermost open heading or paragraph frame, or undefined when none is open. */
function topInline(stack: Frame[]): HeadingFrame | ParagraphFrame | undefined {
  for (let index = stack.length - 1; index >= 0; index--) {
    const frame = stack[index]
    if (frame !== undefined && (frame.kind === 'heading' || frame.kind === 'paragraph')) return frame
  }
  return undefined
}

/** Innermost open table frame, or undefined when none is open. */
function topTable(stack: Frame[]): TableFrame | undefined {
  for (let index = stack.length - 1; index >= 0; index--) {
    const frame = stack[index]
    if (frame !== undefined && frame.kind === 'table') return frame
  }
  return undefined
}

/** Innermost open row frame, or undefined when none is open. */
function topRow(stack: Frame[]): RowFrame | undefined {
  for (let index = stack.length - 1; index >= 0; index--) {
    const frame = stack[index]
    if (frame !== undefined && frame.kind === 'row') return frame
  }
  return undefined
}

/** Innermost open cell frame, or undefined when none is open. */
function topCell(stack: Frame[]): CellFrame | undefined {
  for (let index = stack.length - 1; index >= 0; index--) {
    const frame = stack[index]
    if (frame !== undefined && frame.kind === 'cell') return frame
  }
  return undefined
}

/** The heading level from `text:outline-level`, defaulting to 1 when absent or invalid. */
function headingLevel(tag: SaxesTagPlain): number {
  const raw = tag.attributes['text:outline-level']
  const level = raw === undefined ? 1 : Number.parseInt(raw, 10)
  return Number.isInteger(level) && level >= 1 ? level : 1
}

/** Whether a `text:style-name` value contains the given flag word. */
function styleHas(tag: SaxesTagPlain, flag: string): boolean {
  return (tag.attributes['text:style-name'] ?? '').includes(flag)
}
