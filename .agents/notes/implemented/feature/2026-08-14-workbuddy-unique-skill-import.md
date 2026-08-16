# Agent Note: WorkBuddy-Unique Skill Import

Status: implemented

English | [中文](2026-08-14-workbuddy-unique-skill-import.zh.md)

## Problem

After consolidating the same-name skills, WorkBuddy still held ~43 skills with no repository counterpart. The code-generation workflow lacked the code-engineering skills (AST refactoring, completion, navigation, dependency analysis, docstring generation, profiling, predictive bug detection, security scanning, code review, codebase health scoring, intelligent hints, frontend engineering) that directly raise output quality, and the context/memory/reasoning and meta skills that manage the harness itself.

## Decision

Import the WorkBuddy-unique skills that a code-generation workflow can actually execute, and skip the rest. Twenty-seven skills were imported, normalized to the dsh convention (name + description, stripped of `zcode:`/`version`/`qualityGate` frontmatter, the trailing zcode-embedding appendix, and `~/.workbuddy/…` paths), and re-branded from "WorkBuddy" to "dsh":

- **Code engineering (13)** — ast-refactor-engine, code-completion-engine, code-navigator, code-review-enhanced, codebase-health-scorer, dependency-analyzer, docstring-generator, predictive-bug-detection, profiling-pipeline, security-scanner, spa-engineering-guard, intelligent-hints, frontend-dev.
- **Context/memory/reasoning (5)** — context-cleanup, context-manager, knowledge-graph-memory, deep-reasoning-precheck, mad-think-pipeline.
- **Meta/quality (4)** — skill-intelligence, high-quality-response-paradigm, tau-benchmark-system, tau-diagnosis.
- **Content/document (5)** — markitdown, pdfkit-py, doc-coauthoring, magazine-layout-formatter, multimodal-bridge.

Skipped as duplicates or platform-specific: `tdd-workflow` (duplicates `test-driven-development`), `creative-origin-engine` and `first-principles-reasoning` (already present), `financial-bp-command-center` and `expert-sync` (WorkBuddy-marketplace coupling), `zcode-workbuddy-bridge` and `tau-diagnosis-zcode` (cross-platform glue), and `snap-up-assassin`/`jiying`/`稽影` (niche).

## Alternatives considered

**Import everything.** Platform-specific and duplicate skills would re-introduce the dead weight the earlier first-principles pass removed; importing only the executable, non-redundant subset keeps the catalog lean.

**Wrap the code-engineering skills as capability seams.** They are instruction bodies whose execution already goes through the existing `shell`/`subprocess`/`lsp`/`code-runtime` seams; wrapping each in its own plugin is speculative until usage proves a seam is warranted.

## Consequences

The repository carries 124 skills, all with unique names and no WorkBuddy coupling. The code-engineering skills fill the largest gap in the code-generation workflow; the context/memory/reasoning and meta skills add harness-level self-management.
