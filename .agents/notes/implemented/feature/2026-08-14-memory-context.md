# Agent Note: Cross-Session Memory Context

Status: implemented

English | [中文](2026-08-14-memory-context.zh.md)

## Problem

The exclusive agent's identity was persona-deep only: `dsh --profile zhixi` set a static persona, but a fresh session had no memory of the prior session's preferences, decisions, or in-flight work. The migrated `context-manager` skill described reading/writing a user file (`~/Desktop/上下文/上下文文档.md`) but only as a body the model had to remember to invoke, and the `knowledge-graph-memory` skill described a graph upgrade with no backing capability. Session persistence (`dsh-session-persistence-jsonl`) kept each session's log but did not carry facts forward across sessions.

## Decision

Add `packages/context/memory-context`, a request-context plugin in the `context/` family (sibling of `toolchain-context`). It owns an append-only JSONL store (default `<dsh home>/memory.jsonl`, configurable `file`) and contributes two behaviors:

- **Injection** — on the first step of a session it reads the store and prepends the newest notes (bounded by `maxInjectChars`) as a `snapshot`-form context message, once per agent via a `WeakMap<Agent, boolean>`.
- **Tools** — `memory_remember` (persist a note with optional tags) and `memory_recall` (substring search over note text and tags), so the model builds and queries memory explicitly.

The store is plain JSONL (`{ts, text, tags}` per line); a missing or corrupt line is treated as empty/skipped, never an error. Exceeding `maxEntries` rewrites the file keeping the newest notes. `maxInjectChars` and `maxEntries` fail loud at load. The invariant companion registers no runtime check: the store is external file state, not a package-owned event stream or snapshot.

## Alternatives considered

**Use the `mcp-memory` example's external memory server.** An MCP-backed server adds a network/process dependency and a separate daemon for what is, at this scale, a small local note list; a local JSONL store is the zero-dependency first version.

**Build a knowledge-graph memory seam now.** Entities/relations and impact analysis need a graph store plus a query surface; the flat notes cover the exclusive agent's current need (preferences + decisions), and `knowledge-graph-memory` documents the upgrade path when structured recall is needed.

**Auto-extract memory at turn end.** A post-turn summarizer that persists decisions automatically would change model-visible output and token budget without an explicit owner decision; explicit `memory_remember` keeps persistence model-driven and auditable. This stance was later revised: an opt-in, best-effort summarizer shipped in [the post-turn-memory-summarizer Agent Note](2026-08-17-memory-post-turn-summarizer.md).

## Consequences

The zhixi profile mounts `memory-context`, so `dsh --profile zhixi` now starts each one-shot session with the prior session's notes and can persist new ones. No tool schema, wire format, or durable session format changes; the store is a new external file beside the session log.
