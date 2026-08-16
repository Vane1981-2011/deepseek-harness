# Agent Note: Zhixi (智析) Profile Bundle

Status: implemented

English | [中文](2026-08-14-zhixi-profile-bundle.zh.md)

## Problem

The Python code runtime (`dsh-code-runtime-python`) and the local toolchain context (`dsh-toolchain-context`) were built and tested but mounted nowhere runnable: both are opt-in capabilities that a profile must wire. The shipped profiles (`headless`, `web`) mount the TypeScript worker-thread runtime and no toolchain context, so a local deployment aimed at the akshare/financial skills — which want a local `python3`, local Ollama, and local CLI awareness — had no launchable composition. The migrated 122-skill catalog and the two guards (quality, security) were reachable only through the generic surfaces, with no single profile tying the local stack together under one persona.

## Decision

Add `packages/bundle/zhixi`, a one-shot bundle registered as the `zhixi` profile (`PROFILE_TEMPLATES` gains `zhixi: ['@deepseek-ai/dsh-base', '@deepseek-ai/dsh-zhixi']`). Its `cordis.patch.yml` layers over `dsh-base`:

- `system-prompt` persona — the 智析 identity: a full-stack analysis intellect centered on financial investment and strategic decision-making, naming five capability domains (financial investment, strategic decision, deep reasoning, code engineering, content delivery) and five working laws, templated with `{{model}}`/`{{cwd}}`. It names domains, not the 122 skills, because the persona rides every request and the `skill` tool loads specific skills on demand. It also self-routes its execution posture by task type (严谨 / 创造 / 标准), the persona-only soft adaptation available on every surface; the overlays below force one posture at the config level.
- `tools.mode: code` — the model-facing surface collapses to `run_code` with the Python SDK.
- `insert code-runtime` — `dsh-code-runtime-python`, so `run_code` programs run in a real local `python3`.
- `insert toolchain-context` — one CLI-availability snapshot per session.
- `insert headless-startup` + `headless-runner` — the reused `dsh-headless` one-shot pair (config `{task}` from `headlessStartup`), so the bundle adds no runner or startup code of its own.
- Two mode overlays — `ptc.cordis.yml` swaps the persona to the rigorous 智析·严谨 variant AND raises the `llm-deepseek` `reasoningEffort` to `max` (the numbers-must-not-be-wrong mode pays the deeper-thinking cost; the user's `llm-deepseek:` settings section still wins over the entry config); `creative.cordis.yml` swaps to the delivery-first 智析·创造 variant. Standard and Creative keep the adapter default `high`.
- A global home patch — `global.cordis.yml` is the reference for `$DSH_HOME/cordis.patch.yml`, which auto-adapts every surface (Web, headless) to the standard 智析 persona plus `memory-context` and `toolchain-context`, while deliberately omitting the Python runtime and mode overlays so the Web surface's TypeScript runtime is not displaced. `memory-context` and `toolchain-context` join the CLI dependencies (beside `time-context`/`tmux-context`) so the home patch resolves from any profile.

The bundle is a patch carrier (`src/index.ts` is `export {}`), mirroring `dsh-base`; its invariant companion registers no runtime check for the same reason. `dsh --profile zhixi "task"` boots the ordinary one-shot runner under Python Code Mode.

## Alternatives considered

**Duplicate the headless runner/startup.** A full new runner would re-ship ~100 lines of one-shot driver logic for no behavioral delta; the runner and startup are already generic over the profile's persona, tool mode, and code runtime, so reuse is exact.

**Mount toolchain-context into dsh-base.** The base bundle intentionally leaves context plugins (`time-context`, `tmux-context`, `toolchain-context`) opt-in, because a CLI-availability snapshot is noise for non-local deployments; the profile is the correct mount point.

**Make the headless profile runtime-selectable via env.** A runtime swap is a whole-deployment choice (the code-execution seam is singular), not a per-invocation flag; a dedicated profile names the choice explicitly and keeps the composition auditable in one patch file.

## Consequences

`dsh --profile zhixi` is a launchable local Python deployment: 智析 persona, Python `run_code`, local toolchain awareness, the two guards, local Ollama, and the 122-skill catalog. The profile swaps out the TypeScript runtime entirely (singular seam), so it is the Python counterpart of `headless`, not an additive overlay. No tool schema, wire format, or durable session format changes.
