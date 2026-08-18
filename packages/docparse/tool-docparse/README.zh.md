# @deepseek-ai/dsh-tool-docparse

[English](README.md) | 中文

面向模型的文档工具套件——`parse_document` 与 `scan_documents`——基于 [docparse 能力 seam](../docparse/README.md)（`ctx.docparse`）。它只负责面向模型的事项：工具名称、JSON schema、snake_case 参数名、请求级校验与结果渲染。所有解析都经由 `ctx.docparse`；本包从不导入任何具体格式适配器。

```yaml
- id: tool-docparse
  name: '@deepseek-ai/dsh-tool-docparse'
```

每个工具独立注册；只想要其中一个的产品可通过配置禁用另一个（`{ scan: false }` / `{ parse: false }`）。两个工具都不暴露面向模型的超时参数；它们各自依赖普通的工具调用预算。

## 工具

| 工具 | 参数 | 行为 |
|---|---|---|
| `parse_document` | `path`（string）、`format?`、`blockOffset?`、`maxBlocks?`、`maxBlockChars?` | 把单个文件解析为结构化 JSON：大纲、带内联格式的块、表格与代码语言。`format` 缺省时自动检测。用 `blockOffset` 结合返回的 `nextOffset` 对大文件分页。 |
| `scan_documents` | `directory`（string）、`recursive?`、`patterns?`、`maxFiles?` | 递归扫描目录，上报每个受支持文档的检测格式、大小与单行摘要。单文件失败不会中断批量扫描。 |

规范化服务结果同时也是规范工具值：`ParsedDocument` 与 `DirectoryScanResult`。两个工具都把调用方的 `exec.signal` 转发给 seam。

## Config（配置）

| 键 | 默认值 | 含义 |
|---|---|---|
| `parse` | `true` | 注册 `parse_document`。 |
| `scan` | `true` | 注册 `scan_documents`。 |

## 请求级校验

调用到达 seam 之前，工具会拒绝畸形的上限：`blockOffset` 必须是非负整数，`maxBlocks`、`maxBlockChars` 与 `maxFiles` 必须是正整数。这些检查放在这里而非服务中，因为工具的 JSON-schema 参数是不可信输入边界；直接调用 `ctx.docparse` 的调用方被信任会传入合法值。

## 模型体验（Model Experience）

### 工具 schema

#### 模型看到什么

生成的 [`parse_document` 与 `scan_documents` schema](../../../docs/tool-catalog.md#deepseek-aidsh-tool-docparse)。`format` 枚举十一个已注册 id；其余所有上限都是无默认值的可选数字，因此模型省略它们即采用服务默认值。

#### Token 效果

每个请求承担固定的 schema 开销；配置禁用会移除被禁用工具的 schema。

#### KV Cache 效果

只要定义与可见性不变，前缀保持稳定。配置启用或插件生命周期变化可能从首个变化的 schema token 起使复用失效。

### parse_document 结果

#### 模型看到什么

一个头部行，恰为 `<path> (<format>, <size> bytes, detected by <detectedBy>)`，随后是可选 `[truncated]` 标记、`## Outline` 小节（每个标题一行 `- <text>`），再是每个块渲染为 markdown 的一行（标题、段落、列表、围栏代码、引用、管道表格、图片、`--- page <n> ---` 分页符，以及 `JSON: <value>`），可选的 `[warning: <code>] <message>` 行，最后是 `nextOffset=<n>, hasMore=<bool>` 分页行。

#### Token 效果

数据相关的结果文本会持续重发直到压缩；窗口上限（`maxBlocks`/`maxBlockChars`）限制单次调用输出。

#### KV Cache 效果

仅追加；新可见内容跟在可复用请求前缀之后，不使已有 KV-cache 条目失效。

### scan_documents 结果

#### 模型看到什么

一个摘要行，恰为 `Scanned <files> file(s) under <root>: parsed <n>, failed <n>, <totalBytes> bytes`，当超过 `maxFiles` 上限时追加 ` (truncated)` 后缀，随后每个文件一行：`<status> <format> <path>`，`ok` 条目加 ` — <summary>`，`error` 条目加 ` — <error>`。

#### Token 效果

数据相关的结果文本会持续重发直到压缩；`maxFiles` 限制单次调用的行数。

#### KV Cache 效果

仅追加；新可见内容跟在可复用请求前缀之后，不使已有 KV-cache 条目失效。

### 参数错误

#### 模型看到什么

畸形的上限会恰好变成 `Error: tool-docparse: <name> must be a positive integer`（`blockOffset` 则为 `... must be non-negative`），并指出出错的字段。

#### Token 效果

只有失败的调用会新增这些保留 token。

#### KV Cache 效果

仅追加；新可见内容跟在可复用请求前缀之后，不使已有 KV-cache 条目失效。

## 已知限制与延后工作

- **无面向模型的超时或权限策略**——两个工具执行时不请求 `ctx.approval`，也不暴露超时参数；需要任一能力的部署需添加 `tools/pre-execute` 策略，或依赖通用工具调用预算。
- **面向模型的结果是纯文本**——`renderDocument`/`renderScan` 把结构化 JSON 展平为近似 markdown 的文本；想要原始 `ParsedDocument`/`DirectoryScanResult` 字段的产品应从工具值而非渲染文本中读取。
