# 文档解析插件(dsh-docparse)设计文档

> 本文档是 brainstorming 流程产出的设计规格(agent 工作产物),经用户逐节确认后固化,作为 writing-plans 制定实施计划的唯一输入。

## 背景与目标

在 deepseek-harness 仓库内新增一个一等 TypeScript 文档解析插件:自动识别常见文档格式并提取文本内容与结构化信息(标题层级、段落、列表、表格、富文本标记),批量扫描目录,输出统一的结构化 JSON。设计满足五个已确认决策:

1. **定位**:仓库内一等 TypeScript 包,按 capability seam 规范实现(服务定义 + 本地提供者 + 模型工具)。
2. **引擎**:纯 TypeScript + npm 依赖,零外部运行时依赖(Python/系统二进制)。
3. **挂载**:独立可选插件,不进 dsh-base 默认 bundle;提供可运行示例与挂载文档。
4. **大文件**:混合分块寻址——文本类格式流式读取 + 稳定块索引分页;PDF 按页、xlsx 按工作表/行窗口、docx/odt 按段落分块;叠加全局字节上限保护。
5. **格式**:首版覆盖 md / txt / csv / json / xml / html / pdf / docx / xlsx / rtf / odt 共 11 种。

## 架构:三包完整能力接缝

| 包 | 角色 | 职责 |
|---|---|---|
| `packages/docparse/docparse` | 服务定义 | `ctx.docparse` 服务、`ParsedDocument` 等类型、格式注册表、`DocumentParseError` |
| `packages/docparse/docparse-local` | 本地提供者 | 11 种格式纯 TS 解析器、自动检测、分块策略、字节上限保护 |
| `packages/docparse/tool-docparse` | 消费者 | 模型工具 `parse_document`、`scan_documents` |

外加 `examples/docparse-agent/` 可运行演示(cordis.yml + keyless 冒烟 + 带 key 快照)。

两个扩展点:

- **格式级扩展**:第三方插件调用 `ctx.docparse.registerFormat(...)` 注册新格式,自动纳入检测与工具,服务定义包零格式知识。
- **能力级扩展**:提供者是完整 seam 角色,可整体替换或并存(如未来 Python 高保真提供者),服务定义与工具不动。

## 统一结构化输出格式

所有格式归一为同一种 `ParsedDocument`(工具返回的规范 JSON 即它):

```ts
type DocumentFormatId = 'markdown' | 'text' | 'csv' | 'json' | 'xml' | 'html'
  | 'pdf' | 'docx' | 'xlsx' | 'rtf' | 'odt'

interface OutlineItem {
  level: number
  text: string
}

interface InlineSpan {
  text: string
  bold?: boolean
  italic?: boolean
  code?: boolean
  link?: string
}

type DocumentBlock =
  | { kind: 'heading'; level: number; text: string }
  | { kind: 'paragraph'; inline: InlineSpan[] }
  | { kind: 'list'; ordered: boolean; items: { text: string; depth: number }[] }
  | { kind: 'code'; language?: string; text: string }
  | { kind: 'quote'; text: string }
  | { kind: 'table'; headers: string[]; rows: string[][] }
  | { kind: 'image'; alt?: string; src?: string }
  | { kind: 'page-break'; page: number }
  | { kind: 'json'; value: unknown }
  | { kind: 'raw'; text: string }

interface DocumentWarning {
  code: string
  message: string
  location?: string
}

interface ParsedDocument {
  file: { path: string; format: DocumentFormatId; detectedBy: 'extension' | 'magic' | 'explicit'; sizeBytes: number }
  metadata: Record<string, unknown>
  outline: OutlineItem[]
  blocks: DocumentBlock[]
  chunk: { offset: number; nextOffset: number; hasMore: boolean }
  stats: { charCount: number; blockCount: number }  // 统计本次返回窗口:字符数与块数
  truncated: boolean
  warnings: DocumentWarning[]
}
```

- `DocumentBlock` 是封闭可辨识联合,由服务定义包拥有;新增块类型是跨越已知包的协调改动,消费者 `switch` 以 `default: assertNever(...)` 收尾。
- 内联富文本用 span 数组保留加粗/斜体/行内代码/链接;代码块保留语言标识;表格保留表头与单元格矩阵;列表保留层级。
- `json` 块无损承载 JSON 源数据;根为数组时逐元素成块,实现大 JSON 的分块寻址。
- `chunk` 给出稳定块寻址:模型用返回的 `nextOffset` 翻页,每次调用内存有界。

## 服务 API、格式注册表与错误处理

`ctx.docparse`(服务定义包默认导出服务类):

```ts
interface DocumentParseRequest {
  path: string
  format?: DocumentFormatId
  blockOffset?: number
  maxBlocks?: number
  maxBlockChars?: number
}

interface DirectoryScanRequest {
  directory: string
  recursive?: boolean
  patterns?: string[]
  maxFiles?: number
}

interface ScannedFile {
  path: string
  format: DocumentFormatId
  sizeBytes: number
  status: 'ok' | 'error'
  summary?: string   // ok 时:该文件首窗口的大纲与字符数简述
  error?: string
}

interface DirectoryScanResult {
  root: string
  totals: { files: number; parsed: number; failed: number; totalBytes: number }
  files: ScannedFile[]
  truncated: boolean
}
```

- `parse(request, signal?): Promise<ParsedDocument>`;`scan(request, signal?): Promise<DirectoryScanResult>`;`registerFormat(format): Disposable`;`formats(): readonly string[]`。
- `format` 省略时自动检测:扩展名映射优先,magic/内容兜底(`%PDF-`;zip 内 `[Content_Types].xml` 判 docx、`mimetype` 判 odt、`xl/` 判 xlsx;`{`/`[` 开头判 JSON 等),`file.detectedBy` 如实标注。
- 错误统一为 `DocumentParseError extends HarnessError`,机器可路由 `code` + 文件路径 + 格式 + 具体原因:

| code | 场景 |
|---|---|
| `unrecognized-format` | 扩展名与内容特征均不匹配 |
| `file-not-found` | 路径不存在 |
| `not-a-file` | 路径是目录 |
| `file-too-large` | 二进制格式超过 `maxFileBytes`(默认 64 MiB) |
| `inflated-too-large` | zip 容器解压字节超过 `maxInflatedBytes`(默认 256 MiB) |
| `malformed-document` | 结构损坏(坏 JSON/坏 zip/坏 PDF 头) |
| `parse-failed` | 解析器内部失败,链 `cause` |
| `cancelled` | `AbortSignal` 中止 |

批量扫描中单个文件失败不中断整批:错误记入该文件条目的 `error`,继续处理其余文件。

## 模型工具面

**`parse_document`(单文件解析)**

- 参数:`path`(必填)、`format?`、`blockOffset?`(默认 0)、`maxBlocks?`、`maxBlockChars?`
- 返回值:`ParsedDocument` 规范 JSON(上文 schema)。
- 模型可见渲染:先标题大纲,再分块正文;代码块带语言围栏,表格渲染为 Markdown 表,粗斜体与链接保留,warnings 内联;块被截断时写明 `nextOffset=N 可继续取`。

**`scan_documents`(批量目录扫描)**

- 参数:`directory`(必填)、`recursive?`(默认 true)、`patterns?`(默认全部支持扩展名)、`maxFiles?`
- 返回值:`DirectoryScanResult`。
- 语义:到达 `maxFiles` 时置 `truncated`;扫描只做每文件的首窗口/大纲轻量解析,深度内容用 `parse_document` 翻页取。

**UI 卡片**:两个工具均用 generic 卡片;`parse_document` 附单文件 `locations`,`scan_documents` 附前若干文件的 `locations`。呈现函数是 args 的纯函数,可在会话回放中安全执行。

**配置(全部为 cordis.yml 可改的 Config 字段):** `maxBlocks` 默认 50、`maxBlockChars` 默认 20000、`maxFiles` 默认 200、`maxFileBytes` 默认 64 MiB、`maxInflatedBytes` 默认 256 MiB。

## 解析器矩阵

全部实现在 `docparse-local`,复用内部管线(HTML 块化管线被 docx 复用;zip/XML 机制被 docx/odt 复用):

| 格式 | 引擎 | 分块单元 | 格式保留 |
|---|---|---|---|
| md | `markdown-it` token 流 | 块级 token 流式切段 | 标题/列表/表格/代码语言/粗斜体/链接 |
| txt | 内置流式行读 | 空行分段 | — |
| csv | `csv-parse` 流式 | 行窗口(受 `maxBlockChars` 预算约束)为一个 table 块 | 表头 |
| json | 内置(受 `maxFileBytes` 保护) | 根数组逐元素块,对象单块 | 无损承载于 `json` 块 |
| xml | `saxes` SAX 流式 | 文本段 + 元素路径大纲 | 元素结构树 |
| html | `parse5` | 同 md 的块模型 | 标题/列表/表格/pre+语言类/粗斜体/链接 |
| pdf | `pdfjs-dist`(legacy 构建,纯 JS) | 按页(`page-break` 块) | 页边界;无文本页 → `scanned-page` warning,首版不做 OCR |
| docx | `mammoth` → HTML → 复用 html 管线 | 按段落 | 粗斜体/标题/表格 |
| xlsx | `exceljs` | 按工作表 + 行窗口 | 表头/工作表名 |
| rtf | 内置轻量控制字解析器(无维护良好的纯 TS 依赖) | 按段落 | 粗斜体/段落 |
| odt | `fflate` 解 zip + `saxes` 解析 content.xml | 按段落 | 标题/粗斜体/表格 |

依赖(markdown-it、csv-parse、saxes、parse5、pdfjs-dist、mammoth、exceljs、fflate)全部为活跃维护的标准库,仅 provider 包持有;服务定义包零外部依赖。

内存与取消策略:所有解析器入口接受 `AbortSignal`;文本类格式不整读文件;二进制格式先过 `maxFileBytes` 字节门再解析;zip 容器用流式计数解压防炸弹。

## 测试与门禁

- **包级单测**:`tests/` 层级;每个格式一个 fixture(手写最小样例:脚本生成的 1 页 PDF、最小 docx/xlsx/odt/rtf、含表格/代码块/链接的 md、含转义的 csv 等);`test:coverage` 逐文件 100% 门禁;HMR 安全测试(注册表与工具可撤销);错误路径全覆盖(每个错误码至少一条)。
- **真实组合测试**:`examples/docparse-agent/` 按 examples/AGENTS.md 提供 keyless 冒烟(真实 Loader 启动、fixture 驱动、断言输出)+ 带 key 快照(模型真实调用工具,遵循 docs/testing.md)。
- **门禁**:`pnpm run test`、`test:coverage`、`typecheck`、`lint`、`build`、`hygiene`、`doc-sync`。

## 文档交付物

- 三包 README(配置、语义、错误码、限制、Model Experience 格式;双语配对按仓库 i18n 约定)。
- 格式扩展 cookbook 页:第三方注册新格式的分步指南。
- `packages/README.md` 组列表、根 `AGENTS.md` 无需改动;新增 Agent Note 记录 seam 设计取舍。

## 明确不做(首版)

- 扫描 PDF 的 OCR、PPTX、EPUB、图片/音频格式、URL 解析。
- Python 高保真提供者(留作能力级扩展点示例,不实现)。
- 自定义 `docparse/*` 事件(策略复用 `tools/*` 现有扩展点)。

## 成功标准

1. 11 种格式的 fixture 全部解析出正确结构与富文本标记,单元测试 + 100% 覆盖率门禁通过。
2. `pnpm dsh --profile <示例>` 中模型能通过 `parse_document` 翻页读完一个大文件,通过 `scan_documents` 批量扫描目录并报告单个坏文件而不中断。
3. 第三方格式注册教程可照做:注册一个新格式后无需改动任何现有包即可被检测与使用。
4. 全部仓库门禁绿,文档双语配对完整。
