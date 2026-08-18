# Cookbook: adding a document format

English | [中文](adding-a-doc-format.zh.md)

Step-by-step tutorial for a third-party document format: widen the closed id union, write a parser that yields `ParseEvent`s, register the `DocumentFormat` on `ctx.docparse`, test it, and mount it. The eleven built-in adapters in [`dsh-docparse-local`](../../packages/docparse/docparse-local) are the production examples; the full vocabulary is the [docparse subsystem page](../subsystems/docparse.md).

## Prerequisite: `DocumentFormatId` is closed

`DocumentFormat.id` is `DocumentFormatId`, a closed union of the eleven built-in ids (`markdown`, `text`, `csv`, `json`, `xml`, `html`, `pdf`, `docx`, `xlsx`, `rtf`, `odt`). A brand-new format id is therefore a compile-enforced widening of `DOCUMENT_FORMAT_IDS` in [`dsh-docparse`](../../packages/docparse/docparse), not a runtime-only plugin addition — the same coordinated-change discipline as `WebFetchBody`'s closed union. A replacement adapter over an existing id skips Step 1. This tutorial adds a `log` format.

## 1. Widen the id union

Add the id to `packages/docparse/docparse/src/types.ts`:

```ts
export const DOCUMENT_FORMAT_IDS = [
  'markdown', 'text', 'csv', 'json', 'xml', 'html', 'pdf', 'docx', 'xlsx', 'rtf', 'odt', 'log',
] as const
```

The `DocumentFormatId` type derives from this const, so every consumer of the union (the registry, `detectFormat`, and the tool's `format` enum) picks up the new id at compile time.

## 2. Write the parser

A parser is an async generator that yields `ParseEvent`s and honors the `AbortSignal`. The service owns window assembly, so the parser just streams — it never pages or budgets. A line-oriented format reads in full only when `requiresWholeFile` demands it; a streamed format reads lazily:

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

Yield `metadata` and `outline` once each before the block stream; the service merges them for the whole document. A `warning` event records a non-fatal observation (for example a text-less PDF page).

## 3. Register the format

The `DocumentFormat` declares the id, the extensions it claims, optional magic prefixes and a deep `detect`, whether the parser needs the whole file, and the `parse` generator. Register it from a function plugin's `apply`:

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

`requiresWholeFile: true` parsers are gated by the service's `maxFileBytes` before `parse` runs. Add `magic` (byte prefixes matched against the first 4096 bytes) and `detect` (deep content sniffing for formats that share magic prefixes) only when extension matching is not enough — `dsh-docparse-local`'s `docx`/`xlsx`/`odt` share `PK\x03\x04` and disambiguate through `detect`. `registerFormat` throws `duplicate-format` when the id or an extension is already claimed, and the registration is effect-scoped to the plugin fiber, so disposing the fiber removes it.

## 4. Test it

Assert the streamed events and the registration lifecycle, mirroring [`dsh-docparse-local`'s parser suites](../../packages/docparse/docparse-local/tests/text.spec.ts): iterate the generator and assert the `outline`/`block` events in order, then assert `registerFormat` throws `duplicate-format` when the id or an extension is claimed twice and that disposing the plugin fiber removes the format from `formats()`. A whole-file parser also tests the `cancelled` path (abort the signal mid-stream) and, for zip formats, the `inflated-too-large` guard.

## 5. Mount it

Insert the plugin into a composition after `docparse` (the service it injects):

```yaml
- insert:
    - id: docparse
      name: '@deepseek-ai/dsh-docparse'
    - id: doc-log
      name: './doc-log.ts'
```

A runnable overlay that applies the whole seam over the headless profile is [examples/docparse-agent/cordis.yml](../../examples/docparse-agent/cordis.yml). After mounting, `ctx.docparse.detectFormat('a.log')` returns `{ id: 'log', detectedBy: 'extension' }` and `parse`/`scan` route `.log` files to `parseLog`.
