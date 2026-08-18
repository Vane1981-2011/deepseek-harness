# 文档解析

[English](docparse.md) | 中文

文档解析 seam——一个[能力 seam](../../.agents/notes/implemented/architecture/2026-08-17-docparse-capability-seam.md)，横跨三个包、由一个 `ctx.docparse` 服务承载：Service Definition（[dsh-docparse](../../packages/docparse/docparse)，`ctx.docparse`）、Service Provider（[dsh-docparse-local](../../packages/docparse/docparse-local)，十一个格式适配器）与 Consumer（[dsh-tool-docparse](../../packages/docparse/tool-docparse)，`parse_document`/`scan_documents` 工具）。文档解析是**一个可选能力**，不属于 agent loop 主干——因此它的词汇放在这里，而不是 [core.md](core.md)。更换格式适配器不会改变模型请求解析文件的方式。

来源：[`packages/docparse/docparse/src/types.ts`](../../packages/docparse/docparse/src/types.ts)

## 规范化文档

一次 `parse` 调用返回规范化文档上的一个窗口：文件标识与检测机制、适配器提供的 `metadata`、廉价的全文档 `outline`、符合窗口上限的 `blocks`、`chunk` 分页簿记、窗口 `stats`、`truncated` 标记与非致命 `warnings`。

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

当窗口提前停止（块数或字符预算用尽，或某个块被切分）时，`chunk.hasMore` 为 true；`chunk.nextOffset` 是第一个未被返回的块索引，可作为下一次调用的 `blockOffset`。`truncated` 表示某个块为满足字符预算被切分，而不仅是分页停止。当请求显式指定 `format` 时 `detectedBy` 为 `explicit`，否则为 `extension` 或 `magic`。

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

`DocumentBlock` 是封闭联合：消费方对 `kind` 做穷尽 `switch`，因此新增一种 kind 会让其编译失败直到处理完毕。`InlineSpan` 为 `{ text, bold?, italic?, code?, link? }`；`OutlineItem` 为 `{ level, text }`；`DocumentWarning` 为 `{ code, message, location? }`，其中 `code` 是开放字符串。

## ParseEvent

```ts type-equiv
/** Events a format adapter streams; the service assembles the window. */
type ParseEvent =
  | { readonly type: 'metadata'; readonly value: Record<string, unknown> }
  | { readonly type: 'outline'; readonly items: readonly OutlineItem[] }
  | { readonly type: 'block'; readonly block: DocumentBlock }
  | { readonly type: 'warning'; readonly warning: DocumentWarning }
```

适配器的 `parse` 以任意顺序产出这些事件；服务合并 `metadata` 对象、追加 `outline` 项与 `warnings`，并把 `block` 事件流经窗口组装。`metadata` 与 `outline` 无论 `blockOffset` 如何都会针对整个文档累积。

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

`DocumentFormatId` 是 `DOCUMENT_FORMAT_IDS` 中十一个 id 之一。`requiresWholeFile` 标记服务在流式解析前要按 `maxFileBytes` 门控的解析器。`DocumentParseOptions` 只携带转发的 `maxInflatedBytes` 上限。

## 请求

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

`recursive` 默认为 true。`patterns` 条目是裸扩展名（`md`、`.docx`）或最小 glob（`*.md`、`**/*.md`）；缺省时扫描只匹配扩展名被某个已注册格式认领的文件。

## 结果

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

扫描对每个匹配文件用一个块探测并摘要；检测失败或中途消失的文件计入 `totals.failed` 但不产生条目，而检测成功但解析失败的文件产生携带消息的 `status: 'error'` 条目。当匹配文件数超过 `maxFiles` 时 `truncated` 为 true。

## 错误

`DocumentParseError extends HarnessError`（[core.md](core.md) 错误分类体系），携带 `code: DocumentParseErrorCode`——一个**封闭**的 12 值联合，不同于 `WebError` 等 seam 的开放字符串 code：适配器若不修改 `dsh-docparse` 就无法抛出新 code。code 按抛出方划分。

| Code | 抛出方 | 含义 |
|---|---|---|
| `unrecognized-format` | 服务 | 扩展名、magic 与 `detect` 都无法确定格式。 |
| `ambiguous-format` | 服务 | 内容匹配多个已注册格式。 |
| `format-unavailable` | 服务 | 请求指定的格式 id 没有已注册适配器。 |
| `duplicate-format` | 服务 | `registerFormat` 收到已被占用的 id 或扩展名。 |
| `file-not-found` | 服务 | 路径不存在（`parse`）或目录不存在（`scan`）。 |
| `not-a-file` | 服务 | `parse` 收到的是目录路径。 |
| `not-a-directory` | 服务 | `scan` 收到的是文件路径。 |
| `file-too-large` | 服务 | 整读格式的输入超过 `maxFileBytes`。 |
| `inflated-too-large` | 适配器 | zip 归档声明的未压缩大小超过 `maxInflatedBytes`。 |
| `malformed-document` | 适配器 | 解析器无法解码内容。 |
| `parse-failed` | 适配器 | 未归类的通用适配器失败。 |
| `cancelled` | 服务 / 适配器 | 操作中途 `AbortSignal` 被中止。 |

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
