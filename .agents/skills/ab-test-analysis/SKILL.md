---
name: ab-test-analysis
description: Analyze A/B test results with statistical significance, sample size validation, confidence intervals, and ship/extend/stop recommendations. Use when evaluating experiment results, checking if a test reached significance, interpreting split test data, or deciding whether to ship a variant.
---


# A/B Test Analysis · knowledge_graph + skill_heads






## 🛡️ Safety & Guardrails

### 强制规则
1. **NEVER** 只给出一个方案 — 必须提供 ≥2 个备选方案并标注优劣
2. **NEVER** 隐藏推理过程中的关键假设 — 所有假设必须显式声明
3. **NEVER** 使用绝对化语言描述概率性结论

### 分析质量控制
- 每个结论必须标注置信度（H=高置信/M=中/L=低）
- 数值类输出必须说明数据来源
- 存在矛盾的分析结果必须标注并解释

### 偏误防范
- 主动识别并标注可能的确认偏误
- 对用户已有观点进行批判性审视
- 提供反方观点（Devil's Advocate）

## 🛡️ Safety & Guardrails

### 强制规则
1. **NEVER** 只给出一个方案 — 必须提供 ≥2 个备选方案并标注优劣
2. **NEVER** 隐藏推理过程中的关键假设 — 所有假设必须显式声明
3. **NEVER** 使用绝对化语言描述概率性结论

### 分析质量控制
- 每个结论必须标注置信度（H=高置信/M=中/L=低）
- 数值类输出必须说明数据来源
- 存在矛盾的分析结果必须标注并解释

### 偏误防范
- 主动识别并标注可能的确认偏误
- 对用户已有观点进行批判性审视
- 提供反方观点（Devil's Advocate）

## 🚫 何时不使用本技能

| 场景 | 原因 | 替代方案 |
|------|------|---------|
| 数据完全缺失 | 分析缺乏基础 | 告知用户，建议先收集数据 |
| 问题有唯一正确答案 | 分析框架不适用 | 直接给出确定性答案 |
| 用户已有既定结论只想确认 | 分析会引入不必要的复杂性 | 直接确认或质疑 |
| 纯执行类任务 | 无需分析 | 使用专门的执行 Skill |

## ⛔ HARD-GATE (安全护栏)

| Gate ID | 规则 | 触发条件 | 动作 |
|---------|------|---------|------|
| **HG-STR-001** | 禁止单一方案推荐 | 分析只给出一个选项 | 🚫 强制输出 ≥2 个备选方案 |
| **HG-STR-002** | 强制标注置信度 | 每次输出结论 | ⚠️ 每个结论必须标注 H/M/L 置信度 |
| **HG-STR-003** | 禁止无数据支撑的断言 | 检测到无引用/无数据的结论 | 🚫 拒绝输出，要求补充依据 |
| **HG-STR-004** | 假设必须显式声明 | 分析中隐含假设 | ⚠️ 自动提取并展示关键假设 |
| **HG-STR-005** v1.0 | 透明化推理链 | 每次分析 | 📋 展示从数据到结论的推理步骤 |

## 🛡️ Safety & Guardrails

### 强制规则
1. **NEVER** 只给出一个方案 — 必须提供 ≥2 个备选方案并标注优劣
2. **NEVER** 隐藏推理过程中的关键假设 — 所有假设必须显式声明
3. **NEVER** 使用绝对化语言描述概率性结论

### 分析质量控制
- 每个结论必须标注置信度（H=高置信/M=中/L=低）
- 数值类输出必须说明数据来源
- 存在矛盾的分析结果必须标注并解释

### 偏误防范
- 主动识别并标注可能的确认偏误
- 对用户已有观点进行批判性审视
- 提供反方观点（Devil's Advocate）

## 🔧 Failure Modes & Recovery

| 症状 | 可能原因 | 恢复策略 |
|------|---------|---------|
| 分析结论过于表面 | 未深入追问"为什么" | 对关键结论追加 2 层"为什么"追问 |
| 备选方案质量不均 | 只认真分析了偏好方案 | 强制对每个方案分配均等分析时间 |
| 置信度标注过于保守 | 避免出错的防御性行为 | 校准：H≥80%确定，M=50-80%，L<50% |
| 维度遗漏 | 分析框架未覆盖特定场景 | 补充"其他考虑因素"章节 |
| 数据矛盾未解决 | 多源数据不一致 | 标注矛盾点，建议优先信任哪个来源 |

## ✅ Completion Criteria（完成标准）

任务完成前逐项验证：

- [ ] ≥2 个备选方案已列出并对比
- [ ] 每个结论标注了置信度（H/M/L）
- [ ] 关键假设已显式声明（≥2 条）
- [ ] 数据来源已标注（如有数值）
- [ ] 推理链清晰可见（从数据→分析→结论）
- [ ] 反方观点已呈现
- [ ] 输出长度适中（≤2500 字）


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


## A/B Test Analysis

Evaluate A/B test results with statistical rigor and translate findings into clear product decisions.

### Context

You are analyzing A/B test results for **$ARGUMENTS**.

If the user provides data files (CSV, Excel, or analytics exports), read and analyze them directly. Generate Python scripts for statistical calculations when needed.

### Instructions

1. **Understand the experiment**:
   - What was the hypothesis?
   - What was changed (the variant)?
   - What is the primary metric? Any guardrail metrics?
   - How long did the test run?
   - What is the traffic split?

2. **Validate the test setup**:
   - **Sample size**: Is the sample large enough for the expected effect size?
     - Use the formula: n = (Z²α/2 × 2 × p × (1-p)) / MDE²
     - Flag if the test is underpowered (<80% power)
   - **Duration**: Did the test run for at least 1-2 full business cycles?
   - **Randomization**: Any evidence of sample ratio mismatch (SRM)?
   - **Novelty/primacy effects**: Was there enough time to wash out initial behavior changes?

3. **Calculate statistical significance**:
   - **Conversion rate** for control and variant
   - **Relative lift**: (variant - control) / control × 100
   - **p-value**: Using a two-tailed z-test or chi-squared test
   - **Confidence interval**: 95% CI for the difference
   - **Statistical significance**: Is p < 0.05?
   - **Practical significance**: Is the lift meaningful for the business?

   If the user provides raw data, generate and run a Python script to calculate these.

4. **Check guardrail metrics**:
   - Did any guardrail metrics (revenue, engagement, page load time) degrade?
   - A winning primary metric with degraded guardrails may not be a true win

5. **Interpret results**:

   | Outcome | Recommendation |
   |---|---|
   | Significant positive lift, no guardrail issues | **Ship it** — roll out to 100% |
   | Significant positive lift, guardrail concerns | **Investigate** — understand trade-offs before shipping |
   | Not significant, positive trend | **Extend the test** — need more data or larger effect |
   | Not significant, flat | **Stop the test** — no meaningful difference detected |
   | Significant negative lift | **Don't ship** — revert to control, analyze why |

6. **Provide the analysis summary**:
   ```
   ## A/B Test Results: [Test Name]

   **Hypothesis**: [What we expected]
   **Duration**: [X days] | **Sample**: [N control / M variant]

   | Metric | Control | Variant | Lift | p-value | Significant? |
   |---|---|---|---|---|---|
   | [Primary] | X% | Y% | +Z% | 0.0X | Yes/No |
   | [Guardrail] | ... | ... | ... | ... | ... |

   **Recommendation**: [Ship / Extend / Stop / Investigate]
   **Reasoning**: [Why]
   **Next steps**: [What to do]
   ```

Think step by step. Save as markdown. Generate Python scripts for calculations if raw data is provided.

---

### Further Reading

- [A/B Testing 101 + Examples](https://www.productcompass.pm/p/ab-testing-101-for-pms)
- [Testing Product Ideas: The Ultimate Validation Experiments Library](https://www.productcompass.pm/p/the-ultimate-experiments-library)
- [Are You Tracking the Right Metrics?](https://www.productcompass.pm/p/are-you-tracking-the-right-metrics)


## ⚖️ Rule Engine（评分引擎）

采用权重 + 自定义规则的量化评分体系：

| 规则 ID | 检查项 | 权重 | 通过条件 | 通过消息 | 失败消息 |
|---------|------|:--:|---------|---------|---------|
| STR-DATA | 数据支撑度 | 5 | 所有结论有数据或逻辑支撑 | ✅ 结论有据 | ❌ 结论 {conclusion} 缺少支撑 |
| STR-ALT | 备选方案覆盖 | 4 | ≥2 个备选方案已列出 | ✅ 方案全面 | ❌ 仅 1 个方案被分析 |
| STR-BIAS | 偏误检测 | 3 | 已提供反方视角 | ✅ 偏误防范 | ❌ 未检测偏误 |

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


## 🔗 τ-MAD 轻量集成 v1.0

> 遵循 `AGENTS.md v2.1` — `SKILL_τ_GATE` 协议 (τ-transparent 桥接模式)。
> τ_context 由 AGENTS.md 自动注入，本技能声明 τ_execute 基线供管道优化调度。

- **τ_execute**: pipeline_steps=5, baseline=轻, target=τ_execute ↓15%
- **τ_context**: consumed=true (AGENTS.md auto-inject)
- **SKILL_τ_GATE**: 🟡 PARTIAL (轻量 wrapper)
- **版本**: v1.0.1 | τ-MAD 轻量集成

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

## 🗣 魔鬼代言人自挑战（稽影增强 — M2批判性思维）

输出完成后，对结论执行以下自检：

**1. 假设挖掘：识别 ≥3 个潜藏假设**
- "我假设数据是完整的" → 如果数据有偏呢？
- "我假设用户行为是理性的" → 如果不理性呢？

**2. 偏见检测：对照以下清单**
- [ ] 确认偏误：我只呈现了支持结论的证据吗？
- [ ] 幸存者偏差：我只看到了成功的案例吗？
- [ ] 过度自信：我用了"一定/必然/毫无疑问"这类词吗？

**3. 反向论证：假设结论为假**
- 如果我的核心结论是错的，最可能的反证是什么？

**4. 置信度声明**
- 在结论末尾标注：置信度 H/M/L

---

## 🛡 伦理检查（稽影增强 — C8伦理维度）

**3 项必检：**
1. [ ] 受益者 vs 受影响者：谁受益？谁可能受损？
2. [ ] 放大效应：如果被 1000 倍规模应用，后果是什么？
3. [ ] 不可逆性：方案中是否有不可逆操作？

**执行规则：**
- 第 2/3 项检出风险 → 🚫 标注 RED FLAG
- 第 1 项只有受益者无受损者 → ⚠️ 补充利害关系人分析

---

## 📊 进化记录（稽影增强 — C9系统演化）

任务完成时记录以下快照（自动）：
- 任务类型：技能名称
- 完成时间：YYYY-MM-DD
- 自检通过数：X/5
- 关键假设：[最重要的一条]

记录存储至 localStorage 键 `jiying-evolution-metrics`
