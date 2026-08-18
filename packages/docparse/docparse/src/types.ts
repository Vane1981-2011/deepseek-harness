/**
 * Vocabulary for the document parsing capability seam (`ctx.docparse`).
 * @module @deepseek-ai/dsh-docparse/types
 */

/** Registered document format ids, one per parser adapter. */
export const DOCUMENT_FORMAT_IDS = [
  'markdown', 'text', 'csv', 'json', 'xml', 'html', 'pdf', 'docx', 'xlsx', 'rtf', 'odt',
] as const
/** One of the eleven registered document formats. */
export type DocumentFormatId = (typeof DOCUMENT_FORMAT_IDS)[number]

/** One heading entry in the cheap whole-document outline. */
export interface OutlineItem {
  readonly level: number
  readonly text: string
}

/** One formatted text run inside a paragraph. */
export interface InlineSpan {
  readonly text: string
  readonly bold?: boolean
  readonly italic?: boolean
  readonly code?: boolean
  readonly link?: string
}

/** A document block. CLOSED discriminated union owned by this package. */
export type DocumentBlock =
  | { readonly kind: 'heading'; readonly level: number; readonly text: string }
  | { readonly kind: 'paragraph'; readonly inline: readonly InlineSpan[] }
  | { readonly kind: 'list'; readonly ordered: boolean; readonly items: readonly { readonly text: string; readonly depth: number }[] }
  | { readonly kind: 'code'; readonly language?: string; readonly text: string }
  | { readonly kind: 'quote'; readonly text: string }
  | { readonly kind: 'table'; readonly headers: readonly string[]; readonly rows: readonly string[][] }
  | { readonly kind: 'image'; readonly alt?: string; readonly src?: string }
  | { readonly kind: 'page-break'; readonly page: number }
  | { readonly kind: 'json'; readonly value: unknown }
  | { readonly kind: 'raw'; readonly text: string }

/** Non-fatal parse observation (e.g. a scanned page with no text). */
export interface DocumentWarning {
  readonly code: string
  readonly message: string
  readonly location?: string
}

/** Normalized parse outcome for one requested window. */
export interface ParsedDocument {
  readonly file: { readonly path: string; readonly format: DocumentFormatId; readonly detectedBy: 'extension' | 'magic' | 'explicit'; readonly sizeBytes: number }
  readonly metadata: Record<string, unknown>
  readonly outline: readonly OutlineItem[]
  readonly blocks: readonly DocumentBlock[]
  readonly chunk: { readonly offset: number; readonly nextOffset: number; readonly hasMore: boolean }
  /** Counts of the returned window. */
  readonly stats: { readonly charCount: number; readonly blockCount: number }
  readonly truncated: boolean
  readonly warnings: readonly DocumentWarning[]
}

/** One parse request. All bounds default to the service Config. */
export interface DocumentParseRequest {
  readonly path: string
  readonly format?: DocumentFormatId
  readonly blockOffset?: number
  readonly maxBlocks?: number
  readonly maxBlockChars?: number
}

/** One directory scan request. */
export interface DirectoryScanRequest {
  readonly directory: string
  readonly recursive?: boolean
  /** Extension suffixes ('md', '.docx') or globs ('*.md'); a '**' prefix recurses. Defaults to all registered extensions. */
  readonly patterns?: string[]
  readonly maxFiles?: number
}

/** One file's outcome in a directory scan. */
export interface ScannedFile {
  readonly path: string
  readonly format: DocumentFormatId
  readonly sizeBytes: number
  readonly status: 'ok' | 'error'
  /** ok: outline head or first-block preview. */
  readonly summary?: string
  /** error: DocumentParseError message. */
  readonly error?: string
}

/** Aggregated outcome of a directory scan. */
export interface DirectoryScanResult {
  readonly root: string
  readonly totals: { readonly files: number; readonly parsed: number; readonly failed: number; readonly totalBytes: number }
  readonly files: readonly ScannedFile[]
  readonly truncated: boolean
}

/** Events a format adapter streams; the service assembles the window. */
export type ParseEvent =
  | { readonly type: 'metadata'; readonly value: Record<string, unknown> }
  | { readonly type: 'outline'; readonly items: readonly OutlineItem[] }
  | { readonly type: 'block'; readonly block: DocumentBlock }
  | { readonly type: 'warning'; readonly warning: DocumentWarning }

/** Optional per-parse limits a service can forward to a format adapter. */
export interface DocumentParseOptions {
  readonly maxInflatedBytes?: number
}

/** One registered format adapter (the seam's provider unit). */
export interface DocumentFormat {
  readonly id: DocumentFormatId
  readonly extensions: readonly string[]
  /** Byte prefixes matched against the first 4096 bytes for magic detection. */
  readonly magic?: readonly Uint8Array[]
  /** Deeper content sniffing (e.g. zip central directory) for formats sharing magic prefixes. */
  detect?(path: string, signal?: AbortSignal): Promise<boolean>
  /** True when the parser needs the whole file in memory; the service gates these by maxFileBytes. */
  readonly requiresWholeFile: boolean
  /** Stream parse events; must honor signal and keep memory bounded. */
  parse(path: string, signal?: AbortSignal, options?: DocumentParseOptions): AsyncIterable<ParseEvent>
}

/** Validated service config. */
export interface DocumentParseConfig {
  readonly maxBlocks: number
  readonly maxBlockChars: number
  readonly maxFiles: number
  readonly maxFileBytes: number
  readonly maxInflatedBytes: number
}
