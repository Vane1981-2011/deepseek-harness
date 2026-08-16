# Agent Note: Skill Dedup Audit (Reasoning and Skill-Meta)

Status: implemented

English | [中文](2026-08-14-skill-dedup-audit.zh.md)

## Problem

The consolidated skill library grew to 124 entries, and the code-engineering, reasoning, and skill-meta imports introduced semantic overlaps: multiple skills claimed the same trigger words or subsumed one another's content, which bloats every session's catalog and risks conflicting guidance.

## Decision

Suppress the two clearest redundancies, both with no inbound cross-references:

- `deep-reasoning-precheck` — its mandatory L1 first-principles decomposition → L2 Critic+Defender → L3 innovation is exactly the three-layer depth of `first-principles-reasoning` (v3.6); it was a thin trigger wrapper over content already owned there.
- `skill-intelligence` — its scan / scoring / redundancy-conflict health / install→match→upgrade→archive lifecycle duplicates `skill-ecosystem`'s feature set; the ecosystem skill is the established owner with the `/skill-scan` command surface.

`skill-creator` was retained: it is referenced by `skill-ecosystem` and `course-assignment-generator`, and its practical "create/edit/iterate wording" guide is distinct from `writing-skills`' TDD-for-documentation methodology.

The remaining near-pairs were audited and kept as complementary, not merged: `code-review-enhanced` (generic review) vs `dsh-code-review` (repo-specific) vs `requesting/receiving-code-review` (request/respond discipline); `security-pentest` (active strix) vs `security-scanner` (static SAST); `context-cleanup` (post-task release) vs `context-manager` (cross-dialogue persistence); `systematic-debugging` (process) vs `root-cause-analysis` (methods); `mad-think-pipeline` (orchestration) vs `first-principles-reasoning` (models).

## Alternatives considered

**Merge the near-pairs.** Each pair differs on a real axis (scope, active-vs-static, cleanup-vs-persistence, process-vs-methods); merging them would lose that distinction for a marginal catalog saving.

**Keep everything.** Redundant skills are dead weight in every session's catalog and, when both trigger, give conflicting guidance.

## Consequences

The library is 122 skills with no duplicate trigger ownership in the reasoning and skill-meta clusters. The reasoning cluster is anchored by `first-principles-reasoning`; the skill-meta cluster by `skill-ecosystem`.
