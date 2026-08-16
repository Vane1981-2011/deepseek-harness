# Agent Note: Toolchain Availability Context

Status: implemented

English | [中文](2026-08-14-toolchain-availability-context.zh.md)

## Problem

A code-generation session wastes model turns probing which CLIs exist: the model runs `which`/`command -v` or discovers a missing tool only when a call fails. The machine's toolchain is stable and knowable in one pass, but nothing surfaced it to the model up front.

## Decision

Add `packages/context/toolchain-context`, an opt-in context plugin that mirrors `tmux-context`. On the first step of the first turn it runs one `command -v` pass through the `ctx.shell` executor over a curated tool list (`git`, `gh`, `node`, `pnpm`, `npm`, `python3`, `uv`, `pipx`, `docker`, `ffmpeg`, `ollama`, `tesseract`, `pandoc`, `jq`, `brew`, `fswatch`) and appends a `snapshot`-form `user/message` naming the available and missing CLIs. One probe per agent (`WeakMap<Agent, boolean>`), injected at `step === 1`; an absent shell seam, a rejected query, or a nonzero exit is a no-op, never an error.

Tool names are validated fail-loud as bare executable tokens (`[A-Za-z0-9][A-Za-z0-9._-]*`, no duplicates) before they are interpolated into the single probe line. The package is built in the host program (`tsconfig.host.json`) but not mounted by the base bundle, matching the opt-in posture of `time-context` and `tmux-context`.

## Alternatives considered

**Probe per turn or on a refresh interval.** The toolchain is stable for the process lifetime, so a per-turn probe only re-spawns a shell and re-injects an unchanged summary; once per session is the whole value.

**One spawn per tool.** A single `for t in …` pass costs one process instead of one per tool and keeps the injected summary in a deterministic shape.

**Mount by default in the base bundle.** Context plugins stay opt-in so a deployment without a shell seam or with a bespoke toolchain does not pay for the probe; a profile mounts it explicitly.

## Consequences

The plugin is built and available but inactive until a profile mounts it. The injected summary is a static per-session snapshot: a tool installed mid-session is invisible until a new session, and only presence is checked, not versions or capabilities.
