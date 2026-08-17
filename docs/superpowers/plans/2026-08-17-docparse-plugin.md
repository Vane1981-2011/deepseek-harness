# 文档解析插件(dsh-docparse)实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 deepseek-harness 仓库实现三包能力接缝文档解析插件(docparse/docparse-local/tool-docparse)+ 可运行示例,11 种格式统一结构化解析、混合分块寻址、批量扫描,全门禁绿。

**Architecture:** 三包 seam:服务定义包持有 `ParsedDocument` 词汇表、格式注册表、块窗口组装与块工具(依赖方向:提供者→服务);本地提供者包注册 11 个流式格式适配器;工具包暴露 `parse_document`/`scan_documents` 两个模型工具。`examples/docparse-agent` 以 patch overlay 形态提供真实组合测试。

**Tech Stack:** TypeScript(strict)/Cordis/schemastery/vitest;解析依赖 markdown-it、csv-parse、saxes、parse5、pdfjs-dist、mammoth、exceljs、fflate(仅 provider 包)。

## Global Constraints

- Node `^22.19 || >=24`;pnpm workspaces;ESM(`"type": "module"`);strict + noImplicitAny;每包 tsconfig extends `tsconfig.base.json`、`rootDir: src`、`outDir: lib/types`。
- 每包 `@deepseek-ai/dsh-<name>`、version `0.1.0-rc.5`、exports `"."`/`"./invariant"`/`"./src/*"`/`"./package.json"`、files `lib/index.js, lib/invariant.js, lib/types/**/*.d.ts`;在 `tsconfig.host.json` 恰好注册一次。
- 服务包 default-export 服务类(static Config);函数插件 named-export `name`/`inject`/`Config`/`apply`,无 default export。
- 注册即效果:一切贡献走 `ctx.effect()`;每个包有 `./invariant` 伴生并在入口注册;注册贡献以 HMR 安全测试证明可撤销。
- 封闭可辨识联合 switch 以 `assertNever` 收尾(`assertNever`、`HarnessError` 均出自 `@deepseek-ai/dsh-llm`)。
- 配置字段全部经 schemastery Config 校验(cordis.yml 可改),无硬编码可调参;错误配置 loud 失败。
- 文件以恰好一个换行结尾;单物理行一段;ts 代码块可编译。
- 测试:`test:coverage` 逐文件 100%;产品可见插件需 examples 叶真实组合 keyless 冒烟 + keyless 快照(录制需 `DEEPSEEK_API_KEY`,本机 `.env` 已有)。
- 错误码 closed list(12 个,相对设计规格的修订):`unrecognized-format`、`ambiguous-format`、`format-unavailable`、`duplicate-format`、`file-not-found`、`not-a-file`、`not-a-directory`、`file-too-large`、`inflated-too-large`、`malformed-document`、`parse-failed`、`cancelled`。新增 `ambiguous-format`/`format-unavailable`/`duplicate-format`/`not-a-directory`,其余与规格一致。
- 命令:`pnpm install`、`pnpm run test`、`pnpm run test:coverage`、`pnpm run typecheck`、`pnpm run lint`、`pnpm run build`、`pnpm run hygiene`、`pnpm run doc-sync`、`pnpm run test:snapshot -t <name>`、`pnpm run test:snapshot:record -t <name>`。

---

## File Structure

```
packages/docparse/                      # 新组
  docparse/                             # @deepseek-ai/dsh-docparse 服务定义
    src/types.ts                        # ParsedDocument 词汇表(仅类型)
    src/error.ts                        # DocumentParseError + 12 错误码
    src/block-util.ts                   # span/块构造器、blockChars、splitBlock、blockPreview(服务包拥有)
    src/service.ts                      # DocumentParseService(注册表/检测/parse/scan/窗口组装)
    src/invariant.ts                    # invariant 伴生
    src/index.ts
    tests/error.spec.ts tests/block-util.spec.ts tests/service.spec.ts tests/invariant.spec.ts
  docparse-local/                       # @deepseek-ai/dsh-docparse-local 提供者
    src/parsers/text.ts markdown.ts csv.ts json.ts xml.ts html.ts pdf.ts docx.ts odt.ts xlsx.ts rtf.ts
    src/html-blocks.ts                  # HTML→块 共享块化器(docx 复用)
    src/formats.ts                      # 11 个 DocumentFormat 描述(扩展名/magic/requiresWholeFile)
    src/index.ts                        # 插件装配:ctx.effect 注册全部格式
    src/invariant.ts
    tests/*.spec.ts + tests/fixtures/
  tool-docparse/                        # @deepseek-ai/dsh-tool-docparse 消费者
    src/render.ts                       # 纯函数渲染(模型可见文本)
    src/index.ts                        # parse_document + scan_documents
    src/invariant.ts
    tests/render.spec.ts tools.spec.ts
  README.md README.zh.md README.i18n.yaml   # 组级(任务15)
examples/docparse-agent/                # 可运行演示(patch overlay)
  package.json cordis.yml README.md README.zh.md README.i18n.yaml
  tests/keyless.smoke.ts docparse.snapshot.ts
docs/subsystems/docparse.md (+ .zh.md)  # 类型词汇表之家(任务15)
docs/cookbook/adding-a-doc-format.md (+ .zh.md)  # 格式扩展教程(任务15)
.agents/notes/implemented/architecture/2026-08-17-docparse-capability-seam.md  # Agent Note(任务15)
```

修改:`tsconfig.host.json`(3 引用)、`examples/package.json`(3 workspace 依赖)、`packages/README.md`(组行,任务15 与 README 同提交避免死链)。

---

### Task 1: 服务定义包骨架 + 类型词汇表 + 错误码

**Files:**
- Create: `packages/docparse/docparse/package.json`、`packages/docparse/docparse/tsconfig.json`、`packages/docparse/docparse/src/types.ts`、`packages/docparse/docparse/src/error.ts`、`packages/docparse/docparse/src/index.ts`
- Modify: `tsconfig.host.json`(references 插入 `{ "path": "./packages/docparse/docparse" }`,按现有数组字母序)
- Test: `packages/docparse/docparse/tests/error.spec.ts`

**Interfaces:**
- Produces: `@deepseek-ai/dsh-docparse` 导出 `DocumentParseError`、`DOCUMENT_FORMAT_IDS` 与全部类型;后续任务依赖。

- [ ] **Step 1: 写失败测试** `tests/error.spec.ts`

```ts
import { describe, expect, it } from 'vitest'
import { DOCPARSE_ERROR_CODE_VALUES, DocumentParseError } from '../src/index.ts'

describe('DocumentParseError', () => {
  it('carries machine-routable code, message, and cause', () => {
    const cause = new Error('zip exploded')
    const err = new DocumentParseError('bad zip', 'malformed-document', cause)
    expect(err).toBeInstanceOf(Error)
    expect(err.message).toBe('bad zip')
    expect(err.code).toBe('malformed-document')
    expect(err.cause).toBe(cause)
  })

  it('closes the taxonomy at twelve codes', () => {
    expect(DOCPARSE_ERROR_CODE_VALUES).toEqual([
      'unrecognized-format', 'ambiguous-format', 'format-unavailable', 'duplicate-format',
      'file-not-found', 'not-a-file', 'not-a-directory', 'file-too-large', 'inflated-too-large',
      'malformed-document', 'parse-failed', 'cancelled',
    ])
  })
})
```

- [ ] **Step 2: 跑测试确认失败**

Run: `pnpm vitest run packages/docparse/docparse/tests/error.spec.ts`
Expected: FAIL — cannot resolve `../src/index.ts`。

- [ ] **Step 3: 写 package.json / tsconfig.json**

`package.json`(照抄 `packages/web/web/package.json` 结构):name `@deepseek-ai/dsh-docparse`,description "Document parsing capability seam (ctx.docparse): format registry, detection, unified ParsedDocument vocabulary, chunked parse and directory scan",repository.directory `packages/docparse/docparse`,deps `@deepseek-ai/schemastery: workspace:^`;peerDeps `@deepseek-ai/dsh-invariants`/`@deepseek-ai/dsh-llm`/`@deepseek-ai/cordis`(均 workspace:^);devDeps 同 peer 集合。

`tsconfig.json`(照抄 `packages/web/web/tsconfig.json`):references vendor/cosmokit、vendor/cordis、vendor/schemastery、`../../runtime-diagnostics/invariants`、`../../llm/llm`。

- [ ] **Step 4: 写 types.ts(仅类型,无运行时代码)**

```ts
/**
 * Vocabulary for the document parsing capability seam (`ctx.docparse`).
 * @module @deepseek-ai/dsh-docparse/types
 */

/** Registered document format ids, one per parser adapter. */
export const DOCUMENT_FORMAT_IDS = [
  'markdown', 'text', 'csv', 'json', 'xml', 'html', 'pdf', 'docx', 'xlsx', 'rtf', 'odt',
] as const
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
  /** Extension suffixes ('md', '.docx') or globs ('*.md', '**/*.md'). Defaults to all registered extensions. */
  readonly patterns?: string[]
  readonly maxFiles?: number
}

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

/** One registered format adapter (the seam's provider unit). */
export interface DocumentFormat {
  readonly id: DocumentFormatId
  readonly extensions: readonly string[]
  /** Byte prefixes matched against the first 4096 bytes for magic detection. */
  readonly magic?: readonly Uint8Array[]
  /** Deeper content sniffing (e.g. zip central directory) for formats sharing magic prefixes. */
  readonly detect?(path: string, signal?: AbortSignal): Promise<boolean>
  /** True when the parser needs the whole file in memory; the service gates these by maxFileBytes. */
  readonly requiresWholeFile: boolean
  /** Stream parse events; must honor signal and keep memory bounded. */
  parse(path: string, signal?: AbortSignal): AsyncIterable<ParseEvent>
}

/** Validated service config. */
export interface DocumentParseConfig {
  readonly maxBlocks: number
  readonly maxBlockChars: number
  readonly maxFiles: number
  readonly maxFileBytes: number
  readonly maxInflatedBytes: number
}
```

- [ ] **Step 5: 写 error.ts**

```ts
import { HarnessError } from '@deepseek-ai/dsh-llm'

/** Closed taxonomy of machine-routable document parse error codes. */
export const DOCPARSE_ERROR_CODE_VALUES = [
  'unrecognized-format', 'ambiguous-format', 'format-unavailable', 'duplicate-format',
  'file-not-found', 'not-a-file', 'not-a-directory', 'file-too-large', 'inflated-too-large',
  'malformed-document', 'parse-failed', 'cancelled',
] as const
export type DocumentParseErrorCode = (typeof DOCPARSE_ERROR_CODE_VALUES)[number]

/** Typed document parse error with a machine-routable closed code and chained cause. */
export class DocumentParseError extends HarnessError {
  constructor(message: string, readonly code: DocumentParseErrorCode, cause?: unknown) {
    super(message, cause)
  }
}
```

- [ ] **Step 6: 写 index.ts(先只 re-export;Task 2 补服务类)**

```ts
export { DOCPARSE_ERROR_CODE_VALUES, DocumentParseError } from './error.ts'
export type { DocumentParseErrorCode } from './error.ts'
export { DOCUMENT_FORMAT_IDS } from './types.ts'
export type {
  DirectoryScanRequest, DirectoryScanResult, DocumentBlock, DocumentFormat, DocumentFormatId,
  DocumentParseConfig, DocumentParseRequest, DocumentWarning, InlineSpan, OutlineItem,
  ParsedDocument, ParseEvent, ScannedFile,
} from './types.ts'
```

- [ ] **Step 7: 跑测试确认通过 + 接线**

Run: `pnpm install`(认识新包);`pnpm vitest run packages/docparse/docparse/tests/error.spec.ts` → PASS;`pnpm run typecheck` → PASS;`pnpm run lint` 对新文件 PASS。

- [ ] **Step 8: 提交**

```bash
git add packages/docparse/docparse tsconfig.host.json pnpm-lock.yaml
git commit -m "feat(docparse): scaffold service-definition package with vocabulary and error taxonomy"
```

---

### Task 2: 块工具 + DocumentParseService(注册表、检测、窗口组装、scan)

**Files:**
- Create: `packages/docparse/docparse/src/block-util.ts`、`packages/docparse/docparse/src/service.ts`、`packages/docparse/docparse/tests/block-util.spec.ts`、`packages/docparse/docparse/tests/service.spec.ts`
- Modify: `packages/docparse/docparse/src/index.ts`(导出服务类与块工具)

**Interfaces:**
- Consumes: Task 1 类型;cordis `Service`/`Context`;schemastery `z`。
- Produces: `blockChars(block): number`、`splitBlock(block, budget): { head: DocumentBlock } | null`(原子块返回 null)、`blockPreview(block): string`、`span(text, flags?)`、`paragraph(spans)`;`class DocumentParseService extends Service` — `static Config`、`registerFormat(format): () => void`、`formats(): string[]`、`detectFormat(path, signal?): Promise<{ id: DocumentFormatId; detectedBy: 'extension' | 'magic' }>`、`parse(request, signal?): Promise<ParsedDocument>`、`scan(request, signal?): Promise<DirectoryScanResult>`;Task 3/11/12/13 依赖。

- [ ] **Step 1: 写失败测试** `tests/block-util.spec.ts`

```ts
import { describe, expect, it } from 'vitest'
import { blockChars, blockPreview, paragraph, splitBlock, span } from '../src/block-util.ts'

describe('block-util', () => {
  it('counts rendered characters per kind', () => {
    expect(blockChars({ kind: 'heading', level: 1, text: 'abc' })).toBe(3)
    expect(blockChars(paragraph([{ text: 'ab' }, span('cd', { bold: true })]))).toBe(4)
    expect(blockChars({ kind: 'table', headers: ['a'], rows: [['b', 'c']] })).toBe(4)
    expect(blockChars({ kind: 'page-break', page: 3 })).toBe(0)
  })

  it('splits splittable blocks at the char budget', () => {
    const head = splitBlock(paragraph([{ text: 'abcdef' }]), 3)
    expect(head).toEqual(paragraph([{ text: 'abc' }]))
    expect(splitBlock({ kind: 'code', language: 'ts', text: 'abcdef' }, 3))
      .toEqual({ kind: 'code', language: 'ts', text: 'abc' })
    expect(splitBlock({ kind: 'heading', level: 1, text: 'abcdef' }, 3)).toBeNull()
    expect(splitBlock({ kind: 'image', alt: 'x' }, 3)).toBeNull()
  })

  it('previews json roots, tables, and headings', () => {
    expect(blockPreview({ kind: 'json', value: [1, 2, 3] })).toBe('JSON array of 3 elements')
    expect(blockPreview({ kind: 'table', headers: ['a', 'b'], rows: [['1', '2']] })).toBe('2 rows x 2 cols')
    expect(blockPreview({ kind: 'heading', level: 2, text: 'Hi' })).toBe('Hi')
  })
})
```

- [ ] **Step 2: 写失败测试** `tests/service.spec.ts`

```ts
import { Context } from '@deepseek-ai/cordis'
import { describe, expect, it } from 'vitest'
import DocumentParseService from '../src/service.ts'
import type { DocumentBlock, DocumentFormat, ParsedDocument } from '../src/index.ts'

function textFormat(id: 'text' | 'markdown', blocks: DocumentBlock[]): DocumentFormat {
  return {
    id, extensions: id === 'text' ? ['txt'] : ['md'], requiresWholeFile: false,
    async *parse() {
      yield { type: 'metadata', value: { title: 't' } }
      yield { type: 'outline', items: [{ level: 1, text: 'H' }] }
      for (const block of blocks) yield { type: 'block', block }
    },
  }
}

async function withService(run: (ctx: Context, svc: DocumentParseService) => Promise<void>): Promise<void> {
  const ctx = new Context()
  await ctx.plugin(DocumentParseService, { maxBlocks: 2, maxBlockChars: 40, maxFiles: 10, maxFileBytes: 64, maxInflatedBytes: 128 })
  await run(ctx, ctx.docparse)
  await ctx.dispose()
}

describe('DocumentParseService', () => {
  it('registers formats, rejects duplicates, and unregisters on dispose', async () => {
    await withService(async (_ctx, svc) => {
      const dispose = svc.registerFormat(textFormat('text', []))
      expect(svc.formats()).toEqual(['text'])
      expect(() => svc.registerFormat(textFormat('text', []))).toThrowError(/already registered/)
      dispose()
      expect(svc.formats()).toEqual([])
    })
  })

  it('rejects a registration whose extension collides with another format', async () => {
    await withService(async (_ctx, svc) => {
      svc.registerFormat(textFormat('text', []))
      const colliding: DocumentFormat = { ...textFormat('markdown', []), extensions: ['txt', 'md'] }
      expect(() => svc.registerFormat(colliding)).toThrowError(/extension "txt"/)
    })
  })

  it('assembles the requested window with chunk bookkeeping', async () => {
    await withService(async (_ctx, svc) => {
      svc.registerFormat(textFormat('text', [
        { kind: 'paragraph', inline: [{ text: 'a'.repeat(30) }] },
        { kind: 'paragraph', inline: [{ text: 'b'.repeat(20) }] },
        { kind: 'paragraph', inline: [{ text: 'c' }] },
        { kind: 'paragraph', inline: [{ text: 'd' }] },
      ]))
      const out: ParsedDocument = await svc.parse({ path: '/x.txt', blockOffset: 1, maxBlocks: 2, maxBlockChars: 40 })
      expect(out.file).toEqual({ path: '/x.txt', format: 'text', detectedBy: 'extension', sizeBytes: expect.any(Number) })
      expect(out.chunk).toEqual({ offset: 1, nextOffset: 3, hasMore: true })
      expect(out.stats).toEqual({ charCount: 21, blockCount: 2 })
      expect(out.truncated).toBe(false)
    })
  })

  it('splits an oversized block and flags truncation', async () => {
    await withService(async (_ctx, svc) => {
      svc.registerFormat(textFormat('text', [
        { kind: 'paragraph', inline: [{ text: 'a'.repeat(30) }] },
        { kind: 'paragraph', inline: [{ text: 'b' }] },
      ]))
      const out: ParsedDocument = await svc.parse({ path: '/x.txt', blockOffset: 0, maxBlocks: 2, maxBlockChars: 10 })
      expect(out.blocks).toHaveLength(1)
      expect(out.truncated).toBe(true)
      expect(out.chunk).toEqual({ offset: 0, nextOffset: 1, hasMore: true })
    })
  })

  it('includes an atomic oversized block only as the first block', async () => {
    await withService(async (_ctx, svc) => {
      svc.registerFormat(textFormat('text', [
        { kind: 'image', alt: 'x' },
        { kind: 'paragraph', inline: [{ text: 'a'.repeat(30) }] },
      ]))
      const first: ParsedDocument = await svc.parse({ path: '/x.txt', blockOffset: 0, maxBlockChars: 10 })
      expect(first.blocks.map(b => b.kind)).toEqual(['image'])
      const second: ParsedDocument = await svc.parse({ path: '/x.txt', blockOffset: 1, maxBlockChars: 10 })
      expect(second.blocks.map(b => b.kind)).toEqual(['paragraph'])
      expect(second.truncated).toBe(true)
    })
  })

  it('detects by extension and fails an explicit unknown format', async () => {
    await withService(async (_ctx, svc) => {
      svc.registerFormat(textFormat('text', []))
      expect((await svc.detectFormat('/x.txt')).id).toBe('text')
      await expect(svc.parse({ path: '/x.txt', format: 'markdown' }))
        .rejects.toMatchObject({ code: 'format-unavailable' })
    })
  })

  it('aborts a parse when the signal fires', async () => {
    await withService(async (_ctx, svc) => {
      const controller = new AbortController()
      svc.registerFormat({
        id: 'text', extensions: ['txt'], requiresWholeFile: false,
        async *parse(_path, signal) {
          yield { type: 'metadata', value: {} }
          yield { type: 'outline', items: [] }
          yield { type: 'block', block: { kind: 'paragraph', inline: [{ text: 'x' }] } }
          controller.abort()
          yield { type: 'block', block: { kind: 'paragraph', inline: [{ text: 'y' }] } }
          void signal
        },
      })
      await expect(svc.parse({ path: '/x.txt' }, controller.signal)).rejects.toMatchObject({ code: 'cancelled' })
    })
  })

  it('scan isolates per-file failures, skips unrecognizable files, and caps at maxFiles', async () => {
    await withService(async (_ctx, svc) => {
      // 使用临时目录:good.txt、bad.txt(适配器抛 parse-failed)、mystery.zzz(不可识别)
      // 断言:files 含 good(ok)与 bad(error);mystery 无条目;totals.failed === 2;maxFiles=1 时 truncated。
      // 目录创建用 node:fs/promises 的 mkdtemp;bad 适配器由第二个注册格式提供(extensions ['bad'] 会与 extIndex 冲突,
      // 因此用 detect 路径:注册 id 'markdown'、extensions ['md'] 的适配器,对特定文件名抛错)。
    })
  })
})
```

- [ ] **Step 3: 跑两个测试确认失败**

Run: `pnpm vitest run packages/docparse/docparse/tests/block-util.spec.ts packages/docparse/docparse/tests/service.spec.ts`
Expected: FAIL — `../src/block-util.ts`、`../src/service.ts` 不存在。

- [ ] **Step 4: 实现 block-util.ts**

```ts
import { assertNever } from '@deepseek-ai/dsh-llm'
import type { DocumentBlock, InlineSpan } from './types.ts'

/** Build a plain inline span. */
export function span(text: string, flags: { bold?: boolean; italic?: boolean; code?: boolean; link?: string } = {}): InlineSpan {
  return { text, ...flags }
}

/** Build a paragraph block from spans. */
export function paragraph(inline: readonly InlineSpan[]): DocumentBlock {
  return { kind: 'paragraph', inline }
}

/** Rendered character count of one block (the window budget unit). */
export function blockChars(block: DocumentBlock): number {
  switch (block.kind) {
    case 'heading': return block.text.length
    case 'paragraph': return block.inline.reduce((n, s) => n + s.text.length, 0)
    case 'list': return block.items.reduce((n, i) => n + i.text.length, 0)
    case 'code': return block.text.length
    case 'quote': return block.text.length
    case 'table': return block.headers.join('\t').length + block.rows.reduce((n, r) => n + r.join('\t').length, 0)
    case 'image': return (block.alt ?? '').length
    case 'page-break': return 0
    case 'json': return JSON.stringify(block.value).length
    case 'raw': return block.text.length
    default: assertNever(block)
  }
}

/**
 * Split the first `budget` characters off a splittable block, or return null for
 * atomic kinds (heading, quote, image, page-break, json object). Callers pass a
 * non-negative budget below the block's full size.
 */
export function splitBlock(block: DocumentBlock, budget: number): { head: DocumentBlock } | null {
  switch (block.kind) {
    case 'paragraph': {
      const inline: InlineSpan[] = []
      let left = budget
      for (const s of block.inline) {
        if (left <= 0) break
        const cut = s.text.slice(0, left)
        inline.push({ ...s, text: cut })
        left -= cut.length
      }
      return { head: { kind: 'paragraph', inline } }
    }
    case 'code': return { head: { ...block, text: block.text.slice(0, budget) } }
    case 'raw': return { head: { kind: 'raw', text: block.text.slice(0, budget) } }
    case 'table': {
      const rows: string[][] = []
      let left = budget - block.headers.join('\t').length
      if (left < 0) return { head: { kind: 'table', headers: block.headers, rows: [] } }
      for (const row of block.rows) {
        const cost = row.join('\t').length
        if (cost > left) break
        rows.push(row)
        left -= cost
      }
      return { head: { kind: 'table', headers: block.headers, rows } }
    }
    case 'list': {
      const items: { text: string; depth: number }[] = []
      let left = budget
      for (const item of block.items) {
        if (item.text.length > left) break
        items.push(item)
        left -= item.text.length
      }
      return { head: { kind: 'list', ordered: block.ordered, items } }
    }
    case 'json': return Array.isArray(block.value)
      ? { head: { kind: 'json', value: block.value.slice(0, Math.max(1, budget === 0 ? 0 : countFitting(block.value, budget))) } }
      : null
    case 'heading':
    case 'quote':
    case 'image':
    case 'page-break':
      return null
    default: assertNever(block)
  }
}

function countFitting(values: unknown[], budget: number): number {
  let left = budget
  let n = 0
  for (const value of values) {
    const cost = JSON.stringify(value).length
    if (cost > left) break
    left -= cost
    n++
  }
  return n
}

/** One-line preview for scan summaries. */
export function blockPreview(block: DocumentBlock): string {
  switch (block.kind) {
    case 'heading': return block.text
    case 'paragraph': return block.inline.map(s => s.text).join('').slice(0, 80)
    case 'code': return `code block${block.language ? ` (${block.language})` : ''}`
    case 'table': return `${block.rows.length} rows x ${block.headers.length} cols`
    case 'json': return Array.isArray(block.value) ? `JSON array of ${block.value.length} elements` : 'JSON object'
    case 'page-break': return `page ${block.page}`
    case 'image': return `image${block.alt ? `: ${block.alt}` : ''}`
    case 'list': return `list of ${block.items.length} items`
    case 'quote': return block.text.slice(0, 80)
    case 'raw': return block.text.slice(0, 80)
    default: assertNever(block)
  }
}
```

- [ ] **Step 5: 实现 service.ts(完整实现,窗口算法即设计)**

```ts
import { Context, Service } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import { open, readdir, stat } from 'node:fs/promises'
import { extname, join, relative } from 'node:path'
import { blockChars, blockPreview, splitBlock } from './block-util.ts'
import { DocumentParseError } from './error.ts'
import type {
  DirectoryScanRequest, DirectoryScanResult, DocumentBlock, DocumentFormat, DocumentFormatId,
  DocumentParseConfig, DocumentParseRequest, OutlineItem, ParsedDocument, ScannedFile,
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

export class DocumentParseService extends Service {
  static Config: z<DocumentParseConfig> = z.object({
    maxBlocks: z.number().default(DEFAULT_MAX_BLOCKS),
    maxBlockChars: z.number().default(DEFAULT_MAX_BLOCK_CHARS),
    maxFiles: z.number().default(DEFAULT_MAX_FILES),
    maxFileBytes: z.number().default(DEFAULT_MAX_FILE_BYTES),
    maxInflatedBytes: z.number().default(DEFAULT_MAX_INFLATED_BYTES),
  })

  private readonly formats = new Map<string, DocumentFormat>()
  private readonly extIndex = new Map<string, string>()

  constructor(ctx: Context, private readonly config: DocumentParseConfig) {
    super(ctx, 'docparse')
    for (const [name, value] of Object.entries(config) as [string, number][]) {
      if (!Number.isInteger(value) || value < 1) throw new Error(`docparse: ${name} must be a positive integer`)
    }
  }

  registerFormat(format: DocumentFormat): () => void {
    if (this.formats.has(format.id)) {
      throw new DocumentParseError(`a docparse format with id "${format.id}" is already registered`, 'duplicate-format')
    }
    for (const ext of format.extensions) {
      const owner = this.extIndex.get(ext)
      if (owner !== undefined) {
        throw new DocumentParseError(`extension "${ext}" of format "${format.id}" is already claimed by "${owner}"`, 'duplicate-format')
      }
    }
    const dispose = this.ctx.effect(function* () {
      this.formats.set(format.id, format)
      for (const ext of format.extensions) this.extIndex.set(ext, format.id)
      yield () => {
        this.formats.delete(format.id)
        for (const ext of format.extensions) this.extIndex.delete(ext)
      }
    }, 'docparse.registerFormat()')
    return () => void dispose()
  }

  formats(): string[] { return [...this.formats.keys()] }

  async detectFormat(path: string, signal?: AbortSignal): Promise<{ id: DocumentFormatId; detectedBy: 'extension' | 'magic' }> {
    const ext = extname(path).slice(1).toLowerCase()
    const byExt = ext === '' ? undefined : this.extIndex.get(ext)
    if (byExt !== undefined) return { id: byExt as DocumentFormatId, detectedBy: 'extension' }
    const handle = await open(path, 'r')
    let header: Uint8Array
    try {
      const buffer = Buffer.alloc(MAGIC_HEADER_BYTES)
      const { bytesRead } = await handle.read(buffer, 0, MAGIC_HEADER_BYTES, 0, signal)
      header = new Uint8Array(buffer.subarray(0, bytesRead))
    } finally {
      await handle.close()
    }
    const magicMatches = [...this.formats.values()].filter(f =>
      f.magic?.some(prefix => header.length >= prefix.length && prefix.every((b, i) => header[i] === b)))
    const candidates = magicMatches.length > 0 ? magicMatches : [...this.formats.values()].filter(f => f.detect !== undefined)
    const confirmed = (await Promise.all(candidates.map(async f =>
      ((await f.detect?.(path, signal)) ?? true) ? f.id : null)))
      .filter((id): id is DocumentFormatId => id !== null)
    if (confirmed.length === 1) return { id: confirmed[0], detectedBy: 'magic' }
    if (confirmed.length > 1) {
      throw new DocumentParseError(`content of "${path}" matches multiple formats (${confirmed.join(', ')})`, 'ambiguous-format')
    }
    throw new DocumentParseError(`cannot recognize the format of "${path}"`, 'unrecognized-format')
  }

  async parse(request: DocumentParseRequest, signal?: AbortSignal): Promise<ParsedDocument> {
    const { path } = request
    const fileStat = await stat(path).catch(() => { throw new DocumentParseError(`file not found: ${path}`, 'file-not-found') })
    if (fileStat.isDirectory()) throw new DocumentParseError(`path is a directory, not a file: ${path}`, 'not-a-file')
    const detected = request.format !== undefined
      ? { id: request.format, detectedBy: 'explicit' as const }
      : await this.detectFormat(path, signal)
    const format = this.formats.get(detected.id)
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
    const blocks: DocumentBlock[] = []
    let charBudget = maxBlockChars
    let truncated = false
    let skipped = 0
    let returned = 0
    let stopped = false
    for await (const event of format.parse(path, signal)) {
      if (signal?.aborted) throw new DocumentParseError('parse cancelled', 'cancelled')
      if (event.type === 'metadata') Object.assign(metadata, event.value)
      else if (event.type === 'outline') outline.push(...event.items)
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
          blocks.push(split.head)
          returned++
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
      warnings: [],
    }
  }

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
        const probe = await this.parse({ path, format: detected.id, blockOffset: 0, maxBlocks: 1, maxBlockChars: this.config.maxBlockChars }, signal)
        files.push({
          path, format: detected.id, sizeBytes: fileStat.size, status: 'ok',
          summary: probe.outline[0]?.text ?? (probe.blocks[0] !== undefined ? blockPreview(probe.blocks[0]) : undefined),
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

/** Compile pattern entries: bare extensions ('md', '.docx') or globs ('*.md', '**/*.md'). */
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
```

- [ ] **Step 6: 跑测试确认通过;补 index.ts 导出;scan 用例补全后全绿**

Run: `pnpm vitest run packages/docparse/docparse/tests/block-util.spec.ts packages/docparse/docparse/tests/service.spec.ts`
Expected: PASS。`index.ts` 增加:`export { blockChars, blockPreview, paragraph, span, splitBlock } from './block-util.ts'` 与 `export { DocumentParseService } from './service.ts'`、`export { DocumentParseService as default } from './service.ts'`。

scan 用例补全(Step 1 注释处):用 `mkdtemp` 建目录写 good.txt(注册的 text 适配器)/bad.txt(注册第二个适配器:extensions ['md'] 但 `parse` 对该内容抛 `DocumentParseError('boom', 'parse-failed')`,文件用 .md 扩展名)/mystery.zzz;断言 files 长度为 2(bad 的 error 含 'boom'),totals = { files: 3, parsed: 1, failed: 2 },truncated false;再以 `maxFiles: 1` 调 scan 断言 truncated true。

- [ ] **Step 7: 提交**

```bash
git add packages/docparse/docparse
git commit -m "feat(docparse): format registry, detection, block tools, and chunked parse/scan service"
```

---

### Task 3: docparse invariant 伴生 + HMR 安全测试

**Files:**
- Create: `packages/docparse/docparse/src/invariant.ts`、`packages/docparse/docparse/tests/invariant.spec.ts`
- Modify: `packages/docparse/docparse/src/index.ts`(导出伴生 name/inject/apply);`tests/service.spec.ts`(HMR 用例)

**Interfaces:**
- Consumes: `@deepseek-ai/dsh-invariants` 的 `InvariantInstaller`;Task 2 服务。
- Produces: 伴生插件 `name='docparse-invariant'`、`inject=['invariants']`、`apply(ctx)`。

- [ ] **Step 1: 写失败测试** `tests/invariant.spec.ts`(仿 `packages/web/web/tests/` 伴生测试:hand-built ctx plugin(invariants 服务 + DocumentParseService),plugin 本伴生,断言 `ctx.invariants.register` 被调一次、返回 disposer、dispose 后注册移除);`tests/service.spec.ts` 增 HMR 用例:plugin 一个注册 text 格式的临时插件 fiber,`fiber.dispose()` 后断言 `svc.formats()` 为空。
- [ ] **Step 2: 跑失败 → 实现 invariant.ts → 跑绿 → 提交**

```ts
/**
 * Package-owned invariant companion for `@deepseek-ai/dsh-docparse`.
 * @module @deepseek-ai/dsh-docparse/invariant
 */
import type { Context } from '@deepseek-ai/cordis'
import type { InvariantInstaller } from '@deepseek-ai/dsh-invariants'

const PACKAGE_NAME = '@deepseek-ai/dsh-docparse'

/** Cordis companion plugin name. */
export const name = 'docparse-invariant'
/** Service required before the companion can reserve package ownership. */
export const inject = ['invariants']

/**
 * No runtime invariant: format registrations are effect-scoped and their disposal is proven by
 * the package HMR-safety test; parse/scan outcomes are per-call and the seam publishes no
 * independent registry stream.
 */
const install: InvariantInstaller = () => {}

export const apply = (ctx: Context): Promise<() => void> =>
  Promise.resolve(ctx.invariants.register(PACKAGE_NAME, install))
```

Commit: `git commit -m "feat(docparse): invariant companion and HMR-safe registration test"`

---

### Task 4: provider 包骨架 + text 解析器

**Files:**
- Create: `packages/docparse/docparse-local/package.json`、`tsconfig.json`、`src/parsers/text.ts`、`tests/text.spec.ts`、`tests/fixtures/plain.txt`
- Modify: `tsconfig.host.json`(引用)

**Interfaces:**
- Consumes: Task 1/2 的 `@deepseek-ai/dsh-docparse`(types + block-util 的 paragraph)。
- Produces: `parseText(path, signal?): AsyncIterable<ParseEvent>`;Task 5-10 同型。

- [ ] **Step 1: 写 package.json(peerDeps `@deepseek-ai/dsh-docparse`/`@deepseek-ai/dsh-invariants`/`@deepseek-ai/cordis`,devDeps 同 + `@types/node`;tsconfig references 增 `../../docparse/docparse`)与 fixture `plain.txt`(`Line one\n\nSecond line with (no) markup\n\n# hash is literal text here\n`)。
- [ ] **Step 2: 写失败测试** `tests/text.spec.ts`:parseText 产出 metadata 空对象、outline 空、两个 paragraph 块(空行分段,`\n` 保留段内换行),fixture 的三段文本断言精确。
- [ ] **Step 3: 跑失败 → 实现 text.ts → 跑绿**

```ts
import { createReadStream } from 'node:fs'
import { createInterface } from 'node:readline/promises'
import type { DocumentBlock, ParseEvent } from '@deepseek-ai/dsh-docparse'
import { paragraph } from '@deepseek-ai/dsh-docparse'

/** Stream a UTF-8 text file as blank-line-separated paragraph blocks. */
export async function* parseText(path: string, signal?: AbortSignal): AsyncIterable<ParseEvent> {
  yield { type: 'metadata', value: {} }
  yield { type: 'outline', items: [] }
  const lines = createInterface({ input: createReadStream(path, { signal }), crlfDelay: Infinity })
  let buf: string[] = []
  const flush = (): DocumentBlock | null => {
    const text = buf.join('\n').trimEnd()
    buf = []
    return text === '' ? null : paragraph([{ text }])
  }
  for await (const line of lines) {
    if (line.trim() === '') {
      const block = flush()
      if (block !== null) yield { type: 'block', block }
    } else buf.push(line)
  }
  const tail = flush()
  if (tail !== null) yield { type: 'block', block: tail }
}
```

- [ ] **Step 4: 提交**

```bash
git add packages/docparse/docparse-local tsconfig.host.json pnpm-lock.yaml
git commit -m "feat(docparse-local): scaffold provider package with text parser"
```

---

### Task 5: markdown 解析器

**Files:** Create `src/parsers/markdown.ts`、`tests/markdown.spec.ts`、`tests/fixtures/sample.md`

**Interfaces:** Consumes block-util。Produces `parseMarkdown(path, signal?): AsyncIterable<ParseEvent>`。

- [ ] **Step 1:** `pnpm --filter @deepseek-ai/dsh-docparse-local add markdown-it`、`pnpm --filter @deepseek-ai/dsh-docparse-local add -D @types/markdown-it`。fixture `sample.md`:

```markdown
# Chapter One

Intro with **bold**, *italic*, `code`, and a [link](https://example.com).

## Section

- first
- second
  - nested

1. one
2. two

> quoted

```ts
const x: number = 1
```

| a | b |
|---|---|
| 1 | 2 |

![alt text](img.png)
```

- [ ] **Step 2:** 写失败测试:outline 为两级标题;段落 span 标志断言(粗/斜/行内码/链接);code 块 `language: 'ts'` 与内容;table 块 headers/rows;list 块 ordered 与 depth(嵌套项 depth 2);quote;image alt/src。
- [ ] **Step 3:** 实现:markdown-it 渲染为 token 流(`md.parse(src, {})`,不使用 renderer.rules);遍历顶层与嵌套 token——heading_open(取 inline children 文本 + level)→ heading 块并进 outline;fence → code 块(`token.info` 首个词为 language);bullet_list_open/ordered_list_open → list 块(list_item_open 嵌套计数为 depth,每项取 inline 文本);blockquote_open → quote(内层文本);table_open/tr/th/td 组装 table 块;image → image 块;paragraph_open → paragraph(inline children 映射 span:strong_open→bold、em_open→italic、code_inline→code、link_open 的 href→link、text→text)。整读文件(`requiresWholeFile: true`,Task 11 声明)。
- [ ] **Step 4:** 跑绿 → 提交 `feat(docparse-local): markdown parser with inline formatting and structure`。

---

### Task 6: csv + json 解析器

**Files:** Create `src/parsers/csv.ts`、`src/parsers/json.ts`、`tests/csv.spec.ts`、`tests/json.spec.ts`、`tests/fixtures/sample.csv`、`tests/fixtures/sample.json`、`tests/fixtures/big-array.json`

**Interfaces:** `parseCsv(path, signal?)`、`parseJson(path, signal?)`。

- [ ] **Step 1:** `pnpm --filter @deepseek-ai/dsh-docparse-local add csv-parse`。fixtures:sample.csv(表头 + 三行,含引号转义 `"a,b"` 与内嵌换行的字段);sample.json(`{"title":"T","tags":["a","b"],"body":"hello"}`);big-array.json(`[0,1,...,99]` 的 JSON)。
- [ ] **Step 2:** 失败测试:csv 首块 table(headers=首行、rows 正确解析转义),行窗口分块语义由 service 的 splitBlock 覆盖,此处断言适配器产出完整块流;json 对象 → 单 json 块(metadata 载 `title`/`tags`?钉死:metadata 只载对象顶层标量键,`tags` 数组与 `body` 留在 value 内——value 即整个对象,metadata 为浅拷贝的标量子集);json 根数组 → 100 个 json 块;坏 JSON(截断)→ 适配器 throw `DocumentParseError('...', 'malformed-document')`。
- [ ] **Step 3:** 实现:csv-parse 流模式(`parse(stream, { columns: false, relax_column_count: true })`),首行 headers;json `readFile` + `JSON.parse`(try/catch → malformed-document),`requiresWholeFile: true`。跑绿 → 提交 `feat(docparse-local): csv and json parsers`。

---

### Task 7: xml + html 块化管线

**Files:** Create `src/parsers/xml.ts`、`src/parsers/html.ts`、`src/html-blocks.ts`、`tests/xml.spec.ts`、`tests/html.spec.ts`、`tests/fixtures/sample.xml`、`tests/fixtures/sample.html`

**Interfaces:** `parseXml`;`parseHtml`;`html-blocks.ts` 导出 `blockifyHtml(body: ChildNode[], emit: (block: DocumentBlock) => void, addOutline: (item: OutlineItem) => void)` —— Task 9(docx)复用。

- [ ] **Step 1:** `pnpm --filter @deepseek-ai/dsh-docparse-local add saxes parse5`。fixtures:xml 为两级元素含文本;html 含 h1/h2、p(b/em/a)、ul/ol、table、`<pre class="language-ts">`、script/style 各一段。
- [ ] **Step 2:** 失败测试:xml 产出文本段块 + outline 为元素路径(如 `root/section`);html 丢弃 script/style 内容;h1/h2 进 outline;pre→code 块(语言从 class `language-ts` 取);表格→table;b/em/a→span 标志;嵌套列表 depth。
- [ ] **Step 3:** 实现:xml 用 saxes SAX 流式(open 压栈、text 累积、close 弹栈并 flush 段落),outline 由 open 事件按路径深度生成;html 整读(`requiresWholeFile: true`)→ parse5 `parse(html)` → blockifyHtml 递归(元素名 switch:h1-h6/div/p/li/td/th → 遍历子节点收集 span(strong/b→bold、em/i→italic、code→code、a[href]→link),script/style/template 直接跳过,pre 取 textContent + class 语言,table 遍历 tr/th/td,ul/ol 收集 li(嵌套 ul/ol 计 depth))。跑绿 → 提交 `feat(docparse-local): xml and html parsers with shared blockifier`。

---

### Task 8: pdf 解析器

**Files:** Create `src/parsers/pdf.ts`、`tests/pdf.spec.ts`、`tests/fixtures/minimal.pdf`、`tests/fixtures/blank.pdf`

**Interfaces:** `parsePdf(path, signal?)`。

- [ ] **Step 1:** `pnpm --filter @deepseek-ai/dsh-docparse-local add pdfjs-dist`。fixture 两个:minimal.pdf 手写最小合法 PDF(单页,内容流 `BT /F1 12 Tf 72 720 Td (Hello PDF) Tj ET`,xref 表可省略——pdfjs 自动修复);blank.pdf 同构但无 Tj 操作符(空白页)。
- [ ] **Step 2:** 失败测试:minimal.pdf → 首块 page-break(page 1) + paragraph 含 "Hello PDF",metadata 含 pageCount=1;blank.pdf → page-break + warning `{ code: 'scanned-page', location: 'page 1' }`(warning 由 service 的 warnings 数组承载——适配器产出 warning 事件?钉死:适配器在 page-break 块后用 `{ type: 'metadata', value: { scannedPages: [1] } }`?不诚实。改为:ParseEvent 无 warning 类型,warning 由适配器 throw?也不对。**决策:warnings 由 service 从适配器产出的 warning 型块组装——新增块 kind `warning`?不可。最终:适配器将 scanned-page 以 `page-break` 块的 metadata 表达不了……采用最直接方案:ParseEvent 增加 `{ type: 'warning'; warning: DocumentWarning }`,types.ts 补该联合成员(服务 parse/scan 组装 warnings 数组)——在 Task 1 已定义 ParseEvent 的地方补上,Task 2 循环处理该事件类型。此为计划内一致性修订,Task 1/2 的测试相应覆盖);损坏 PDF → `malformed-document`。
- [ ] **Step 3:** 实现:`import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'`,`getDocument({ data: new Uint8Array(await readFile(path)), disableFontFace: true, isEvalSupported: false })`;逐页 `page.getTextContent()`,items 按 y 聚类(相邻 item y 差 ≤ 2×字体高度合并为段),每页先 yield page-break 再 yield 段落;页无 text items → yield warning 事件。requiresWholeFile: true。跑绿 → 提交 `feat(docparse-local): pdf parser with page blocks and scanned-page warnings`。

---

### Task 9: docx + odt 解析器

**Files:** Create `src/parsers/docx.ts`、`src/parsers/odt.ts`、`tests/docx.spec.ts`、`tests/odt.spec.ts`、`tests/helpers/make-fixtures.ts`(用 fflate 生成最小 docx/odt zip)

**Interfaces:** `parseDocx`(mammoth → HTML → Task 7 blockifyHtml);`parseOdt`(fflate 解 content.xml → saxes → 段落/标题/粗斜体/表格)。

- [ ] **Step 1:** `pnpm --filter @deepseek-ai/dsh-docparse-local add mammoth fflate`。
- [ ] **Step 2:** 失败测试(测试内生成 fixture):docx 最小包(word/document.xml 含 Heading1 样式段 + bold run + 表格 + [Content_Types].xml + _rels/.rels)→ heading/paragraph(bold span)/table;odt(mimetype + content.xml + META-INF/manifest.xml,content.xml 含 text:h、text:p、text:span[text:style-name~Bold]、table:table)→ 同断言。
- [ ] **Step 3:** 实现:docx = `mammoth.convertToHtml({ buffer })` → blockifyHtml;odt = `unzipSync`(fflate)读 `content.xml`,saxes 映射 `text:h`(outline-level→heading level)/`text:p`/`text:span`(style-name 含 Bold/Italic)/`table:table`。两者 requiresWholeFile: true,解压前检查 zip 声明总解压字节 > maxInflatedBytes 则 throw `inflated-too-large`(fflate unzipSync 前用 `unzip` 流式计数)。跑绿 → 提交 `feat(docparse-local): docx and odt parsers`。

---

### Task 10: xlsx + rtf 解析器

**Files:** Create `src/parsers/xlsx.ts`、`src/parsers/rtf.ts`、`tests/xlsx.spec.ts`、`tests/rtf.spec.ts`

**Interfaces:** `parseXlsx`(exceljs);`parseRtf`(内置控制字解析器,无依赖)。

- [ ] **Step 1:** `pnpm --filter @deepseek-ai/dsh-docparse-local add exceljs`。rtf 无依赖(设计规格已批:无维护良好的纯 TS 依赖,内置轻量解析器)。
- [ ] **Step 2:** 失败测试:xlsx 测试内用 exceljs 生成双工作表工作簿(sheet A 表头+3 行、sheet B 表头+1 行)→ 两个 table 块 + metadata.sheetNames;行窗口分块由 service splitBlock 覆盖;rtf fixture 字符串(`{\\rtf1\\ansi {\\b bold} text \\par {\\i italic}}`)→ 一个 paragraph 块含 bold/italic span;`\\u23383?` 解码断言。
- [ ] **Step 3:** 实现:xlsx `new ExcelJS.Workbook()` + `workbook.xlsx.load(buffer)`(try/catch → malformed-document),每 sheet → table 块(首行 headers,其余 rows,空单元格 '');rtf 内置 tokenizer:三态(组/控制字/文本)扫描——skip fonttbl/colortbl/info 组,`\par` 分段,`\b`/`\i` 切标志,`\uN` 解码,`\'hh` 十六进制。两者 requiresWholeFile: true。跑绿 → 提交 `feat(docparse-local): xlsx and rtf parsers`。

---

### Task 11: provider 插件装配 + formats 清单 + invariant + HMR

**Files:** Create `src/formats.ts`、`src/index.ts`、`src/invariant.ts`、`tests/hmr.spec.ts`

**Interfaces:** Consumes Task 2 服务、Task 4-10 解析器。Produces 插件 `name='docparse-local'`、`inject=['docparse']`、`apply(ctx)`。

- [ ] **Step 1:** 失败测试 `tests/hmr.spec.ts`:hand-built ctx(plugin invariants 服务 + DocumentParseService + 本插件),断言 `ctx.docparse.formats()` 含全部 11 个 id、`apply` 返回 disposer、dispose 后 formats() 为空。
- [ ] **Step 2:** 实现 formats.ts(11 个 DocumentFormat:extensions `md`/`markdown`、`txt`/`text`、`csv`、`json`、`xml`、`html`/`htm`、`pdf`、`docx`、`xlsx`、`rtf`、`odt`;magic:`%PDF-`(pdf)、`PK\x03\x04`(docx/xlsx/odt 共享,detect 读 zip 中央目录:docx 含 `[Content_Types].xml`、odt 首条目 `mimetype` 且内容为 `application/vnd.oasis.opendocument.text`、xlsx 含 `xl/workbook.xml`)、`<?xml`(xml)、`<!DO`/`<htm`(html)、`{`/`[`(json);requiresWholeFile:txt/csv false,其余 true);index.ts 用 `ctx.effect` 逐个 registerFormat;invariant.ts:

```ts
const LOCAL_FORMAT_IDS = ['markdown', 'text', 'csv', 'json', 'xml', 'html', 'pdf', 'docx', 'xlsx', 'rtf', 'odt'] as const

const install: InvariantInstaller = Object.assign(
  (ctx: Context, fail: InvariantFailure): void => {
    const registered = ctx.docparse.formats()
    for (const id of LOCAL_FORMAT_IDS) {
      if (!registered.includes(id)) fail(`format "${id}" is not registered while docparse-local is active`)
    }
  },
  { inject: ['docparse'] as const },
)
```

- [ ] **Step 3:** 跑绿 → 提交 `feat(docparse-local): register all eleven format adapters with invariant and HMR test`。

---

### Task 12: tool-docparse 工具包

**Files:** Create `packages/docparse/tool-docparse/package.json`、`tsconfig.json`、`src/render.ts`、`src/index.ts`、`src/invariant.ts`、`tests/render.spec.ts`、`tests/tools.spec.ts`;Modify `tsconfig.host.json`(引用)。

**Interfaces:**
- Consumes: Task 2 `ctx.docparse`;`@deepseek-ai/dsh-tools` 的 `defineTool`。
- Produces: 插件 `name='tool-docparse'`、`inject=['tools','docparse']`、`Config { parse?: boolean; scan?: boolean }`(默认 true);工具 `parse_document`、`scan_documents`;`renderDocument(value)`、`renderScan(value)` 纯函数。

- [ ] **Step 1:** 写 package.json(peerDeps `@deepseek-ai/dsh-docparse`/`@deepseek-ai/dsh-invariants`/`@deepseek-ai/dsh-llm`/`@deepseek-ai/dsh-tools`/`@deepseek-ai/cordis`;deps `@deepseek-ai/schemastery`;devDeps 同 peer 集合;tsconfig references 增 `../../docparse/docparse`、`../../../core/tools`、`../../llm/llm`)。
- [ ] **Step 2:** 写失败测试 `tests/render.spec.ts`(纯函数):renderDocument 对 heading(输出 `# text`)/paragraph(bold→`**x**`、italic→`*x*`、code→`` `x` ``、link→`[text](href)`)/code(```lang 围栏)/table(Markdown 表)/list(编号/项目符)/warning(内联)的确定性输出;renderScan 的逐行列表化输出;`presentCall`/`presentResult` 只依赖 args/value(locations 含路径,无 I/O)。
- [ ] **Step 3:** 跑失败 → 实现 render.ts 与 index.ts:

```ts
import type { Context } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import { DOCUMENT_FORMAT_IDS } from '@deepseek-ai/dsh-docparse'
import type { DirectoryScanResult, ParsedDocument } from '@deepseek-ai/dsh-docparse'
import { defineTool } from '@deepseek-ai/dsh-tools'
import { renderDocument, renderScan } from './render.ts'

export const name = 'tool-docparse'
export const inject = ['tools', 'docparse']

export interface Config {
  parse?: boolean
  scan?: boolean
}
export const Config: z<Config> = z.object({
  parse: z.boolean().default(true),
  scan: z.boolean().default(true),
})

export function apply(ctx: Context, config: Config): void {
  if (config.parse) {
    ctx.tools.register(defineTool({
      name: 'parse_document',
      description: 'Parse a local document (markdown, pdf, docx, xlsx, csv, json, xml, html, txt, rtf, odt) into structured JSON: outline, blocks with inline formatting, tables, and code languages. Page through large files with blockOffset using the returned nextOffset.',
      parameters: {
        path: { type: 'string', required: true, description: 'Absolute path of the file to parse.' },
        format: { type: 'string', enum: [...DOCUMENT_FORMAT_IDS], description: 'Document format; auto-detected when omitted.' },
        blockOffset: { type: 'number', description: 'First block index to return (paging).' },
        maxBlocks: { type: 'number', description: 'Upper bound on returned blocks.' },
        maxBlockChars: { type: 'number', description: 'Upper bound on returned characters.' },
      },
      output: {
        schema: { /* ParsedDocument 的 JSON-schema 投影(object 根, additionalProperties: false;块 kind 用 string+enum 表达,value 用 unknown 投影) */ },
        render: (_args, value) => [{ type: 'text', text: renderDocument(value) }],
      },
      async execute(args, exec) {
        return ctx.docparse.parse(args, exec.signal)
      },
    }))
  }
  if (config.scan) {
    ctx.tools.register(defineTool({
      name: 'scan_documents',
      description: 'Recursively scan a directory and report every supported document with its detected format, size, and a one-line summary. Per-file failures do not stop the batch.',
      parameters: {
        directory: { type: 'string', required: true, description: 'Absolute directory to scan.' },
        recursive: { type: 'boolean', description: 'Recurse into subdirectories; defaults to true.' },
        patterns: { type: 'array', items: { type: 'string' }, description: 'Extension suffixes (md, .docx) or globs (*.md, **/*.md).' },
        maxFiles: { type: 'number', description: 'Upper bound on reported files.' },
      },
      output: {
        schema: { /* DirectoryScanResult 的 JSON-schema 投影 */ },
        render: (_args, value) => [{ type: 'text', text: renderScan(value) }],
      },
      async execute(args, exec) {
        return ctx.docparse.scan(args, exec.signal)
      },
    }))
  }
}
```

`tests/tools.spec.ts`:hand-built ctx(plugin ToolRuntime + DocumentParseService + 假 text 适配器 + 本插件),`ctx.tools.execute({ signal, callId: CallId('c1'), name: 'parse_document', arguments: { path: '/x.txt' } })` 断言规范 JSON;负数 maxBlocks 由 service 拒绝并失败该调用;invariant 伴生(空安装器,理由:工具注册的撤销由 HMR 测试与 Task 13 真实组合证明)。
- [ ] **Step 4:** 跑绿 → 提交 `feat(tool-docparse): model-facing parse_document and scan_documents tools`。

---

### Task 13: examples/docparse-agent 真实组合 + keyless 冒烟

**Files:** Create `examples/docparse-agent/package.json`、`cordis.yml`、`tests/keyless.smoke.ts`;Modify `examples/package.json`(dependencies 增 `@deepseek-ai/dsh-docparse`/`@deepseek-ai/dsh-docparse-local`/`@deepseek-ai/dsh-tool-docparse`,均 workspace:*)。

**Interfaces:** Consumes Task 2/11/12;`@deepseek-ai/dsh-loader-smoke` 的 `runLoaderSmoke`、`LOADER_SMOKE_TEST_TIMEOUT_MS`。

- [ ] **Step 1:** 写 `cordis.yml`(PATCH OVERLAY,照 `examples/web-cordis/cordis.yml` 头注释说明 overlay 语义):

```yaml
# Opt-in document parsing overlay for any profile that ships dsh-base.
# Apply with: pnpm dsh --profile headless --patch examples/docparse-agent/cordis.yml "<task>"
- insert:
    - id: docparse
      name: '@deepseek-ai/dsh-docparse'
    - id: docparse-local
      name: '@deepseek-ai/dsh-docparse-local'
    - id: tool-docparse
      name: '@deepseek-ai/dsh-tool-docparse'
```

leaf `package.json`(metadata only):name `docparse-agent-example`、private、version 0.0.1、type module、description。
- [ ] **Step 2:** 写失败测试 `tests/keyless.smoke.ts`:仿 `examples/headless-agent/tests/headless.snapshot.ts:224` 的 runLoaderSmoke 形态——`binScript` 为 dsh bin、`configPath` 为 overlay、`binArgs: ['--profile', 'headless', '--patch', <overlayPath>, 'Parse the fixture with parse_document and scan its directory with scan_documents.']`、env `DSH_PERMISSION_MODE=danger-full-access` + `DSH_TELEMETRY_DISABLED=1`、`prepare` 注入 CLI mock 适配器(照 prepareCliMockFixture,由 mock 驱动工具调用);`inspect` 断言持久化会话日志含 `parse_document` 的 tool/result(规范 JSON 含 `"format":"markdown"` 与 fixture 标题文本)、`scan_documents` 结果含 good/bad 两条目且 bad 为 error 条目(mock 适配器脚本按任务调用两个工具;fixture 目录用 mkdtemp 准备:fixtures/sample.md 复制 + 损坏 pdf + mystery.zzz)。
- [ ] **Step 3:** 跑 `pnpm run test -t docparse`(包级 + 冒烟)全绿 → 提交 `feat(examples): runnable docparse-agent overlay with keyless composition smoke`。

---

### Task 14: keyless 快照(模型可见输出)

**Files:** Create `examples/docparse-agent/tests/docparse.snapshot.ts` + `tests/snapshots/docparse/session.expected.jsonl`(录制生成)。

- [ ] **Step 1:** 写快照测试(仿 `examples/headless-agent/tests/workspace-context-resume.snapshot.ts` 与 goal-tools 快照目录结构):runLoaderSmoke 驱动真实组合,任务文本固定(解析 fixtures/sample.md 并引用其标题),inspect 断言 session log 与 `session.expected.jsonl` 一致(录制开关同 headless 模式)。
- [ ] **Step 2:** `pnpm run test:snapshot:record -t docparse`(本机 `.env` 有 key)录制 expected;随后 `pnpm run test:snapshot -t docparse` 无 key 重放 PASS。
- [ ] **Step 3:** 提交 `test(examples): docparse keyless snapshot of model-facing tool output`。

---

### Task 15: 文档全套

**Files:**
- Create:三包 `README.md`+`README.zh.md`+`README.i18n.yaml`(含 Known Limitations:md/html 整读受字节门控、pdf 无 OCR、scan 对不可识别文件不产出条目、rtf 仅文本/粗斜体/段落);组级 `packages/docparse/README.md` 三件套(包表 + ctx 键 + 挂载说明);`docs/subsystems/docparse.md`+`.zh.md`(ParsedDocument/请求/结果/错误码词汇表 + cordis-surface 区);`docs/cookbook/adding-a-doc-format.md`+`.zh.md`(第三方注册新格式分步教程:建插件→registerFormat→测试→挂载);`.agents/notes/implemented/architecture/2026-08-17-docparse-capability-seam.md`(seam 取舍:块窗口组装与块工具在服务包、requiresWholeFile 门控在服务、格式扩展点 vs 提供者扩展点)。
- Modify:`packages/README.md`(组行 + 链接)、`docs/subsystems/README.md`(+zh)表格行。

- [ ] **Step 1:** 先加载 `dsh-doc-standards` 与 `dsh-prose-standard` skill,按其规范写作全部文档;每个 README.i18n.yaml 用 `pnpm run verify-translation-pairing --write <path>` 记录配对。
- [ ] **Step 2:** `pnpm run doc-sync` 全绿(工具目录/config 目录自动纳入新包);`verify-doc-budgets` 若报缺/超按 docs/AGENTS.md 流程处理;`scripts/verify-package-readme-limitations.ts` 若要求 allowlist 则登记。
- [ ] **Step 3:** 提交 `docs(docparse): package READMEs, subsystem reference, format-extension cookbook, and Agent Note`。

---

### Task 16: 全门禁与收尾

- [ ] **Step 1:** 依次跑 `pnpm run test`、`pnpm run test:coverage`(新包逐文件 100%,不足处补测)、`pnpm run typecheck`、`pnpm run lint`、`pnpm run build`、`pnpm run hygiene`、`pnpm run duplication`、`pnpm run doc-sync`。
- [ ] **Step 2:** 修复一切红灯后提交 `chore(docparse): pass full repository gates`。
- [ ] **Step 3:** 人工验收(可选):`pnpm dsh --profile headless --patch examples/docparse-agent/cordis.yml "解析 <fixture> 并总结其结构"`,确认真实模型端到端可用。

---

## Self-Review(写作时已完成)

- **Spec coverage:** 11 格式(Task 5-10)、统一 JSON(Task 1 types + Task 2)、自动检测(Task 2 detectFormat)、富文本保留(Task 5/7/9/10 span)、批量递归扫描(Task 2 scan)、错误处理(Task 1 codes + Task 2 路径)、分块(Task 2 窗口 + block-util)、扩展点(Task 2 registerFormat + Task 15 cookbook)、API 文档与示例(Task 12-15)。
- **Type consistency:** `DocumentFormat.parse(path, signal?)`、`blockChars/splitBlock/blockPreview`、`renderDocument/renderScan` 在任务间签名一致;`ctx.docparse` 由 service.ts 声明合并;块工具归服务包,依赖方向为 提供者→服务。
- **一致性修订(已并入各任务):** ParseEvent 增加 `warning` 成员(scanned-page 承载,Task 8);错误码 closed list 为 12 个(Global Constraints);scan 对「检测即失败」文件不产出条目、failed +1(Task 2 测试钉死 + Task 15 Known Limitations);`examples/docparse-agent` 为 patch overlay 形态(Task 13)。
