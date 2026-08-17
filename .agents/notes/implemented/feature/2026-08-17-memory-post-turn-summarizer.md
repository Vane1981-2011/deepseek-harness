# Agent Note: Post-Turn Memory Summarizer

Status: implemented

English | [中文](2026-08-17-memory-post-turn-summarizer.zh.md)

## Problem

`memory-context` could only persist notes when the model called `memory_remember`, so routine decisions and preferences were lost unless the model remembered to write them. The [memory-context Agent Note](2026-08-14-memory-context.md) had explicitly deferred auto-extraction on the grounds that it would change model-visible output and token budget without an owner decision. That decision is now revised: hands-free memory is worth an opt-in, best-effort auxiliary call.

## Decision

Extend `packages/context/memory-context` with an opt-in post-turn consolidator. New config `summarize` (`enabled` default false, plus `provider`/`model`/`maxTranscriptChars`/`maxNotes`/`maxConsolidateNotes`/`maxEntitiesPerNote`):

- **Hook** — when enabled, a `ctx.on('agent/turn-stopping', …)` listener runs per completed turn (the hook fires only for turns that close normally, never for aborted/error turns).
- **Transcript** — the listener extracts the turn's model-visible surface since its `turn/start` (user, assistant, and tool-result text), skips this plugin's own injected snapshot so memory is never re-summarized, and bounds it to `maxTranscriptChars`.
- **Call** — a one-shot `ctx.llm.stream()` with the consolidation directive as the system slot, the most recent `maxConsolidateNotes` notes numbered in the directive, and the transcript as the user message, routed to the explicit `provider`/`model`, else the agent's routed header, else the agent options. Output cap `1024`; `purpose: 'memory'` marks it as a cheap consolidation, which the DeepSeek adapter maps to `thinking: disabled` (no full-reasoning spend).
- **Parse** — the completion is parsed as a JSON array of `{"text", "tags", "entities", "refines"}` (defensive: prefer a fenced ```json block, else the first balanced `[...]` skipping `]` inside strings, `JSON.parse`, validate each item, cap `text` to 500 chars, `tags` to 8, and `entities` to `maxEntitiesPerNote` name/value pairs).
- **Consolidate** — a `refines` 1-based index into the consolidation window replaces the referenced note with the merged text; otherwise an exact (case-insensitive, trimmed) match re-affirms the note (fresh timestamp, tag + entity union) or a new note appends. A `refines` index that fails to match degrades to an upsert. `maxEntries` truncation still applies.
- **Entities** — each note carries optional flat `{"name", "value"}` entities extracted by the same call; `memory_recall` matches entity names/values in addition to text and tags.
- **Best-effort** — an empty transcript, missing route, non-`stop` finish, or parse failure appends nothing and logs a warning; the listener never throws into the turn.

The zhixi profiles (`cordis.patch.yml`, `global.cordis.yml`, and the installed home patch) opt in with `summarize.enabled: true`. `maxTranscriptChars`/`maxNotes`/`maxConsolidateNotes`/`maxEntitiesPerNote` fail loud at load when enabled and non-positive.

## Alternatives considered

**Keep explicit `memory_remember` only.** Rejected (now): it is lossy — decisions the model never names are lost — and the opt-in flag plus a bounded transcript/output cap makes the cost explicit and auditable.

**A separate summarizer service or plugin.** A post-turn summarizer has one consumer (this plugin) and no independent lifecycle, so a private helper inside `memory-context` is enough; a public seam would be an unused abstraction.

**Fire-and-forget without awaiting.** Rejected: awaiting the call inside `agent/turn-stopping` makes persistence deterministic by turn close and keeps the test observable; the signal still cancels it if the caller aborts.

**Text-based `refines` target.** Rejected: asking the model to echo an existing note's exact text to name the merge target invites paraphrase drift; a 1-based index into the numbered window is cheaper for the model to produce and the plugin resolves it back to the note's text, so a wrong index degrades safely.

**A separate merge call after extraction.** Rejected: one consolidation call that sees both the transcript and the window merges, refines, and extracts entities in a single pass; a second merge call would double the per-turn cost for no extra determinism.

**Embedding-based semantic similarity instead of LLM judgment.** Rejected: the summarizer already has an LLM on hand, and its judgment also produces the merged text; embeddings would add a vector store and a distance threshold without writing the merge itself.

## Consequences

Enabling the consolidator adds one bounded auxiliary model call per completed turn (transcript up to `maxTranscriptChars`, up to `maxConsolidateNotes` existing notes, output up to `1024` tokens) in exchange for hands-free, consolidated, entity-tagged memory. Disabled surfaces behave exactly as before. No tool schema, wire format, or session-log format changes; the store remains a plain JSONL file beside the session log, with an optional per-note `entities` field that older readers ignore.
