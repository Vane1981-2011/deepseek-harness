/**
 * The eleven local document format adapters this plugin registers, one per
 * parser. The three zip-based formats share the `PK\x03\x04` magic and
 * disambiguate through their `detect` entry-name checks.
 * @module @deepseek-ai/dsh-docparse-local/formats
 */

import { readFile } from 'node:fs/promises'
import type { DocumentFormat, DocumentFormatId } from '@deepseek-ai/dsh-docparse'
import { parseCsv } from './parsers/csv.ts'
import { parseDocx } from './parsers/docx.ts'
import { parseHtml } from './parsers/html.ts'
import { parseJson } from './parsers/json.ts'
import { parseMarkdown } from './parsers/markdown.ts'
import { parseOdt } from './parsers/odt.ts'
import { parsePdf } from './parsers/pdf.ts'
import { parseRtf } from './parsers/rtf.ts'
import { parseText } from './parsers/text.ts'
import { parseXlsx } from './parsers/xlsx.ts'
import { parseXml } from './parsers/xml.ts'
import { zipEntryNames } from './zip-util.ts'

/** Shared zip magic: `PK\x03\x04`, the local file header signature of every zip-based format. */
const ZIP_MAGIC = new Uint8Array([0x50, 0x4b, 0x03, 0x04])

/** True when the file's zip central directory lists `entry`; a missing or unreadable file is false. */
async function zipContainsEntry(path: string, entry: string, signal?: AbortSignal): Promise<boolean> {
  try {
    return zipEntryNames(await readFile(path, { signal })).includes(entry)
  } catch {
    // Only readFile can reject here (zipEntryNames is pure); detection must be total, so a
    // missing, unreadable, or aborted path is simply "not this format".
    return false
  }
}

/**
 * Every local document format adapter, in registration order. Markdown, text,
 * and CSV are the whole-file or streamed plain-text formats; JSON, XML, HTML,
 * PDF, and RTF are content-sniffed by magic prefixes; DOCX, XLSX, and ODT
 * share the zip magic and are disambiguated by their central-directory entries.
 */
export const LOCAL_FORMATS: readonly DocumentFormat[] = [
  {
    id: 'markdown',
    extensions: ['md', 'markdown'],
    requiresWholeFile: true,
    parse: parseMarkdown,
  },
  {
    id: 'text',
    extensions: ['txt', 'text'],
    requiresWholeFile: false,
    parse: parseText,
  },
  {
    id: 'csv',
    extensions: ['csv'],
    requiresWholeFile: false,
    parse: parseCsv,
  },
  {
    id: 'json',
    extensions: ['json'],
    requiresWholeFile: true,
    magic: [new Uint8Array([0x7b]), new Uint8Array([0x5b])],
    parse: parseJson,
  },
  {
    id: 'xml',
    extensions: ['xml'],
    requiresWholeFile: true,
    magic: [new TextEncoder().encode('<?xml')],
    parse: parseXml,
  },
  {
    id: 'html',
    extensions: ['html', 'htm'],
    requiresWholeFile: true,
    magic: [new TextEncoder().encode('<!DO'), new TextEncoder().encode('<htm')],
    parse: parseHtml,
  },
  {
    id: 'pdf',
    extensions: ['pdf'],
    requiresWholeFile: true,
    magic: [new TextEncoder().encode('%PDF-')],
    parse: parsePdf,
  },
  {
    id: 'docx',
    extensions: ['docx'],
    requiresWholeFile: true,
    magic: [ZIP_MAGIC],
    detect: (path, signal) => zipContainsEntry(path, 'word/document.xml', signal),
    parse: parseDocx,
  },
  {
    id: 'xlsx',
    extensions: ['xlsx'],
    requiresWholeFile: true,
    magic: [ZIP_MAGIC],
    detect: (path, signal) => zipContainsEntry(path, 'xl/workbook.xml', signal),
    parse: parseXlsx,
  },
  {
    id: 'rtf',
    extensions: ['rtf'],
    requiresWholeFile: true,
    parse: parseRtf,
  },
  {
    id: 'odt',
    extensions: ['odt'],
    requiresWholeFile: true,
    magic: [ZIP_MAGIC],
    detect: (path, signal) => zipContainsEntry(path, 'mimetype', signal),
    parse: parseOdt,
  },
]

/** Ids of every LOCAL_FORMATS entry, in registration order. */
export const LOCAL_FORMAT_IDS: readonly DocumentFormatId[] = LOCAL_FORMATS.map(format => format.id)
