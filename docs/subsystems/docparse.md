# Document Parsing

English | [中文](docparse.zh.md)

The document parsing seam — a [capability seam](../../.agents/notes/implemented/architecture/2026-08-17-docparse-capability-seam.md) spanning one `ctx.docparse` service across three packages: Service Definition ([dsh-docparse](../../packages/docparse/docparse), `ctx.docparse`), Service Providers ([dsh-docparse-local](../../packages/docparse/docparse-local), the eleven format adapters), and Consumer ([dsh-tool-docparse](../../packages/docparse/tool-docparse), the `parse_document`/`scan_documents` tools). Document parsing is **one optional capability**, not part of the agent-loop spine — so its vocabulary lives here, not in [core.md](core.md). A format-adapter swap does not change how the model asks for a file to be parsed.

Source: [`packages/docparse/docparse/src/types.ts`](../../packages/docparse/docparse/src/types.ts)

## The normalized document

One `parse` call returns a window over a normalized document: the file identity and detection mechanism, adapter-supplied `metadata`, the cheap whole-document `outline`, the assembled `blocks` fitting the window bounds, `chunk` paging bookkeeping, window `stats`, a `truncated` flag, and non-fatal `warnings`.

```ts type-equiv
/** Normalized parse outcome for one requested window. */
interface ParsedDocument {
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
```

`chunk.hasMore` is true when the window stopped early (block or character budget reached, or a block was split); `chunk.nextOffset` is the first block index not returned, usable as the next call's `blockOffset`. `truncated` is true when a block was split to fit the character budget, not merely when paging stopped. `detectedBy` is `explicit` when the request named a `format`, otherwise `extension` or `magic`.

## DocumentBlock

```ts type-equiv
/** A document block. CLOSED discriminated union owned by this package. */
type DocumentBlock =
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
```

`DocumentBlock` is a closed union: consumers `switch` on `kind` to exhaustiveness, so adding a kind breaks their compilation until handled. An `InlineSpan` is `{ text, bold?, italic?, code?, link? }`; an `OutlineItem` is `{ level, text }`; a `DocumentWarning` is `{ code, message, location? }` with an open string `code`.

## ParseEvent

```ts type-equiv
/** Events a format adapter streams; the service assembles the window. */
type ParseEvent =
  | { readonly type: 'metadata'; readonly value: Record<string, unknown> }
  | { readonly type: 'outline'; readonly items: readonly OutlineItem[] }
  | { readonly type: 'block'; readonly block: DocumentBlock }
  | { readonly type: 'warning'; readonly warning: DocumentWarning }
```

An adapter's `parse` yields these events in any order; the service merges `metadata` objects, appends `outline` items and `warnings`, and streams `block` events through the window assembly. `metadata` and `outline` accumulate for the whole document regardless of `blockOffset`.

## DocumentFormat

```ts type-equiv
/** One registered format adapter (the seam's provider unit). */
interface DocumentFormat {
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
```

`DocumentFormatId` is one of the eleven ids in `DOCUMENT_FORMAT_IDS`. `requiresWholeFile` marks parsers the service gates by `maxFileBytes` before streaming. `DocumentParseOptions` carries only the forwarded `maxInflatedBytes` ceiling.

## Requests

```ts type-equiv
/** One parse request. All bounds default to the service Config. */
interface DocumentParseRequest {
  readonly path: string
  readonly format?: DocumentFormatId
  readonly blockOffset?: number
  readonly maxBlocks?: number
  readonly maxBlockChars?: number
}
```

```ts type-equiv
/** One directory scan request. */
interface DirectoryScanRequest {
  readonly directory: string
  readonly recursive?: boolean
  /** Extension suffixes ('md', '.docx') or globs ('*.md'); a '**' prefix recurses. Defaults to all registered extensions. */
  readonly patterns?: string[]
  readonly maxFiles?: number
}
```

`recursive` defaults to true. `patterns` entries are bare extensions (`md`, `.docx`) or minimal globs (`*.md`, `**/*.md`); when omitted, the scan matches only files whose extension a registered format claims.

## Results

```ts type-equiv
/** One file's outcome in a directory scan. */
interface ScannedFile {
  readonly path: string
  readonly format: DocumentFormatId
  readonly sizeBytes: number
  readonly status: 'ok' | 'error'
  /** ok: outline head or first-block preview. */
  readonly summary?: string
  /** error: DocumentParseError message. */
  readonly error?: string
}
```

```ts type-equiv
/** Aggregated outcome of a directory scan. */
interface DirectoryScanResult {
  readonly root: string
  readonly totals: { readonly files: number; readonly parsed: number; readonly failed: number; readonly totalBytes: number }
  readonly files: readonly ScannedFile[]
  readonly truncated: boolean
}
```

A scan probes each matched file with one block and summarizes it; a file that fails detection or vanishes mid-scan counts toward `totals.failed` without an entry, while a detected file that fails to parse yields a `status: 'error'` entry carrying the message. `truncated` is true when more files matched than `maxFiles`.

## Errors

`DocumentParseError extends HarnessError` ([core.md](core.md) error taxonomy) with a `code: DocumentParseErrorCode` — a **closed** 12-value union, unlike the open string codes of `WebError` and other seams: an adapter cannot raise a new code without editing `dsh-docparse`. The codes split by raiser.

| Code | Raised by | Meaning |
|---|---|---|
| `unrecognized-format` | service | extension, magic, and `detect` cannot pin the format. |
| `ambiguous-format` | service | content matches more than one registered format. |
| `format-unavailable` | service | the request named a format id with no registered adapter. |
| `duplicate-format` | service | `registerFormat` received an id or extension already claimed. |
| `file-not-found` | service | the path does not exist (`parse`) or the directory does not (`scan`). |
| `not-a-file` | service | `parse` received a directory path. |
| `not-a-directory` | service | `scan` received a file path. |
| `file-too-large` | service | a whole-file format's input exceeds `maxFileBytes`. |
| `inflated-too-large` | adapter | a zip archive's declared uncompressed size exceeds `maxInflatedBytes`. |
| `malformed-document` | adapter | the parser could not decode the content. |
| `parse-failed` | adapter | a generic adapter failure not otherwise classified. |
| `cancelled` | service / adapter | the `AbortSignal` aborted mid-operation. |

<!-- BEGIN GENERATED cordis-surface (gen-cordis-catalog.ts) — do not edit between markers -->

<a id="cordis-surface"></a>

## Cordis API

Generated from source by `scripts/gen-cordis-catalog.ts` (verified fresh by `pnpm run verify-cordis-catalog` in doc-sync; regenerate with `pnpm run gen-cordis-catalog`) — this section is byte-identical in both language sides of the page. Signature blocks use a `ts cordis-catalog` fence and keep the original source JSDoc; dispatch modes are defined in the [primer](../cordis-primer.md#dispatch-modes), and the framework-inherited `ctx` API lives in [cordis-api/inherited.md](../cordis-api/inherited.md).

<a id="ctxdocparse--documentparseservice"></a>

### `ctx.docparse` — `DocumentParseService`

The document parsing service, registered as `ctx.docparse` (one instance per context). Formats are contributed by plugins through `registerFormat`; the service owns detection (extension, then magic/deep sniff) and assembles the requested block window over the selected adapter's stream.

```ts cordis-catalog
/**
 * Register a format adapter. Throws `DocumentParseError` `duplicate-format`
 * when the id or one of its extensions is already claimed. Returns a disposer;
 * disposed with the calling fiber.
 * @param format - the adapter; its `id` and `extensions` claim the registry slots.
 * @returns the disposer that unregisters the format.
 */
registerFormat(format: DocumentFormat): () => void

/**
 * Ids of every currently registered format.
 * @returns the registered format ids.
 */
formats(): string[]

/**
 * Detect the format of one path: registered extension first, then magic
 * prefixes and deep `detect` sniffing over the first 4096 bytes. Throws
 * `unrecognized-format` or `ambiguous-format` when content cannot be pinned.
 * @param path - the file path to detect.
 * @param signal - optional cancellation signal forwarded to `detect` hooks.
 * @returns the detected id and the mechanism that found it.
 */
async detectFormat(path: string, signal?: AbortSignal): Promise<{ id: DocumentFormatId; detectedBy: 'extension' | 'magic' }>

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
async parse(request: DocumentParseRequest, signal?: AbortSignal): Promise<ParsedDocument>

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
async scan(request: DirectoryScanRequest, signal?: AbortSignal): Promise<DirectoryScanResult>
```

Source: [`packages/docparse/docparse/src/service.ts:36`](../../packages/docparse/docparse/src/service.ts)
<!-- END GENERATED cordis-surface -->
