# Agent Note: Code-Quality Guard and Superpowers Skill Ports

Status: implemented

English | [中文](2026-08-14-code-quality-guard-and-superpowers-skills.zh.md)

## Problem

The harness shipped a `skill` capability seam (Service Definition `dsh-skill`, the `skill-filesystem` provider, the `tool-skill` consumer) that makes external skills visible as prompt-injected instruction bodies, but nothing turned those skills into executable behavior in the agent loop. Separately, the loop had no guard that reviewed freshly generated code for the failure patterns that real data-extraction and code-generation work keeps hitting — hardcoding, unbounded substring matching, unit/caliber mismatches, missing structure probes, self-confirming validation, and destructuring whose names disagree with field semantics.

The `code-quality-guard` skill (in the user-level `~/.agents/skills/` tree) distilled about twenty such real failures into six patterns, but only as a body the model had to remember to load. The `superpowers` plugin shipped four code-generation-native skills (test-driven development, systematic debugging, verification before completion, writing skills) whose discipline the harness lacked.

## Decision

### `code-quality-guard` guard plugin

Add `packages/guard/code-quality-guard`, a loop-hygiene guard in the `guard/` family. It listens on `tools/post-execute` for code-writing tool calls (`write` and `edit` by default), scans the written payload (a `write`'s `content`, an `edit`'s `new_string`) with a deterministic heuristic, and — once per code-writing burst — injects an advisory review through the post-execute decision's `additionalContexts`.

The deterministic scan flags two high-signal patterns, one finding per line, capped at `maxFindings` and head-truncated at `snippetChars`:

- **R2.2 string-replace parse** — `.replace('label', …)` with a string literal first argument.
- **R3.1 hardcoded scale** — a bare magnitude literal of a common unit scale (`10000`…`1000000000`).

Every review also carries a distilled six-pattern checklist (hardcoding, boundary-anchored matching, unit/caliber normalization, structure-first parsing, validation calibration, semantic alignment) so the semantic questions the scan cannot decide are surfaced exactly when the agent is looking at freshly written code.

The guard is advisory, never vetoes or rewrites a call, and keys its once-per-burst flag on a `WeakMap<Agent, boolean>` reset by a user message. The `src/invariant.ts` companion registers no runtime check (the review state is private to one post-execute listener), matching the empty-installer convention the `verify-package-invariants` gate requires.

### Four ported superpowers skills

Port `test-driven-development` (with `writing-good-tests.md`), `systematic-debugging`, `verification-before-completion`, and `writing-skills` into the repository's `.agents/skills/` tree as dsh-native skills. Each keeps the source's Iron Law, gate function, rationalization table, and red-flags list, but drops the superpowers runtime coupling: `superpowers:<name>` cross-references become bare dsh skill names, `npm test` becomes `pnpm run test`, `~/.claude/skills/` and tool-rendering scripts are removed, and descriptions are rewritten to trigger-only `Use when…` form. The three systematic-debugging auxiliary techniques (root-cause tracing, defense-in-depth validation, condition-based waiting) are folded into the one SKILL.md instead of porting their separate files and code samples.

## Alternatives considered

**Keep `code-quality-guard` as a skill only.** A body the model must remember to load is exactly the failure it exists to prevent; a guard fires structurally at the moment code is written.

**Block on findings.** `PostToolDecision` supports `block`, but the scan is heuristic (pattern matches, not proven defects); a false block would stall the loop, so the guard stays advisory and the checklist carries the semantic checks.

**Port every superpowers file.** The `.ts`/`.sh`/`.dot` samples and heavy-reference auxiliaries (`anthropic-best-practices`, `testing-skills-with-subagents`, `persuasion-principles`) are superpowers-specific tooling; the distilled technique prose is what the harness consumes.

**Add per-language AST analysis.** Higher precision costs a parser per language; the method-name/literal heuristics are language-agnostic and the checklist covers what they miss. AST analysis is deferred pending evidence of need.

## Consequences

The guard mounts once per profile in the base bundle patch and injects one bounded review per burst. The four skills join the repository skill catalog under the `project-agents` source, outranking any same-named user-level skill. Neither change alters a tool schema, wire format, or durable session format.
