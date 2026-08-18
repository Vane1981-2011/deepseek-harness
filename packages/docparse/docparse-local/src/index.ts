/**
 * Local document format adapters for the DeepSeek Harness docparse capability
 * seam (`ctx.docparse`): eleven parsers registered as a function plugin whose
 * disposal removes every format.
 * @module @deepseek-ai/dsh-docparse-local
 */

import type { Context } from '@deepseek-ai/cordis'
import { LOCAL_FORMATS } from './formats.ts'

export { parseText } from './parsers/text.ts'
export { parseMarkdown } from './parsers/markdown.ts'
export { parseCsv } from './parsers/csv.ts'
export { parseJson } from './parsers/json.ts'
export { parseXml } from './parsers/xml.ts'
export { parseHtml } from './parsers/html.ts'
export { parsePdf } from './parsers/pdf.ts'
export { parseDocx } from './parsers/docx.ts'
export { parseOdt } from './parsers/odt.ts'
export { parseXlsx } from './parsers/xlsx.ts'
export { parseRtf } from './parsers/rtf.ts'
export { zipUncompressedSize, zipEntryNames } from './zip-util.ts'
export { blockifyHtml, parseHtmlBlocks } from './html-blocks.ts'
export { readDocumentBuffer, readDocumentText, guardZipInflation } from './io.ts'

/** Cordis function-plugin name. */
export const name = 'docparse-local'
/** Service required before the local format adapters can register. */
export const inject = ['docparse']

/**
 * Register every local format adapter. Each registration is effect-scoped to
 * this plugin's fiber, so disposing the fiber removes all of them.
 * @param ctx - Cordis context carrying the docparse service.
 */
export function apply(ctx: Context): void {
  for (const format of LOCAL_FORMATS) ctx.docparse.registerFormat(format)
}
