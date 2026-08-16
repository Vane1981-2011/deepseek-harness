# @deepseek-ai/dsh-code-quality-guard

English | [中文](README.zh.md)

An advisory code-quality review, not a model-facing tool: it never appears in the tool list, never vetoes or rewrites a call, and adds exactly one behavior — it watches each agent's code-writing tool calls (`write` and `edit` by default), runs a deterministic heuristic scan over the written payload for two high-signal failure patterns (fixed-label string-replace parsing, hardcoded unit/scale magnitudes), and once per code-writing burst injects a review notice carrying the scan's concrete findings plus a distilled six-pattern checklist for the semantic checks no static scan can decide. The decision (fix a finding, re-check a semantic pattern, or conclude) stays entirely with the model. Decision record: [the code-quality-guard Agent Note](../../../.agents/notes/implemented/feature/2026-08-14-code-quality-guard-and-superpowers-skills.md).

## Config

```yaml
- id: code-quality-guard
  name: '@deepseek-ai/dsh-code-quality-guard'
  config:
    include: [write, edit]      # default; tool-name patterns whose payload is scanned
    exclude: []                 # tool-name patterns transparent to the guard
    maxFindings: 6              # default; cap on findings quoted in one review
    snippetChars: 140           # default; cap on a matched line quoted per finding
```

`maxFindings` and `snippetChars` fail loud at plugin load: anything but an integer >= 1 throws, never a silent fall-back. `include`/`exclude` entries support `*` wildcards and are predicates over whatever tools exist at call time, not references to registry entries — a pattern matching no currently registered tool is NOT an error.

## Scan and checklist

The deterministic scan matches two patterns, one finding per line, capped at `maxFindings`:

- **R2.2 string-replace parse** — `.replace('label', …)` with a string literal first argument. Extracting structure by replacing a fixed label assumes the label's exact form; a regex or field parser survives label variation.
- **R3.1 hardcoded scale** — a bare magnitude literal of a common unit scale (`10000`, `100000`, `1000000`, `1000000000`, underscore forms). A scale factor written inline hides a unit conversion that must instead be named and sourced.

Every review also carries the full six-pattern checklist (hardcoding, boundary-anchored matching, unit/caliber normalization, structure-first parsing, validation calibration, semantic alignment) so the semantic questions — which no static scan can decide — are surfaced exactly when the agent is looking at freshly written code.

## Burst semantics

- **Once per burst.** The review fires on the first tracked code-writing call after a user message; subsequent `write`/`edit` calls in the same turn are silent. The flag is a `WeakMap<Agent, boolean>`, so it is per-agent and its lifetime is bounded by the agent object.
- **Untracked calls are transparent.** A call excluded by `include`/`exclude` neither scans nor resets the burst, so a bookkeeping tool interleaved into a writing burst does not suppress the review.
- **Payload selection.** A `write` contributes its `content`; an `edit` contributes its `new_string` (the removed `old_string` is not reviewed). Any other payload shape is not scannable and yields no review.
- **Denied calls count.** Detection sits on `tools/post-execute`, which also runs for calls a `tools/pre-execute` listener denied.
- **Calls without an agent are ignored.** A direct `ctx.tools.execute()` caller has no model to review.
- **In-memory only.** A session resumed from persistence starts with a fresh burst flag — the guard is a heuristic nudge, not a logged invariant.

## Review delivery

Reviews ride the post-execute decision's `additionalContexts` (source `{kind: 'plugin', plugin: 'code-quality-guard'}`), never a `content` replacement: the `tool/result` event stays the tool's own output for audit. The loop buffers the context and appends it as an injected `user/message` after the step's tool results, so the review is model-visible, source-attributed, and reconstructable from the session log with no new session event. The guard always delegates via `next()` and prepends its review to the downstream decision's context array (both variants — a blocked call still gets the review).

## Model Experience

### Review with findings

#### What the model sees

After the first `write`/`edit` of a burst, that agent receives a review listing the scan's findings (line, rule, bounded snippet, guidance) followed by the six-pattern checklist.

##### Review notice

```markdown
Code-quality guard reviewed the just-written code. Heuristic findings (verify each; the scan is advisory, not a build gate):
- line 1 [R3.1 hardcoded scale] `const scale = 1000000;` → name the unit/scale factor as a sourced constant; align units before cross-source comparison
- line 2 [R2.2 string-replace parse] `const year = title.replace("年度报告", "");` → extract structured values with a regex or parser, not a fixed-label string replace

Re-check the just-written code against the six code-quality failure patterns before continuing:
1. Hardcoding — …
```

#### Token effect

One review per burst, bounded by `maxFindings` and `snippetChars`. The fixed checklist is constant; only the findings vary with the payload.

#### KV Cache effect

Append-only; newly visible content follows the reusable request prefix and does not invalidate existing KV-cache entries.

## Known Limitations and Deferred Work

- **Two deterministic checks only** — the scan flags string-replace parsing and hardcoded scale magnitudes; the remaining four patterns (general hardcoding, boundary anchoring, structure-first parsing, validation calibration) ride the checklist as semantic guidance, not static findings.
- **Heuristic and advisory** — findings are pattern matches, not proven defects; the guard never blocks, and escalating to `block` is not implemented.
- **No file re-read** — the guard scans only the arguments of the writing tool call; code written through `bash` (heredocs, `tee`, scripts) is invisible unless its tool is added to `include`.
- **Compaction does not reset bursts** — a burst spanning a compaction checkpoint keeps its flag.
- **Language-agnostic by design** — the patterns are method-name and literal heuristics, so per-language AST analysis (which would raise precision) is deferred pending evidence of need.
