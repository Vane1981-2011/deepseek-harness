# @deepseek-ai/dsh-docparse

English | [中文](README.zh.md)

The **`DocumentParseService`** (`ctx.docparse`) defines WHAT document parsing the harness has — detect a file's format, stream it into normalized blocks, page through the result, and scan a directory — without binding the model contract to any parser implementation. This package owns the Service Definition role of the docparse capability seam.

| Package | Role |
|---|---|
| `@deepseek-ai/dsh-docparse` (this) | Service Definition: the format registry, detection, block-window assembly, scan, the `ParsedDocument` vocabulary, and the `DocumentParseError` taxonomy |
| `@deepseek-ai/dsh-docparse-local` | Service Providers: the eleven local format adapters (markdown/text/csv/json/xml/html/pdf/docx/xlsx/rtf/odt) |
| `@deepseek-ai/dsh-tool-docparse` | Consumer: the model-facing `parse_document` / `scan_documents` tool schemas over `ctx.docparse` |

Formats register **adapters**, not tools. `dsh-tool-docparse` is the only owner of model-facing names, descriptions, JSON schemas, and presentation. The vocabulary lives in the [docparse subsystem page](../../../docs/subsystems/docparse.md).

## Config

Every bound is a positive-integer `Config` field changeable from cordis.yml; the constructor rejects any non-positive or fractional value at load.

| Key | Default | Meaning |
|---|---|---|
| `maxBlocks` | `50` | Upper bound on blocks returned by one `parse` window. |
| `maxBlockChars` | `20000` | Upper bound on rendered characters returned by one `parse` window. |
| `maxFiles` | `200` | Upper bound on files reported by one `scan`. |
| `maxFileBytes` | `67108864` (64 MiB) | Ceiling on the on-disk size of a whole-file format; a larger file throws `file-too-large`. |
| `maxInflatedBytes` | `268435456` (256 MiB) | Ceiling on the declared uncompressed size of a zip-based format; forwarded to adapters through `DocumentParseOptions`. |

`maxBlocks` and `maxBlockChars` are defaults, not caps: a request may raise or lower them per call. `maxFileBytes` and `maxInflatedBytes` are caps a request cannot override.

## Service API (`ctx.docparse`)

| Member | Semantics |
|---|---|
| `registerFormat(format)` | Register a format adapter. Throws `duplicate-format` when its id or one of its extensions is already claimed. Returns a disposer; disposed with the calling fiber. |
| `formats()` | The ids of every currently registered format. |
| `detectFormat(path, signal?)` | Registered extension first, then magic prefixes and deep `detect` sniffing over the first 4096 bytes. Returns `{ id, detectedBy }`; throws `unrecognized-format` or `ambiguous-format`. |
| `parse(request, signal?)` | Stats the path (`file-not-found` / `not-a-file`), resolves the format (`format-unavailable`), rejects an oversized whole-file input (`file-too-large`), streams the adapter's events, and assembles the requested window. Returns a `ParsedDocument`. |
| `scan(request, signal?)` | Lists files matching `patterns` (or every registered extension when omitted) up to `maxFiles`, and probes each. Returns a `DirectoryScanResult`. |

`registerFormat` registrations are effect-scoped to the calling fiber; disposing the fiber removes every format it registered.

## Errors

`DocumentParseError extends HarnessError` carries a machine-routable `code` from a closed 12-value taxonomy — unlike other seams' open string codes, an adapter cannot introduce a new code without editing this package. The codes split by raiser: the service raises `unrecognized-format`, `ambiguous-format`, `format-unavailable`, `duplicate-format`, `file-not-found`, `not-a-file`, `not-a-directory`, `file-too-large`, and `cancelled`; adapters raise `inflated-too-large` (zip expansion above `maxInflatedBytes`), `malformed-document`, `parse-failed`, and `cancelled`. See the [subsystem page](../../../docs/subsystems/docparse.md#errors) for the full list.

## Model Experience

Indirectly, through `dsh-tool-docparse`, which renders normalized document windows and directory scans into model-facing tool results while this registry contributes no prompt or schema itself.

#### KV Cache effect

No direct invalidation; the named consumer owns any request-prefix changes.

## Known Limitations and Deferred Work

- **The service does not validate request-level bounds** — `maxBlocks`, `maxBlockChars`, and `blockOffset` are checked for positive/integer values by `dsh-tool-docparse` before they reach the seam, so a direct `ctx.docparse.parse()` caller can pass values the tool would reject; only the load-time `Config` is validated here.
- **Scan's default `patterns` covers registered extensions only** — a file whose extension no registered format claims is skipped and never counted as failed, so it never appears in the result; pass `patterns: ['*']` to surface unrecognized files as `error` entries.
- **`DocumentWarning.code` is an open string** — unlike the closed error taxonomy, a warning code is free-form (for example `scanned-page`), because warnings are observations an adapter emits without needing this package's approval.
