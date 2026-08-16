---
name: financial-data-access
description: 金融数据接入引擎 — 基于 akshare (21K⭐) 提供 A股/港股/美股/基金/债券/期货/宏观经济/行业数据的一站式 Python 接口。触发词：股票数据、行情、财务报表、基金数据、宏观数据、行业数据、金融数据、akshare、拉数据
---




# 📊 金融数据接入引擎 v1.0

> **数据层** — 为所有财务/风险/行业分析 Skill 提供真实数据输入。
> 底层库：`akshare` (21,201⭐) — 中文金融数据最全的开源接口。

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


## 使用前必读

```python
import akshare as ak
```

所有数据以 **pandas DataFrame** 格式返回，可直接传入 `financial-statement-analysis`、`unified-risk-engine`、`cost-benefit-analysis` 等分析 Skill 处理。

---

## 数据分类速查表

| 大类 | 典型函数 | 用途 |
|:----|:---------|:-----|
| **📈 A股** | `stock_zh_a_hist` | 个股历史行情(日/周/月) |
| | `stock_zh_a_spot_em` | 全市场实时行情 |
| | `stock_individual_financial_report` | 三大财务报表 |
| | `stock_balance_sheet_by_report_em` | 资产负债表(按报告期) |
| | `stock_profit_sheet_by_report_em` | 利润表 |
| | `stock_cash_flow_sheet_by_report_em` | 现金流量表 |
| | `stock_zh_a_tick_tx` | 分笔成交数据 |
| **🇭🇰 港股** | `stock_hk_spot_em` | 港股实时行情 |
| | `stock_hk_hist` | 港股历史行情 |
| | `stock_hk_financial_report_sina` | 港股财务报表 |
| **🇺🇸 美股** | `stock_us_spot_em` | 美股实时行情 |
| | `stock_us_hist` | 美股历史行情 |
| **💰 基金** | `fund_etf_hist_em` | ETF 历史行情 |
| | `fund_etf_fund_info_em` | ETF 基金档案 |
| | `fund_open_fund_info_em` | 开放式基金信息 |
| **📜 债券** | `bond_zh_hs_spot` | 债券实时行情 |
| | `bond_cov_spot` | 可转债行情 |
| **⛽ 期货** | `futures_zh_spot` | 国内期货实时行情 |
| | `futures_foreign_hist` | 国际期货(原油/黄金...) |
| **🏛️ 宏观** | `macro_china_gdp` | 中国 GDP |
| | `macro_china_cpi_monthly` | 中国 CPI |
| | `macro_china_pmi` | 中国 PMI |
| | `macro_china_interest_rate` | 存贷款利率 |
| | `macro_china_money_supply` | 货币供应量(M0/M1/M2) |
| | `macro_china_shibor` | 银行间拆借利率 |
| **🏭 行业** | `stock_sector_spot_em` | 行业板块实时行情 |
| | `stock_sector_hist_em` | 行业板块历史行情 |
| **📊 其他** | `index_zh_a_hist` | 指数历史行情 |
| | `stock_info_a_code_name` | A股代码/名称对照表 |
| | `fund_etf_category_sina` | ETF 分类列表 |

---

## 常用模式

### 模式 1：拉取个股数据 → 股票分析
```python
import akshare as ak

# 查询 A 股历史日线
df = ak.stock_zh_a_hist(
    symbol="600519",       # 股票代码
    period="daily",        # daily/weekly/monthly
    start_date="20260101",
    end_date="20260712",
    adjust="qfq"           # 复权方式: qfq(前复权) / hfq(后复权)
)
# 返回列: 日期, 开盘, 收盘, 最高, 最低, 成交量, 成交额, 振幅, 涨跌幅, 涨跌额, 换手率
```

### 模式 2：实时行情 → 市场监控
```python
# A股全市场实时数据
df = ak.stock_zh_a_spot_em()
# 返回所有A股实时行情，含最新价/涨跌幅/成交量/换手率/市盈率等

# 行业板块实时行情
df_sector = ak.stock_sector_spot_em()
```

### 模式 3：财务报表 → 基本面分析
```python
# 利润表（按报告期）
df = ak.stock_profit_sheet_by_report_em(symbol="600519")
# 返回: 营业收入, 营业利润, 利润总额, 净利润, 扣非净利润...

# 资产负债表
df_bs = ak.stock_balance_sheet_by_report_em(symbol="600519")
# 返回: 流动资产, 固定资产, 总资产, 总负债, 所有者权益...

# 现金流量表
df_cf = ak.stock_cash_flow_sheet_by_report_em(symbol="600519")
```

### 模式 4：宏观数据 → 行业分析
```python
# GDP 数据
gdp = ak.macro_china_gdp()

# CPI 月度数据
cpi = ak.macro_china_cpi_monthly()

# PMI 数据
pmi = ak.macro_china_pmi()
```

### 模式 5：基金数据 → 投资分析
```python
# ETF 历史行情
etf = ak.fund_etf_hist_em(symbol="510050", period="daily",
                          start_date="20260101", end_date="20260712")

# 开放式基金信息
fund_info = ak.fund_open_fund_info_em(symbol="000001")
```

---

## 与现有分析 Skill 的协作

获取数据后，数据可直接输入分析 Skill：

```python
# 1. 拉数据
df = ak.stock_zh_a_hist(symbol="600519", period="daily",
                        start_date="20250101", end_date="20260712")

# 2. 传给 financial-statement-analysis 做报表分析
# 3. 传给 unified-risk-engine 做风险评估
# 4. 传给 cost-benefit-analysis 做投资评估

# 如果有价格序列，传给 quantstats 生成报告
import quantstats as qs
returns = df['收盘'].pct_change().dropna()
qs.reports.html(returns, output="report.html", title="茅台走势分析")
```

---

## 📋 数据溯源标准 · Source Priority (v1.1 · 跨 Skill 借鉴虾说)

> 来源: xiashuo-skill「数据来源规范」— 每项数据标注采集平台+配置基准+采集日期

### 价格/行情数据优先级

| 优先级 | 来源 | 说明 |
|:--:|:-----|:-----|
| 🥇 | akshare 实时行情 (`stock_zh_a_spot_em`) | 东财实时数据，标注采集时间戳 |
| 🥈 | akshare 历史行情 (`stock_zh_a_hist`) | 前复权/后复权需标注调整方式 |
| 🥉 | yfinance 备选 (`yf.download`) | 海外市场首选，A股备选 |
| ❌ | 凭记忆/印象 | **绝对禁止** |

### 财务数据优先级

| 优先级 | 来源 | 说明 |
|:--:|:-----|:-----|
| 🥇 | `stock_financial_abstract` (东财) | 70 指标 × 100+ 报告期，主数据源 |
| 🥈 | `stock_profit_sheet_by_report_em` | API 可能变更，自动降级至 abstract |
| 🥉 | yfinance 财务数据 | 全球备选，字段映射非 1:1 |
| ❌ | 单一来源无交叉验证 | 至少 2 个来源或标注「单源·待验证」 |

### 每份数据报告必须标注

```markdown
📊 数据溯源
- 来源: akshare/东财 stock_financial_abstract
- 采集时间: 2026-07-30 12:00
- 股票代码: 600519 (贵州茅台)
- 调整方式: 前复权(qfq) / 原始数据
- 交叉验证: [✅ 已与年报PDF比对] / [⚠️ 单源·待验证]
```

### 快速检查卡片

```
☐ 所有价格/行情标注了采集时间？
☐ 财务数据标注了来源函数？
☐ 至少 1 项交叉验证（年报PDF/官网/另一数据源）？
☐ 有"据传""据说"但无来源 → 删除或补来源
☐ 凭记忆写的数字 → 去数据源查一遍
☐ 没查到但需要的 → 标注「待补充」，不编造
```

---

## ⚠️ 已知限制与备选方案

### akshare 反爬问题
- akshare 的数据源（东方财富/新浪等）有**反爬虫机制**，某些网络环境（如海外服务器、部分 VPN）下可能连接被拒
- 遇到 `ConnectionError` 或 `RemoteDisconnected` → 尝试换时间段重试，或者使用下面的备选方案

### 备选：yfinance（已安装）
- 作为 akshare 的全球市场替代，**yfinance** 在安装 quantstats 时已自动安装
- 覆盖：美股、港股、世界主要指数、外汇、加密货币
- 接口更稳定（Yahoo Finance API），适合海外网络环境

```python
import yfinance as yf

# 美股
aapl = yf.download("AAPL", start="2025-01-01", end="2026-07-12")
# 港股（加.HK后缀）
tencent = yf.download("0700.HK", start="2025-01-01", end="2026-07-12")
# ETF
spy = yf.download("SPY", start="2025-01-01", end="2026-07-12")
# 指数
spx = yf.download("^GSPC", start="2025-01-01", end="2026-07-12")
```

> **建议策略**：A股数据 → 先试 akshare，失败则提示用户；全球数据 → 直接用 yfinance

### 性能
- 每次调用返回独立 DataFrame，不缓存
- 建议高频查询之间间隔 ≥ 0.5 秒
- akshare 底层使用 `requests` + `curl_cffi`，需联网

---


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
"帮我查一下茅台今天行情"        → stock_zh_a_hist("600519")
"拉一下特斯拉的股票数据"         → stock_us_hist("TSLA")
"看看2026年GDP数据"              → macro_china_gdp()
"查查半导体行业板块"              → stock_sector_spot_em()
"拉一下沪深300指数"              → index_zh_a_hist("000300")
"茅台最新的财报数据"              → stock_profit_sheet_by_report_em("600519")
"这个基金最近表现怎么样"          → fund_etf_hist_em("510050")
```

---

> **版本**: v1.0 | **依赖**: akshare (已安装 1.18.64) | **前置**: pandas, requests, curl_cffi
> **上流 Skill**: financial-statement-analysis, unified-risk-engine, cost-benefit-analysis, finance-bp-toolkit, industry-analysis-assistant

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
