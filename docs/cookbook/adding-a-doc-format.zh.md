# 手册：新增文档格式

[English](adding-a-doc-format.md) | 中文

面向第三方文档格式的分步教程：先加宽封闭的 id 联合，再编写产出 `ParseEvent` 的解析器，在 `ctx.docparse` 上注册 `DocumentFormat`，测试并挂载。[`dsh-docparse-local`](../../packages/docparse/docparse-local) 中的十一个内置适配器是生产级范例；完整词汇见 [docparse 子系统页](../subsystems/docparse.md)。

## 前置条件：`DocumentFormatId` 是封闭的

`DocumentFormat.id` 的类型是 `DocumentFormatId`，即十一个内置 id（`markdown`、`text`、`csv`、`json`、`xml`、`html`、`pdf`、`docx`、`xlsx`、`rtf`、`odt`）的封闭联合。因此全新的格式 id 是对 [`dsh-docparse`](../../packages/docparse/docparse) 中 `DOCUMENT_FORMAT_IDS` 的编译期强制加宽，而非仅运行时的插件新增——这与 `WebFetchBody` 封闭联合的协调变更纪律一致。针对已有 id 的替换适配器可跳过第 1 步。本教程新增一个 `log` 格式。

## 1. 加宽 id 联合

在 `packages/docparse/docparse/src/types.ts` 中加入该 id：

```ts
export const DOCUMENT_FORMAT_IDS = [
  'markdown', 'text', 'csv', 'json', 'xml', 'html', 'pdf', 'docx', 'xlsx', 'rtf', 'odt', 'log',
] as const
```

`DocumentFormatId` 类型由该 const 派生，因此该联合的每个消费方（注册表、`detectFormat` 与工具的 `format` 枚举）都会在编译期获得新 id。

## 2. 编写解析器

解析器是一个异步生成器，产出 `ParseEvent` 并响应 `AbortSignal`。窗口组装归服务所有，因此解析器只负责流式产出——它从不分页也不做预算。面向行的格式只有在 `requiresWholeFile` 要求时才整读；流式格式则惰性读取：

```ts
import { createReadStream } from 'node:fs'
import { createInterface } from 'node:readline'
import type { ParseEvent } from '@deepseek-ai/dsh-docparse'
import { DocumentParseError, paragraph, span } from '@deepseek-ai/dsh-docparse'

export async function* parseLog(path: string, signal?: AbortSignal): AsyncIterable<ParseEvent> {
  yield { type: 'metadata', value: {} }
  yield { type: 'outline', items: [] }
  const input = createReadStream(path, { encoding: 'utf8', signal })
  for await (const line of createInterface({ input })) {
    if (signal?.aborted) throw new DocumentParseError(`parse cancelled: ${path}`, 'cancelled')
    const trimmed = line.trimEnd()
    if (trimmed !== '') yield { type: 'block', block: paragraph([span(trimmed)]) }
  }
}
```

在块流开始前各产出一次 `metadata` 与 `outline`；服务会针对整个文档合并它们。`warning` 事件记录非致命观察项（例如无文本的 PDF 页面）。

## 3. 注册格式

`DocumentFormat` 声明 id、其认领的扩展名、可选的 magic 前缀与深层 `detect`、解析器是否需要整读文件，以及 `parse` 生成器。在函数插件的 `apply` 中注册它：

```ts ignore-check
import type { Context } from '@deepseek-ai/cordis'
import type { DocumentFormat } from '@deepseek-ai/dsh-docparse'
import { parseLog } from './parser.ts'

export const name = 'doc-log'
export const inject = ['docparse']

const logFormat: DocumentFormat = {
  id: 'log',
  extensions: ['log'],
  requiresWholeFile: false,
  parse: parseLog,
}

export function apply(ctx: Context): void {
  ctx.docparse.registerFormat(logFormat)
}
```

`requiresWholeFile: true` 的解析器会在 `parse` 运行前受服务的 `maxFileBytes` 门控。只有当扩展名匹配不足时才添加 `magic`（与前 4096 字节匹配的字节前缀）与 `detect`（对共享 magic 前缀的格式做深层内容嗅探）——`dsh-docparse-local` 的 `docx`/`xlsx`/`odt` 共享 `PK\x03\x04`，通过 `detect` 区分。当 id 或扩展名已被占用时 `registerFormat` 抛出 `duplicate-format`，且注册作用域绑定到插件 fiber，因此销毁该 fiber 会移除它。

## 4. 测试

仿照 [`dsh-docparse-local` 的解析器测试套件](../../packages/docparse/docparse-local/tests/text.spec.ts)：迭代生成器并按顺序断言 `outline`/`block` 事件，再断言 `registerFormat` 在 id 或扩展名被重复认领时抛出 `duplicate-format`，以及销毁插件 fiber 后 `formats()` 不再列出该格式。整读解析器还应测试 `cancelled` 路径（中途中止 signal），zip 格式还应测试 `inflated-too-large` 守卫。

## 5. 挂载

把插件插入组合中，放在 `docparse`（它注入的服务）之后：

```yaml
- insert:
    - id: docparse
      name: '@deepseek-ai/dsh-docparse'
    - id: doc-log
      name: './doc-log.ts'
```

把整个 seam 应用到 headless profile 的可运行 overlay 见 [examples/docparse-agent/cordis.yml](../../examples/docparse-agent/cordis.yml)。挂载后，`ctx.docparse.detectFormat('a.log')` 返回 `{ id: 'log', detectedBy: 'extension' }`，`parse`/`scan` 会把 `.log` 文件路由到 `parseLog`。
