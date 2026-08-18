import { readFile } from 'node:fs/promises'
import type { DocumentBlock, InlineSpan, ParseEvent } from '@deepseek-ai/dsh-docparse'
import { DocumentParseError, paragraph, span } from '@deepseek-ai/dsh-docparse'

/**
 * Parse a whole RTF file into paragraph blocks with bold/italic inline spans.
 * The file is read in full (`requiresWholeFile`) and scanned by a built-in
 * tokenizer: control words toggle the bold/italic flags, `\uN` and `\'hh`
 * decode Unicode and hex escapes, `\par`/`\pard` end the current paragraph,
 * and the fonttbl/colortbl/stylesheet/info/pict metadata groups are skipped.
 * @param path - absolute path of the RTF file to parse.
 * @param signal - optional cancellation signal forwarded to the whole-file read.
 * @returns an async sequence of parse events: empty metadata, an empty
 * outline, then one paragraph block per `\par`-separated run.
 */
export async function* parseRtf(path: string, signal?: AbortSignal): AsyncIterable<ParseEvent> {
  let text: string
  try {
    text = await readFile(path, { signal, encoding: 'utf8' })
  } catch (cause) {
    if (signal?.aborted) throw new DocumentParseError(`parse cancelled: ${path}`, 'cancelled', cause)
    throw cause
  }
  yield { type: 'metadata', value: {} }
  yield { type: 'outline', items: [] }
  for (const block of parseRtfText(text)) yield { type: 'block', block }
}

/** Scan RTF text into paragraph blocks, decoding control words, symbols, and groups. */
function parseRtfText(text: string): DocumentBlock[] {
  const blocks: DocumentBlock[] = []
  // Per-group flag snapshot so `{\b ...}` scope reverts on the closing brace.
  const saved: [boolean, boolean][] = []
  // Nesting depth at which the current skipped metadata group opened, or null when not skipping.
  let skipDepth: number | null = null
  let bold = false
  let italic = false
  // Text accumulated for the current span, and spans accumulated for the current paragraph.
  let buffer = ''
  let spans: InlineSpan[] = []

  /** End the current span, stamping it with the active flags, when it has text. */
  const flushSpan = (): void => {
    if (buffer === '') return
    const flags: { bold?: boolean; italic?: boolean } = {}
    if (bold) flags.bold = true
    if (italic) flags.italic = true
    spans.push(span(buffer, flags))
    buffer = ''
  }

  /** Emit the buffered spans as one paragraph block, dropping trailing whitespace. */
  const flushParagraph = (): void => {
    flushSpan()
    while (spans.length > 0) {
      const last = spans.at(-1)
      if (last === undefined) break
      const trimmed = last.text.replace(/\s+$/, '')
      if (trimmed !== '') { spans[spans.length - 1] = { ...last, text: trimmed }; break }
      spans.pop()
    }
    if (spans.length > 0) { blocks.push(paragraph(spans)); spans = [] }
  }

  /** Apply new character flags, flushing the pending span when they change. */
  const setFlags = (nextBold: boolean, nextItalic: boolean): void => {
    if (nextBold === bold && nextItalic === italic) return
    flushSpan()
    bold = nextBold
    italic = nextItalic
  }

  /** Act on one parsed control word; returns the next index and whether a metadata group should be skipped. */
  const applyControlWord = (word: string, param: number | null, next: number): { next: number; skip: boolean } => {
    let skip = false
    switch (word) {
      case 'b': setFlags(param !== 0, italic); break
      case 'i': setFlags(bold, param !== 0); break
      case 'par':
      case 'pard': flushParagraph(); break
      case 'u': {
        if (param !== null) {
          buffer += String.fromCharCode(param)
          if (text.charAt(next) === '?') next++ // RTF fallback char for glyphs the reader cannot render.
        }
        break
      }
      case 'fonttbl':
      case 'colortbl':
      case 'stylesheet':
      case 'info':
      case 'pict': skip = true; break
      default: break // Unknown control word: consume it and continue.
    }
    return { next, skip }
  }

  /** Consume one control word or control symbol starting at the backslash index; returns the next index and skip flag. */
  const parseControl = (start: number): { next: number; skip: boolean } => {
    let i = start + 1
    const first = text.charAt(i)
    if (isLetter(first)) {
      const wordStart = i
      while (i < text.length && isLetter(text.charAt(i))) i++
      const word = text.slice(wordStart, i)
      const numStart = i
      if (text.charAt(i) === '-' || text.charAt(i) === '+') i++
      const digitsStart = i
      while (i < text.length && isDigit(text.charAt(i))) i++
      const param = i > digitsStart ? Number.parseInt(text.slice(numStart, i), 10) : null
      if (text.charAt(i) === ' ') i++ // Control words consume one delimiting space.
      return applyControlWord(word, param, i)
    }
    i++ // Control symbol: a single non-letter.
    if (first === "'") {
      const hex = text.slice(i, i + 2)
      if (/^[0-9a-fA-F]{2}$/.test(hex)) { buffer += String.fromCharCode(Number.parseInt(hex, 16)); i += 2 }
    }
    return { next: i, skip: false }
  }

  let i = 0
  while (i < text.length) {
    const ch = text.charAt(i)
    if (skipDepth !== null) {
      if (ch === '{') saved.push([bold, italic])
      else if (ch === '}') { saved.pop(); if (saved.length < skipDepth) skipDepth = null }
      i++
      continue
    }
    if (ch === '{') { saved.push([bold, italic]); i++; continue }
    if (ch === '}') {
      const restore = saved.pop()
      if (restore !== undefined) setFlags(restore[0], restore[1])
      i++
      continue
    }
    if (ch === '\\') {
      const control = parseControl(i)
      i = control.next
      if (control.skip) skipDepth = saved.length
      continue
    }
    buffer += ch
    i++
  }
  flushParagraph()
  return blocks
}

/** Whether the character is an ASCII letter (control-word body). */
function isLetter(ch: string): boolean {
  return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z')
}

/** Whether the character is an ASCII decimal digit (control-word parameter). */
function isDigit(ch: string): boolean {
  return ch >= '0' && ch <= '9'
}
