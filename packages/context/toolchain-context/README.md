# @deepseek-ai/dsh-toolchain-context

English | [中文](README.zh.md)

An opt-in request-preparation context plugin that probes the local CLI toolchain once per session and appends a compact, source-attributed summary of what is and is not installed, so the model spends no tool calls discovering which CLIs are available. The plugin runs one `command -v` pass through the `ctx.shell` executor on the first step of a session and injects nothing more; an absent shell seam, a rejected query, or a nonzero exit is a no-op, never an error. Decision record: [the toolchain-availability-context Agent Note](../../../.agents/notes/implemented/feature/2026-08-14-toolchain-availability-context.md).

## Config

```yaml
- id: toolchain-context
  name: '@deepseek-ai/dsh-toolchain-context'
  config:
    tools: [git, gh, node, pnpm, npm, python3, uv, pipx, docker, ffmpeg, ollama, tesseract, pandoc, jq, brew, fswatch]
```

`tools` lists the CLIs to probe; omission uses the curated default above. A tool name must be a bare executable token (`[A-Za-z0-9][A-Za-z0-9._-]*`) and must not repeat; anything else fails plugin load rather than interpolating unsafely into the probe line.

## Behavior

- **Once per session** — the first step of the first turn probes and injects; later turns are silent. The toolchain is stable for the process lifetime, so there is no refresh scheduling.
- **One shell pass** — every tool is probed with a single `for t in …; do command -v …; done`, not one spawn per tool.
- **Opt-in** — like `time-context` and `tmux-context`, the plugin is built but not mounted by the base bundle; a profile mounts it explicitly.

## Model Experience

### The injected context

#### What the model sees

On the first step of a session, the model receives a `snapshot`-form context message listing the available and missing CLIs:

##### Toolchain availability snapshot

```markdown
Toolchain availability (this machine):
available: git, gh, node, pnpm, npm, python3, uv, docker, ffmpeg, ollama, tesseract, pandoc, jq, brew, fswatch
missing: (none)
```

#### Token effect

One small fixed-shape message per session; its length is bounded by the configured tool list.

#### KV Cache effect

Append-only; the injected message follows the reusable request prefix and does not invalidate existing KV-cache entries.

## Known Limitations and Deferred Work

- **Static snapshot** — availability is read once and never refreshed; a tool installed mid-session is invisible until a new session.
- **No version probing** — only presence (`command -v`) is checked, not versions or capabilities; a stale or broken binary still reads as `available`.
- **`command -v` semantics** — aliases and shell functions are not resolved; the probe reflects the non-interactive `PATH`, not a login shell's.
