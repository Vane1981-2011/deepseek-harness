# Agent Note: WorkBuddy 独有技能导入

Status: implemented

[English](2026-08-14-workbuddy-unique-skill-import.md) | 中文

## 问题

合并同名技能之后，WorkBuddy 仍有约 43 个仓库没有对应物的技能。代码生成工作流缺乏能直接提升产出质量的代码工程技能（AST 重构、补全、导航、依赖分析、文档注释生成、性能剖析、预测性 Bug 检测、安全扫描、代码审查、代码库健康评分、智能提示、前端工程），也缺乏管理 harness 自身的上下文/记忆/推理与元技能。

## 决策

导入代码生成工作流真正可执行的 WorkBuddy 独有技能，跳过其余。共导入 27 个技能，归一化为 dsh 约定（name + description，剥离 `zcode:`／`version`／`qualityGate` frontmatter、结尾的 zcode-embedding 附录、以及 `~/.workbuddy/…` 路径），并把「WorkBuddy」品牌改为「dsh」：

- **代码工程（13）** — ast-refactor-engine、code-completion-engine、code-navigator、code-review-enhanced、codebase-health-scorer、dependency-analyzer、docstring-generator、predictive-bug-detection、profiling-pipeline、security-scanner、spa-engineering-guard、intelligent-hints、frontend-dev。
- **上下文/记忆/推理（5）** — context-cleanup、context-manager、knowledge-graph-memory、deep-reasoning-precheck、mad-think-pipeline。
- **元/质量（4）** — skill-intelligence、high-quality-response-paradigm、tau-benchmark-system、tau-diagnosis。
- **内容/文档（5）** — markitdown、pdfkit-py、doc-coauthoring、magazine-layout-formatter、multimodal-bridge。

作为重复或平台专属而跳过：`tdd-workflow`（与 `test-driven-development` 重复）、`creative-origin-engine` 与 `first-principles-reasoning`（已存在）、`financial-bp-command-center` 与 `expert-sync`（WorkBuddy 市场耦合）、`zcode-workbuddy-bridge` 与 `tau-diagnosis-zcode`（跨平台粘合）、`snap-up-assassin`／`jiying`／`稽影`（小众）。

## 已考虑的替代方案

**全部导入。** 平台专属与重复技能会重新引入此前第一性原理筛查已移除的死重；只导入可执行、非冗余的子集使目录保持精简。

**把代码工程技能封装为能力缝。** 它们是指令正文，其执行已走现有的 `shell`／`subprocess`／`lsp`／`code-runtime` 缝；在用况证明有必要之前，为每个技能封装独立插件属于投机。

## 后果

仓库现承载 124 个技能，名称唯一、无 WorkBuddy 耦合。代码工程技能填补了代码生成工作流最大的缺口；上下文/记忆/推理与元技能则增加了 harness 层面的自我管理能力。
