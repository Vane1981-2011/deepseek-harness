# Agent Note: zhixi Real-Model Performance Baseline

Status: implemented

English | [中文](2026-08-17-zhixi-performance-baseline.zh.md)

## Problem

The 智析 (zhixi) profile had correctness coverage (unit, loader-composition, keyless end-to-end, and one real-model run) but no performance baseline: "is it fast enough?" and "has it regressed?" were unanswerable. A baseline measurement was requested before any optimization talk, because optimizing without a measured baseline is speculation.

## Decision

Measure the representative task — pull `000001` financial abstracts through akshare via `run_code` — three times with the real DeepSeek model (`dsh --profile zhixi "…"`), and record wall-clock time, step count, and per-step token usage extracted from the persisted session log. Decide **rigor-first**: the multi-step verify-again trajectory is the 严谨 posture working as designed, so no persona trimming, no step-cap prompt, and no reasoning-effort lowering are accepted as optimizations.

Baseline (three runs of the same task):

| Run | Wall clock | Model steps | run_code calls | Uncached input | Output | Cache read | Reasoning |
|---|---|---|---|---|---|---|---|
| 1 | ~47.5s | 5 | 4 | 32,393 | 2,623 | 121,856 | 1,447 |
| 2 | 45.3s | 4 | 3 | 32,790 | 2,689 | 96,256 | 1,047 |
| 3 | 49.4s | 5 | 4 | 3,393 | 3,181 | 145,408 | 1,158 |

Breakdown of run 3's 47s session span: five model steps ≈ 40s of model reasoning, four `run_code` executions ≈ 2.2s total (0.3–0.9s each), and profile boot ≈ 2.4s (wall clock minus session span). The bottleneck is the model's own multi-step verification; akshare and the harness are not.

Re-measure with:

```sh
/usr/bin/time -p pnpm dsh --profile zhixi "<task>"
# then read the newest $DSH_HOME/sessions/<cwd>/<session>/session.jsonl.zstd:
zstd -dc session.jsonl.zstd  # header line + events; assistant/message carries per-step usage
```

## Alternatives considered

**Trim the persona to cut the first-step prompt.** Rejected under rigor-first: the 智析 identity and the five working laws are what produce the verify-before-conclude behavior the baseline is paying for.

**Cap or collapse the model's multi-step trajectory (one-shot prompt, fewer run_code rounds).** Rejected: the extra rounds are where the model catches口径 traps (e.g. `营业收入` vs `营业总收入`), which a faster single pass silently misses.

**Lower the standard reasoning effort below `high`.** Rejected: `high` is already the cheapest reasoning posture that keeps the 严谨 guarantee; `max` (PTC) is deliberately more expensive.

**Gate the baseline in CI.** Rejected: real-model latency is nondeterministic and key-gated; the repo's perf-test philosophy reports measurements without timing assertions, so the baseline is a recorded reference, not a CI contract.

## Consequences

The baseline (~45–50s wall clock, 4–5 model steps, ~2.6–3.2K output tokens, ~1.0–1.4K reasoning tokens per task) is the durable reference for future regression checks; a re-measure that doubles the span or the token spend would now be visible. The rigor-first posture is preserved: no capability, persona, or verification behavior was weakened to reach these numbers.
