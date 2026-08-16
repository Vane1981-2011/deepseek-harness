---
name: cost-benefit-analysis
description: Perform comprehensive cost-benefit analysis (CBA) with NPV, IRR, ROI, payback period, break-even analysis, BCR calculations, discount rate determination (WACC/CAPM), tax incentive evaluation, lean/manufacturing ROI modeling, and terminal value estimation. Includes sensitivity analysis, scenario comparison, non-financial factor assessment, and decision recommendation matrix. v2.0 adds Lean ROI quantification model, China tax incentive integration (2026 VAT Law + R&D super-deduction), and break-even analysis. Use for project evaluation, investment decisions, policy analysis, or business case development.
---


# Cost-Benefit Analysis (CBA)

Comprehensive cost-benefit analysis framework supporting investment decisions, project evaluations, and policy assessments. Includes quantitative financial modeling (NPV, IRR, ROI, Payback, BCR) and qualitative factor integration.

## When to Use

- Evaluating capital investment projects or technology purchases
- Building business cases for new initiatives
- Comparing multiple project or vendor options
- Policy and regulatory impact analysis
- Make-vs-buy and outsourcing decisions
## Explicit Arguments

| Argument | Description | Example |
|----------|-------------|---------|
| `$PROJECT` | Project or investment description | "ERP system implementation — cloud vs. on-premise" |
| `$TIMEFRAME` | Analysis time horizon | "5 years" |
| `$DISCOUNT_RATE` | Cost of capital / discount rate | "10%" or "WACC-based" |
| `$OPTIONS` | Number of alternatives to compare | "3 options: Status Quo, Option A, Option B" |

---

## Cost Identification Framework

### Cost Categories

| Category | Description | Examples |
|----------|-------------|----------|
| **Direct Costs** | Directly attributable to the project | Software licenses, hardware, implementation fees |
| **Indirect Costs** | Shared or allocated costs | IT support, facilities, management overhead |
| **One-Time Costs** | Non-recurring setup expenses | Initial training, data migration, customization |
| **Recurring Costs** | Ongoing operational expenses | Annual maintenance, subscription fees, support staff |
| **Tangible Costs** | Easily quantified in monetary terms | Equipment purchase, staff salaries |
| **Intangible Costs** | Difficult to quantify precisely | Employee morale impact, customer disruption during transition |
| **Opportunity Costs** | Value of foregone alternatives | Revenue lost by not pursuing other projects |
| **Sunk Costs** | Already incurred, not recoverable | Past R&D spending (NOTE: exclude from analysis) |

### Cost Estimation Template
| # | Cost Item | Category | Year 1 | Year 2 | Year 3 | Year 4 | Year 5 | Total |
|---|-----------|----------|--------|--------|--------|--------|--------|-------|
| | | | | | | | | |

---

## Benefit Identification Framework

### Benefit Categories

| Category | Description | Examples |
|----------|-------------|----------|
| **Revenue Increase** | New or expanded revenue streams | New product sales, market expansion, price optimization |
| **Cost Reduction** | Decreased operational expenses | Automation savings, headcount reduction, process efficiency |
| **Cost Avoidance** | Expenses that would have been incurred | Compliance penalties avoided, system failures prevented |
| **Productivity Gains** | Increased output with same inputs | Faster processing time, reduced manual work |
| **Quality Improvements** | Reduced errors or defects | Lower rework costs, fewer customer complaints |
| **Risk Reduction** | Decreased probability or impact of risks | Better compliance, improved security posture |
| **Strategic Value** | Competitive positioning, optionality | Market presence, capability building, innovation platform |

### Benefit Estimation Template
| # | Benefit Item | Category | Certainty (H/M/L) | Year 1 | Year 2 | Year 3 | Year 4 | Year 5 | Total |
|---|-------------|----------|-------------------|--------|--------|--------|--------|--------|-------|
| | | | | | | | | | |

---

## Quantitative Analysis Methods

### 1. Net Present Value (NPV)

```
NPV = Σ (Benefit_t - Cost_t) ÷ (1 + r)^t   for t = 0 to n

Where:
  r = discount rate (cost of capital)
  t = time period
  n = total periods
```

**Decision Rule:** Accept if NPV > 0 (creates value). For mutually exclusive projects, choose highest NPV.

### 2. Internal Rate of Return (IRR)

The discount rate at which NPV = 0.

**Decision Rule:** Accept if IRR > cost of capital (hurdle rate).

### 3. Return on Investment (ROI)

```
ROI = (Total Benefits - Total Costs) ÷ Total Costs × 100%
```

### 4. Payback Period

```
Payback = Year before full recovery + (Unrecovered cost at start of year ÷ Cash flow during year)
```

**Decision Rule:** Shorter is generally better, but must consider total value (a project with longer payback may have higher NPV).

### 5. Benefit-Cost Ratio (BCR)

```
BCR = PV of Benefits ÷ PV of Costs
```

**Decision Rule:** Accept if BCR > 1.0.

### Calculation Template
| Metric | Option A | Option B | Option C | Decision Rule |
|--------|----------|----------|----------|---------------|
| Total Costs (undiscounted) | | | | Lower is better |
| Total Benefits (undiscounted) | | | | Higher is better |
| NPV (@ r%) | | | | >0, choose highest |
| IRR | | | | > r%, choose highest |
| ROI | | | | Higher is better |
| Payback Period | | | | Shorter preferred |
| BCR | | | | >1.0, choose highest |

---

## Sensitivity Analysis

Test how results change when key assumptions vary:

| Variable | Base Case | Optimistic | Pessimistic | NPV Impact (Δ) | Sensitivity Rank |
|----------|-----------|------------|-------------|----------------|-----------------|
| Discount Rate | 10% | 8% | 12% | ±$X | 2 |
| Revenue Growth | 15% | 25% | 5% | ±$Y | 1 |
| Implementation Cost | $500K | $400K | $700K | ±$Z | 3 |

**Interpretation:** Variables with the largest NPV impact require the closest monitoring and risk management.

### Scenario Analysis
| Scenario | Description | Probability | NPV | Expected NPV |
|----------|-------------|------------|-----|--------------|
| Best Case | | 20% | | |
| Base Case | | 60% | | |
| Worst Case | | 20% | | |
| **Expected Value** | | **100%** | | **Σ(NPV × P)** |

---

## Multi-Criteria Decision Matrix

Incorporate non-financial factors:

| Criteria | Weight | Option A | Option B | Option C |
|----------|--------|----------|----------|----------|
| NPV | 30% | Score (1-5) | | |
| Strategic Alignment | 20% | | | |
| Implementation Risk | 15% | | | |
| Organizational Readiness | 10% | | | |
| Scalability | 10% | | | |
| Vendor/Partner Quality | 10% | | | |
| Regulatory/Compliance | 5% | | | |
| **Weighted Score** | **100%** | | | |

---

## Risk-Adjusted Decision Framework

| Risk Factor | Mitigation | Residual Risk (H/M/L) | NPV Haircut | Adjusted NPV |
|-------------|-----------|----------------------|-------------|-------------|
| Technology risk | Proof of concept before full build | M | -15% | |
| Market risk | Pilot with 3 customers first | M | -10% | |
| Execution risk | Phased rollout | L | -5% | |
| **Total Risk-Adjusted NPV** | | | | |

---

## Output Format

```
# Cost-Benefit Analysis: [$PROJECT]
## Time Horizon: [$TIMEFRAME] | Discount Rate: [$DISCOUNT_RATE]

### 1. Executive Summary
- Recommended option: [Option X]
- NPV: $[amount] | IRR: [%]  | Payback: [years] | BCR: [ratio]
- Key sensitivity: [most sensitive variable]
- Key risk: [primary risk factor]

### 2. Cost Analysis
[Detailed cost breakdown by category and year]

### 3. Benefit Analysis
[Detailed benefit breakdown with certainty ratings]

### 4. Financial Analysis
[Cash flow projection + metrics table for all options]

### 5. Sensitivity & Scenario Analysis
[Tornado chart description + scenario table]

### 6. Non-Financial Factors
[Multi-criteria matrix]

### 7. Risk Assessment
[Risk register with mitigation and NPV impact]

### 8. Recommendation
[Recommended option with implementation roadmap]

### Appendix
A. Assumptions register
B. Detailed calculations
```

## Key Principles

- **Exclude sunk costs** — they're irrecoverable regardless of decision
- **Include opportunity costs** — the value of the next best alternative
- **Be conservative with benefits** — apply certainty-based haircuts
- **Be comprehensive with costs** — hidden costs are the most common reason CBAs fail
- **Sensitivity analysis is mandatory** — single-point estimates are dangerous
- **Consider non-financial factors** — not everything that counts can be counted
- **Match real/nominal** — if cash flows are in nominal terms, discount rate must be nominal; if real, use real rate
- **Include terminal value for long-lived investments** — ignoring it understates value
- **Integrate tax incentives** — R&D super-deduction, VAT exemptions, and other tax benefits can materially change project economics

---

## v2.0 新增：折扣率确定方法 (Discount Rate Determination)

### WACC 计算（企业投资决策标准方法）

```
WACC = (E/V) × Re + (D/V) × Rd × (1 - Tc)

其中:
  E = 权益市场价值
  D = 债务市场价值
  V = E + D
  Re = 权益资本成本 (CAPM)
  Rd = 债务资本成本
  Tc = 企业所得税率 (中国标准: 25%; 高新技术企业: 15%)
```

### CAPM 权益成本

```
Re = Rf + β × (Rm - Rf) + Size Premium + Country Risk Premium

参考值 (2025-2026 中国市场):
  Rf (无风险利率): 中国 10 年期国债收益率 ~2.5-3.0%
  Rm - Rf (市场风险溢价): ~5.5-7.0% (Damodaran 2025 中国数据)
  Size Premium: 微型股 3-6%; 小型股 1-3%; 大型股 0-1%
```

### 非上市公司调整
对于缺少可观测 β 的非上市公司：使用可比上市公司 β 去杠杆后再加目标杠杆 → `β_unlevered × (1 + (1-Tc) × D/E_target)`

---

## v2.0 新增：盈亏平衡分析 (Break-Even Analysis)

```
会计盈亏平衡点 = 固定成本 / (单价 - 单位变动成本)
现金盈亏平衡点 = (固定成本 - 非现金支出) / (单价 - 单位变动成本)

时间盈亏平衡 = 累计净现金流首次为正的时间点
```

| 分析维度 | 计算公式 | 决策含义 |
|---------|---------|---------|
| 销量盈亏平衡 | FC ÷ (P - VC) | 最低销售数量，低于此数 → 亏损 |
| 时间盈亏平衡 | 累计现金流转正月份 | 何时开始"赚钱"，衡量资金压力期 |
| NPV 转正时间 | 累计折现现金流转正年份 | 何时开始"创造价值"（比现金流盈亏平衡更长） |

---

## v2.0 新增：精益改善 ROI 量化模型

> **来源**: 冠卓咨询 2026 精益白皮书 + 430+ 制造企业项目数据

精益转型项目通常被低估 ROI。标准 CBA 只计算直接成本节约，精益白皮书提供了五维量化框架：

| 改善维度 | 量化方法 | 典型改善范围 | 年化价值计算 |
|---------|---------|:---:|-------------|
| **库存释放** | 库存周转天数缩短 × 日均库存持有成本 | ↓ 25-40% | 释放库存 × 资金成本率 |
| **人工效率** | (改善前工时 - 改善后工时) × 全负荷人工成本 | ↑ 15-30% | 释放工时 × 工时费率 × 工作天数 |
| **质量损失** | (改善前不良率 - 改善后不良率) × 产量 × 单件损失成本 | ↓ 20-50% | 减少不良 × (返工成本 + 废料成本 + 客户索赔) |
| **设备延迟** | OEE 提升百分比 × 设备时费率 × 计划运行时间 | ↑ 10-25% | 新增有效产出 × 边际贡献率 |
| **运营成本** | 能耗/耗材/空间等可变成本降低 | ↓ 5-15% | 单位成本降幅 × 总产量 |

**精益投资回报参考 (中国制造业):**
- 典型年销售额 12 亿元企业，精益转型年收益 ≈ 4,000 万元
- 投资 800 万元 → ROI ≈ 500%，回收期 2-3 个月
- ⚠️ 前提：系统化推进（非工具驱动），高层参与，试点先行

---

## v2.0 新增：中国税收优惠政策评估清单

> **⚠️ 合规声明**: 以下信息基于 2026 年 1 月施行的《增值税法》及截至 2026 年上半年的延续政策。具体适用性需咨询专业税务顾问。本清单不构成税务建议。

评估项目是否适用税收优惠时，逐一检查：

| 优惠类型 | 适用条件 | CBA 影响 | 有效期 |
|---------|---------|---------|--------|
| **研发费用加计扣除** | 符合条件的 R&D 支出 | 应纳税所得额额外扣减 100% | 长期（已制度固化） |
| **高新技术企业 15% 税率** | HNTE 资质（核心知识产权+研发占比+高新收入占比） | CIT 从 25% → 15% | 3 年有效，可续期 |
| **小型微利企业** | 年应纳税所得额 ≤ 300 万元 | 分段优惠（实际税率约 5%） | 至 2027 年底 |
| **增值税小规模纳税人** | 月销售额 ≤ 10 万 / 季 ≤ 30 万 | 免征增值税 | 长期 |
| **"十五五"科创进口税收** | 科研机构/学校进口国内不能生产的科研用品 | 免征关税 + 进口增值税 | "十五五"期间 |
| **环保税减免** | 排放大气污染物浓度低于国标 30% (先进企业) | 环保税减按 75% 征收 | 需绩效评级达标 |
| **出口退税** | 出口业务 | 退税率 = 适用税率与退税率孰低 | 长期 |
| **境外机构投资债券** | 境外机构投资境内债券利息收入 | 免 CIT + 免 VAT | 至 2027 年底 |

**CBA 中处理税务优惠的标准流程:**
1. 先计算不含税优惠的基准 NPV
2. 识别可适用的税收优惠 → 量化每条优惠的现金流影响
3. 考虑优惠的持续性和风险（政策变更/资质续期风险）→ 场景分析
4. 在敏感性分析中将"税收优惠持续"作为关键变量
