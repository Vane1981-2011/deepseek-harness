/**
 * Service Definition for the document parsing capability seam (`ctx.docparse`):
 * a format registry with extension and content detection, chunked window
 * assembly over a streaming adapter, and directory scanning.
 * @module @deepseek-ai/dsh-docparse/service
 */

import { Context, Service } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import { open, readdir, stat } from 'node:fs/promises'
import { extname, join, relative } from 'node:path'
import { blockChars, blockPreview, splitBlock } from './block-util.ts'
import { DocumentParseError } from './error.ts'
import type {
  DirectoryScanRequest, DirectoryScanResult, DocumentBlock, DocumentFormat, DocumentFormatId,
  DocumentParseConfig, DocumentParseRequest, DocumentWarning, OutlineItem, ParsedDocument, ScannedFile,
} from './types.ts'

const DEFAULT_MAX_BLOCKS = 50
const DEFAULT_MAX_BLOCK_CHARS = 20_000
const DEFAULT_MAX_FILES = 200
const DEFAULT_MAX_FILE_BYTES = 64 * 1024 * 1024
const DEFAULT_MAX_INFLATED_BYTES = 256 * 1024 * 1024
const MAGIC_HEADER_BYTES = 4096

declare module '@deepseek-ai/cordis' {
  interface Context { docparse: DocumentParseService }
}

/**
 * The document parsing service, registered as `ctx.docparse` (one instance per
 * context). Formats are contributed by plugins through `registerFormat`; the
 * service owns detection (extension, then magic/deep sniff) and assembles the
 * requested block window over the selected adapter's stream.
 */
export class DocumentParseService extends Service {
  /** Bounds applied when a request omits them; changeable from cordis.yml. */
  static Config: z<DocumentParseConfig> = z.object({
    maxBlocks: z.number().default(DEFAULT_MAX_BLOCKS),
    maxBlockChars: z.number().default(DEFAULT_MAX_BLOCK_CHARS),
    maxFiles: z.number().default(DEFAULT_MAX_FILES),
    maxFileBytes: z.number().default(DEFAULT_MAX_FILE_BYTES),
    maxInflatedBytes: z.number().default(DEFAULT_MAX_INFLATED_BYTES),
  })

  private readonly formatRegistry = new Map<DocumentFormatId, DocumentFormat>()
  private readonly extIndex = new Map<string, DocumentFormatId>()

  constructor(ctx: Context, private readonly config: DocumentParseConfig) {
    super(ctx, 'docparse')
    for (const [name, value] of Object.entries(config)) {
      if (!Number.isInteger(value) || value < 1) throw new Error(`docparse: ${name} must be a positive integer`)
    }
  }

  /**
   * Register a format adapter. Throws `DocumentParseError` `duplicate-format`
   * when the id or one of its extensions is already claimed. Returns a disposer;
   * disposed with the calling fiber.
   * @param format - the adapter; its `id` and `extensions` claim the registry slots.
   * @returns the disposer that unregisters the format.
   */
  registerFormat(format: DocumentFormat): () => void {
    if (this.formatRegistry.has(format.id)) {
      throw new DocumentParseError(`a docparse format with id "${format.id}" is already registered`, 'duplicate-format')
    }
    for (const ext of format.extensions) {
      const owner = this.extIndex.get(ext)
      if (owner !== undefined) {
        throw new DocumentParseError(`extension "${ext}" of format "${format.id}" is already claimed by "${owner}"`, 'duplicate-format')
      }
    }
    const formatRegistry = this.formatRegistry
    const extIndex = this.extIndex
    const dispose = this.ctx.effect(function* () {
      formatRegistry.set(format.id, format)
      for (const ext of format.extensions) extIndex.set(ext, format.id)
      yield () => {
        formatRegistry.delete(format.id)
        for (const ext of format.extensions) extIndex.delete(ext)
      }
    }, 'docparse.registerFormat()')
    // ctx.effect's disposer returns Promise<void>; the register API is
    // synchronous fire-and-forget — discard the (always-resolved) promise.
    return () => void dispose()
  }

  /**
   * Ids of every currently registered format.
   * @returns the registered format ids.
   */
  formats(): string[] { return [...this.formatRegistry.keys()] }

  /**
   * Detect the format of one path: registered extension first, then magic
   * prefixes and deep `detect` sniffing over the first 4096 bytes. Throws
   * `unrecognized-format` or `ambiguous-format` when content cannot be pinned.
   * @param path - the file path to detect.
   * @param signal - optional cancellation signal forwarded to `detect` hooks.
   * @returns the detected id and the mechanism that found it.
   */
  async detectFormat(path: string, signal?: AbortSignal): Promise<{ id: DocumentFormatId; detectedBy: 'extension' | 'magic' }> {
    const ext = extname(path).slice(1).toLowerCase()
    const byExt = ext === '' ? undefined : this.extIndex.get(ext)
    if (byExt !== undefined) return { id: byExt, detectedBy: 'extension' }
    const handle = await open(path, 'r')
    let header: Uint8Array
    try {
      const buffer = Buffer.alloc(MAGIC_HEADER_BYTES)
      const { bytesRead } = await handle.read(buffer, 0, MAGIC_HEADER_BYTES, 0)
      header = new Uint8Array(buffer.subarray(0, bytesRead))
    } finally {
      await handle.close()
    }
    const magicMatches = [...this.formatRegistry.values()].filter(f =>
      f.magic?.some(prefix => header.length >= prefix.length && prefix.every((b, i) => header[i] === b)))
    const candidates = magicMatches.length > 0 ? magicMatches : [...this.formatRegistry.values()].filter(f => f.detect !== undefined)
    const confirmed = (await Promise.all(candidates.map(async f =>
      ((await f.detect?.(path, signal)) ?? true) ? f.id : null)))
      .filter((id): id is DocumentFormatId => id !== null)
    const [single] = confirmed
    if (confirmed.length === 1 && single !== undefined) return { id: single, detectedBy: 'magic' }
    if (confirmed.length > 1) {
      throw new DocumentParseError(`content of "${path}" matches multiple formats (${confirmed.join(', ')})`, 'ambiguous-format')
    }
    throw new DocumentParseError(`cannot recognize the format of "${path}"`, 'unrecognized-format')
  }

  /**
   * Parse one window of a document. Stats the path first (a missing path
   * throws `file-not-found`, a directory `not-a-file`), resolves the format
   * (explicit id or detection; an unregistered id throws `format-unavailable`),
   * then streams the adapter's events and returns the blocks fitting `maxBlocks`
   * and `maxBlockChars`, with chunk offsets for paging.
   * @param request - path, optional format override, and window bounds.
   * @param signal - optional cancellation signal forwarded to the adapter.
   * @returns the assembled window with bookkeeping.
   */
  async parse(request: DocumentParseRequest, signal?: AbortSignal): Promise<ParsedDocument> {
    const { path } = request
    const fileStat = await stat(path).catch(() => { throw new DocumentParseError(`file not found: ${path}`, 'file-not-found') })
    if (fileStat.isDirectory()) {
      throw new DocumentParseError(`path is a directory, not a file: ${path}`, 'not-a-file')
    }
    const detected = request.format !== undefined
      ? { id: request.format, detectedBy: 'explicit' as const }
      : await this.detectFormat(path, signal)
    const format = this.formatRegistry.get(detected.id)
    if (format === undefined) {
      throw new DocumentParseError(`no adapter is registered for format "${detected.id}"`, 'format-unavailable')
    }
    if (format.requiresWholeFile && fileStat.size > this.config.maxFileBytes) {
      throw new DocumentParseError(`file ${path} is ${fileStat.size} bytes, above maxFileBytes ${this.config.maxFileBytes}`, 'file-too-large')
    }
    const blockOffset = request.blockOffset ?? 0
    const maxBlocks = request.maxBlocks ?? this.config.maxBlocks
    const maxBlockChars = request.maxBlockChars ?? this.config.maxBlockChars
    const metadata: Record<string, unknown> = {}
    const outline: OutlineItem[] = []
    const warnings: DocumentWarning[] = []
    const blocks: DocumentBlock[] = []
    let charBudget = maxBlockChars
    let truncated = false
    let skipped = 0
    let returned = 0
    let stopped = false
    for await (const event of format.parse(path, signal, { maxInflatedBytes: this.config.maxInflatedBytes })) {
      if (signal?.aborted) throw new DocumentParseError('parse cancelled', 'cancelled')
      if (event.type === 'metadata') Object.assign(metadata, event.value)
      else if (event.type === 'outline') outline.push(...event.items)
      else if (event.type === 'warning') warnings.push(event.warning)
      else {
        if (skipped < blockOffset) { skipped++; continue }
        const size = blockChars(event.block)
        if (size <= charBudget && returned < maxBlocks) {
          blocks.push(event.block)
          charBudget -= size
          returned++
          if (charBudget === 0 || returned === maxBlocks) { stopped = true; break }
          continue
        }
        const split = size > charBudget ? splitBlock(event.block, charBudget) : null
        if (split !== null) {
          if (blockChars(split.head) > 0) {
            blocks.push(split.head)
            returned++
          }
          truncated = true
        } else if (blocks.length === 0) {
          blocks.push(event.block)
          returned++
          truncated = true
        }
        stopped = true
        break
      }
    }
    return {
      file: { path, format: detected.id, detectedBy: detected.detectedBy, sizeBytes: fileStat.size },
      metadata, outline, blocks,
      chunk: { offset: blockOffset, nextOffset: blockOffset + returned, hasMore: stopped },
      stats: { charCount: blocks.reduce((n, b) => n + blockChars(b), 0), blockCount: blocks.length },
      truncated,
      warnings,
    }
  }

  /**
   * Scan a directory, attempt files matching `patterns` (or every registered
   * extension when `patterns` is omitted) up to `maxFiles`, and summarize each.
   * A file whose format cannot be detected, or that vanishes mid-scan, counts
   * toward `failed` without an entry; a detected file that fails to parse
   * yields a `status: 'error'` entry with its message.
   * @param request - directory, optional `patterns` filter, and `maxFiles` cap.
   * @param signal - optional cancellation signal.
   * @returns per-file summaries, aggregate totals, and the cap flag.
   */
  async scan(request: DirectoryScanRequest, signal?: AbortSignal): Promise<DirectoryScanResult> {
    const { directory, recursive = true, patterns } = request
    const maxFiles = request.maxFiles ?? this.config.maxFiles
    const rootStat = await stat(directory).catch(() => { throw new DocumentParseError(`directory not found: ${directory}`, 'file-not-found') })
    if (!rootStat.isDirectory()) throw new DocumentParseError(`path is not a directory: ${directory}`, 'not-a-directory')
    const matcher = patterns !== undefined
      ? compilePatterns(patterns)
      : (rel: string) => this.extIndex.has(extname(rel).slice(1).toLowerCase())
    const entries = (await readdir(directory, { recursive, withFileTypes: true }))
      .filter(entry => entry.isFile())
      .map(entry => join(entry.parentPath, entry.name))
      .filter(path => matcher(relative(directory, path)))
      .sort()
    const capped = entries.slice(0, maxFiles + 1)
    const files: ScannedFile[] = []
    let parsed = 0
    let failed = 0
    let totalBytes = 0
    for (const path of capped.slice(0, maxFiles)) {
      if (signal?.aborted) throw new DocumentParseError('scan cancelled', 'cancelled')
      const detected = await this.detectFormat(path, signal).catch(() => null)
      const fileStat = await stat(path).catch(() => null)
      if (detected === null || fileStat === null) { failed++; continue }
      try {
        const probe = await this.parse(
          { path, format: detected.id, blockOffset: 0, maxBlocks: 1, maxBlockChars: this.config.maxBlockChars },
          signal,
        )
        const summary = probe.outline[0]?.text ?? (probe.blocks[0] !== undefined ? blockPreview(probe.blocks[0]) : undefined)
        files.push({
          path, format: detected.id, sizeBytes: fileStat.size, status: 'ok',
          ...(summary === undefined ? {} : { summary }),
        })
        parsed++
        totalBytes += fileStat.size
      } catch (error) {
        files.push({
          path, format: detected.id, sizeBytes: fileStat.size, status: 'error',
          error: error instanceof Error ? error.message : String(error),
        })
        failed++
      }
    }
    return {
      root: directory,
      totals: { files: capped.slice(0, maxFiles).length, parsed, failed, totalBytes },
      files, truncated: capped.length > maxFiles,
    }
  }
}

/** Compile pattern entries: bare extensions ('md', '.docx') or globs ('*.md' with an optional '**' prefix). */
function compilePatterns(patterns: readonly string[]): (rel: string) => boolean {
  const exts = patterns.filter(p => /^\.?[a-z0-9]+$/i.test(p)).map(p => p.replace(/^\./, '').toLowerCase())
  const globs = patterns.filter(p => !/^\.?[a-z0-9]+$/i.test(p)).map(globToRegExp)
  return rel => exts.includes(extname(rel).slice(1).toLowerCase()) || globs.some(re => re.test(rel))
}

/** Minimal glob: * = within-segment chars, ** = across segments, literal otherwise. */
function globToRegExp(glob: string): RegExp {
  const source = glob
    .replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replace(/\*\*/g, '\u0000')
    .replace(/\*/g, '[^/]*')
    .replace(/\u0000/g, '.*')
  return new RegExp(`^${source}$`)
}

export default DocumentParseService
