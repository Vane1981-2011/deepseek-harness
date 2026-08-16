# Agent Note: Security Guard

Status: implemented

English | [中文](2026-08-14-security-guard.zh.md)

## Problem

The `security-scanner` skill (ported into `.agents/skills/`) is a knowledge body the model must remember to invoke: it names fictional slash commands (`/sec scan`, `/sec keys`) that the harness never registered, and its OWASP Top 10 coverage depends on the model choosing to trigger it before code is committed or merged. The two checks that are genuinely deterministic and high-signal — hardcoded credentials and injection/execution sinks — are exactly what a model does not reliably self-catch in the code it just wrote. The harness had a `code-quality-guard` precedent for turning a distilled skill into an executable loop-hygiene guard, but no security counterpart.

## Decision

Add `packages/guard/security-guard`, a loop-hygiene guard in the `guard/` family and the executable core of `security-scanner`. It listens on `tools/post-execute` for code-writing tool calls (`write` and `edit` by default), scans the written payload (a `write`'s `content`, an `edit`'s `new_string`) with a deterministic heuristic, and — once per code-writing burst — injects an advisory review through the post-execute decision's `additionalContexts`.

The deterministic scan matches nine patterns, one finding per line, capped at `maxFindings` and head-truncated at `snippetChars`, grouped under two rules:

- **S1 hardcoded secret** — a credential literal with a known format or a named assignment: AWS access key (`AKIA…`), GitHub token (`ghp_…`/`gho_…`/`ghs_…`/`ghu_…`/`ghr_…`), LLM API key (`sk-…`/`sk-ant-…`), a `-----BEGIN … PRIVATE KEY-----` block, or a named `apiKey`/`secret`/`password`/`token` assigned a quoted literal of 8+ characters.
- **S2 unsafe pattern** — a sink that invites an injection/execution/crypto hazard: `eval(`/`exec(`, `shell=True`, `md5(`/`sha1(`, or `.innerHTML =`.

Every review also carries a distilled six-pattern security checklist (secrets, injection, execution, crypto, output, access & trust — mapping to the OWASP Top 10 categories) so the semantic questions the scan cannot decide are surfaced exactly when the agent is looking at freshly written code.

The guard is advisory, never vetoes or rewrites a call, and keys its once-per-burst flag on a `WeakMap<Agent, boolean>` reset by a user message. The `src/invariant.ts` companion registers no runtime check (the review state is private to one post-execute listener), matching the empty-installer convention the `verify-package-invariants` gate requires.

## Alternatives considered

**Keep `security-scanner` as a skill only.** A body the model must remember to trigger is the failure it exists to prevent; a guard fires structurally at the moment code is written, which is also the moment the model can still cheaply fix the finding.

**Fold the checks into `code-quality-guard`.** The two guards share the burst/plumbing skeleton but differ in signal and audience: quality failures (unit/scale, string-replace parsing) are correctness risks, while security findings are credential-exposure and injection hazards with a distinct checklist and a different escalation posture. One plugin would blur the two and force a single config surface over two sets of patterns.

**Block on findings.** `PostToolDecision` supports `block`, but the scan is heuristic (pattern matches, not proven vulnerabilities, with acknowledged false positives such as test fixtures); a false block would stall the loop, so the guard stays advisory and the checklist carries the semantic checks.

**Add entropy detection and CVE correlation.** High-entropy-string detection is noisy without a length/location context, and dependency CVE correlation is network-dependent; both stay in the `security-scanner` skill as on-demand analysis. The known credential formats cover the high-signal subset deterministically.

## Consequences

The guard mounts once per profile in the base bundle patch and injects one bounded review per burst, sitting alongside `code-quality-guard` (quality) with no overlap in findings. The `security-scanner` skill remains the on-demand surface for the non-deterministic work (SAST toolchain, boundary analysis, CVE correlation). Neither change alters a tool schema, wire format, or durable session format.
