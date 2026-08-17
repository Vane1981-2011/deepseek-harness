# Agent Note: Standardized Error Retrospective

Status: implemented

English | [中文](2026-08-17-standardized-error-retrospective.zh.md)

## Problem

Agent-driven changes in this repository hit a recurring set of non-obvious, repository-specific gate failures — strict-TypeScript option violations, schemastery literal-union mismatches, oxlint/knip rules, and bilingual pairing re-syncs. Each was fixed at the time, but nothing recorded the error type, root cause, and prevention, so the same pitfalls were free to recur in the next change.

## Decision

Adopt a standardized retrospective for agent-caught development failures: whenever a gate (`typecheck` / `lint` / `test` / `doc-sync` / `hygiene`) rejects a change, record the failure in this note's catalog as four fields — **error type**, **root cause**, **correction**, **prevention** — grounded in the root-cause-analysis distinction between corrective action (fixes this instance) and preventive action (stops the class). The catalog is the traceable knowledge base; new entries append to it in the same PR that fixes them.

These are development-friction failures caught before they shipped, not incidents: the postmortem tree stays for shipped defects, while this note owns the "how to not re-hit a repo convention" record. A failure whose root cause is a genuinely new defect that reached a user still belongs in `docs/postmortem/`.

## Catalog

### E1 — test helper shadowed the `describe` global

- **Error type**: test name collision.
- **Root cause**: a local helper was named `describe`, shadowing the imported vitest `describe`, so the `describe('suite', …)` call invoked the helper and crashed at module load.
- **Correction**: rename the helper (`describeImage`).
- **Prevention**: never name a test helper `describe` / `it` / `expect` / `test` / `vi`.

### E2 — `ctx.tools` undefined in a direct-mount test

- **Error type**: service assembly order.
- **Root cause**: `ToolRuntime`'s constructor reads `ctx.systemPrompt`; direct `ctx.plugin(ToolRuntime)` does not resolve the plugin's `inject` list (that is the Loader's job), so mounting it before `SystemPrompt` leaves the dependency undefined.
- **Correction**: mount `SystemPrompt` before `ToolRuntime`.
- **Prevention**: prefer `mountAgentLoopTestDependencies` for tool tests; otherwise mount services in their declared `inject` order.

### E3 — `exactOptionalPropertyTypes` rejections

- **Error type**: strict TypeScript option.
- **Root cause**: the repo enables `exactOptionalPropertyTypes`, so an optional field carrying an explicit `undefined` (including `fetch({ signal: undefined })`) does not type-check.
- **Correction**: conditional spread `...(x === undefined ? {} : { x })`; declare a field `string | undefined` (non-optional) when it must carry explicit `undefined`.
- **Prevention**: build objects with optional fields via conditional spread, never by passing `undefined` directly.

### E4 — schemastery literal-union mismatch

- **Error type**: config schema typing.
- **Root cause**: `z.string().default('ollama')` yields `Schema<string, string>`, whose default is not assignable to an interface field typed `'ollama' | 'openai'`.
- **Correction**: `z.union(['ollama', 'openai'] as const).default('ollama')`.
- **Prevention**: when a `Config` interface uses a literal union, model the schema with `z.union([…] as const)`, not `z.string()`.

### E5 — oxlint `no-misused-spread` on an interface spread

- **Error type**: lint rule.
- **Root cause**: oxlint conservatively flags `{ …config }` where `config` is an interface type, on the grounds the spread could drop a class prototype.
- **Correction**: `Object.assign({ default }, config)`.
- **Prevention**: merge config objects with `Object.assign` or explicit fields instead of spreading an interface-typed value.

### E6 — knip "unused file" for a new `.e2e.ts`

- **Error type**: dependency/file audit.
- **Root cause**: knip's default test globs do not recognize the `.e2e.ts` suffix, so a newly added e2e file is unreachable from any entry point.
- **Correction**: add a knip workspace entry (`entry: ["tests/**/*.spec.ts", "tests/**/*.e2e.ts"]`) for the owning package.
- **Prevention**: whenever a package gains a `.e2e.ts`, add its knip workspace entry in the same change.

### E7 — bilingual pairing divergence after regeneration

- **Error type**: bilingual documentation pairing.
- **Root cause**: regenerating a generated English source (tool/config catalog, event graph) leaves its reviewed Chinese counterpart stale, and a README code block diverged on an inline comment between the two languages.
- **Correction**: update the `.zh.md` (code blocks byte-identical) and `verify-translation-pairing --write <pair>`.
- **Prevention**: any change that regenerates a generated doc or edits a README must also update the Chinese counterpart and re-record the pair; keep code blocks byte-identical across languages.

## Alternatives considered

**Record these in `docs/postmortem/`.** Rejected: postmortems own shipped defects with incident scope; these are development-friction failures caught by gates before they reached any user, and mixing them would dilute the incident tree.

**Build a new gate or script that detects these pitfalls.** Rejected: the existing gates already catch every entry; the gap is agent knowledge of the fastest fix, which is documentation, not more automation.

**Record nothing and rely on the gates to re-teach.** Rejected: each entry's cost is re-paid on every recurrence, and a searchable catalog makes the corrective/preventive path one lookup instead of another failing run.

## Consequences

The catalog gives each repository-specific pitfall one home, keyed by a searchable error type, so a later change can consult it before hitting the same gate. It is a knowledge base, not new automation: the existing gates remain the enforcement, and this note records the fastest corrective + preventive path. No runtime, wire, or on-disk format changes.
