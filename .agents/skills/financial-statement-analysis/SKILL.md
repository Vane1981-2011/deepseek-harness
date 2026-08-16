---
name: financial-statement-analysis
description: Perform comprehensive financial statement analysis including three-statement linkage, DuPont decomposition, financial ratio analysis across 5 categories (profitability, liquidity, solvency, efficiency, market value), trend analysis, and anomaly detection. Use for financial due diligence, audit planning, investment analysis, credit assessment, or business valuation.
---


# Financial Statement Analysis

Comprehensive financial statement analysis framework covering three-statement linkage, ratio analysis, trend detection, and anomaly identification. Suitable for audit planning, investment due diligence, credit assessment, and business valuation.

## When to Use

- Financial due diligence for M&A, investment, or lending decisions
- Audit planning and risk assessment (identifying high-risk areas)
- Business valuation and financial health assessment
- Credit analysis and lending decisions
- Identifying financial anomalies or red flags

## 🚫 When NOT to Use

| 场景 | 原因 | 替代方案 |
|:-----|:-----|:-----|
| 用户请求完整财务分析/企业诊断/财务健康检查 | 全链路分析需经过风险前置→数据→报表→传导→量化→对标管道 | → `financial-analysis-pipeline`（唯一执行入口） |
| 用户同时需要风险评估+量化+对标 | 多维度交叉分析需编排层统一调度 | → `financial-analysis-pipeline` |
| 用户只需要"帮我看看这个项目值不值得投" | 属于投资决策分析，非财务报表分析 | → `cost-benefit-analysis` 或 `investment-risk-engine` |
## Explicit Arguments

| Argument | Description | Example |
|----------|-------------|---------|
| `$COMPANY` | Company name and context | "Acme Corp — mid-market manufacturing" |
| `$PERIODS` | Number of reporting periods to analyze | "5 years (2022-2026 annual)" or "8 quarters" |
| `$FOCUS` | Analysis focus area | "general" / "profitability" / "liquidity" / "solvency" / "efficiency" / "fraud-risk" |

## Input Requirements

- Balance Sheet (current and comparative periods)
- Income Statement / P&L
- Cash Flow Statement
- Notes to financial statements (if available)
- Industry benchmarks (optional but recommended)
- Prior year audit adjustments (if auditing)

---

## Analysis Framework

### Phase 1: Three-Statement Linkage Check

Verify internal consistency before any ratio analysis:

| Check | Method | Red Flag If |
|-------|--------|-------------|
| **Net Income → Retained Earnings** | NI - Dividends = ΔRE | Difference > 1% of NI |
| **Net Income → Cash Flow** | NI + Non-cash items ± WC changes = CFO | CFO < 50% of NI consistently |
| **Asset = Liability + Equity** | A = L + E for each period | Imbalance at any period |
| **Cash reconciliation** | Beginning cash + Net cash flow = Ending cash | Difference > materiality threshold |
| **Depreciation consistency** | Depreciation expense vs. accumulated depreciation change | Unexplained gap |
| **Inventory reconciliation** | Beginning Inv + Purchases - COGS = Ending Inv | Material unexplained variance |

### Phase 2: Horizontal & Vertical Analysis

**Horizontal Analysis (Trend):**
- Year-over-year growth rates for key line items
- Compound Annual Growth Rate (CAGR)
- Identify abnormal spikes or declines (>20% YoY without explanation)

**Vertical Analysis (Common Size):**
- Income Statement: each line as % of Revenue
- Balance Sheet: each line as % of Total Assets
- Compare to industry averages
- Flag items with significant deviation from industry norms

### Phase 3: Ratio Analysis (5 Categories)

#### 3.1 Profitability Ratios
| Ratio | Formula | Interpretation | Benchmark Range |
|-------|---------|---------------|-----------------|
| Gross Margin | (Revenue - COGS) ÷ Revenue | Pricing power, cost efficiency | Industry-dependent |
| Operating Margin | Operating Income ÷ Revenue | Operating efficiency | >10% (general) |
| Net Profit Margin | Net Income ÷ Revenue | Overall profitability | >5% (general) |
| ROA | Net Income ÷ Avg Total Assets | Asset utilization efficiency | >5% |
| ROE | Net Income ÷ Avg Shareholders' Equity | Return to equity holders | >15% |
| ROIC | NOPAT ÷ Invested Capital | Capital allocation efficiency | >WACC |

#### 3.2 Liquidity Ratios
| Ratio | Formula | Interpretation | Warning Threshold |
|-------|---------|---------------|-------------------|
| Current Ratio | Current Assets ÷ Current Liabilities | Short-term solvency | <1.0 = concern |
| Quick Ratio | (Cash + AR + Marketable Securities) ÷ Current Liabilities | Acid test | <0.8 = concern |
| Cash Ratio | Cash ÷ Current Liabilities | Pure liquidity | <0.2 = tight |
| Operating Cash Flow Ratio | CFO ÷ Current Liabilities | Cash-based liquidity | <0.4 = concern |

#### 3.3 Solvency / Leverage Ratios
| Ratio | Formula | Interpretation | Warning Threshold |
|-------|---------|---------------|-------------------|
| Debt-to-Equity | Total Debt ÷ Total Equity | Financial leverage | >2.0 = high leverage |
| Debt-to-EBITDA | Total Debt ÷ EBITDA | Debt repayment capacity | >4.0 = elevated |
| Interest Coverage | EBIT ÷ Interest Expense | Ability to service debt | <2.0 = distress risk |
| Equity Ratio | Total Equity ÷ Total Assets | Cushion for creditors | <30% = thin |

#### 3.4 Efficiency Ratios
| Ratio | Formula | Interpretation |
|-------|---------|---------------|
| Asset Turnover | Revenue ÷ Avg Total Assets | Revenue generation efficiency |
| Inventory Turnover | COGS ÷ Avg Inventory | Inventory management |
| Receivables Turnover | Revenue ÷ Avg AR | Collection efficiency |
| DSO (Days Sales Outstanding) | 365 ÷ Receivables Turnover | Average collection period |
| DPO (Days Payable Outstanding) | 365 ÷ (COGS ÷ Avg AP) | Payment management |
| Cash Conversion Cycle | DIO + DSO - DPO | Working capital efficiency |

#### 3.5 Market Value Ratios (for listed companies)
| Ratio | Formula | Interpretation |
|-------|---------|---------------|
| P/E Ratio | Share Price ÷ EPS | Market valuation multiple |
| P/B Ratio | Share Price ÷ Book Value per Share | Premium to book value |
| EV/EBITDA | Enterprise Value ÷ EBITDA | Capital-structure-neutral valuation |
| Dividend Yield | Dividend per Share ÷ Share Price | Cash return to shareholders |

### Phase 4: DuPont Decomposition

Break ROE into components to understand the drivers:

```
ROE = Net Profit Margin × Asset Turnover × Equity Multiplier

     Net Income       Revenue       Avg Total Assets
   = ----------  ×  ----------  ×  -----------------
      Revenue       Avg Assets      Avg Equity

     (Profitability)  (Efficiency)    (Leverage)
```

| Component | If High | If Low |
|-----------|---------|--------|
| Net Profit Margin | Strong pricing or cost control | Price competition or cost issues |
| Asset Turnover | Capital-light or high utilization | Capital-heavy or underutilized |
| Equity Multiplier | High leverage (risk) | Conservative financing |

### Phase 5: Cash Flow Analysis

| Signal | Pattern | Implication |
|--------|---------|-------------|
| **Quality of Earnings** | CFO > Net Income | High-quality earnings (cash-backed) |
| | CFO < Net Income consistently | Aggressive revenue recognition? |
| **Free Cash Flow** | FCF = CFO - CapEx | True discretionary cash |
| **FCF Conversion** | FCF ÷ Net Income | >80% is healthy |
| **CapEx vs. Depreciation** | CapEx > Depreciation | Investing for growth |
| | CapEx < Depreciation | Under-investing (asset erosion) |
| **Financing Cash Flow** | Large positive | Raising capital or debt |
| | Large negative | Paying down debt or distributing |

### Phase 6: Anomaly & Red Flag Detection

| Red Flag | Indicators |
|----------|-----------|
| **Revenue manipulation** | Revenue growing much faster than CFO; DSO increasing; large Q4 spikes |
| **Expense capitalization** | CapEx/Total Assets unusually high; Depreciation/Assets unusually low |
| **Channel stuffing** | AR growing faster than Revenue; DSO trending up |
| **Cookie jar reserves** | Sudden large reserve releases boosting earnings; provisions swinging sharply |
| **Related party transactions** | Large or unusual related-party balances; off-balance-sheet items |
| **Going concern** | Negative working capital; consecutive losses; debt covenant breaches |

---

## Output Format

```
# Financial Statement Analysis: [$COMPANY]
## Periods Analyzed: [$PERIODS]

### 1. Executive Summary
- Overall financial health: [Strong / Adequate / Weak / Distressed]
- Top 3 strengths
- Top 3 concerns / red flags
- Recommendation: [further analysis needed / proceed / caution / avoid]

### 2. Three-Statement Linkage
[Results with any inconsistencies flagged]

### 3. Key Ratios Dashboard
[Table with Current, Prior Period, Industry Avg, Trend, Assessment]

### 4. DuPont Analysis
[Decomposition tree with period-over-period changes]

### 5. Trend Analysis
[Key trends with visualization descriptions]

### 6. Anomaly Assessment
[Red flags identified, severity rating, recommended investigation]

### 7. Cash Flow Quality
[CFO vs. NI analysis, FCF trend, CapEx adequacy]

### Appendices
A. Complete Ratio Table
B. Common-Size Statements
C. Horizontal Analysis (YoY % changes)
```

## Notes

- Ratios are meaningless in isolation — always compare to historical trends and industry benchmarks
- Financial statements reflect accounting choices, not economic reality — understand the policies
- For audit engagements: focus on Phase 1 (linkage) and Phase 6 (anomalies) to identify risk areas
- For consulting: focus on Phases 3-5 to identify improvement opportunities
- Always read the notes to financial statements — critical details hide there
