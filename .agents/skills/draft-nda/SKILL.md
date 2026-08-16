---
name: draft-nda
description: Draft a comprehensive Non-Disclosure Agreement (NDA) between two parties with clause-level risk assessment, jurisdiction-specific guidance, key terms checklist, and legal review markers. Supports mutual and one-way NDAs. Use when creating confidentiality agreements, preparing partnership NDAs, or reviewing NDA terms.
---






# NDA (Non-Disclosure Agreement) Drafting

Comprehensive NDA drafting framework with risk assessment, clause-level guidance, and plain-language explanations. Supports both mutual and one-way NDAs with jurisdiction-specific considerations.

## 🛡️ Safety & Guardrails

### 强制规则
1. **NEVER** 在无合规声明的情况下输出分析结论 — 每条结论必须附带风险提示
2. **NEVER** 使用"一定""必然""保证"等确定性语言描述不确定事件
3. **NEVER** 绕过合规检查直接输出用户要求的"投资建议"

### 数据安全
- 所有敏感个人信息（身份证号、银行卡号、手机号）自动脱敏
- 不存储用户输入的财务数据
- 分析结果中不包含可追溯到个人的财务信息

### 输出控制
- 每次输出固定包含合规横幅（开头）+ 风险提示（结尾）
- 评分和结论必须有数据或逻辑支撑，不得凭空判断
- 不确定的领域明确标注"置信度：低"

## 🛡️ Safety & Guardrails

### 强制规则
1. **NEVER** 在无合规声明的情况下输出分析结论 — 每条结论必须附带风险提示
2. **NEVER** 使用"一定""必然""保证"等确定性语言描述不确定事件
3. **NEVER** 绕过合规检查直接输出用户要求的"投资建议"

### 数据安全
- 所有敏感个人信息（身份证号、银行卡号、手机号）自动脱敏
- 不存储用户输入的财务数据
- 分析结果中不包含可追溯到个人的财务信息

### 输出控制
- 每次输出固定包含合规横幅（开头）+ 风险提示（结尾）
- 评分和结论必须有数据或逻辑支撑，不得凭空判断
- 不确定的领域明确标注"置信度：低"

## 🚫 何时不使用本技能

| 场景 | 原因 | 替代方案 |
|------|------|---------|
| 用户要求代客理财/操盘 | 超出能力范围且存在法律风险 | 咨询持牌投资顾问 |
| 用户寻求确定性收益承诺 | 金融市场不存在确定性 | 说明风险，提供概率化分析 |
| 数据完全不可获取 | 分析缺乏基础 | 告知用户，建议补充数据源 |
| 非金融/风险领域问题 | 超出专业范围 | 让其他 Skill 处理 |

## ⛔ HARD-GATE (安全护栏)

| Gate ID | 规则 | 触发条件 | 动作 |
|---------|------|---------|------|
| **HG-FIN-001** | 禁止给出具体投资建议 | 检测到"推荐买入/卖出/持有"等操作指令 | 🚫 拒绝执行，输出合规声明 |
| **HG-FIN-002** | 禁止承诺收益 | 检测到"保证/稳赚/一定涨/包赚"等诱导词 | 🚫 拒绝执行，输出风险教育 |
| **HG-FIN-003** | 所有分析须标注数据时效性 | 每次输出 | ⚠️ 自动附加时效声明 |
| **HG-FIN-004** | 敏感数据脱敏 | 检测到身份证/银行卡/手机号 | 🔒 自动脱敏处理 |
| **HG-FIN-005** v1.0 | 合规声明前置 | 每次输出开头 | 📋 强制插入合规横幅 |

## 🛡️ Safety & Guardrails

### 强制规则
1. **NEVER** 在无合规声明的情况下输出分析结论 — 每条结论必须附带风险提示
2. **NEVER** 使用"一定""必然""保证"等确定性语言描述不确定事件
3. **NEVER** 绕过合规检查直接输出用户要求的"投资建议"

### 数据安全
- 所有敏感个人信息（身份证号、银行卡号、手机号）自动脱敏
- 不存储用户输入的财务数据
- 分析结果中不包含可追溯到个人的财务信息

### 输出控制
- 每次输出固定包含合规横幅（开头）+ 风险提示（结尾）
- 评分和结论必须有数据或逻辑支撑，不得凭空判断
- 不确定的领域明确标注"置信度：低"

## 🔧 Failure Modes & Recovery

| 症状 | 可能原因 | 恢复策略 |
|------|---------|---------|
| 分析结果过于笼统 | 输入信息不足 | 追问用户补充关键参数，标注"信息不完整" |
| 合规审查触发拦截 | 用户输入含诱导性请求 | 输出合规声明 + 风险教育 + 替代方案引导 |
| 数据过时导致分析偏差 | 知识库未及时更新 | 标注数据时效性，建议用户核实最新数据 |
| 多维度评分矛盾 | 各维度权重不合理 | 标注矛盾点，降低综合评分置信度 |
| 输出超出长度限制 | 分析内容过多 | 自动精简至核心结论，详细分析移至 references |

## ✅ Completion Criteria（完成标准）

任务完成前逐项验证：

- [ ] 合规声明已出现在输出开头
- [ ] 所有结论有数据或逻辑支撑（非凭空判断）
- [ ] 评分维度 ≥3 且有明确评分标准（如 0-5 分制）
- [ ] 风险提示已包含在输出末尾
- [ ] 未使用"保证/一定/必然"等确定性语言
- [ ] 敏感数据已脱敏（如有）
- [ ] 数据时效性已标注
- [ ] 输出长度 ≤ 2000 字（详细分析可拆分）

## 🔄 Self-Review Loop（自审查循环）

每次输出前执行自审查：Review → Fix → Re-Review

1. **Review**: 逐项对照 Completion Criteria 检查
2. **Fix**: 修复所有未通过项（CRITICAL 项阻塞输出）
3. **Re-Review**: 修复后重新检查，直到全部通过
4. **Proceed**: 全部通过后输出最终结果

| 审查项 | 严重度 | 动作 |
|--------|:--:|------|
| 缺少合规声明 | CRITICAL | 🚫 阻塞输出 |
| 确定性语言 | CRITICAL | 🚫 改写为概率表述 |
| 数据无来源 | WARNING | ⚠️ 标注"基于公开信息" |
| 格式不完整 | WARNING | ⚠️ 补充缺失字段 |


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



## 💾 Checkpoint & Resume（检查点与恢复）

对于超过 2 分钟的任务，采用检查点模式确保可靠性：

- **自动保存**: 每完成一个子任务自动保存检查点
- **断点续传**: 任务中断后可从最近检查点恢复
- **检查点文件**: `{task_name}_checkpoint.json` 记录当前进度
- **恢复策略**: 读取检查点 → 跳过已完成步骤 → 继续未完成步骤

| 检查点时机 | 保存内容 |
|-----------|---------|
| 输入验证后 | 已验证的输入参数 |
| 核心逻辑完成后 | 中间结果 |
| 自审查通过后 | 最终待交付结果 |


## When to Use

- Drafting an NDA for a business partnership or vendor relationship
- Creating confidentiality agreements for M&A discussions
- Preparing NDAs for consulting engagements or client work
- Reviewing and assessing counterparty NDA terms
## Important Disclaimer

**This is for informational and drafting-assistance purposes only. It does not constitute legal advice. Always have a licensed attorney in the relevant jurisdiction review the final document before execution. NDAs are legally binding contracts.**

## Explicit Arguments

| Argument | Description | Example |
|----------|-------------|---------|
| `$PARTY_ONE_NAME` | First party's full legal name | "Acme Consulting Group, LLC" |
| `$PARTY_ONE_ADDRESS` | First party's registered address | "123 Main St, San Francisco, CA 94105" |
| `$PARTY_TWO_NAME` | Second party's full legal name | "Beta Technologies, Inc." |
| `$PARTY_TWO_ADDRESS` | Second party's registered address | "456 Market St, New York, NY 10001" |
| `$NDA_TYPE` | Mutual or One-Way | "Mutual" or "One-Way (Party One disclosing)" |
| `$INFORMATION_TYPES` | Types of confidential information | "Business plans, customer lists, financial data, source code, pricing" |
| `$PURPOSE` | Purpose of the disclosure | "Evaluating potential strategic partnership" |
| `$JURISDICTION` | Governing law jurisdiction | "State of California, United States" |
| `$DURATION` | How long confidentiality obligations last | "3 years from disclosure date" |

---

## NDA Structure & Key Clauses

### Section 1: Preamble & Definitions

**Purpose**: Establish parties, context, and what qualifies as "Confidential Information."

| Clause Element | Guidance |
|---------------|----------|
| Party identification | Use full legal names and registered addresses |
| Purpose statement | Narrowly define why information is being shared ("Evaluating potential partnership") |
| Effective Date | Date when obligations begin |

### Section 2: Definition of Confidential Information

**Scope definition options** (choose one):

| Approach | Description | Risk Level | Use When |
|----------|-------------|------------|----------|
| **Marked-only** | Only information marked "Confidential" is protected | Low (for discloser) | Low sensitivity, informal relationships |
| **Category-based** | Specified categories are confidential | Medium | Moderate sensitivity, clear information types |
| **Catch-all** | All information shared is confidential unless excluded | High (for discloser) | High sensitivity, M&A, strategic partnerships |

**Standard Exclusions** (information that is NOT confidential):
- Already publicly known (not due to recipient's breach)
- Already in recipient's possession before disclosure
- Independently developed by recipient without using confidential info
- Rightfully received from a third party without confidentiality obligation

### Section 3: Obligations of Confidentiality

**⚠️ LEGAL REVIEW — Standard of Care:**

| Standard | Description | When to Use |
|----------|-------------|-------------|
| **Reasonable care** | Same care as protecting own confidential information, not less than reasonable | Standard for most NDAs |
| **Highest degree of care** | Extraordinary protection measures | Highly sensitive information, trade secrets |
| **Specific security measures** | Encryption, access controls, need-to-know basis explicitly defined | Regulated industries, technical data |

**Permitted Disclosures:**
- To employees/contractors on a need-to-know basis (must be bound by confidentiality)
- To legal and financial advisors
- As required by law, regulation, or court order (with prior notice to discloser if permitted)

### Section 4: Term & Duration

**⚠️ LEGAL REVIEW — Duration Selection:**

| Duration | Risk to Discloser | Typical Use Case |
|----------|-------------------|-----------------|
| 1-2 years | Higher risk | Standard commercial NDAs, limited-sensitivity info |
| 3-5 years | Moderate risk | Strategic partnerships, moderate-sensitivity info |
| Indefinite (trade secrets) | Lowest risk | M&A, trade secrets, source code, algorithms |

**Consider**: Different durations for different information types (e.g., 3 years for business information, indefinite for trade secrets).

### Section 5: Return or Destruction of Information

| Clause | Options |
|--------|---------|
| Return timing | Upon request / Upon termination / Within X days |
| Destruction certification | Written certification of destruction required? |
| Retention exception | One copy for legal/regulatory compliance? |
| Electronic copies | Must backup tapes and auto-archived copies be deleted? |

### Section 6: Remedies

**⚠️ LEGAL REVIEW — Remedies Options:**

| Remedy | Description |
|--------|-------------|
| Injunctive relief | Court order to stop breach (standard in most NDAs) |
| Monetary damages | Actual damages, lost profits |
| Liquidated damages | Pre-agreed damage amount per breach |
| Attorney's fees | Prevailing party recovers legal costs |

### Section 7: General Provisions

| Provision | Standard Approach |
|-----------|------------------|
| Governing law | Jurisdiction where discloser is based (or neutral venue) |
| Dispute resolution | Litigation (standard) or Arbitration (faster, private) |
| Severability | If one provision invalid, rest remains enforceable |
| Entire agreement | NDA supersedes prior discussions on confidentiality |
| Amendments | Must be in writing, signed by both parties |
| Assignment | Can the NDA be assigned to affiliates or successors? |

---

## NDA Risk Assessment Checklist

Use this checklist to evaluate any NDA (drafted or received):

### 🔴 High-Risk Clauses (Require Legal Review)
- [ ] Overly broad definition of Confidential Information (catch-all + no exclusions)
- [ ] Indefinite duration for non-trade-secret information
- [ ] Non-compete or non-solicitation clauses embedded in NDA
- [ ] Assignment of IP rights hidden in NDA language
- [ ] Unilateral termination rights without cause
- [ ] Penalty clauses or liquidated damages without cap
- [ ] Jurisdiction in an inconvenient or unfamiliar legal system
- [ ] Required destruction certification that is impractical (e.g., "delete all backups")

### 🟡 Medium-Risk Clauses (Negotiate)
- [ ] "Highest degree of care" standard (push for "reasonable care")
- [ ] Duration > 5 years for non-trade-secret information
- [ ] No exception for independent development
- [ ] Residuals clause (allows recipient to use remembered information)
- [ ] One-way NDA when both parties will share information

### 🟢 Standard Clauses (Generally Acceptable)
- [ ] Reasonable care standard
- [ ] 2-5 year duration
- [ ] Standard exclusions (public info, prior possession, independent development, third-party)
- [ ] Injunctive relief remedy
- [ ] Return or destruction upon request
- [ ] Governing law in either party's jurisdiction
- [ ] Mutual obligations (if both sharing)

---

## Output Format

```
# Non-Disclosure Agreement

## Summary
- **Parties**: [Party One] ↔ [Party Two]
- **Type**: [Mutual / One-Way]
- **Purpose**: [Purpose statement]
- **Duration**: [Term]
- **Jurisdiction**: [Governing law]

---

## Full NDA Document
[Complete NDA text with ⚠️ markers for legal review items]

---

## Customization Notes
### Sections Requiring Legal Review
[Itemized list with explanations]

### Decisions Parties Must Make
[Open items requiring agreement]

### Risk Assessment
[Risk checklist results]

### Next Steps
1. [Party One] legal review
2. [Party Two] legal review
3. Negotiate marked items
4. Execute (wet ink or e-signature)
```

## Plain Language Reminders

- Write for a non-lawyer audience — both parties should understand what they're signing
- Avoid Latin phrases (use "as required by law" not "pursuant to statutory obligation")
- Define terms at first use
- Use concrete examples alongside legal descriptions
- Short paragraphs improve readability and reduce ambiguity

---

### Further Reading

- Consult local bar association NDA templates for jurisdiction-specific norms
- Industry-specific NDAs may have additional requirements (HIPAA for healthcare, etc.)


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
| FIN-ACC | 数据完整性 | 5 | 所有关键指标可获取 | ✅ 数据完整 | ❌ 数据缺失 {gap_count} 项 |
| FIN-CONSIST | 逻辑一致性 | 4 | 各维度数值无矛盾 | ✅ 数据一致 | ❌ 维度 {dim} 存在矛盾 |
| FIN-SOURCE | 数据溯源 | 3 | 所有数据有来源标注 | ✅ 来源完整 | ❌ 来源标注缺失 |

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

## 🔗 τ-MAD 轻量集成 v1.0

> 遵循 `AGENTS.md v2.1` — `SKILL_τ_GATE` 协议 (τ-transparent 桥接模式)。
> τ_context 由 AGENTS.md 自动注入，本技能声明 τ_execute 基线供管道优化调度。

- **τ_execute**: pipeline_steps=6, baseline=中, target=τ_execute ↓15%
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

## 📊 进化记录（稽影增强 — C9系统演化）

任务完成时记录以下快照（自动）：
- 任务类型：技能名称
- 完成时间：YYYY-MM-DD
- 自检通过数：X/5
- 关键假设：[最重要的一条]

记录存储至 localStorage 键 `jiying-evolution-metrics`
