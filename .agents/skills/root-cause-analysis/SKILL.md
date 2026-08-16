---
name: root-cause-analysis
description: Perform structured root cause analysis using multiple methods： 5 Whys, Fishbone (Ishikawa) Diagram, Causal Chain Mapping, and FMEA. Distinguishes corrective actions (fix symptoms) from preventive actions (fix root causes). Use for incident investigation, quality problem solving, operational issue diagnosis, audit finding analysis, or process improvement.
---


# Root Cause Analysis (RCA) v2.0

Structured problem-solving framework to identify the fundamental causes of issues — not just symptoms. Supports multiple RCA methods with clear distinction between corrective and preventive actions.

## When to Use

- Incident investigation and post-mortem analysis
- Quality problem diagnosis and defect reduction
- Operational failure or process breakdown analysis
- Audit finding root cause identification
- Customer complaint trend analysis
- Recurring problem elimination

## ⚠️ When NOT to Use

| 不适用场景 | 应使用技能 | 原因 |
|-----------|-----------|------|
| 战略/行业级别的问题分析 | `unified-strategy` | RCA 聚焦单一故障链，非宏观战略 |
| 多风险综合评估与评分 | `unified-risk-engine` | 风险管理是前瞻性评估，RCA 是回溯性分析 |
| 内控体系全面审视 | `internal-control-assessment` | RCA 关注单一根本原因，非系统性控制评估 |
| 已知解决方案的简单问题 | 直接对话 | 不需要 5 Whys 等结构化方法 |
| 纯人为恶意/故意违规 | `internal-control-assessment` | 故意行为需要不同的调查框架（欺诈审计） |

## Explicit Arguments

| Argument | Description | Example |
|----------|-------------|---------|
| `$PROBLEM` | Clear problem statement | "Customer order error rate increased from 2% to 8% in Q3" |
| `$CONTEXT` | System, process, or domain | "E-commerce order fulfillment process" |
| `$METHOD` | Preferred RCA method | "5 Whys" / "Fishbone" / "Causal Chain" / "FMEA-Lite" / "multi-method" |
| `$TIMEFRAME` | When the problem started and data range | "July-September 2026" |

---

## Problem Definition (CRITICAL First Step)

A well-defined problem is half-solved. Use the **4W2H** format:

| Element | Question | Example |
|---------|----------|---------|
| **What** | What specifically is the problem? | Order error rate: 8% (up from 2% baseline) |
| **When** | When did it start? When does it occur? | Started July 2026; peaks on Mondays |
| **Where** | Where in the process/system? | Order picking stage in Warehouse B |
| **Who** | Who or what is affected? | Customers receiving wrong items; 3 warehouse teams |
| **How Much** | Magnitude and trend? | ~320 wrong orders/month; 300% increase; getting worse |
| **How Known** | What's the evidence? | Customer complaint data, return reasons, pick accuracy reports |

**IS / IS NOT Analysis** (sharpen the problem definition):
| Question | IS | IS NOT |
|----------|-----|--------|
| What product/process? | Standard orders | Express orders (not affected) |
| Where geographically? | Warehouse B | Warehouses A, C (not affected) |
| When in time? | July onwards | Before July (was fine) |
| What type of error? | Wrong item picked | Wrong quantity (separate issue) |

---

## RCA Methods

### Method 1: 5 Whys

Iteratively ask "Why?" until reaching the root cause (typically 3-7 levels deep).

**Rules:**
- Each answer must be evidence-based, not speculative
- Avoid "human error" as a final answer — dig deeper (why did the human err?)
- The root cause should be a **process or system failure**, not an individual

**Example:**
```
Problem: Order error rate at 8% (target: <2%)

Why #1: Why are wrong items being picked?
  → Pickers are selecting items from incorrect bin locations.

Why #2: Why are they selecting from incorrect locations?
  → Bin location labels are inconsistent — some use old numbering, some new.

Why #3: Why are there inconsistent labels?
  → Warehouse re-organization in June only updated 70% of labels; rest were missed.

Why #4: Why were 30% of labels missed?
  → No verification checklist was used after the re-organization; done ad-hoc.

Why #5: Why was there no verification process?
  → Re-organization was treated as a one-off facility project, not a process change requiring standard change management.

ROOT CAUSE: Lack of change management process for physical workspace changes affecting operational accuracy.
```

### Method 2: Fishbone (Ishikawa) Diagram

Categorize potential causes into 6Ms (Manufacturing) or 4Ps (Service):

**6M Categories (Manufacturing/Operations):**
```
                         ┌──────────────┐
     Manpower           │  PROBLEM     │         Machine
  ┌─────────────────────┤              ├─────────────────────┐
  │ • New hires untrained│  Order Error │ • Scanner battery │
  │ • Temp staff influx  │   Rate: 8%   │   failures        │
  │ • Shift change gaps  │              │ • Old bin labels   │
  └──────────────────────┤              ├─────────────────────┘
                         │              │
     Method              └──────────────┘         Material
  ┌─────────────────────────────────────────────────────────┐
  │ • No pick verification step   │ • Similar packaging      │
  │ • Ad-hoc re-org process       │ • SKU codes look alike   │
  │ • Missing quality checklist   │ • New product variants   │
  └─────────────────────────────────────────────────────────┘
                         Measurement           Environment
  ┌─────────────────────────────────────────────────────────┐
  │ • Error rate only tracked monthly│ • Poor lighting in   │
  │ • No real-time pick accuracy     │   aisle 14-18        │
  │ • Individual metrics not shared  │ • Narrow aisles      │
  └─────────────────────────────────────────────────────────┘
```

**4P Categories (Service/Business):**
Policies, Procedures, People, Plant/Technology

### Method 3: Causal Chain Mapping

Map the chain of events and conditions leading to the problem:

```
[Trigger Event]          [Condition 1]            [Condition 2]
Warehouse                  No change                 No verification
re-organization  ──────►  management       ──────►  checklist used
(June 2026)                process                   after re-org
                                │                         │
                                ▼                         ▼
                          [Condition 3]             [Proximate Cause]
                          Bin labels not            Pickers using
                          updated for 30%           wrong bin labels
                          of locations                   │
                                                         ▼
                                                   [Problem]
                                                   Order error
                                                   rate 8%
```

### Method 4: FMEA-Lite (Failure Mode and Effects Analysis)

For complex problems with multiple failure modes:

| Process Step | Failure Mode | Effect | Cause | Current Controls | Severity (1-10) | Occurrence (1-10) | Detection (1-10) | RPN | Action |
|-------------|-------------|--------|-------|-----------------|-----------------|-------------------|-----------------|-----|--------|
| Pick item from bin | Wrong bin selected | Wrong item shipped | Inconsistent labels | Scanner beep validation | 8 | 7 | 4 | **224** | Add label verification + scanner lockout |
| Pick item from bin | Similar items confused | Wrong variant shipped | Similar packaging | Visual check by picker | 7 | 5 | 6 | **210** | Color-code high-confusion SKUs |

RPN = Severity × Occurrence × Detection. Prioritize actions for the highest RPN items.

---

## 🛡️ Safety & Guardrails

> 以下规则不可违反。违反 = 分析结论无效。

### 分析边界

- **NEVER 将"人因错误"作为最终根因。** 必须继续追问：为什么人会犯错？系统为什么允许犯错？这不是推卸责任，是防止复发。
- **NEVER 在一个 RCA 中捆绑多个不相关的问题。** 一个 RCA 一个根因。如果发现多个问题，分别做独立 RCA。
- **NEVER 在没有证据的情况下建立因果链。** 每个"原因→结果"必须有数据支撑。不确定时标注"推测 — 需要验证"。

### 保密与隐私

- **NEVER 在输出中暴露具体人名。** 使用角色描述（"仓库主管""值班经理"）替代姓名。
- **涉及安全事故/法律诉讼的 RCA**：标注"本分析用于内部流程改进，不构成法律意见"。

---

## Corrective vs. Preventive Actions

**Critical distinction — both are needed:**

| Action Type | What It Does | Example | Limitation |
|-------------|-------------|---------|------------|
| **Corrective** | Fixes the current problem (symptom) | Relabel all bins correctly | Problem may recur if root cause not addressed |
| **Preventive** | Prevents recurrence (addresses root cause) | Implement change management process for all facility changes | Takes longer; requires process ownership |

### Action Plan Template
| # | Finding | Root Cause | Corrective Action | Preventive Action | Owner | Due Date | Success Metric |
|---|---------|-----------|-------------------|-------------------|-------|----------|---------------|
| 1 | 30% labels wrong | No change management for facility re-org | Relabel all bins (1 week) | Implement facilities change SOP with verification step | Ops Manager | 30/60 days | Error rate < 2% sustained for 3 months |

---

## Solution Effectiveness Verification

After implementing solutions, verify they worked:

| Verification Method | How | When |
|--------------------|-----|------|
| **Immediate check** | Confirm corrective action completed | Within 48 hours |
| **Short-term trend** | Monitor metric for 2 weeks | Week 1-2 post-fix |
| **Sustained improvement** | Monitor metric for 3 months | Monthly for 1 quarter |
| **Process audit** | Verify preventive action is embedded | 3 months post-implementation |
| **No regression** | Confirm problem hasn't moved elsewhere | Ongoing monitoring |

---

## 🔧 Failure Modes & Recovery

| 症状 | 可能原因 | 恢复步骤 |
|------|---------|---------|
| 5 Whys 循环到第 3 层就卡住了 | 缺少数据 / 知识盲区 | 1. 标记当前 Whys 链为"不完整" 2. 切换方法：用 Fishbone 从侧面切入 3. 建议用户补充数据或邀请领域专家 |
| Fishbone 图只有一侧有内容 | 分析偏斜，忽略了其他维度 | 1. 强制每个 6M/4P 类别至少列出 1 个潜在原因 2. 标记空白类别为"暂无发现"而非跳过 |
| 多个 RCA 方法指向不同根因 | 问题确实有多个根因，或方法选择不当 | 1. 检查是否为同一问题的不同视角 2. 优先级排序：选择 System > Process > Human 链路上的最深层次 3. 如果仍有分歧，标记为"多根因 — 需分步解决" |
| 用户提供了模糊的问题描述 | 问题定义不清晰 | 1. **先做 IS/IS NOT 分析** — 这是最有效的澄清工具 2. 向用户确认边界条件 3. 在问题定义不清晰的情况下不要进入 RCA 方法 |
| 分析完成后发现遗漏关键利益相关者 | 初始范围定义不完整 | 1. 标记为"范围扩展 — 补充分析" 2. 从 Problem Definition 重新开始 3. 如果无法重新分析，标注"利益相关者视角未覆盖" |

---

## Output Format

```
# Root Cause Analysis: [$PROBLEM]

### 1. Problem Statement (4W2H)
[Clear, specific problem definition with IS/IS NOT]

### 2. Impact Assessment
- Magnitude: [quantified impact]
- Trend: [getting better / stable / getting worse]
- Affected parties: [who/what is impacted]

### 3. Root Cause Analysis
[Results from selected method(s)]

#### Primary Root Cause:
[Single most fundamental cause]

#### Contributing Factors:
[Secondary causes that amplified or enabled the problem]

### 4. Findings Summary
| # | Finding | Root Cause | Category (Process/System/Human/External) |
|---|---------|-----------|------------------------------------------|

### 5. Action Plan
| # | Action | Type (Corrective/Preventive) | Owner | Due Date | Success Metric |
|---|--------|-----|-------|----------|---------------|

### 6. Verification Plan
[How we'll confirm the fix worked and is sustained]

### 7. Lessons Learned
[What should change to prevent similar problems in other areas?]
```

---

## ✅ Completion Criteria

- [ ] Problem defined in 4W2H format with IS/IS NOT analysis
- [ ] At least one RCA method fully executed and documented
- [ ] Primary root cause identified (not "human error" — must be process or system level)
- [ ] All causal links supported by evidence (or explicitly marked as "推测 — 需验证")
- [ ] Action plan contains at least 1 corrective action AND 1 preventive action per finding
- [ ] Each action has: owner, due date, success metric
- [ ] Verification plan covers immediate, short-term, and sustained checks
- [ ] Lessons learned section identifies at least 1 systemic change recommendation
- [ ] No personal names in output (roles only)

---

## Key Principles

- **Never stop at "human error."** Ask why the error was possible. Systems should be designed to prevent or catch human errors.
- **One problem, one RCA.** Don't bundle multiple problems into one analysis.
- **Evidence over opinion.** Every link in the causal chain must be supported by data.
- **Focus on systems, not blame.** The goal is preventing recurrence, not assigning fault.
- **Verify solutions worked.** Many "fixed" problems recur because verification was skipped.
- **If you can't find data, say so.** 标注"数据不足 — 推测如下"比编造更好。
