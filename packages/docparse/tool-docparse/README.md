# @deepseek-ai/dsh-tool-docparse

English | [中文](README.zh.md)

The model-facing document tool suite — `parse_document` and `scan_documents` — over the [docparse capability seam](../docparse/README.md) (`ctx.docparse`). It owns model-facing concerns only: tool names, JSON schemas, snake_case argument names, the request-bound validation, and result rendering. All parsing goes through `ctx.docparse`; this package never imports a concrete format adapter.

```yaml
- id: tool-docparse
  name: '@deepseek-ai/dsh-tool-docparse'
```

Each tool is registered independently; a product that wants only one disables the other via config (`{ scan: false }` / `{ parse: false }`). Neither tool exposes a model-facing timeout; each relies on the ordinary tool-call budget.

## Tools

| Tool | Args | Behavior |
|---|---|---|
| `parse_document` | `path` (string), `format?`, `blockOffset?`, `maxBlocks?`, `maxBlockChars?` | Parses one file into structured JSON: outline, blocks with inline formatting, tables, and code languages. `format` is auto-detected when omitted. Page through large files with `blockOffset` using the returned `nextOffset`. |
| `scan_documents` | `directory` (string), `recursive?`, `patterns?`, `maxFiles?` | Recursively scans a directory and reports every supported document with its detected format, size, and a one-line summary. Per-file failures do not stop the batch. |

The normalized service results are also the canonical tool values: `ParsedDocument` and `DirectoryScanResult`. Both tools forward the caller `exec.signal` to the seam.

## Config

| Key | Default | Meaning |
|---|---|---|
| `parse` | `true` | Register `parse_document`. |
| `scan` | `true` | Register `scan_documents`. |

## Request-bound validation

Before a call reaches the seam, the tool rejects malformed bounds: `blockOffset` must be a non-negative integer, and `maxBlocks`, `maxBlockChars`, and `maxFiles` must be positive integers. These checks live here, not in the service, because the tool's JSON-schema arguments are the hostile-input boundary; a direct `ctx.docparse` caller is trusted to pass valid values.

## Model Experience

### Tool schemas

#### What the model sees

The generated [`parse_document` and `scan_documents` schemas](../../../docs/tool-catalog.md#deepseek-aidsh-tool-docparse). `format` enumerates the eleven registered ids; all other bounds are optional numbers with no default, so the model omits them to accept the service defaults.

#### Token effect

Fixed schema cost per request; config disablement removes the disabled tool's schema.

#### KV Cache effect

Prefix-stable while definitions and visibility are unchanged. Config enablement or plugin lifecycle may invalidate reuse from the first changed schema token.

### parse_document result

#### What the model sees

A header line exactly `<path> (<format>, <size> bytes, detected by <detectedBy>)`, an optional `[truncated]` marker, an `## Outline` section with one `- <text>` line per heading, then one line per block rendered as markdown (headings, paragraphs, lists, fenced code, quotes, pipe tables, images, `--- page <n> ---` breaks, and `JSON: <value>`), optional `[warning: <code>] <message>` lines, and a trailing `nextOffset=<n>, hasMore=<bool>` paging line.

#### Token effect

Data-dependent result text is resent until compaction; the window bounds (`maxBlocks`/`maxBlockChars`) cap one call's output.

#### KV Cache effect

Append-only; newly visible content follows the reusable request prefix and does not invalidate existing KV-cache entries.

### scan_documents result

#### What the model sees

A summary line exactly `Scanned <files> file(s) under <root>: parsed <n>, failed <n>, <totalBytes> bytes` with a ` (truncated)` suffix when the `maxFiles` cap was exceeded, then one line per file: `<status> <format> <path>` plus ` — <summary>` for `ok` entries or ` — <error>` for `error` entries.

#### Token effect

Data-dependent result text is resent until compaction; `maxFiles` caps one call's line count.

#### KV Cache effect

Append-only; newly visible content follows the reusable request prefix and does not invalidate existing KV-cache entries.

### Argument errors

#### What the model sees

A malformed bound becomes exactly `Error: tool-docparse: <name> must be a positive integer` (or `... must be non-negative` for `blockOffset`), naming the failing field.

#### Token effect

Only the failing call adds these retained tokens.

#### KV Cache effect

Append-only; newly visible content follows the reusable request prefix and does not invalidate existing KV-cache entries.

## Known Limitations and Deferred Work

- **No model-facing timeout or permission policy** — both tools execute without requesting `ctx.approval` and expose no timeout argument; a deployment that needs either adds a `tools/pre-execute` policy or relies on the generic tool-call budget.
- **The model-facing result is plain text** — `renderDocument`/`renderScan` flatten structured JSON into markdown-ish text; a product that wants the raw `ParsedDocument`/`DirectoryScanResult` fields reads them from the tool value, not the rendered text.
