# @deepseek-ai/dsh-docparse

[English](README.md) | 中文

**`DocumentParseService`**（`ctx.docparse`）定义了该 harness（智能体框架）具备的文档解析能力——检测文件格式、把文件流式解析为规范化块、对结果分页、扫描目录——而无需把模型契约绑定到任何解析器实现。本包承担 docparse 能力 seam（接缝）的 Service Definition（服务定义）角色。

| 包 | 角色 |
|---|---|
| `@deepseek-ai/dsh-docparse`（本包） | Service Definition：格式注册表、检测、块窗口组装、扫描、`ParsedDocument` 词汇与 `DocumentParseError` 分类体系 |
| `@deepseek-ai/dsh-docparse-local` | Service Provider：十一个本地格式适配器（markdown/text/csv/json/xml/html/pdf/docx/xlsx/rtf/odt） |
| `@deepseek-ai/dsh-tool-docparse` | Consumer：面向模型的 `parse_document` / `scan_documents` 工具 schema，基于 `ctx.docparse` |

格式注册的是**适配器**，不是工具。`dsh-tool-docparse` 是面向模型的名称、描述、JSON schema 与展示的唯一所有者。词汇见 [docparse 子系统页](../../../docs/subsystems/docparse.md)。

## Config（配置）

每个上限都是可在 cordis.yml 中修改的正整数 `Config` 字段；构造器会在加载时拒绝任何非正数或小数值。

| 键 | 默认值 | 含义 |
|---|---|---|
| `maxBlocks` | `50` | 一次 `parse` 窗口返回块数的上限。 |
| `maxBlockChars` | `20000` | 一次 `parse` 窗口返回渲染字符数的上限。 |
| `maxFiles` | `200` | 一次 `scan` 上报文件数的上限。 |
| `maxFileBytes` | `67108864`（64 MiB） | 整读格式在磁盘上的大小上限；更大的文件抛出 `file-too-large`。 |
| `maxInflatedBytes` | `268435456`（256 MiB） | zip 类格式声明的未压缩大小上限；经 `DocumentParseOptions` 转发给适配器。 |

`maxBlocks` 与 `maxBlockChars` 是默认值而非硬上限：请求可以按次提高或降低它们。`maxFileBytes` 与 `maxInflatedBytes` 是请求无法覆盖的硬上限。

## 服务 API（`ctx.docparse`）

| 成员 | 语义 |
|---|---|
| `registerFormat(format)` | 注册一个格式适配器。当其 id 或某个扩展名已被占用时抛出 `duplicate-format`。返回 disposer；随调用 fiber（纤程）一并销毁。 |
| `formats()` | 当前所有已注册格式的 id。 |
| `detectFormat(path, signal?)` | 先按已注册扩展名匹配，再对前 4096 字节做 magic 前缀与深层 `detect` 嗅探。返回 `{ id, detectedBy }`；抛出 `unrecognized-format` 或 `ambiguous-format`。 |
| `parse(request, signal?)` | 先 stat 路径（`file-not-found` / `not-a-file`），解析格式（`format-unavailable`），拒绝过大的整读输入（`file-too-large`），再流式消费适配器事件并组装所请求的窗口。返回 `ParsedDocument`。 |
| `scan(request, signal?)` | 列出匹配 `patterns`（缺省时匹配所有已注册扩展名）的文件，至多 `maxFiles` 个，并对每个做探测。返回 `DirectoryScanResult`。 |

`registerFormat` 的注册作用域绑定到调用 fiber；销毁该 fiber 会移除它注册的所有格式。

## 错误

`DocumentParseError extends HarnessError` 携带一个机器可路由的 `code`，来自封闭的 12 值分类体系——与其他 seam 的开放字符串 code 不同，适配器若不修改本包就无法引入新 code。code 按抛出方划分：服务抛出 `unrecognized-format`、`ambiguous-format`、`format-unavailable`、`duplicate-format`、`file-not-found`、`not-a-file`、`not-a-directory`、`file-too-large` 与 `cancelled`；适配器抛出 `inflated-too-large`（zip 展开超过 `maxInflatedBytes`）、`malformed-document`、`parse-failed` 与 `cancelled`。完整列表见[子系统页](../../../docs/subsystems/docparse.md#errors)。

## 模型体验（Model Experience）

间接地，经由 `dsh-tool-docparse`：它把规范化的文档窗口与目录扫描渲染为面向模型的工具结果，而本注册表自身不贡献任何提示词或 schema。

#### KV Cache 效果

不直接使缓存失效；请求前缀的变化由所述消费方负责。

## 已知限制与延后工作

- **服务不校验请求级上限**——`maxBlocks`、`maxBlockChars` 与 `blockOffset` 的正整数校验由 `dsh-tool-docparse` 在到达 seam 之前完成，因此直接调用 `ctx.docparse.parse()` 的调用方可以传入工具会拒绝的值；这里只校验加载期 `Config`。
- **`scan` 默认 `patterns` 只覆盖已注册扩展名**——扩展名不被任何已注册格式认领的文件会被跳过，且不计入失败，因此绝不会出现在结果中；传入 `patterns: ['*']` 可让无法识别的文件以 `error` 条目出现。
- **`DocumentWarning.code` 是开放字符串**——与封闭的错误分类体系不同，警告 code 是自由文本（例如 `scanned-page`），因为警告是适配器发出的观察项，无需经过本包批准。
