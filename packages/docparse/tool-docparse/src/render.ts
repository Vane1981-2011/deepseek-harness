/**
 * Pure model-facing renderers for parsed documents and directory scans. Both
 * functions read only their argument and produce deterministic text; no file
 * system, network, or registry access happens here.
 * @module @deepseek-ai/dsh-tool-docparse/render
 */

import { assertNever } from '@deepseek-ai/dsh-llm'
import type {
  DirectoryScanResult, DocumentBlock, InlineSpan, ParsedDocument, ScannedFile,
} from '@deepseek-ai/dsh-docparse'

/**
 * Render one parsed-document window as markdown-ish text: a header line with the
 * path, format, size, and detection mechanism, an outline section, one block
 * per source block, warning lines, and a closing chunk-bookkeeping line.
 * @param value - the assembled window from `ctx.docparse.parse`.
 * @returns the deterministic model-facing text.
 */
export function renderDocument(value: ParsedDocument): string {
  const lines: string[] = []
  lines.push(`${value.file.path} (${value.file.format}, ${value.file.sizeBytes} bytes, detected by ${value.file.detectedBy})`)
  if (value.truncated) lines.push('[truncated]')
  if (value.outline.length > 0) {
    lines.push('## Outline')
    for (const item of value.outline) lines.push(`- ${item.text}`)
  }
  for (const block of value.blocks) lines.push(...renderBlock(block))
  for (const warning of value.warnings) lines.push(`[warning: ${warning.code}] ${warning.message}`)
  lines.push(`nextOffset=${value.chunk.nextOffset}, hasMore=${value.chunk.hasMore}`)
  return lines.join('\n')
}

/**
 * Render one directory scan as a summary line plus one line per file.
 * @param value - the aggregated outcome from `ctx.docparse.scan`.
 * @returns the deterministic model-facing text.
 */
export function renderScan(value: DirectoryScanResult): string {
  const lines: string[] = []
  const suffix = value.truncated ? ' (truncated)' : ''
  lines.push(`Scanned ${value.totals.files} file(s) under ${value.root}: parsed ${value.totals.parsed}, failed ${value.totals.failed}, ${value.totals.totalBytes} bytes${suffix}`)
  for (const file of value.files) lines.push(renderScannedFile(file))
  return lines.join('\n')
}

/** One scan entry: status, format, path, and the summary or error. */
function renderScannedFile(file: ScannedFile): string {
  const base = `${file.status} ${file.format} ${file.path}`
  if (file.status === 'ok') {
    return file.summary !== undefined ? `${base} — ${file.summary}` : base
  }
  return file.error !== undefined ? `${base} — ${file.error}` : base
}

/** Render one block to one or more lines. */
function renderBlock(block: DocumentBlock): string[] {
  switch (block.kind) {
    case 'heading': return [`${'#'.repeat(block.level)} ${block.text}`]
    case 'paragraph': return [block.inline.map(renderSpan).join('')]
    case 'list': return block.items.map((item, index) =>
      `${'  '.repeat(item.depth - 1)}${block.ordered ? `${index + 1}. ` : '- '}${item.text}`)
    case 'code': return block.language === undefined
      ? ['```', block.text, '```']
      : [`\`\`\`${block.language}`, block.text, '```']
    case 'quote': return [`> ${block.text}`]
    case 'table': return renderTable(block.headers, block.rows)
    case 'image': return [`![${block.alt ?? ''}](${block.src ?? ''})`]
    case 'page-break': return [`--- page ${block.page} ---`]
    case 'json': return [`JSON: ${JSON.stringify(block.value, null, 2)}`]
    case 'raw': return [block.text]
    default: assertNever(block)
  }
}

/** Render an inline span; `code` wins, then link, then bold, then italic. */
function renderSpan(span: InlineSpan): string {
  if (span.code) return `\`${span.text}\``
  let out = span.link !== undefined ? `[${span.text}](${span.link})` : span.text
  if (span.bold) out = `**${out}**`
  if (span.italic) out = `*${out}*`
  return out
}

/** Render a table as a markdown pipe table with a `---|---` separator row. */
function renderTable(headers: readonly string[], rows: readonly string[][]): string[] {
  const lines: string[] = [`| ${headers.join(' | ')} |`, `| ${headers.map(() => '---').join(' | ')} |`]
  for (const row of rows) lines.push(`| ${row.join(' | ')} |`)
  return lines
}
