# Agent Note: Post-Turn Memory Summarizer

Status: implemented

English | [中文](2026-08-17-memory-post-turn-summarizer.zh.md)

## Problem

`memory-context` could only persist notes when the model called `memory_remember`, so routine decisions and preferences were lost unless the model remembered to write them. The [memory-context Agent Note](2026-08-14-memory-context.md) had explicitly deferred auto-extraction on the grounds that it would change model-visible output and token budget without an owner decision. That decision is now revised: hands-free memory is worth an opt-in, best-effort auxiliary call.

## Decision

Extend `packages/context/memory-context` with an opt-in post-turn summarizer. New config `summarize` (`enabled` default false, plus `provider`/`model`/`maxTranscriptChars`/`maxNotes`):

- **Hook** — when enabled, a `ctx.on('agent/turn-stopping', …)` listener runs per completed turn (the hook fires only for turns that close normally, never for aborted/error turns).
- **Transcript** — the listener extracts the turn's model-visible surface since its `turn/start` (user, assistant, and tool-result text), skips this plugin's own injected snapshot so memory is never re-summarized, and bounds it to `maxTranscriptChars`.
- **Call** — a one-shot `ctx.llm.stream()` with the extraction directive as the system slot and the transcript as a user message, routed to the explicit `provider`/`model`, else the agent's routed header, else the agent options. Output cap `1024`; the `purpose` field stays unset (the closed union only names `compaction`/`session-title`, and an auxiliary memory call needs no adapter-specific generation policy).
- **Parse** — the completion is parsed as a JSON array of `{"text", "tags"}` (defensive: locate the first `[`/last `]`, `JSON.parse`, validate each item, cap `text` to 500 chars and `tags` to 8); each note is appended through the existing `appendEntry`, so `maxEntries` truncation still applies.
- **Best-effort** — an empty transcript, missing route, non-`stop` finish, or parse failure appends nothing and logs a warning; the listener never throws into the turn.

The zhixi profiles (`cordis.patch.yml`, `global.cordis.yml`, and the installed home patch) opt in with `summarize.enabled: true`. `maxTranscriptChars`/`maxNotes` fail loud at load when enabled and non-positive.

## Alternatives considered

**Keep explicit `memory_remember` only.** Rejected (now): it is lossy — decisions the model never names are lost — and the opt-in flag plus a bounded transcript/output cap makes the cost explicit and auditable.

**A separate summarizer service or plugin.** A post-turn summarizer has one consumer (this plugin) and no independent lifecycle, so a private helper inside `memory-context` is enough; a public seam would be an unused abstraction.

**Fire-and-forget without awaiting.** Rejected: awaiting the call inside `agent/turn-stopping` makes persistence deterministic by turn close and keeps the test observable; the signal still cancels it if the caller aborts.

## Consequences

Enabling the summarizer adds one bounded auxiliary model call per completed turn (transcript up to `maxTranscriptChars`, output up to `1024` tokens) in exchange for hands-free memory. Disabled surfaces behave exactly as before. No tool schema, wire format, or session-log format changes; the store remains a plain JSONL file beside the session log.
