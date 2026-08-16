# Agent Note: ZCode 技能生态迁移

Status: implemented

[English](2026-08-14-zcode-skill-ecosystem-migration.md) | 中文

## 问题

harness 的 `skill` 能力缝只发现仓库自身的 `.agents/skills/` 树与用户级 `~/.agents/skills/` 树。zcode CLI 的插件缓存（`~/.zcode/cli/plugins/cache/zcode-plugins-official/`）另有 8 个插件共 28 个技能从未被 harness 看到，而用户级树还携带了另一种技能架构的 frontmatter 与 `_base` 自动注入耦合。它们都没有归一化为 dsh 约定。

## 决策

把 zcode 技能生态迁入仓库的 `.agents/skills/` 树，成为 dsh 原生技能。一次性迁移脚本枚举了 zcode 插件缓存与 `~/.agents/skills/` 中的每个 `SKILL.md`，解析 YAML frontmatter，并写出归一化副本：frontmatter 精简为 `name` + `description`（有则加 `whenToUse`），其余字段（`version`、`category`、`model`、`metadata`、`tags`、`commands`、`trigger_terms`、`related_skills`）全部丢弃，正文中的 `_base` INJECTED 标记行被剥离。

去重遵循每个 `unified-*` 元技能声明的 `metadata.merged_from` 列表：它已吸收的组件技能被抑制，因此 `unified-risk-engine` 胜过 `risk-assessment-matrix`／`risk-conduction-mapper`／`risk-decision-engine`，`unified-expert-panel` 胜过十二个 `expert-*` 技能，依此类推。仓库中已有的技能（四个已移植的 superpowers 技能）被跳过，`code-quality-guard` 被跳过，因为它已升级为 `packages/guard/code-quality-guard` 可执行守卫。

随后做了一轮第一性原理筛查：移除任何其指令引用了 harness 所不具备资源的已迁移技能——ZCode 自身配置、android-emulator/ios-simulator MCP 工具、Browser Use、ACP 会话存储：无法被正确执行的技能在每次会话的目录里都是死重，且被触发时会误导。

## 已考虑的替代方案

**保留在 `~/.agents/skills/` 中。** 它们会停留在用户级（rank 500），带着 `_base` 耦合与不一致的 frontmatter；迁入仓库使它们受版本控制、成为项目级（200）且格式统一。

**把每个技能都升级为一等能力缝。** 只有可执行子集（代码质量、工具链探测、LLM、Python 执行、数据接入）有运行时缝；领域技能（分析、审计、设计、战略）本质上是指令正文，其"升级后"形态恰恰就是一个归一化、可被发现的 dsh 技能。

## 后果

仓库现在承载约 97 个技能。十个 ZCode 产品与 ZCode-MCP 技能（`diagnosing-*`、`zcode-configuration-guide`、`restore-legacy-sessions`、`android-dev`、`ios-dev`、`control-browser`）被移除而非保留，因为其指令引用了 harness 所不具备的资源。可执行子集已在此前的工作中升级为能力缝。
