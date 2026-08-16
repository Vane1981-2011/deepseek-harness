# @deepseek-ai/dsh-security-guard

English | [中文](README.zh.md)

An advisory security review, not a model-facing tool: it never appears in the tool list, never vetoes or rewrites a call, and adds exactly one behavior — it watches each agent's code-writing tool calls (`write` and `edit` by default), runs a deterministic heuristic scan over the written payload for hardcoded secrets and unsafe code patterns, and once per code-writing burst injects a review notice carrying the scan's concrete findings plus a distilled six-pattern security checklist for the semantic checks no static scan can decide. The decision (fix a finding, re-check a semantic pattern, or conclude) stays entirely with the model. It is the executable core of the `security-scanner` skill: deterministic secret/unsafe-pattern detection that runs on every code-writing burst instead of waiting for the model to self-trigger a `/sec` command. Decision record: [the security-guard Agent Note](../../../.agents/notes/implemented/feature/2026-08-14-security-guard.md).

## Config

```yaml
- id: security-guard
  name: '@deepseek-ai/dsh-security-guard'
  config:
    include: [write, edit]      # default; tool-name patterns whose payload is scanned
    exclude: []                 # tool-name patterns transparent to the guard
    maxFindings: 6              # default; cap on findings quoted in one review
    snippetChars: 140           # default; cap on a matched line quoted per finding
```

`maxFindings` and `snippetChars` fail loud at plugin load: anything but an integer >= 1 throws, never a silent fall-back. `include`/`exclude` entries support `*` wildcards and are predicates over whatever tools exist at call time, not references to registry entries — a pattern matching no currently registered tool is NOT an error.

## Scan and checklist

The deterministic scan matches nine patterns, one finding per line, capped at `maxFindings`, grouped under two rules:

- **S1 hardcoded secret** — a credential literal with a known format or a named assignment: AWS access key (`AKIA…`), GitHub token (`ghp_…`/`gho_…`/`ghs_…`/`ghu_…`/`ghr_…`), LLM API key (`sk-…`/`sk-ant-…`), a `-----BEGIN … PRIVATE KEY-----` block, or a named `apiKey`/`secret`/`password`/`token` assigned a quoted literal of 8+ characters.
- **S2 unsafe pattern** — a sink that invites an injection/execution/crypto hazard: `eval(`/`exec(`, `shell=True`, `md5(`/`sha1(`, or `.innerHTML =`.

Every review also carries the full six-pattern security checklist (secrets, injection, execution, crypto, output, access & trust — mapping to the OWASP Top 10 categories) so the semantic questions — which no static scan can decide — are surfaced exactly when the agent is looking at freshly written code.

## Burst semantics

- **Once per burst.** The review fires on the first tracked code-writing call after a user message; subsequent `write`/`edit` calls in the same turn are silent. The flag is a `WeakMap<Agent, boolean>`, so it is per-agent and its lifetime is bounded by the agent object.
- **Untracked calls are transparent.** A call excluded by `include`/`exclude` neither scans nor resets the burst, so a bookkeeping tool interleaved into a writing burst does not suppress the review.
- **Payload selection.** A `write` contributes its `content`; an `edit` contributes its `new_string` (the removed `old_string` is not reviewed). Any other payload shape is not scannable and yields no review.
- **Denied calls count.** Detection sits on `tools/post-execute`, which also runs for calls a `tools/pre-execute` listener denied.
- **Calls without an agent are ignored.** A direct `ctx.tools.execute()` caller has no model to review.
- **In-memory only.** A session resumed from persistence starts with a fresh burst flag — the guard is a heuristic nudge, not a logged invariant.

## Review delivery

Reviews ride the post-execute decision's `additionalContexts` (source `{kind: 'plugin', plugin: 'security-guard'}`), never a `content` replacement: the `tool/result` event stays the tool's own output for audit. The loop buffers the context and appends it as an injected `user/message` after the step's tool results, so the review is model-visible, source-attributed, and reconstructable from the session log with no new session event. The guard always delegates via `next()` and prepends its review to the downstream decision's context array (both variants — a blocked call still gets the review).

## Model Experience

### Review with findings

#### What the model sees

After the first `write`/`edit` of a burst, that agent receives a review listing the scan's findings (line, rule, bounded snippet, guidance) followed by the six-pattern checklist.

##### Security review notice

```markdown
Security guard reviewed the just-written code. Heuristic findings (verify each; the scan is advisory, not a build gate):
- line 1 [S1 hardcoded secret (AWS access key)] `AWS_KEY = "AKIAIOSFODNN7EXAMPLE"` → resolve the credential from the credentials seam or env, never a literal
- line 2 [S2 unsafe pattern (arbitrary exec)] `eval(user_input)` → never eval/exec untrusted input; prefer a safe parser or a fixed allowlist

Re-check the just-written code against the six security failure patterns before continuing:
1. Secrets — …
```

#### Token effect

One review per burst, bounded by `maxFindings` and `snippetChars`. The fixed checklist is constant; only the findings vary with the payload.

#### KV Cache effect

Append-only; newly visible content follows the reusable request prefix and does not invalidate existing KV-cache entries.

## Known Limitations and Deferred Work

- **Nine deterministic patterns only** — the scan flags credential literals and four unsafe sink classes; the remaining OWASP categories (access control, misconfiguration, vulnerable components, logging) ride the checklist as semantic guidance, not static findings.
- **Heuristic and advisory** — findings are pattern matches, not proven vulnerabilities; the guard never blocks, and escalating to `block` is not implemented.
- **No file re-read** — the guard scans only the arguments of the writing tool call; code written through `bash` (heredocs, `tee`, scripts) is invisible unless its tool is added to `include`.
- **No entropy or CVE analysis** — high-entropy-string detection and dependency CVE correlation (both in the `security-scanner` skill) are noisy or network-dependent and stay deferred; the credential formats cover the high-signal subset.
- **Language-agnostic by design** — the patterns are literal and method-name heuristics, so per-language AST/SAST analysis (bandit, eslint-plugin-security, gosec) is deferred pending evidence of need.
