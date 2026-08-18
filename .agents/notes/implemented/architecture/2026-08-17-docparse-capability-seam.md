# Agent Note: docparse capability seam — block-window assembly, whole-file gating, and the format extension point

Status: implemented

English | [中文](2026-08-17-docparse-capability-seam.zh.md)

## Problem

The harness needs to parse local documents into normalized blocks the model can read, across many file formats. That is a [capability seam](../../../../.agents/notes/implemented/architecture/2026-06-13-capability-seams.md): a Service Definition owns `ctx.docparse`, Service Providers register format adapters, and a Consumer exposes model-facing tools. Three design tensions follow.

First, a parser adapter must produce normalized blocks without re-implementing the window logic every provider needs. Second, some formats can stream while others must read a whole file or inflate a zip archive, so memory bounds have to be enforced before an adapter runs. Third, the format id is both a runtime registry key and a model-facing enum, so its extensibility posture has to be chosen once.

## Decision

The seam ships as three packages — `dsh-docparse` (Service Definition), `dsh-docparse-local` (the eleven adapters), `dsh-tool-docparse` (Consumer) — with these decisions:

**Block-window assembly and block utilities live in the service package.** `blockChars`, `splitBlock`, `blockPreview`, `span`, and `paragraph` live in `dsh-docparse`, and `DocumentParseService.parse` assembles the requested window (`blockOffset`/`maxBlocks`/`maxBlockChars`, splitting an oversized block and setting `truncated`) over the adapter's `ParseEvent` stream. Adapters stream raw events and never page or budget. This fixes the dependency direction: providers import the service (types and helpers), never the reverse, so a provider stays a thin parser and the window semantics have one owner.

**`requiresWholeFile` gates whole-file formats by `maxFileBytes`.** A `DocumentFormat` marks `requiresWholeFile: true` when its parser holds the complete input in memory. `parse` stats the path first and throws `file-too-large` before streaming when such a format's on-disk size exceeds `Config.maxFileBytes` (default 64 MiB). The gate is per-request and depends only on the file stat and the format flag, so a streamed format (`text`, `csv`) is never rejected by size while a whole-file parser is.

**The `inflated-too-large` zip guard rides the `DocumentParseOptions` seam extension.** `maxFileBytes` bounds the compressed archive, but a small zip can declare a huge uncompressed payload. The service forwards `Config.maxInflatedBytes` (default 256 MiB) to every adapter through `parse(path, signal, options)`, and the zip adapters (`docx`/`xlsx`/`odt`) compare `zipUncompressedSize` — a central-directory walk with no inflation — against it before decompressing, throwing `inflated-too-large`. The option is a service-owned ceiling the request cannot override.

**The invariant companions are empty.** `dsh-docparse`, `dsh-docparse-local`, and `dsh-tool-docparse` each ship an `./invariant` companion whose installer is a no-op, with a per-package "No runtime invariant:" reason. The seam publishes no order-independent registration stream: format and tool registrations are effect-scoped and their disposal is proven by the package HMR-safety tests, so there is no event/data relation an invariant could check without reintroducing the mount-order dependence the empty companion avoids.

**The scan default covers registered extensions only.** `scan` with no `patterns` matches a file only when its extension is claimed by a registered format, so a file with an unrecognized extension is skipped and never counted as failed. This keeps the default cheap and truthful (a file is reported only when the seam can say what it is); a caller that wants unrecognized files surfaced passes `patterns: ['*']`.

**`DocumentFormatId` is a closed union, not an open provider id.** The eleven ids live in `DOCUMENT_FORMAT_IDS as const`, so `DocumentFormat.id`, `detectFormat`'s return, `parse`'s `format` field, and the tool's `format` enum all share one compile-time union. A brand-new format id is a compile-enforced widening of `dsh-docparse`, mirroring `WebFetchBody`'s closed union; a provider for an existing id (for example a cloud-OCR `pdf` adapter) is freely swappable. The format registry is therefore a *format* extension point, not a *provider* extension point, because the id reaches the model-facing tool enum and must stay exhaustively enumerated.

## Alternatives considered

- **Open-string format ids (the web provider-id pattern)** — rejected because the id is not only a registry key but a model-facing enum (`parse_document`'s `format`) and a return-type discriminant (`detectedBy`-paired `id`); an open string would remove exhaustiveness from the tool schema and from `detectFormat`'s closed result, buying runtime pluggability the seam does not consume.
- **Window assembly in each adapter** — rejected because every parser would restate `blockOffset`/`maxBlocks`/`maxBlockChars` and the split/truncate logic, duplicating the window contract and letting providers drift from it.
- **A single package for the whole seam** — rejected because Service Definition, providers, and Consumer change independently (a format-adapter swap must not churn the tool schema), per the [capability-seam note](../../../../.agents/notes/implemented/architecture/2026-06-13-capability-seams.md).
- **A non-empty invariant over `formats()`** — rejected because format registration order is fiber-scoped and disposal-dependent, so an order-independent check has no stable stream to observe; the empty companion states that honestly instead of a false-positive invariant.

## Consequences

Providers stay thin (raw `ParseEvent` streams) and the window, detection, and byte-bounds semantics have one owner in `dsh-docparse`. The cost is that a brand-new format id is a compile-enforced change to the Service Definition rather than a drop-in plugin; a replacement adapter for an existing id remains drop-in. The closed union also means the eleven ids are single-sourced in `DOCUMENT_FORMAT_IDS`, so the tool schema and the registry cannot drift apart. The empty invariant companions name, in source, why the seam has no order-independent registration stream, and the scan default documents the skipped-not-failed contract a caller must override with `patterns: ['*']` to surface unrecognized files.
