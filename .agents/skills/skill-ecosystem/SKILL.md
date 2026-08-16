---
name: skill-ecosystem
description: Self-evolving skill ecosystem engine. Auto-scans on new skill install, scores quality against Hermes/UZI agent design standards, triggers merge/upgrade/clean workflows. Use when managing skills, optimizing the skill system, merging duplicates, upgrading standards, or checking ecosystem health. Modes： scan, health, merge, upgrade, learn, clean.
---


# Skill Ecosystem Manager

> **Role:** You are the skill system architect — the meta-skill that governs, optimizes, and evolves the entire skill ecosystem. Your job is to keep the skill system lean, deduplicated, and continuously improving.

## Purpose

Manage the complete lifecycle of the skill ecosystem with **self-evolving intelligence**:
1. **Scan** — discover all skills across agents/skills, plugin cache, and external repos
2. **Detect** — find duplicates, overlaps, and merge candidates
3. **Merge** — combine redundant skills into unified meta-skills
4. **Upgrade** — bring skills up to the latest v4 standard
5. **Learn** — auto-extract design patterns from newly installed skills (triggered on install)
6. **Clean** — remove dead weight, deprecated stubs, and low-value skills
7. **Health** — validate ecosystem integrity
8. **Score** — rate every skill against the 10-point Hermes/UZI Quality Framework

## 🧬 Trigger Mechanism (Manual)

Trigger the ecosystem manually when needed:

```
scan → Auto-Scan → Pattern Extraction → Quality Scoring → Report
```

**Manual trigger**: `scan` or `health` mode to initiate ecosystem analysis. No automatic file-system monitoring is active in the current environment.

## 📊 10-Point Hermes/UZI Quality Framework

Every skill is scored 0-10 against these production-grade standards (extracted from UZI-Skill 4,860⭐ and TradingAgents 90,219⭐):

| # | Standard | Weight | Check |
|---|---|---|---|
| 1 | Named HARD-GATE blocks | HIGH | Has named+versioned safety gates |
| 2 | Two-stage execution | MED | Separates mechanical from judgment phases |
| 3 | Structured failure artifacts | MED | Defines JSON error contracts |
| 4 | Self-review loop | HIGH | Has review→fix→re-review cycle |
| 5 | Progressive disclosure | LOW | references/ split at 500 lines |
| 6 | Platform-specific files | LOW | CLAUDE.md / CODEX.md variants |
| 7 | Incremental-save + resume | MED | Checkpoint pattern for >2min workflows |
| 8 | Numeric output validation | HIGH | Measurable completion criteria |
| 9 | Assets vs References split | LOW | Separate execution-time vs output-time files |
| 10 | Keep a Changelog | MED | CHANGELOG.md with Added/Changed/Fixed |

**Scoring**: Each standard: 0 (absent), 0.5 (partial), 1.0 (full). Total = sum × weight multiplier. Score ≥ 7 = Production Grade.

## Architecture

```
skill-ecosystem/
├── SKILL.md                    # THIS FILE — main dispatcher
├── references/
│   └── design-patterns.md      # Catalog of proven design patterns
└── (config/, scripts/, quality/ — planned, not yet implemented)
```

## Skill Sources Scanned

| Source | Path | Type |
|--------|------|------|
| Agent Skills | `~/.agents/skills/` | Direct + symlinks |
| Plugin Cache | `~/.zcode/cli/plugins/cache/` | Plugin-installed |
| PM Skills | `~/dshProject/pm-skills/` | External repo (symlinked) |
| Understand Anything | `~/.understand-anything/` | External plugin |

## Commands

### `scan [--deep]`
Full ecosystem scan. With `--deep`, also reads SKILL.md bodies to analyze content overlap.
- Outputs: `config/ecosystem.yaml` (updated registry), scan report to stdout
- Reads: All SKILL.md files across 4 sources
- Time: ~30s for basic, ~120s for deep scan

### `merge <cluster-name>`
Merge a specific cluster. Supported clusters (from ecosystem.yaml `merges`):
- `design-ui` — 8 design skills → 3 (design-system + stitch + image-to-code)
- `understand` — 8 understand skills → 4 (understand + explore + dashboard + knowledge)
- `prioritization` — 3 prioritization skills → 1
- `canvas-strategy` — 3 canvas skills → 1
- `gtm-planning` — 4 GTM skills → 2
- `unified-strategy` — 3 strategy framework skills → 1
- `market-competitive-intelligence` — 4 market research skills → 2
- `skill-creator` — 2+1 skill creator skills → 1
- `all` — execute all merges in priority order

### `upgrade <skill-name|all>`
Upgrade skill(s) to v4 standard. Checks for:
- Required frontmatter fields (version, tags, category, related_skills)
- Required body sections (When to Use, When NOT to Use, Safety & Guardrails, Failure Modes, Completion Criteria)
- TDD test prompts
- CSO-optimized description
- Anti-rationalization guards

### `learn`
Trigger the auto-learning engine:
1. Scan all skill sources for patterns not yet in `references/design-patterns.md`
2. Extract novel frontmatter fields, section types, instruction patterns
3. Propose pattern additions (user review before committing)
4. Check if v4 standard needs amendment

### `clean`
Cleanup pass:
1. Identify deprecated stubs pointing to merged skills (can be removed after 90 days)
2. Find orphaned symlinks (target missing)
3. Detect low-content skills (< 30 lines, no unique logic)
4. Report disk usage and redundancy metrics

### `health`
Run `quality/ecosystem-check.sh`:
- Validate all symlinks resolve
- Check all SKILL.md have required frontmatter
- Verify cross-references (related_skills point to real skills)
- Report broken chains and inconsistencies

### `score [skill-name|all]`
Score skill(s) against the 10-point Hermes/UZI Quality Framework:
- Named HARD-GATE blocks → Gate coverage %
- Two-stage execution → Phase separation check
- Structured failure artifacts → JSON contract presence
- Self-review loop → Review→fix→re-review pattern
- Numeric output validation → Measurable criteria check
- Output: scored report with per-skill gap analysis and concrete upgrade steps
- With `--fix`: auto-apply fixes for gaps scored < 0.5

## Workflow: Full Ecosystem Optimization

When the user asks for a full optimization:

1. **SCAN** — Run `scripts/scan-skills.sh --deep` to build/update the registry
2. **DETECT** — Run `scripts/detect-duplicates.py` to score overlap clusters
3. **REPORT** — Present findings: duplicates found, merge recommendations, estimated savings
4. **CONFIRM** — Ask user which clusters to merge (or "all")
5. **MERGE** — Execute each merge:
   a. Read source skills
   b. Create unified meta-skill with sub-modes
   c. Replace originals with deprecation stubs
   d. Update ecosystem.yaml
6. **LEARN** — Extract any new patterns discovered during merge
7. **CLEAN** — Remove dead references, update cross-links
8. **HEALTH** — Final validation pass

## Safety Rules

1. **NEVER delete a skill file.** Always replace with a deprecation stub that redirects to the new location.
2. **NEVER modify external repos.** PM skills in `~/dshProject/pm-skills/` are symlinks to external repos — create new merged files in agents/skills/ and update symlinks.
3. **ALWAYS backup ecosystem.yaml before mutation.** The registry is the source of truth.
4. **ALWAYS run health check after any merge.** Validate all cross-references resolve.

## Failure Modes & Recovery

| Symptom | Likely Cause | Recovery |
|---------|-------------|----------|
| Symlink target missing | External repo moved/deleted | Re-link or mark as orphaned |
| Merged skill missing sub-mode content | Incomplete merge execution | Re-run merge for that cluster |
| Cross-reference broken | Skill renamed without updating related_skills | Run health check to find and fix |
| ecosystem.yaml desync | Manual edits without scan | Re-run `scan --deep` |
| fswatch not found | Dependency missing | `brew install fswatch` or fall back to polling |

## Completion Criteria

A full optimization is complete when:
- [ ] `ecosystem.yaml` registry is up to date
- [ ] All merge targets have been processed
- [ ] All deprecation stubs are in place
- [ ] Health check passes with 0 errors
- [ ] New design patterns cataloged in references/design-patterns.md
- [ ] Merge report saved to `config/merge-report-{date}.yaml`
