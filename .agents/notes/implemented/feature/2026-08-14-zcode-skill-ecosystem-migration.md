# Agent Note: ZCode Skill Ecosystem Migration

Status: implemented

English | [中文](2026-08-14-zcode-skill-ecosystem-migration.zh.md)

## Problem

The harness's `skill` capability seam only discovered the repository's own `.agents/skills/` tree and the user-level `~/.agents/skills/` tree. The zcode CLI's plugin cache (`~/.zcode/cli/plugins/cache/zcode-plugins-official/`) shipped another 28 skills across 8 plugins that the harness never saw, and the user-level tree carried frontmatter and `_base` auto-injection coupling from a different skill architecture. None of them were normalized to the dsh convention.

## Decision

Migrate the zcode skill ecosystem into the repository's `.agents/skills/` tree as dsh-native skills. A one-shot migration script enumerated every `SKILL.md` in the zcode plugin cache and `~/.agents/skills/`, parsed the YAML frontmatter, and wrote normalized copies: frontmatter reduced to `name` + `description` (+ `whenToUse` when present), everything else (`version`, `category`, `model`, `metadata`, `tags`, `commands`, `trigger_terms`, `related_skills`) dropped, and `_base` INJECTED marker lines stripped from the body.

Deduplication follows the `metadata.merged_from` list each `unified-*` meta-skill declares: the component skills it already absorbed are suppressed, so `unified-risk-engine` wins over `risk-assessment-matrix`/`risk-conduction-mapper`/`risk-decision-engine`, `unified-expert-panel` over the twelve `expert-*` skills, and so on. Skills already present in the repository (the four ported superpowers skills) are skipped, and `code-quality-guard` is skipped because it was already upgraded to the `packages/guard/code-quality-guard` executable guard.

A first-principles pass then removes any migrated skill whose instructions name resources the harness does not possess — ZCode's own configuration, the android-emulator/ios-simulator MCP tools, Browser Use, the ACP session store: a skill that cannot be correctly executed is dead weight in every session's catalog and misleading when triggered.

## Alternatives considered

**Keep them in `~/.agents/skills/`.** They would stay user-level (rank 500) with the `_base` coupling and inconsistent frontmatter; migrating into the repository makes them versioned, project-rank (200), and uniformly formatted.

**Upgrade every skill to a first-class capability seam.** Only the executable subset (code-quality, toolchain probing, LLM, Python execution, data access) has a runtime seam; the domain skills (analysis, audit, design, strategy) are instruction bodies by nature and their "upgraded" form is exactly a normalized, discovered dsh skill.

## Consequences

The repository now carries ~97 skills. The ten ZCode-product and ZCode-MCP skills (`diagnosing-*`, `zcode-configuration-guide`, `restore-legacy-sessions`, `android-dev`, `ios-dev`, `control-browser`) were removed rather than kept, because their instructions name resources the harness does not possess. The executable subset was already upgraded to capability seams in the preceding work.
