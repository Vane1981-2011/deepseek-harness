# Agent Note: 智析 Profile Bundle

Status: implemented

[English](2026-08-14-zhixi-profile-bundle.md) | 中文

## 问题

Python 代码运行时（`dsh-code-runtime-python`）与本地工具链上下文（`dsh-toolchain-context`）已构建并测试，但没有挂载到任何可运行组合：二者都是必须由 profile 接线的按需能力。已发布的 profile（`headless`、`web`）挂载的是 TypeScript worker-thread 运行时且没有工具链上下文，因此面向 akshare／财务技能（想要本地 `python3`、本地 Ollama、本地 CLI 感知）的本地部署没有一个可启动的组合。迁移的 122 技能目录与两个守卫（质量、安全）只能通过通用表面触达，缺少一个在单一 persona 下把本地栈串起来的 profile。

## 决策

新增 `packages/bundle/zhixi`，作为一次性 bundle 注册为 `zhixi` profile（`PROFILE_TEMPLATES` 增加 `zhixi: ['@deepseek-ai/dsh-base', '@deepseek-ai/dsh-zhixi']`）。其 `cordis.patch.yml` 叠加在 `dsh-base` 之上：

- `system-prompt` persona——智析身份：以财务投资与战略决策为核心的全栈分析智体，点明五大能力域（财务投资、战略决策、深度推理、代码工程、内容交付）与五条工作铁律，用 `{{model}}`／`{{cwd}}` 模板化。它点名能力域而非 122 项技能，因为 persona 挂在每次请求上，具体技能由 `skill` 工具按需加载。它还按任务类型自路由执行姿态（严谨／创造／标准），是每个 surface 都可用的、仅 persona 层的软自适应；下面的 overlay 在配置层强制单一姿态。
- `tools.mode: code`——面向模型的表面收敛为带 Python SDK 的 `run_code`。
- `insert code-runtime`——`dsh-code-runtime-python`，使 `run_code` 程序在真实本地 `python3` 中运行。
- `insert toolchain-context`——每次会话一次 CLI 可用性快照。
- `insert headless-startup` + `headless-runner`——复用的 `dsh-headless` 一次性对（配置 `{task}` 来自 `headlessStartup`），因此该 bundle 不添加自己的 runner 或 startup 代码。
- 两个模式 overlay——`ptc.cordis.yml` 把 persona 换成严谨的智析·严谨变体，并把 `llm-deepseek` 的 `reasoningEffort` 提升到 `max`（「数字不能错」模式支付更深思考的代价；用户的 `llm-deepseek:` 设置段仍优先于该入口配置）；`creative.cordis.yml` 换成交付优先的智析·创造变体。标准与创造保持 adapter 默认 `high`。
- 一个全局 home 补丁——`global.cordis.yml` 是 `$DSH_HOME/cordis.patch.yml` 的参考，让每个 surface（Web、headless）自动以标准智析 persona 加 `memory-context` 与 `toolchain-context` 启动，同时有意不含 Python 运行时与模式 overlay，从而不顶掉 Web surface 的 TypeScript 运行时。`memory-context` 与 `toolchain-context` 加入 CLI 依赖（与 `time-context`/`tmux-context` 并列），使 home 补丁可从任意 profile 解析。

该 bundle 是补丁载体（`src/index.ts` 为 `export {}`），与 `dsh-base` 一致；其 invariant 伴生出于同样原因不注册运行时检查。`dsh --profile zhixi "task"` 在 Python Code Mode 下启动普通的一次性 runner。

## 已考虑的替代方案

**复制 headless 的 runner/startup。** 一个全新的 runner 会为无行为差异而重复约百行一次性驱动逻辑；runner 与 startup 已经对 profile 的 persona、工具模式与代码运行时通用，因此复用是精确的。

**把 toolchain-context 挂载进 dsh-base。** base bundle 有意让上下文插件（`time-context`、`tmux-context`、`toolchain-context`）保持按需，因为对非本地部署而言 CLI 可用性快照是噪声；profile 才是正确的挂载点。

**用环境变量让 headless profile 运行时可选。** 运行时切换是整个部署的选择（代码执行缝是单数的），而非每次调用的开关；一个专门的 profile 显式命名该选择，并让组合在单个补丁文件里可审计。

## 后果

`dsh --profile zhixi` 是一个可启动的本地 Python 部署：智析 persona、Python `run_code`、本地工具链感知、两个守卫、本地 Ollama 与 122 技能目录。该 profile 完全换掉了 TypeScript 运行时（单数缝），因此它是 `headless` 的 Python 对应物，而非叠加层。无任何工具 schema、线格式或持久会话格式变化。
