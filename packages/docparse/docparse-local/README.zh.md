# @deepseek-ai/dsh-docparse-local

[English](README.md) | 中文

[docparse 能力 seam](../docparse/README.md) 的本地 Service Provider：一个函数插件，向 `ctx.docparse` 注册**十一个格式适配器**。每个适配器向服务的窗口组装流式产出 `ParseEvent`；本插件不拥有任何面向模型的表面——`dsh-tool-docparse` 负责渲染这些适配器产出的内容。

```yaml
- id: docparse-local
  name: '@deepseek-ai/dsh-docparse-local'
```

插件注入 `['docparse']` 并注册 `LOCAL_FORMATS` 中的每个格式；每次注册作用域都绑定到插件 fiber，因此销毁它会移除全部十一个格式。

## 格式

| id | 扩展名 | 整读 | 扩展名之外的检测 |
|---|---|---|---|
| `markdown` | `md`、`markdown` | 是 | — |
| `text` | `txt`、`text` | 否 | — |
| `csv` | `csv` | 否 | — |
| `json` | `json` | 是 | `{` 或 `[` magic |
| `xml` | `xml` | 是 | `<?xml` magic |
| `html` | `html`、`htm` | 是 | `<!DO` 或 `<htm` magic |
| `pdf` | `pdf` | 是 | `%PDF-` magic |
| `docx` | `docx` | 是 | zip magic + `word/document.xml` 条目 |
| `xlsx` | `xlsx` | 是 | zip magic + `xl/workbook.xml` 条目 |
| `rtf` | `rtf` | 是 | — |
| `odt` | `odt` | 是 | zip magic + `mimetype` 条目 |

`docx`、`xlsx` 与 `odt` 共享 `PK\x03\x04` zip magic，通过各自的 `detect` 条目名检查来区分。`text` 与 `csv` 流式读取；`markdown`、`json`、`xml`、`html`、`pdf`、`docx`、`xlsx`、`rtf` 与 `odt` 整读文件，因此受服务 `maxFileBytes` 门控。

## 辅助函数

| 导出 | 用途 |
|---|---|
| `zipUncompressedSize(buffer)` | 在不解压的情况下累加每个 central-directory 条目声明的未压缩大小——zip 适配器在真正解压前与 `maxInflatedBytes` 比较所用的廉价上界。 |
| `zipEntryNames(buffer)` | 在不解压任何成员的情况下列出每个 central-directory 条目路径——zip `detect` 检查的来源。 |
| `blockifyHtml(dom)` | 把解析后的 HTML 文档转换为 `DocumentBlock`；导出以便其他消费 HTML 的适配器复用。 |

每个解析器（`parseMarkdown`、`parseText`、…… `parseRtf`）也被直接导出，因此格式适配器可以包装或扩展其中一个而无需复制它。

## 模型体验（Model Experience）

间接地，经由 `dsh-tool-docparse`：它渲染这些适配器产出的块、大纲、警告与扫描摘要，而适配器自身不注册任何提示词或 schema。

#### KV Cache 效果

不直接使缓存失效；请求前缀的变化由所述消费方负责。

## 已知限制与延后工作

- **`markdown`、`html`、`xml` 与 `json` 整读文件**——这些解析器在内存中持有完整输入，因此受服务 `maxFileBytes` 门控；它们不像 `text` 与 `csv` 那样流式读取。
- **`pdf` 提取仅限文本，无 OCR**——文本层为空的页面（例如扫描图片）会产出 `scanned-page` 警告而非内容；适配器从不执行光学字符识别。
- **`rtf` 是轻量解析器**——它只解码文本、段落与粗体/斜体 span；转义控制符号、`\plain`、`\tab` 与 `\line` 被消费但不生效，表格、图片与脚注被丢弃。
- **`csv` 把整张表缓冲进一个 table 块**——流被完整读取并以单个 `table` 块产出（首行 `headers`，其余为正文行），因此特别宽或特别高的表只受窗口 `maxBlockChars` 切分约束，而不受流式内存约束。
