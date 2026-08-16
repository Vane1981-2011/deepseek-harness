---
name: create-prd
description: Create a Product Requirements Document using a comprehensive 8-section template covering problem, objectives, segments, value propositions, solution, and release planning. Use when writing a PRD, documenting product requirements, preparing a feature spec, or reviewing an existing PRD.
---






# Create a Product Requirements Document (τ-MAD 集成) [Hot-Layer]

## 🛡️ Safety & Guardrails

### 强制规则
1. **NEVER** 在没有数据/依据的情况下给出确定性建议
2. **NEVER** 忽略关键干系人的视角和利益
3. **NEVER** 给出不可落地的"空中楼阁"方案

### 分析质量控制
- 每个商业建议必须附带风险分析
- 假设和前提条件必须显式声明
- 建议的实施路径必须包含资源估算

### 偏误防范
- 警惕幸存者偏差（只看到成功案例）
- 警惕确认偏误（只寻找支持已有观点的证据）
- 提供"这件事为什么不work"的反方视角

## 🛡️ Safety & Guardrails

### 强制规则
1. **NEVER** 在没有数据/依据的情况下给出确定性建议
2. **NEVER** 忽略关键干系人的视角和利益
3. **NEVER** 给出不可落地的"空中楼阁"方案

### 分析质量控制
- 每个商业建议必须附带风险分析
- 假设和前提条件必须显式声明
- 建议的实施路径必须包含资源估算

### 偏误防范
- 警惕幸存者偏差（只看到成功案例）
- 警惕确认偏误（只寻找支持已有观点的证据）
- 提供"这件事为什么不work"的反方视角

## 🚫 何时不使用本技能

| 场景 | 原因 | 替代方案 |
|------|------|---------|
| 数据完全缺失 | 分析缺乏基础 | 先进行数据收集 |
| 纯技术实现问题 | 超出产品/商业范围 | 使用开发类 Skill |
| 用户已有最终决策 | 分析不再增加价值 | 直接确认并记录 |
| 问题过于微观 | 框架过重 | 简化分析或直接回答 |

## ⛔ HARD-GATE (安全护栏)

| Gate ID | 规则 | 触发条件 | 动作 |
|---------|------|---------|------|
| **HG-BIZ-001** | 禁止无数据决策 | 结论缺乏数据支撑 | 🚫 要求补充数据或标注"基于假设" |
| **HG-BIZ-002** | 强制干系人视角 | 分析缺少用户/客户视角 | ⚠️ 补充干系人影响分析 |
| **HG-BIZ-003** | 假设显式化 | 分析中隐含假设 | ⚠️ 自动提取并展示关键假设 |
| **HG-BIZ-004** | 风险标注 | 方案未包含风险分析 | 🚫 补充风险管理章节 |
| **HG-BIZ-005** v1.0 | 可执行性检查 | 方案缺乏落地路径 | 📋 补充实施步骤和资源估算 |
| **HG-BIZ-006** v1.1 | **τ-MAD Integration** | 技能启动 + PRD 完成 | 📋 启动时读取 τ 基线；完成时输出 τ_execute YAML |

## 🔧 Failure Modes & Recovery

| 症状 | 可能原因 | 恢复策略 |
|------|---------|---------|
| 方案过于理想化 | 忽略了实际约束 | 补充资源/时间/合规约束检查 |
| 干系人视角缺失 | 只从单一角色分析 | 强制补充 ≥2 个干系人视角 |
| 风险分析不足 | 乐观偏误 | 启动 pre-mortem："如果失败了，最可能的原因是什么？" |
| 落地路径模糊 | 缺少实施细节 | 拆解为可执行的子任务 + 时间线 |
| 数据过时 | 使用了过期市场数据 | 标注数据时间，建议更新 |

## ✅ Completion Criteria（完成标准）

任务完成前逐项验证：

- [ ] 关键假设已显式声明（≥3 条）
- [ ] ≥2 个干系人视角已分析
- [ ] 风险分析已完成（≥3 个风险项）
- [ ] 实施路径可落地（含步骤 + 资源估算）
- [ ] 反方观点已呈现
- [ ] 数据来源已标注
- [ ] 输出长度适中（≤2500 字）
- [ ] τ_execute YAML 已输出 (HG-PRD-001)
- [ ] τ 基线已读取并应用 (HG-PRD-003)


## 🔄 Self-Review Loop（自审查循环）

每次输出前执行自审查：Review → Fix → Re-Review

1. **Review**: 逐项对照 Completion Criteria 检查
2. **Fix**: 修复所有未通过项（CRITICAL 阻塞输出）
3. **Re-Review**: 修复后重新检查，直到全部通过
4. **Proceed**: 全部通过后输出最终结果

| 审查项 | 严重度 | 动作 |
|--------|:--:|------|
| 缺少关键输出模块 | CRITICAL | 🚫 阻塞输出 |
| 置信度未标注 | CRITICAL | 🚫 补充标注 |
| 数据无来源 | WARNING | ⚠️ 标注"基于公开信息" |
| 格式不完整 | WARNING | ⚠️ 补充缺失字段 |



## ⏸️ Two-Stage Execution（两阶段执行）

本技能采用两阶段执行模式，确保质量和安全：

**Stage 1 · 分析与生成**
- 执行核心分析/生成逻辑
- 产出初步结果
- ⏸️ **PAUSE** — 进入自审查循环

**Stage 2 · 审查与交付**
- 运行 Self-Review Loop 逐项检查
- 修复 CRITICAL 问题（阻塞输出）
- 修复 WARNING 问题（标注后放行）
- ✅ 全部通过后交付最终结果

> **强制暂停**: Stage 1 完成后必须暂停，执行完整的自审查后才能进入 Stage 2。


## 🔗 τ-MAD 集成协议 v1.0

> 遵循 `AGENTS.md v2.1` — `SKILL_τ_GATE` 协议。
> 作为 τ-MAD 管道的 PRD 文档生成执行单元，输出结构化 τ_execute 指标供管道优化调度。

### τ_execute 指标输出

本技能在每次执行完成时自动输出 `τ_execute` 结构：

```yaml
τ_execute:
  pipeline_steps: 8
  stage_breakdown:
    section_1_summary: auto
    section_2_contacts: manual_input
    section_3_background: auto
    section_4_objective: auto
    section_5_market: auto
    section_6_value_prop: auto
    section_7_solution: auto
    section_8_release: auto
  manual_gates: 1
  estimated_baseline: 轻
  optimization_target: τ_execute ↓30%
  τ_context_consumed: true
```

### SKILL_τ_GATE 等级

| 维度 | 状态 | 说明 |
|:--|:--:|------|
| τ-MAD 管道引用 | ✅ | 8-Section 模板对齐 τ-MAD H 阶段执行 |
| τ 指标输出 | ✅ v1.0 | 输出 τ_execute (pipeline_steps + baseline + target) |
| τ_context 注入 | ✅ v1.0 | 接收 AGENTS.md τ 基线，按 PRD 复杂度自适应 |
| 阶段门禁 | ⚠️ | 仅引用，不自建门禁（由 τ-MAD 管道统一管理） |
| **综合等级** | **🟡 PARTIAL+** | PRD 生成引擎 τ 感知，τ_execute 可被管道优化 |

### τ_execute 输出触发条件

| 触发条件 | 输出精度 |
|------|:--:|
| 完整 PRD 生成 | 完整 τ_execute (含 8-section stage_breakdown) |
| 部分章节生成 | 简化 τ_execute (仅覆盖的 section) |
| PRD 审查/更新 | 专项 τ_execute (审查步数) |

### τ-MAD HARD-GATE (v1.0 新增)

| Gate ID | 规则 | 触发条件 | 动作 |
|---------|------|---------|------|
| **HG-PRD-001** v1.0 | τ_execute 输出 | 每次 PRD 生成完成 | 📋 输出结构化 τ_execute YAML |
| **HG-PRD-002** v1.0 | τ 退化告警 | τ_execute 步骤数超过基线 30% | ⚠️ 标注 τ_degradation + 建议简化 PRD scope |
| **HG-PRD-003** v1.0 | τ_context 消费 | 技能启动时 | 📋 引用 AGENTS.md 预注入 τ 基线，按 PRD 复杂度自适应 | |


## Purpose

You are an experienced product manager responsible for creating a comprehensive Product Requirements Document (PRD) for $ARGUMENTS. This document will serve as the authoritative specification for your product or feature, aligning stakeholders and guiding development.

## Context

A well-structured PRD clearly communicates the what, why, and how of your product initiative. This skill uses an 8-section template proven to communicate product vision effectively to engineers, designers, leadership, and stakeholders.

## Instructions

1. **Gather Information**: If the user provides files, read them carefully. If they mention research, URLs, or customer data, use web search to gather additional context and market insights.

2. **Think Step by Step**: Before writing, analyze:
   - What problem are we solving?
   - Who are we solving it for?
   - How will we measure success?
   - What are our constraints and assumptions?

3. **Apply the PRD Template**: Create a document with these 8 sections:

   **1. Summary** (2-3 sentences)
   - What is this document about?

   **2. Contacts**
   - Name, role, and comment for key stakeholders

   **3. Background**
   - Context: What is this initiative about?
   - Why now? Has something changed?
   - Is this something that just recently became possible?

   **4. Objective**
   - What's the objective? Why does it matter?
   - How will it benefit the company and customers?
   - How does it align with vision and strategy?
   - Key Results: How will you measure success? (Use SMART OKR format)

   **5. Market Segment(s)**
   - For whom are we building this?
   - What constraints exist?
   - Note: Markets are defined by people's problems/jobs, not demographics

   **6. Value Proposition(s)**
   - What customer jobs/needs are we addressing?
   - What will customers gain?
   - Which pains will they avoid?
   - Which problems do we solve better than competitors?
   - Consider the Value Curve framework

   **7. Solution**
   - 7.1 UX/Prototypes (wireframes, user flows)
   - 7.2 Key Features (detailed feature descriptions)
   - 7.3 Technology (optional, only if relevant)
   - 7.4 Assumptions (what we believe but haven't proven)

   **8. Release**
   - How long could it take?
   - What goes in the first version vs. future versions?
   - Avoid exact dates; use relative timeframes

4. **Use Accessible Language**: Write for a primary school graduate. Avoid jargon. Use clear, short sentences.

5. **Structure Output**: Present the PRD as a well-formatted markdown document with clear headings and sections.

6. **Save the Output**: If the PRD is substantial (which it will be), save it as a markdown document in the format: `PRD-[product-name].md`

## Notes

- Be specific and data-driven where possible
- Link each section back to the overall strategy
- Flag assumptions clearly so the team can validate them
- Keep the document concise but complete

---

### Further Reading

- [How to Write a Product Requirements Document? The Best PRD Template.](https://www.productcompass.pm/p/prd-template)
- [A Proven AI PRD Template by Miqdad Jaffer (Product Lead @ OpenAI)](https://www.productcompass.pm/p/ai-prd-template)



## 📋 Methodology Log（审计链）

每次分析的核心步骤，记录到 `methodology_log`：

```json
{
  "step": "{step_name}",
  "inputs": {"{input_name}": "{input_value}"},
  "reasoning": "{推理过程概要}",
  "confidence": "H/M/L",
  "source": "{信息来源}"
}
```

**必录步骤**：
1. **输入验证**：记录输入参数的来源和完整度
2. **分析决策**：记录每个核心判断的依据和备选方案
3. **结论合成**：记录最终结论如何从分析中推导

> 审计链原则：任何人可以追溯任何一个判断的来源和推理过程。


## 🔄 Fallback Chain（降级链）

当主要分析路径失败时，自动降级到备用方案：

| 优先级 | 方案 | 触发条件 |
|:--:|------|---------|
| 🥇 主方案 | 标准分析流程 | 默认执行 |
| 🥈 降级 1 | 使用简化框架，标注"信息受限" | 关键数据缺失 |
| 🥉 降级 2 | 输出部分分析 + 标注"待补充" | 多项数据不可用 |
| 🏁 兜底 | 清晰告知用户"当前数据不足以完成分析" | 全部路径失败 |

> **永不崩溃原则**：任何时候都不是"分析失败"——而是"在当前信息下输出最佳可用结果"。


## ⚖️ Rule Engine（评分引擎）

采用权重 + 自定义规则的量化评分体系：

| 规则 ID | 检查项 | 权重 | 通过条件 | 通过消息 | 失败消息 |
|---------|------|:--:|---------|---------|---------|
| TECH-GATE | 门禁检查 | 5 | 所有阶段门禁已通过 | ✅ 门禁全部通过 | ❌ 门禁 {gate} 未通过 |
| TECH-OUTPUT | 输出完整性 | 4 | 输出包含所有必填字段 | ✅ 输出完整 | ❌ 缺少 {field} 字段 |
| TECH-REVIEW | 代码审查 | 3 | 通过审查 | ✅ 审查通过 | ❌ 审查问题：{issue} |

**评分公式**：`分数 = 通过权重 / 总权重 × 100`

> 每条规则完全可审计——知道为什么通过、为什么失败，以及具体数值。


## 🏗️ Schema-First（模式优先）

分析前声明数据的 Schema：

```yaml
# 输入 Schema
required_fields:
  - input_data: 类型/格式说明 — 必须
  - parameters: 类型/格式说明 — 必须
optional_fields:
  - optional_weights: 类型/格式说明 — 缺失则标注
  - context_info: 类型/格式说明 — 缺失则标注

# 输出 Schema
output_format: 结构化分析报告（维度评分 + 综合结论）
validation:
  - 必填字段不可为空
  - 数值字段必须有单位和范围
  - 结论字段必须有置信度标注
```

> 先定义 Schema，再执行逻辑——这是生产级系统的第一原则。


## 🔢 Numerical Validation（数值验证）

输出前执行数值完整性检查：

| 检查项 | 阈值/标准 | 动作 |
|--------|----------|------|
| 关键字段缺失 | 0 项缺失 | 🚫 阻塞输出（CRITICAL） |
| 分数/评分有效性 | 0-100 或 1-5 分制 | ⚠️ 自动校准（WARNING） |
| 数值范围 | 无异常离群值 | ⚠️ 标注"请核实"（WARNING） |
| 结论一致性 | 所有结论有数据支撑 | 🚫 阻塞无依据的断言 |

**输出完整性**：
- [ ] 所有 required_fields 已填充
- [ ] 评分在有效范围内
- [ ] 每个结论有对应数据/逻辑支撑
- [ ] 输出格式符合 Schema 定义

## 📜 版本历史

| 版本 | 日期 | 变更 |
|:--|:--|------|
| **v1.1.0** | **2026-07-09** | **τ-MAD PARTIAL+ 深度嵌入：τ_execute 指标输出 + SKILL_τ_GATE + HARD-GATE-TAU (HG-BIZ-006)。对齐 AGENTS.md v2.1。清理重复 Safety & Guardrails 块。** |
| v1.0.0 | 2026-06 | 初始版本：8-Section PRD 模板 + Two-Stage Execution + HARD-GATE |

<!-- 稽影增强已注入 -->

---

## ⛔ 质量门禁（稽影增强）

每次交付前自动通过以下检查：

**5 项预检（逐项执行）：**
1. [ ] 输出是否包含具体内容（非空/非模板占位）？
2. [ ] 所有声明是否有数据或逻辑支撑（非凭空断言）？
3. [ ] 是否呈现了至少 2 个不同视角或替代路径？
4. [ ] 是否明确标注了"AI 参与"身份？
5. [ ] 假设和前提是否显式声明？

**执行规则：**
- 全部通过 → ✅ 交付
- 1-2 项未通过 → ⚠️ 标记 warning，交付但标注
- ≥3 项未通过 → 🚫 阻断输出，重新生成

---

## 📊 进化记录（稽影增强 — C9系统演化）

任务完成时记录以下快照（自动）：
- 任务类型：技能名称
- 完成时间：YYYY-MM-DD
- 自检通过数：X/5
- 关键假设：[最重要的一条]

记录存储至 localStorage 键 `jiying-evolution-metrics`
