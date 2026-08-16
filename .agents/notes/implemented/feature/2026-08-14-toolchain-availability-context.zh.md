# Agent Note: 工具链可用性上下文

Status: implemented

[English](2026-08-14-toolchain-availability-context.md) | 中文

## 问题

代码生成会话会浪费模型回合去探测有哪些 CLI 存在：模型运行 `which`／`command -v`，或者只在某次调用失败时才发现工具缺失。机器的工具链是稳定且可一次获知的，但此前没有任何东西把它提前呈现给模型。

## 决策

新增 `packages/context/toolchain-context`，一个按需启用的上下文插件，与 `tmux-context` 同构。在第一个回合的第一步，它通过 `ctx.shell` 执行器对精选工具列表（`git`、`gh`、`node`、`pnpm`、`npm`、`python3`、`uv`、`pipx`、`docker`、`ffmpeg`、`ollama`、`tesseract`、`pandoc`、`jq`、`brew`、`fswatch`）运行一次 `command -v` 探测，并追加一条 `snapshot` 形式的 `user/message`，列出可用与缺失的 CLI。每个 agent 只探测一次（`WeakMap<Agent, boolean>`），在 `step === 1` 注入；缺少 shell 缝、查询被拒或非零退出都是无操作，绝不报错。

工具名在被内插进单条探测命令行之前，会快速失败地校验为裸可执行令牌（`[A-Za-z0-9][A-Za-z0-9._-]*`，不得重复）。该包在宿主程序中构建（`tsconfig.host.json`），但不被基础 bundle 挂载，与 `time-context`、`tmux-context` 的按需启用姿态一致。

## 已考虑的替代方案

**每个回合探测或按刷新间隔探测。** 工具链在进程生命周期内是稳定的，每回合探测只会重复 spawn shell 并重复注入未变化的摘要；每次会话一次就是全部价值。

**每个工具单独 spawn。** 单条 `for t in …` 探测只需一个进程而非每个工具一个，并让注入的摘要保持确定形态。

**默认挂载到基础 bundle。** 上下文插件保持按需启用，这样没有 shell 缝或使用定制工具链的部署不必为此探测付出代价；由 profile 显式挂载。

## 后果

该插件已构建并可用，但在某个 profile 挂载之前处于未激活状态。注入的摘要是静态的每会话快照：会话中途安装的工具要等到新会话才可见，且只检查存在性，不检查版本或能力。
