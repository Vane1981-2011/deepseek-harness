# docparse/ — document parsing capability family

English | [中文](README.zh.md)

This family provides provider-neutral document format detection and chunked parsing, the eleven local format adapters, and the model-facing tools that consume them.

| Package | Role | ctx key |
|---|---|---|
| [`docparse/`](docparse/README.md) | Defines format registration, detection, block-window assembly, scan, and the `DocumentParseError` taxonomy | `ctx.docparse` |
| [`docparse-local/`](docparse-local/README.md) | Provides the eleven local format adapters (markdown/text/csv/json/xml/html/pdf/docx/xlsx/rtf/odt) | registers on `ctx.docparse` |
| [`tool-docparse/`](tool-docparse/README.md) | Exposes `parse_document` and `scan_documents` to the model | registers on `ctx.tools` |

The [docparse capability seam Agent Note](../../.agents/notes/implemented/architecture/2026-08-17-docparse-capability-seam.md) records why block-window assembly and block utilities live in the service package.

The subsystem reference — `ParsedDocument`, `DocumentBlock`, `ParseEvent`, `DocumentFormat`, the request/result types, and the error taxonomy — is [docs/subsystems/docparse.md](../../docs/subsystems/docparse.md).

## Mounting

The docparse trio is an opt-in capability, not part of the agent-loop spine. The runnable overlay in [examples/docparse-agent](../../examples/docparse-agent/cordis.yml) applies it over the headless profile:

```sh
pnpm dsh --profile headless --patch examples/docparse-agent/cordis.yml "<task>"
```

The patch overlays `dsh-base` + `dsh-headless`, swapping in a mock model (`docparse-mock-llm`) and inserting the `docparse`, `docparse-local`, and `tool-docparse` rows. To enable it in another composition, insert the same three rows into that composition's `cordis.yml` (`docparse` first, then `docparse-local`, then `tool-docparse`).
