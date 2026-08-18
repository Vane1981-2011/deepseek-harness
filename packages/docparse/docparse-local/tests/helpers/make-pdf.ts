/**
 * Build a minimal single-page PDF fixture in memory so tests never commit
 * opaque binary files. The helper assembles the five standard objects (catalog,
 * pages, page, Helvetica font, content stream) and a correct xref table by
 * recording each object's byte offset while the body is laid out.
 * @module @deepseek-ai/dsh-docparse-local/test-helpers/make-pdf
 */

/**
 * Assemble a one-page PDF whose content stream draws `text` at 12pt Helvetica,
 * or draws nothing (an empty stream) when `text` is `null` — the blank page
 * that parsePdf reports as a scanned page.
 * @param text - the single-line visible text, or null for an empty page.
 * @returns the complete PDF as a byte buffer.
 */
export function makePdf(text: string | null): Buffer {
  const content = text === null ? '' : `BT /F1 12 Tf 72 720 Td (${escapePdfString(text)}) Tj ET\n`
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    `5 0 obj\n<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}endstream\nendobj\n`,
  ]
  let body = '%PDF-1.4\n'
  const offsets: number[] = []
  for (const object of objects) {
    offsets.push(body.length)
    body += object
  }
  const xrefOffset = body.length
  body += buildXref(offsets)
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  return Buffer.from(body, 'latin1')
}

/** Escape the PDF literal-string delimiters in one text line. */
function escapePdfString(text: string): string {
  return text.replace(/([\\()])/g, '\\$1')
}

/** Render the xref table: one free entry plus one 20-byte `n` entry per object offset. */
function buildXref(offsets: readonly number[]): string {
  let out = `xref\n0 ${offsets.length + 1}\n`
  out += '0000000000 65535 f \n'
  for (const offset of offsets) out += `${String(offset).padStart(10, '0')} 00000 n \n`
  return out
}
