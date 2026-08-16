---
name: investment-risk-engine
description: 投资分析与风险量化引擎 — 基于 quantstats (7.4K⭐) + Riskfolio-Lib (4.3K⭐) 提供投资组合绩效分析、风险指标计算、投资组合优化、HTML报告生成。触发词：投资分析、投资组合、风险量化、夏普比率、最大回撤、资产配置、组合优化、Python分析报告
---




# 📈 投资分析与风险量化引擎 v1.0

> **计算层** — 为财务/风险/项目分析 Skill 提供量化计算与可视化输出。
> 底层库：`quantstats` (7,439⭐) + `Riskfolio-Lib` (4,340⭐)
> **依赖**: `financial-data-access` (akshare) 提供y数据输入

---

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


## 🤝 自动化能力边界（人机分界线）

quantstats + Riskfolio 提供专业级量化计算，但以下环节标注了执行方式：

| 环节 | 执行方式 | 状态 | 说明 |
|------|:------:|:----:|------|
| 绩效指标计算 | 系统自动 | 🟢 自动 | 夏普/回撤/VaR 等全部自动计算 |
| HTML 报告生成 | 系统自动 | 🟢 自动 | quantstats 一键生成 |
| 组合优化求解 | 系统自动 | 🟢 自动 | Riskfolio 求解器自动得出最优权重 |
| 输入数据质量 | 人工判断 | 🟠 人工 | 收益率序列是否完整、是否有异常值需人工检查 |
| 优化结果合理性 | 人工判断 | 🟠 人工 | 最优权重是否过于集中、是否有极端值 |
| 指标解读与决策 | 人工判断 | 🟠 人工 | 夏普2.0不一定比1.5"好"——取决于你的风险偏好 |

> **结论：3 项自动 + 3 项需人工判断。** 引擎给你精确的数字，但"这个数字意味着该不该投"——永远是你的事。


## 前置条件

```python
import quantstats as qs       # 投资组合绩效分析
import riskfolio as rp         # 投资组合优化与风险量化
import pandas as pd
import numpy as np
```

---

## 一、quantstats：投资组合绩效分析

### 核心能力
| 指标 | 函数 | 说明 |
|:----|:-----|:-----|
| 夏普比率 | `qs.stats.sharpe(returns)` | 风险调整后收益 |
| 最大回撤 | `qs.stats.max_drawdown(returns)` | 最大跌幅 |
| 年化收益 | `qs.stats.cagr(returns)` | 复合年增长率 |
| 年化波动 | `qs.stats.volatility(returns)` | 年化标准差 |
| Calmar 比率 | `qs.stats.calmar(returns)` | 收益/最大回撤 |
| Sortino 比率 | `qs.stats.sortino(returns)` | 下行风险调整 |
| 胜率 | `qs.stats.win_rate(returns)` | 正收益天数占比 |
| VaR (95%) | `qs.stats.var(returns)` | 在险价值 |
| CVaR | `qs.stats.cvar(returns)` | 条件在险价值 |
| 信息比率 | `qs.stats.information_ratio(returns, benchmark)` | 超额收益/跟踪误差 |

### 模式 1：一键生成 HTML 投资报告
```python
import akshare as ak
import quantstats as qs

# 1. 用 akshare 拉数据
df = ak.stock_zh_a_hist(symbol="600519", period="daily",
                        start_date="20240101", end_date="20260712")

# 2. 计算日收益率
returns = df['收盘'].pct_change().dropna()

# 3. 可选：基准指数
benchmark_df = ak.index_zh_a_hist(symbol="000300", period="daily",
                                  start_date="20240101", end_date="20260712")
benchmark = benchmark_df['收盘'].pct_change().dropna()

# 4. 生成完整 HTML 报告
qs.reports.html(
    returns,
    benchmark=benchmark,
    title="贵州茅台 投资分析报告",
    output="maotai_report.html",
    download_filename="maotai_report.html"
)
```

### 模式 2：快速输出关键指标
```python
returns = df['收盘'].pct_change().dropna()

summary = {
    '年化收益': f"{qs.stats.cagr(returns)*100:.2f}%",
    '年化波动': f"{qs.stats.volatility(returns)*100:.2f}%",
    '夏普比率': f"{qs.stats.sharpe(returns):.2f}",
    '最大回撤': f"{qs.stats.max_drawdown(returns)*100:.2f}%",
    'Calmar': f"{qs.stats.calmar(returns):.2f}",
    '胜率': f"{qs.stats.win_rate(returns)*100:.1f}%",
    'VaR(95%)': f"{qs.stats.var(returns)*100:.2f}%",
}
```

### 模式 3：月度/年度热力图
```python
# ✨ 返回收益热力图(DataFrame)
# 行=年份, 列=月份
qs.reports.metrics(returns, mode='full')

# 或直接获取
qs.stats.monthly_returns(returns)     # 各月收益
qs.stats.yearly_returns(returns)      # 各年收益
```

---

## 二、Riskfolio-Lib：投资组合优化

### 核心能力

| 功能 | 类/方法 | 说明 |
|:----|:--------|:-----|
| 均值方差优化 | `rp.Portfolio()` + `.optimization()` | 经典 MPT 模型 |
| 风险平价 | `rp.RiskParity()` | 等风险贡献分配 |
| Black-Litterman | `rp.BLViews()` + `rp.BL()` | 主观观点+市场均衡 |
| 层次风险平价 | `rp.HCPortfolio()` | 树状聚类风险分配 |
| 条件风险价值优化 | `.optimization(model='CVaR')` | 尾部风险优化 |

### 模式 4：构建最优投资组合
```python
import riskfolio as rp

# 假设有多个资产的收益率数据
# prices: DataFrame, 列=资产代码, 行=日期价格
returns = prices.pct_change().dropna()

# 构建组合
port = rp.Portfolio(returns=returns)

# 设置方法
port.assets_stats(method='hist')  # 使用历史数据估计

# 均值方差优化 - 最大化夏普比率
w = port.optimization(
    model='Classic',        # 经典均值方差
    rm='MV',                # 风险度量: 方差(MV)
    obj='Sharpe',           # 优化目标: 最大化夏普
    rf=0.02,                # 无风险利率
)

print(w)  # 各资产的最优权重
```

### 模式 5：风险预算配置
```python
# 风险平价（等风险贡献）
risk_parity = rp.RiskParity(
    cov=cov_matrix,       # 协方差矩阵
    returns=asset_returns  # 收益率
)

# 层次风险平价
hrp = rp.HCPortfolio(
    returns=returns,
    codependence='pearson',
    linkage='ward'
)
w_hrp = hrp.optimization()
```

### 模式 6：有效前沿可视化
```python
port = rp.Portfolio(returns=returns)
port.assets_stats(method='hist')

# 绘制有效前沿
rp.plotting.plot_frontier(
    w_frontier=port.frontier,
    mu=port.mu,
    cov=port.cov,
    returns=returns,
    rm='MV',
    rf=0.02
)
```

---

## 三、完整工作流：数据→分析→报告

```python
import akshare as ak
import quantstats as qs
import pandas as pd

# Step 1: 拉数据（financial-data-access）
stocks = {
    '茅台': '600519',
    '五粮液': '000858',
    '宁德时代': '300750',
}
price_data = {}
for name, code in stocks.items():
    df = ak.stock_zh_a_hist(symbol=code, period="daily",
                            start_date="20240101", end_date="20260712")
    price_data[name] = df['收盘']

prices = pd.DataFrame(price_data)

# Step 2: 计算收益率
returns = prices.pct_change().dropna()

# Step 3: quantstats 绩效分析
qs.reports.html(
    returns,
    title="消费板块投资组合分析",
    output="portfolio_report.html"
)
# 打开 portfolio_report.html 即可看到完整分析

# Step 4: Riskfolio 组合优化
import riskfolio as rp
port = rp.Portfolio(returns=returns)
port.assets_stats(method='hist')
opt_weights = port.optimization(model='Classic', rm='MV',
                                 obj='Sharpe', rf=0.02)
```

---

## 🔗 结果一致性依赖清单

quantstats 和 Riskfolio 的计算是确定性的（同输入必同输出），但以下参数选择会显著改变结果：

| 缝隙 | 会让结果怎样 | 本引擎现状 |
|------|------------|-----------|
| 数据时间窗口 | 取 1 年 vs 5 年数据，夏普比率可能差 2-3 倍 | 🟡 可调：由上游 financial-data-access 传入的数据决定 |
| 无风险利率 rf | 夏普比率 = (收益-rf)/波动，rf 从 0%→2% 对低收益资产排序影响大 | 🟡 可调：默认 2%，用户可在优化时指定 |
| 协方差估计方法 | 'hist'(历史) vs 'ledoit'(收缩) 产生不同协方差矩阵，进而不同最优权重 | 🟡 可调：`method` 参数，默认 'hist' |
| 优化目标 | 最大化夏普 vs 最小化方差 vs 风险平价 → 权重分配完全不同 | 🟡 可调：`obj` 参数由用户选择 |
| 基准指数 | 信息比率、Alpha/Beta 依赖基准选择（沪深300 vs 中证500 结论不同） | 🟡 可调：由用户在 quantstats 调用时指定 benchmark |
| 数据频率 | 日收益 vs 周收益的年化处理不同，年化波动率可能不一致 | 🟢 已锁：引擎固定日收益率 × √252 年化 |

> **引擎的计算逻辑已完全锁死**（quantstats + Riskfolio 是成熟开源库），指标差异 100% 来自输入参数的选择。
> **想复现同一结果**，锁死：同一数据窗口 + 同一 rf + 同一 method + 同一 obj + 同一 benchmark。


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

## 触发场景速查

```
"帮我分析一下这个股票的风险指标"       → quantstats 指标计算
"生成一份投资分析报告"                  → qs.reports.html()
"帮我做资产配置/组合优化"               → Riskfolio 优化
"这个组合的夏普比率是多少"              → qs.stats.sharpe()
"最大回撤和年化收益"                    → qs.stats 多项指标
"风险平价分配"                          → Riskfolio RiskParity
"画有效前沿"                            → rp.plotting.plot_frontier()
"分析这个投资组合的风险暴露"            → VaR + CVaR + 波动率
```

---

> **版本**: v1.0 | **依赖**: quantstats 0.0.81 + Riskfolio-Lib 7.3.0 (已安装)
> **输入**: 价格序列 (pd.Series/DataFrame) | **输出**: 指标 DataFrame + HTML 报告
> **上流 Skill**: financial-data-access | **平级 Skill**: financial-statement-analysis, unified-risk-engine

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
