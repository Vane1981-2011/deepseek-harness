import { readFile } from 'node:fs/promises'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import type { ParseEvent } from '@deepseek-ai/dsh-docparse'
import { DocumentParseError, paragraph, span } from '@deepseek-ai/dsh-docparse'

/** One extractable text run with its baseline-y transform; a narrowed pdfjs `TextItem`. */
interface TextRun {
  readonly str: string
  readonly transform: readonly number[]
}

/** Fraction of font height within which two runs share a visual line. */
const SAME_LINE_Y_FRACTION = 0.5
/** Line gap, in font heights, above which a new paragraph starts. */
const PARAGRAPH_GAP_HEIGHTS = 2

/**
 * Parse a whole PDF into page-break blocks, paragraph blocks clustered from
 * extracted text, and scanned-page warnings for pages with no text. The file
 * is read in full (`requiresWholeFile`); pdfjs extracts each page's text runs,
 * which are clustered into paragraphs by baseline y proximity.
 * @param path - absolute path of the PDF file to parse.
 * @param signal - optional cancellation signal forwarded to the whole-file read and the page loop.
 * @returns an async sequence of parse events: page-count metadata, an empty
 * outline, then per page a page-break block followed by paragraph blocks, or a
 * scanned-page warning when the page has no extractable text.
 */
export async function* parsePdf(path: string, signal?: AbortSignal): AsyncIterable<ParseEvent> {
  let data: Uint8Array
  try {
    data = new Uint8Array(await readFile(path, { signal }))
  } catch (cause) {
    if (signal?.aborted) throw new DocumentParseError(`parse cancelled: ${path}`, 'cancelled', cause)
    throw cause
  }
  const doc = await getDocument({
    data,
    useWorkerFetch: false,
    disableFontFace: true,
    verbosity: 0,
  }).promise.catch((cause: unknown) => {
    throw new DocumentParseError(`cannot parse PDF: ${path}`, 'malformed-document', cause)
  })
  try {
    yield { type: 'metadata', value: { pageCount: doc.numPages } }
    yield { type: 'outline', items: [] }
    for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber++) {
      if (signal?.aborted) throw new DocumentParseError(`parse cancelled: ${path}`, 'cancelled')
      yield { type: 'block', block: { kind: 'page-break', page: pageNumber } }
      const page = await doc.getPage(pageNumber)
      const content = await page.getTextContent()
      const runs: TextRun[] = []
      for (const part of content.items) {
        if ('str' in part) runs.push(part)
      }
      if (runs.length === 0) {
        yield {
          type: 'warning',
          warning: {
            code: 'scanned-page',
            message: `page ${pageNumber} has no extractable text (likely a scanned image)`,
            location: `page ${pageNumber}`,
          },
        }
        continue
      }
      for (const text of clusterParagraphs(runs)) {
        yield { type: 'block', block: paragraph([span(text)]) }
      }
    }
  } finally {
    await doc.loadingTask.destroy()
  }
}

/** Cluster text runs top-to-bottom into paragraphs by baseline y proximity. */
function clusterParagraphs(runs: readonly TextRun[]): string[] {
  const sorted = [...runs].sort((a, b) => {
    const dy = (b.transform[5] ?? 0) - (a.transform[5] ?? 0)
    if (dy !== 0) return dy
    return (a.transform[4] ?? 0) - (b.transform[4] ?? 0)
  })
  const lines: { text: string; y: number; height: number }[] = []
  for (const run of sorted) {
    const y = run.transform[5] ?? 0
    const height = Math.abs(run.transform[3] ?? 0) || 12
    const last = lines[lines.length - 1]
    if (last !== undefined && Math.abs(y - last.y) <= Math.max(last.height, height) * SAME_LINE_Y_FRACTION) {
      last.text = joinRun(last.text, run.str)
      last.height = Math.max(last.height, height)
    } else {
      lines.push({ text: run.str, y, height })
    }
  }
  const paragraphs: string[] = []
  let current = ''
  let previousY: number | undefined
  let previousHeight = 0
  for (const line of lines) {
    if (previousY === undefined || Math.abs(line.y - previousY) > previousHeight * PARAGRAPH_GAP_HEIGHTS) {
      if (current !== '') paragraphs.push(current)
      current = line.text
    } else {
      current += '\n' + line.text
    }
    previousY = line.y
    previousHeight = line.height
  }
  if (current !== '') paragraphs.push(current)
  return paragraphs
}

/** Concatenate two same-line runs, inserting a space unless whitespace already separates them. */
function joinRun(left: string, right: string): string {
  if (left === '' || right === '') return left + right
  return /\s$/.test(left) || /^\s/.test(right) ? left + right : left + ' ' + right
}
