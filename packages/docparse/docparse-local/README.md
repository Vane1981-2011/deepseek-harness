# @deepseek-ai/dsh-docparse-local

English | [中文](README.zh.md)

The local Service Providers of the [docparse capability seam](../docparse/README.md): a function plugin that registers **eleven format adapters** onto `ctx.docparse`. Each adapter streams `ParseEvent`s into the service's window assembly; the plugin owns no model-facing surface — `dsh-tool-docparse` renders whatever these adapters produce.

```yaml
- id: docparse-local
  name: '@deepseek-ai/dsh-docparse-local'
```

The plugin injects `['docparse']` and registers every format in `LOCAL_FORMATS`; each registration is effect-scoped to the plugin's fiber, so disposing it removes all eleven.

## Formats

| id | Extensions | Whole-file | Detection beyond extension |
|---|---|---|---|
| `markdown` | `md`, `markdown` | yes | — |
| `text` | `txt`, `text` | no | — |
| `csv` | `csv` | no | — |
| `json` | `json` | yes | `{` or `[` magic |
| `xml` | `xml` | yes | `<?xml` magic |
| `html` | `html`, `htm` | yes | `<!DO` or `<htm` magic |
| `pdf` | `pdf` | yes | `%PDF-` magic |
| `docx` | `docx` | yes | zip magic + `word/document.xml` entry |
| `xlsx` | `xlsx` | yes | zip magic + `xl/workbook.xml` entry |
| `rtf` | `rtf` | yes | — |
| `odt` | `odt` | yes | zip magic + `mimetype` entry |

`docx`, `xlsx`, and `odt` share the `PK\x03\x04` zip magic and disambiguate through their `detect` entry-name checks. `text` and `csv` stream; `markdown`, `json`, `xml`, `html`, `pdf`, `docx`, `xlsx`, `rtf`, and `odt` read the whole file and are therefore gated by the service's `maxFileBytes`.

## Helpers

| Export | Purpose |
|---|---|
| `zipUncompressedSize(buffer)` | Sums every central-directory entry's declared uncompressed size without inflating — the cheap upper bound the zip adapters compare against `maxInflatedBytes` before decompressing. |
| `zipEntryNames(buffer)` | Lists every central-directory entry path without inflating any member — the source of the zip `detect` checks. |
| `blockifyHtml(dom)` | Converts a parsed HTML document into `DocumentBlock`s; exported for reuse by other HTML-consuming adapters. |

Each parser (`parseMarkdown`, `parseText`, … `parseRtf`) is also exported directly, so a format adapter can wrap or extend one without copying it.

## Model Experience

Indirectly, through `dsh-tool-docparse`, which renders the blocks, outline, warnings, and scan summaries these adapters produce while the adapters themselves register no prompt or schema.

#### KV Cache effect

No direct invalidation; the named consumer owns any request-prefix changes.

## Known Limitations and Deferred Work

- **`markdown`, `html`, `xml`, and `json` read whole files** — these parsers hold the complete input in memory and are therefore gated by the service's `maxFileBytes`; they are not streamed like `text` and `csv`.
- **`pdf` extraction is text-only, no OCR** — pages whose text layer is empty (for example scanned images) produce a `scanned-page` warning instead of content; the adapter never runs optical character recognition.
- **`rtf` is a lightweight parser** — it decodes text, paragraphs, and bold/italic spans only; escaped control symbols, `\plain`, `\tab`, and `\line` are consumed without effect, and tables, images, and footnotes are dropped.
- **`csv` buffers the whole sheet into one table block** — the stream is read fully and emitted as a single `table` block (first row `headers`, remaining rows body), so a very wide or tall sheet is bounded only by the window's `maxBlockChars` split, not by streaming memory.
