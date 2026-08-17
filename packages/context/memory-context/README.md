# @deepseek-ai/dsh-memory-context

English | [中文](README.zh.md)

Cross-session memory for the exclusive agent. On the first step of each session it reads an append-only JSONL memory store (default `<dsh home>/memory.jsonl`) and injects a compact summary of the newest notes as context, so a new session starts with the prior session's preferences and decisions already visible. It also registers two model-facing tools — `memory_remember` (persist a note) and `memory_recall` (search notes by substring) — and, when `summarize.enabled` is set, a post-turn summarizer that consolidates each completed turn into durable memories: related facts merge into one note (LLM-judged `refines`), and structured entities are extracted for recall. A missing or corrupt store is treated as empty, never an error. Decision record: [the memory-context Agent Note](../../../.agents/notes/implemented/feature/2026-08-14-memory-context.md).

## Config

```yaml
- id: memory-context
  name: '@deepseek-ai/dsh-memory-context'
  config:
    file: ''               # empty → <dsh home>/memory.jsonl
    maxInjectChars: 4000   # cap on the injected summary
    maxEntries: 200        # cap on retained notes; oldest drop first
    summarize:
      enabled: false       # opt-in post-turn auto-extraction
      provider: ''         # empty → the agent's routed provider
      model: ''            # empty → the agent's routed model
      maxTranscriptChars: 12000  # cap on the transcript fed to the summarizer
      maxNotes: 5          # cap on notes extracted per turn
      maxConsolidateNotes: 20    # cap on existing notes fed for consolidation
      maxEntitiesPerNote: 5      # cap on entities extracted per note
```

`maxInjectChars`, `maxEntries`, and (when enabled) `summarize.maxTranscriptChars`/`maxNotes`/`maxConsolidateNotes`/`maxEntitiesPerNote` fail loud at plugin load: anything but an integer >= 1 throws, never a silent fall-back.

## Behavior

- **Inject once per session** — the first step of the first turn reads the store and prepends the newest notes (bounded by `maxInjectChars`); later turns are silent. The flag is a `WeakMap<Agent, boolean>`.
- **Idempotent store** — `memory_remember` re-affirms an identical note (fresh timestamp, tag + entity union) instead of appending a duplicate; a new fact appends. Exceeding `maxEntries` rewrites the file keeping the newest notes.
- **Substring recall** — `memory_recall` matches case-insensitively against note text, tags, and entity names/values.
- **Post-turn consolidation (opt-in)** — with `summarize.enabled`, each completed turn's transcript is consolidated against the most recent `maxConsolidateNotes` notes: a fact that refines an existing note replaces it (LLM-judged), an exact match re-affirms it (fresh timestamp, tag + entity union), and a new fact appends. Entities (`{"name", "value"}`) are extracted per note for structured recall. A summarization failure is best-effort and never breaks the turn.

## Tools

### memory_remember

| Parameter | Type | Meaning |
|---|---|---|
| `text` | string (required) | A self-contained note to persist. |
| `tags` | string[] | Optional tags for later recall. |
| `entities` | `{name, value}[]` | Optional structured facts (e.g. `[{"name": "client", "value": "ACME"}]`) matched by `memory_recall`. |

Returns `remembered (N notes retained)`. Remembering an identical fact re-affirms it rather than duplicating it.

### memory_recall

| Parameter | Type | Meaning |
|---|---|---|
| `query` | string (required) | Substring matched against note text, tags, and entity names/values (case-insensitive). |

Returns the matching notes' text, newest first.

## Model Experience

### The injected context

#### What the model sees

On the first step of a session with stored notes, the model receives a `snapshot`-form context message:

##### Cross-session memory snapshot

```markdown
Cross-session memory (recent notes):
- user prefers DuPont-first analysis [preference]
- the client is a manufacturing group [client]
```

#### Token effect

Bounded by `maxInjectChars`; only the newest notes that fit the cap are injected.

#### KV Cache effect

Append-only; the injected message follows the reusable request prefix and does not invalidate existing KV-cache entries.

### The post-turn summarizer call

#### What the model sees

With `summarize.enabled`, after each completed turn an auxiliary model call receives the most recent `maxConsolidateNotes` notes plus the turn's transcript and a consolidation directive, and returns a JSON array of notes (`{"text", "tags", "entities", "refines"}`). A `refines` index replaces the referenced note; other notes re-affirm or append. The model's ordinary conversation request never carries the directive.

#### Token effect

Per completed turn: a transcript bounded by `summarize.maxTranscriptChars`, up to `maxConsolidateNotes` existing notes, a fixed directive, and a `1024`-token output cap. The call carries `purpose: 'memory'`, which the DeepSeek adapter maps to `thinking: disabled`, so the consolidation does not spend full-reasoning tokens.

#### KV Cache effect

A fresh, short request (directive + transcript) that does not reuse the conversation's prefix, so it neither warms nor invalidates the conversation's KV-cache entries.

## Known Limitations and Deferred Work

- **Notes with entities, not a knowledge graph** — each note carries flat `{"name", "value"}` entities, not entity/relation edges; the `knowledge-graph-memory` skill describes the graph upgrade if relationship queries are needed.
- **Consolidation is LLM-judged and best-effort** — a `refines` index that fails to match degrades to a re-affirm/append, and a summarization or parse failure appends nothing (logged, never thrown); a surface that disables it still relies on manual `memory_remember`.
- **Summarization costs an extra model call per completed turn** — enabling it trades one auxiliary request per turn for hands-free, consolidated memory.
- **Single file, no locking** — concurrent processes appending to the same store may interleave; the one-shot/Web surfaces are expected to use separate stores.
- **Substring search only** — no embedding or fuzzy matching; recall relies on the model writing notes, tags, and entities with searchable wording.
