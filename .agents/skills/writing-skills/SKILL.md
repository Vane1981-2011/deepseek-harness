---
name: writing-skills
description: Use when creating a new skill, editing an existing skill, or verifying a skill works before deployment
---

# Writing Skills

Writing skills is test-driven development applied to process documentation: write a pressure scenario with a subagent (the test), watch it fail without the skill (baseline), write the skill, watch the scenario pass, then close loopholes. Required background: understand `test-driven-development` first — that skill defines the red-green-refactor cycle this one adapts to documentation.

## What a Skill Is

A skill is a reference guide for a proven technique, pattern, or tool that future agents can find and apply. Skills are reusable techniques; they are **not** narratives about how you solved a problem once.

## TDD Mapping

| TDD concept | Skill creation |
|---|---|
| Test case | Pressure scenario with a subagent |
| Production code | The skill document (SKILL.md) |
| RED | Run the baseline scenario without the skill; document the exact rationalizations verbatim |
| GREEN | Write a minimal skill addressing those specific violations |
| REFACTOR | Close loopholes while maintaining compliance; re-verify |

## When to Create a Skill

Create when the technique was not intuitively obvious, you would reference it again, it applies broadly, or others would benefit. Do **not** create for one-off solutions, standard practices documented elsewhere, project-specific conventions (put those in the project instructions), or mechanical constraints (if a regex or validation can enforce it, automate it — save documentation for judgment calls).

## SKILL.md Structure

Frontmatter has two required fields, `name` (letters, numbers, hyphens) and `description`. The description states **only** when to use the skill — never a summary of its process. A description that summarizes the workflow lets the agent follow the summary and skip the body:

```yaml
# ❌ BAD: summarizes the workflow — the agent follows this instead of reading
description: Use for TDD - write test first, watch it fail, write minimal code, refactor

# ✅ GOOD: triggering conditions only
description: Use when implementing any feature or bugfix, before writing implementation code
```

The body leads with an overview (the core principle in one or two sentences), then when-to-use, then the core pattern, a quick-reference table, and common mistakes. Keep heavy reference (100+ lines) and reusable tools in separate files; keep principles inline.

## Skill Discovery Optimization

- **Rich description** — start with "Use when…", describe the *problem* (race conditions, inconsistent behavior), not language-specific symptoms, and write in the third person.
- **Keyword coverage** — use the words an agent would search for: error messages, symptoms, synonyms, and actual tool/command names.
- **Token efficiency** — frequently loaded skills stay under a few hundred words; move details to `--help` or a cross-referenced skill; compress examples.
- **Cross-references** — name the skill with an explicit requirement marker (`**REQUIRED:** use test-driven-development`), never an `@`-link that force-loads a file.

## Match the Form to the Failure

| Baseline failure | Right form | Wrong form |
|---|---|---|
| Skips a rule under pressure (knows better, does it anyway) | Prohibition + rationalization table + red flags | Soft guidance ("prefer…", "consider…") |
| Complies, but output has the wrong shape | Positive recipe: state what the output *is*, its parts in order | Prohibition list ("don't restate") |
| Omits a required element | Structural: a REQUIRED field in the template | Prose reminder near the template |
| Behavior depends on a condition | Conditional on an observable predicate | Unconditional rule + exemption clauses |

Prohibitions backfire on shaping problems: under a competing incentive, an agent negotiates with "don't X". A recipe leaves nothing to negotiate. Do not add nuance clauses ("don't X unless it matters") or exemption clauses — express a real exception as its own conditional.

## Bulletproofing Discipline Skills

For skills that enforce discipline, close every loophole explicitly (forbid the specific workarounds, not just the rule), add a foundational "violating the letter is violating the spirit" line, build a rationalization table from the baseline failures, and add a red-flags list for self-checking.

## Testing

**Discipline skills** are tested with pressure scenarios (time, sunk cost, authority, exhaustion) — does the agent comply under maximum pressure? **Technique skills** with application and variation scenarios. **Reference skills** with retrieval and gap tests. Always include a no-guidance control: if the control does not exhibit the failure, there is nothing to fix.

Micro-test wording before full scenarios: one fresh-context sample per call, 5+ reps per variant, and read every flagged match manually — template echoes masquerade as hits. When guidance lands, reps converge on the same shape; five different interpretations means the wording is not binding.

## Anti-Patterns

- Narrative examples ("in session 2025-10-03 we found…") — too specific to reuse
- Multi-language dilution (the same example in five languages) — mediocre, hard to maintain
- Code in flowcharts — cannot be copy-pasted
- Generic labels (`helper1`, `step3`) — labels should carry meaning

## Deploy

After writing any skill, stop and verify it before moving on — do not batch-create untested skills. The red-green-refactor cycle above is what "complete" means for a skill.
