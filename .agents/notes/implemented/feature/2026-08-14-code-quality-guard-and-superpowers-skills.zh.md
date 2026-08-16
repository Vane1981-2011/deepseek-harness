# Agent Note: 代码质量守卫与 Superpowers 技能移植

Status: implemented

[English](2026-08-14-code-quality-guard-and-superpowers-skills.md) | 中文

## 问题

harness 已提供 `skill` 能力缝（Service Definition `dsh-skill`、`skill-filesystem` 提供者、`tool-skill` 消费者），使外部技能以「提示注入的指令正文」形式可见，但没有任何东西把这些技能转化为 agent 循环中可执行的行为。另一方面，循环中也没有一个守卫（guard）去复核刚生成的代码，检查真实数据提取与代码生成工作中反复出现的失败模式——硬编码、无边界子串匹配、单位/口径不一致、缺少结构探测、自我证实的验证、以及解包变量名与字段语义不一致。

`code-quality-guard` 技能（位于用户级 `~/.agents/skills/` 树中）把约二十个此类真实失败提炼成六类模式，但只是作为模型必须记得加载的正文存在。`superpowers` 插件则提供了四个代码生成原生技能（测试驱动开发、系统化调试、完成前验证、技能编写），其纪律正是 harness 所缺少的。

## 决策

### `code-quality-guard` 守卫插件

新增 `packages/guard/code-quality-guard`，属于 `guard/` 家族的循环卫生守卫。它监听 `tools/post-execute` 中的代码写入工具调用（默认 `write`／`edit`），对刚写入的载荷（`write` 的 `content`、`edit` 的 `new_string`）执行确定性启发式扫描，并在每次代码写入突发中注入一次建议性复核，通过 post-execute 决策的 `additionalContexts` 传递。

确定性扫描标记两类高信号模式，每行一条发现，受 `maxFindings` 约束并按 `snippetChars` 头部截断：

- **R2.2 字符串替换解析**：`.replace('标签', …)`，首参数为字符串字面量。
- **R3.1 硬编码量级**：常见单位量级的裸数字字面量（`10000`…`1000000000`）。

每次复核还附带一份精炼的六类模式检查清单（硬编码、边界锚定匹配、单位/口径归一化、结构优先解析、验证校准、语义对齐），使静态扫描无法判定的语义问题，恰好在模型查看刚写的代码时被提出来。

守卫仅提供建议，从不否决或改写调用，其每次突发一次的标志以 `WeakMap<Agent, boolean>` 为键，并在用户消息到达时重置。`src/invariant.ts` 伴生模块不注册任何运行时检查（复核状态仅属于一个 post-execute 监听器），符合 `verify-package-invariants` 门禁所要求的空安装器约定。

### 移植四个 superpowers 技能

把 `test-driven-development`（连同 `writing-good-tests.md`）、`systematic-debugging`、`verification-before-completion` 和 `writing-skills` 移植进仓库的 `.agents/skills/` 树，作为 dsh 原生技能。每个都保留来源的铁律、门函数、合理化对照表和红旗清单，但去除 superpowers 运行时耦合：`superpowers:<名称>` 交叉引用改为裸的 dsh 技能名，`npm test` 改为 `pnpm run test`，删除 `~/.claude/skills/` 与工具渲染脚本，描述改写为仅触发条件的 `Use when…` 形式。systematic-debugging 的三个辅助技巧（根因回溯、纵深防御验证、基于条件的等待）合并进同一 SKILL.md，而非移植其独立文件与代码样例。

## 已考虑的替代方案

**仅保留 `code-quality-guard` 作为技能。** 模型必须记得加载的正文，正是该守卫要防止的失败；守卫在代码写入的那一刻结构性触发。

**对发现执行阻止（block）。** `PostToolDecision` 支持 `block`，但扫描是启发式的（模式匹配，而非已证实的缺陷）；误阻止会卡住循环，因此守卫保持建议性，语义检查交给检查清单承载。

**移植每一个 superpowers 文件。** `.ts`／`.sh`／`.dot` 样例与重量级参考辅助文件（`anthropic-best-practices`、`testing-skills-with-subagents`、`persuasion-principles`）是 superpowers 专属工具；harness 消费的是提炼后的技巧行文。

**增加按语言的 AST 分析。** 更高的精度需要每种语言一个解析器；方法名/字面量启发式与语言无关，检查清单覆盖其遗漏。AST 分析在出现需求证据前暂缓。

## 后果

守卫在每个 profile 的基础 bundle patch 中挂载一次，每次突发注入一次有界复核。四个技能以 `project-agents` 来源加入仓库技能目录，优先级高于任何同名用户级技能。这两项改动都不改变工具 schema、线格式或持久会话格式。
