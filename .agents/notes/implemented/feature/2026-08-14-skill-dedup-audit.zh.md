# Agent Note: 技能去重审计（推理与技能元治理）

Status: implemented

[English](2026-08-14-skill-dedup-audit.md) | 中文

## 问题

合并后的技能库增长到 124 项，而代码工程、推理与技能元治理的导入引入了语义重叠：多个技能抢占相同触发词或互相包含对方内容，既膨胀每次会话的目录，也带来指引冲突的风险。

## 决策

抑制两个最明确的冗余，二者均无入向交叉引用：

- `deep-reasoning-precheck`——其强制的 L1 第一性原理拆解 → L2 Critic+Defender → L3 创新，正是 `first-principles-reasoning`（v3.6）的三层深度；它只是对已有内容的一层薄触发封装。
- `skill-intelligence`——其扫描 / 评分 / 冗余-冲突健康 / 安装→匹配→升级→归档生命周期，与 `skill-ecosystem` 的功能集重复；ecosystem 技能是既有所有者，拥有 `/skill-scan` 命令面。

`skill-creator` 被保留：它被 `skill-ecosystem` 与 `course-assignment-generator` 引用，且其实用的「创建/编辑/迭代措辞」指南有别于 `writing-skills` 的文档化 TDD 方法论。

其余近似技能对经审计后判定为互补而保留、不合并：`code-review-enhanced`（通用审查）vs `dsh-code-review`（仓库专属）vs `requesting/receiving-code-review`（请求/回应纪律）；`security-pentest`（主动 strix）vs `security-scanner`（静态 SAST）；`context-cleanup`（任务后释放）vs `context-manager`（跨对话持久化）；`systematic-debugging`（流程）vs `root-cause-analysis`（方法）；`mad-think-pipeline`（编排）vs `first-principles-reasoning`（模型）。

## 已考虑的替代方案

**合并近似技能对。** 每一对都在真实维度上不同（范围、主动 vs 静态、清理 vs 持久化、流程 vs 方法）；合并会为一点点目录节省而丢失这些区分。

**全部保留。** 冗余技能是每次会话目录里的死重，且当两者同时触发时会给出冲突指引。

## 后果

技能库为 122 项，推理与技能元治理簇内无重复触发归属。推理簇以 `first-principles-reasoning` 为锚，技能元治理簇以 `skill-ecosystem` 为锚。
