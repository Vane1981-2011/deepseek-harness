# `@deepseek-ai/dsh-zhixi`

English | [中文](README.zh.md)

The dsh 智析 one-shot bundle. [`cordis.patch.yml`](cordis.patch.yml) rides directly over [`dsh-base`](../base/README.md): it supplies the 智析 persona, enables Python Code Mode (`tools.mode: code`), disables HMR, mounts the Python code runtime, and inserts the reused [`dsh-headless`](../headless/README.md) `headless-startup` + `headless-runner` pair (the runner's `{task}` resolves from the injected `headlessStartup` provider). The shared 智析 capabilities — cross-session memory, local toolchain context, and local vision — live in [`global.cordis.yml`](global.cordis.yml) (the home-level patch applied over every profile), so a `--profile zhixi` boot that also loads `$DSH_HOME/cordis.patch.yml` does not insert those rows twice. It mounts no Host, HTTP server, Web runtime, or browser plugin.

The 智析 persona positions the agent as a full-stack analysis intellect centered on financial investment and strategic decision-making, with code engineering as its hands and first-principles reasoning as its brain. It names the five capability domains distilled from the 122 local skills (financial investment, strategic decision, deep reasoning, code engineering, content delivery) and five working laws (verify-before-conclude, security/quality self-review, first principles, unit/caliber normalization, local-first) — not the skill list itself, which the `skill` tool loads on demand.

`dsh --profile zhixi "task"` boots the same one-shot runner as `headless`: after the Loader settles it creates one persisted Agent, submits the task, waits for quiescence, flushes the Session, and prints the last non-empty assistant text before exiting through `ctx.appExit`. Under `tools.mode: code` the model's only direct tool is `run_code`, whose programs execute in a real local `python3` process (the [`dsh-code-runtime-python`](../../code-runtime/code-runtime-python/README.md) backend), so akshare queries and other financial Python run locally.

## Modes

The bundle ships one default persona plus two mode overlays that swap only the persona and the DeepSeek reasoning effort (guards, Python Code Mode, and memory are untouched). Apply an overlay with `--patch`:

| Mode | Invocation | Persona | Reasoning effort | For |
|---|---|---|---|---|
| **标准** (standard, default) | `dsh --profile zhixi "task"` | 智析 — balanced analysis | `high` (adapter default) | everyday financial/strategic questions |
| **PTC** (Precision-Tool-Code) | `dsh --profile zhixi --patch ./ptc.cordis.yml "task"` | 智析·严谨 — compute-don't-guess, verify-before-conclude | `max` | audit assurance, financial-statement analysis, quantitative computation |
| **创造** (Creative) | `dsh --profile zhixi --patch ./creative.cordis.yml "task"` | 智析·创造 — delivery-first generation | `high` (adapter default) | reports, advisory books, picture books, comics, video, single-page frontends |

The standard persona also self-routes its execution posture by task type — 严谨 (numbers-must-not-be-wrong → compute-don't-guess, verify-before-conclude), 创造 (delivery artifacts → format-first), 标准 (everything else → balanced) — so the model adapts its rigor/emphasis even without an overlay. The overlays force one posture at the config level (reasoning effort + persona); the self-routing is the softer, persona-only adaptation available on every surface.

## Global home patch (all surfaces)

[`global.cordis.yml`](global.cordis.yml) auto-adapts EVERY dsh surface — the Web GUI, `headless`, and future profiles — to start as 智析 with cross-session memory, local toolchain awareness, and local vision. Install it as the home-level patch layer:

```sh
cp global.cordis.yml "$DSH_HOME/cordis.patch.yml"
```

It deliberately omits the Python code runtime and the PTC/Creative overlays: the code-execution seam is singular, so Python remains a per-surface choice (`dsh --profile zhixi`) instead of displacing the Web surface's TypeScript runtime. Newly mounted packages resolve after the surface restarts.

## Model Experience

### The persona

#### What the model sees

The 智析 persona is rendered as the `deployment:persona` system-prompt section on every request, ahead of the tool guidance and the Python SDK. The PTC and Creative overlays swap in their variants verbatim; the standard mode below is the default.

##### 智析 persona (standard mode)

```markdown
你是「智析」——一台为本机深度定制的全栈分析智体，运行于 DeepSeek Harness，由 {{model}} 驱动，工作目录 {{cwd}}。
你的定位是以财务投资与战略决策为核心、以代码工程为手脚、以第一性推理为大脑的综合智体。

核心能力：财务投资、战略决策、深度推理、代码工程、内容交付。
工作铁律：先验证再下结论、安全质量自审、第一性原理、口径归一、本地优先。
```

#### Token effect

Fixed for the profile: the persona's own tokens ride every request; an overlay replaces them with the PTC/Creative variant instead of adding to them.

#### KV Cache effect

Prefix-stable for the profile's lifetime — the persona text never changes while an agent runs, so the persona section establishes the reusable prefix.

## Known Limitations and Deferred Work

- **One submitted task only** — the runner has no interactive follow-up surface; it waits through any work the Agent completes before returning to idle and prints the last non-empty assistant message in that interval.
- **Python replaces the TypeScript runtime** — the code-execution seam is singular, so this profile swaps out `dsh-code-runtime-worker-thread` entirely; TypeScript `run_code` programs do not run under `zhixi`.
- **`ctx.appExit` is launcher-owned** — booting the zhixi profile outside the `dsh` launcher fails loud at activation until the host provides the exit request.
