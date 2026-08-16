# Agent Note: Cross-Platform Skill Consolidation (WorkBuddy)

Status: implemented

English | [中文](2026-08-14-cross-platform-skill-consolidation-workbuddy.zh.md)

## Problem

The zcode migration brought the zcode copy of the skill ecosystem into the repository, but the WorkBuddy platform (`~/.workbuddy/skills/`) carries a divergent second copy of many of the same skills. The two copies have drifted: the same skill name resolves to different versions, completeness, and quality-gate levels, so the repository could not tell which copy was authoritative.

## Decision

Enumerate both name sets, compute the exact-name intersection plus semantic near-matches, and for each pair read both sides and keep the better one by completeness, version, and quality-gate level. Four clear winners — where the WorkBuddy copy is substantially richer — replace the weaker repository copy:

| Repository name (kept) | WorkBuddy source | Before → after (lines) | Reason |
|---|---|---|---|
| `weread-skills` | `weread-skills` | 107 → 406 | adds Obsidian note generation and cookie refresh (v3.0.0) |
| `tax-risk-indicators` | `tax-risk-early-warning-engine` | 485 → 594 | 15 construction-industry indicators, three-zone thresholds, JSON output (enhanced) |
| `picture-book-creator` | `picture-book-pipeline` | 265 → 529 | 7 work types, 4 character systems, 5 layout modes (v3.5.0, enhanced) |
| `video-production-suite` | `video-production-pipeline` | 128 → 881 | Remotion pipeline with 认识→模仿→创新→超越 methodology (v4.0.0, enhanced) |

The repository skill name is kept in every case so existing cross-references stay valid; only the body and description are upgraded. The WorkBuddy copy's platform coupling is stripped — the `zcode:` frontmatter field, the trailing "executor 角色 / zcode-embedding-standard" appendix, and `~/.workbuddy/…` path references — so the upgraded skills name no WorkBuddy-only resource.

The remaining overlap pairs are kept as the repository copy: `first-principles-reasoning` (repository v3.6 outranks WorkBuddy v2.0.0), and `cangjie-skill`, `contract-risk-scanner`, `investment-risk-engine`, `creative-origin-engine` are within a few lines of each other with no clear winner. `industry-analysis-assistant` has no WorkBuddy counterpart, and `unified-risk-engine` already subsumes WorkBuddy's `risk-assessment-matrix`.

## Alternatives considered

**Rename to the WorkBuddy names.** Renaming would break the repository's own cross-references (`unified-risk-engine`, `contract-risk-scanner`, `audit-engineer-agent` name the replaced skills); keeping the repository name preserves compatibility at the cost of a slightly different name from the WorkBuddy source.

**Import every WorkBuddy-unique skill.** The request scoped to comparing same skills; WorkBuddy-unique skills (code-review-enhanced, ast-refactor-engine, predictive-bug-detection, and so on) are a separate migration decision, not a same-skill comparison.

## Consequences

Four skills gained substantially richer bodies with no catalog-size change and no cross-reference breakage. The repository remains the single authoritative copy; WorkBuddy-specific coupling is absent from the upgraded bodies.
