---
name: financial-analysis-pipeline
description: 财务分析全管道 — 从风险前置扫描→数据拉取→报表分析→风险传导注入→量化计算→对标输出→风险调整报告的一站式管道。v1.1 新增风险维度串联(Step 0/2.5/5)。串联：unified-risk-engine → financial-data-access → financial-statement-analysis → risk-conduction-mapper → investment-risk-engine → enterprise-benchmarking。触发词：财务分析全流程、完整财务分析、公司财务状况、企业财务诊断、财务健康检查、全面财务分析、风险调整后财务分析
---


## 🏛 HIERARCHY DECLARATION (v1.1.1 · Conflict Resolution)

> **financial-analysis-pipeline 是财务分析领域的唯一执行入口。**
>
> ```
> financial-analysis-pipeline (唯一执行入口)
>   ├── Step 0: unified-risk-engine (风险前置扫描)
>   ├── Step 1: financial-data-access (数据拉取)
>   ├── Step 2: financial-statement-analysis (三表联动+杜邦)
>   ├── Step 2.5: risk-conduction-mapper (风险传导注入)
>   ├── Step 3: investment-risk-engine (量化计算)
>   ├── Step 4: enterprise-benchmarking (对标输出)
>   └── Step 5: 风险调整报告
> ```
>
> **规则**：
> - 完整财务分析 → 必须通过本管道
> - management-accounting-implementation → 已降级为方法论参考（非执行入口）
> - 各子技能可独立使用（单一功能场景）

# 🔄 财务分析全管道 v1.1

> **一站式的端到端财务分析** — 从风险前置扫描到风险调整报告，7 步跑通全链路。
> **v1.1 新增**: 风险维度串联（Step 0 风险前置扫描 + Step 2.5 风险传导注入 + Step 5 风险调整输出）。
> 串联 6 个 Skill，1 个指令跑通全链路。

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


## 管道总览

```
Step 0 ── unified-risk-engine (风险前置扫描层)  ← 🆕 v1.1
         企业风险画像 → 七大类别 KRI 扫描 → 风险等级初判
              │
Step 1 ── financial-data-access (数据层)
         akshare / yfinance 拉取企业财务数据
              │
Step 2 ── financial-statement-analysis (分析层)
         三表联动 → 杜邦分解 → 五大类财务比率 → 异常检测
              │
Step 2.5 ── risk-conduction-mapper (风险传导注入层)  ← 🆕 v1.1
           风险→财务传导映射 → 影响量化 → 调整后财务视图
              │
Step 3 ── investment-risk-engine (量化层)
         quantstats 投资绩效 → Riskfolio 风险优化
              │
Step 4 ── enterprise-benchmarking (对标层)
         行业匹配 → 8维评分 → 雷达图/差距分析 → HTML报告
              │
Step 5 ── 风险调整输出 (风险整合输出层)  ← 🆕 v1.1
         风险调整后估值 → 压力情景模拟 → 综合风险收益评估
              │
         📄 完整财务分析报告（含风险调整后视角）
```

---

## 🤝 自动化能力边界（人机分界线）

本管道串联 4 个 Skill，各环节的执行方式如下。**管道绝不会替你下人工环节的结论。**

| 管道环节 | Skill | 执行方式 | 状态 | 说明 |
|---------|-------|:------:|:----:|------|
| 数据拉取 | financial-data-access | 系统自动 | 🟢 自动 | yfinance/akshare 自动拉取 |
| 报表分析 | financial-statement-analysis | 系统自动 | 🟢 自动 | 三表联动+杜邦分解+比率计算 |
| 量化计算 | investment-risk-engine | 系统自动 | 🟢 自动 | quantstats 指标+Riskfolio 优化 |
| 对标输出 | enterprise-benchmarking | 系统自动 | 🟢 自动 | 行业匹配+8维评分+图表 |
| 数据源选择 | (管道入口) | 人工判断 | 🟠 人工 | yfinance(全球稳定) vs akshare(A股有反爬风险) |
| 行业归属确认 | enterprise-benchmarking | 人工判断 | 🟠 人工 | 跨界企业行业分类可能不准 |
| 对标企业确认 | enterprise-benchmarking | 人工判断 | 🟠 人工 | 系统建议可能需根据业务实质调整 |
| 最终结论解读 | (管道出口) | 人工判断 | 🟠 人工 | 图表和数据给你，战略判断你来 |

> **结论：4 项自动 + 4 项需人工确认。** 管道负责"数据→分析→图表"，你负责"选什么数据源→行业对不对→对标合不合理→结论意味着什么"。

### 人工环节速查

| 你需要确认的 | 时机 | 怎么确认 |
|------------|------|---------|
| 用哪个数据源 | 管道启动前 | A股选 akshare（注意反爬），全球选 yfinance |
| 行业分类对不对 | 对标报告生成后 | 检查跨界企业是否被分到合理行业 |
| 对标企业合不合理 | 对标报告生成后 | 商业模式/业务实质是否可比 |

---

## 使用方式

### 模式 1：输入企业名称 → 自动全链路分析

```python
# 使用 yfinance 拉数据（全球市场，不受反爬限制）
import yfinance as yf
import sys; sys.path.insert(0, '~/dshProject/enterprise-benchmarking')
from engine import quick_benchmark, generate_summary, EnterpriseData
from visualizer import generate_report

# ① 拉数据
stock = yf.download("AAPL", start="2023-01-01", end="2026-07-12", progress=False)
# 提取关键财务指标...

# ② 构建企业数据对象
company = EnterpriseData(
    name="苹果(AAPL)", industry="消费电子",
    revenue=3910, profit=970, employees=164000,
    revenue_growth=0.05, profit_growth=0.08,
    gross_margin=0.45, net_margin=0.248,
    roe=1.50, debt_ratio=0.75, rnd_ratio=0.07,
)

# ③ 对标分析
result = quick_benchmark(company, benchmark_name=None, peer_count=5)
summary = generate_summary(result)
report_path = generate_report(result, "/tmp/full_analysis.html")

print(summary)
print(f"📄 报告: {report_path}")
```

### 模式 2：直接输入财务数据 → 走完整分析

```python
# 手动输入数据（适合非上市公司）
company_data = {
    "name": "企业名称",
    "industry": "行业分类",
    "revenue": 100,            # 营收（亿元）
    "profit": 15,              # 净利润（亿元）
    "employees": 5000,         # 员工数
    "revenue_growth": 0.15,    # 营收增速 15%
    "profit_growth": 0.12,     # 利润增速 12%
    "gross_margin": 0.32,      # 毛利率 32%
    "net_margin": 0.15,        # 净利率 15%
    "roe": 0.18,               # ROE 18%
    "debt_ratio": 0.45,        # 资产负债率 45%
    "rnd_ratio": 0.06,         # 研发费用率 6%
}

result = quick_benchmark(company_data, benchmark_name=None)
```

### 模式 3：管道中任意环节可跳过

```python
# 只做 Step 1 → Step 2（数据+报表分析，不做量化对标）
# → 跳到 financial-statement-analysis

# 只做 Step 3 → Step 4（已有数据，做量化+对标）
# → 直接构建 EnterpriseData 对象 → quick_benchmark
```

---

## 各步骤详解

### Step 1: 数据拉取 (financial-data-access)

```python
# 方案 A：yfinance（全球市场，稳定）
import yfinance as yf
df = yf.download("0700.HK", start="2025-01-01", end="2026-07-12", progress=False)

# 方案 B：akshare（A股，有反爬风险）
# import akshare as ak
# df = ak.stock_zh_a_hist(symbol="600519", period="daily")

# 方案 C：agent-research（手动搜索财务数据）
# 使用上网技能搜索企业最新年报
```

### Step 2: 报表分析 (financial-statement-analysis)

将数据输入 `financial-statement-analysis` Skill 进行分析：
- 三表联动检查
- 杜邦分解
- 五大类财务比率（盈利/流动性/偿债/效率/市价）
- 同比趋势分析
- 异常检测

### Step 3: 量化计算 (investment-risk-engine)

```python
import quantstats as qs
import riskfolio as rp

returns = price_data.pct_change().dropna()
# 夏普比率 / 最大回撤 / VaR / 组合优化
metrics = {
    '年化收益': qs.stats.cagr(returns),
    '夏普比率': qs.stats.sharpe(returns),
    '最大回撤': qs.stats.max_drawdown(returns),
}
```

### Step 4: 对标输出 (enterprise-benchmarking)

```python
result = quick_benchmark(company_data, benchmark_name="标杆企业")
report = generate_report(result, "/tmp/output.html")
# → 完整 HTML 报告（雷达图+差距分析+交互图表）
```

---

## 🔗 结果一致性依赖清单

同一套财务分析管道，不同数据源/不同时间跑出的量化指标可能不同。这是**正常的**——不是因为管道不稳定，而是因为输入不同。

| 缝隙 | 会让结果怎样 | 本管道现状 |
|------|------------|-----------|
| 数据源差异 | yfinance 和 akshare 的财务数据口径可能不同（如收入确认方式） | 🟠 主观：由用户在管道入口选择，建议固定一个源做纵向对比 |
| 时间窗口 | 取 1 年 vs 3 年 vs 5 年数据，夏普比率/年化收益完全不同 | 🟡 可调：quantstats 默认全量数据，用户可指定起止日期 |
| 无风险利率 | 夏普比率中的 rf 参数（默认 2%）影响排序 | 🟡 可调：在 investment-risk-engine 中可自定义 rf 值 |
| 协方差估计方法 | Riskfolio 的 method='hist' vs 'ledoit' 产生不同最优权重 | 🟡 可调：用户可在优化时指定 method 参数 |
| 对标库版本 | 对标库企业数据更新后，同一企业的排名可能变化 | 🟡 可调：对标库在 engine.py 中维护，版本变更需记录 |
| 财务数据时效 | 年报/季报发布后数据更新，旧分析结论过期 | 🟠 主观：需用户关注财报发布周期，及时重跑 |

> **想纵向对比**（同一企业不同时期），至少锁死：同一数据源 + 同一时间窗口长度 + 同一 rf 参数 + 同一对标库版本。
> **想横向对比**（不同企业同一时期），管道已锁死评分算法和图表生成，确保公平可比。

---

| 环节 | 产出 | 格式 |
|:----|:-----|:-----|
| Step 1 | 原始财务数据 | DataFrame / CSV |
| Step 2 | 财务比率分析表 | Markdown 表格 |
| Step 3 | 量化指标报告 | HTML / Markdown |
| Step 4 | 对标分析报告 | 完整 HTML（含交互图表） |
| **全管道** | **一站式财务诊断报告** | **HTML 报告** |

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

---

## v1.1 新增：风险维度串联

### Step 0: 风险前置扫描 (unified-risk-engine)

在数据拉取之前，先进行企业风险画像扫描，为后续所有分析步骤注入风险视角。

```python
# 调用 unified-risk-engine 的评估模式
# 扫描七大类经营风险：政策/市场/信用/融资/流动性/供应链/资金
risk_profile = {
    "policy_risk": {"等级": "蓝", "top_kris": ["POL-005: 行业政策鼓励"]},
    "market_risk": {"等级": "黄", "top_kris": ["MKT-001: 原材料波动+12%"]},
    "credit_risk": {"等级": "蓝", "top_kris": ["CRD-004: DSO=45天"]},
    "financing_risk": {"等级": "蓝", "top_kris": ["FIN-002: 授信使用率45%"]},
    "liquidity_risk": {"等级": "蓝", "top_kris": ["LIQ-001: 流动比率2.1"]},
    "supply_chain_risk": {"等级": "橙", "top_kris": ["SCP-001: 单一供应商占比55%"]},
    "capital_risk": {"等级": "蓝", "top_kris": ["CAP-007: 资金计划偏差8%"]},
}
```

### Step 2.5: 风险传导注入 (risk-conduction-mapper)

在报表分析完成后，将风险量化结果注入财务分析，生成"风险调整后财务视图"。

```python
# 调用 risk-conduction-mapper
# 将风险传导结果叠加至财务比率分析
risk_adjusted_view = {
    "表面ROE": "18%",
    "风险调整项": {
        "供应链风险(橙)": "预计传导影响: 采购成本+3.2% → 毛利率-1.9%",
        "市场风险(黄)": "预计传导影响: 需求波动±5% → 收入不确定性增加",
    },
    "风险调整后ROE区间": "14.1% - 16.1%",
    "置信度": "M",
}
```

### Step 5: 风险调整输出

在对标分析后，整合风险视角生成最终报告，包含：

- **风险调整后估值**: 基于风险传导结果调整的估值区间
- **压力情景模拟**: 乐观/基准/悲观三种情景下的财务表现
- **综合风险收益评估**: 风险调整后收益(RAROC)视角的综合评分

```python
# 最终报告结构
final_report = {
    "标准财务分析": { ... },      # Step 1-4 的标准输出
    "风险调整后视角": {
        "风险画像摘要": risk_profile,
        "关键风险传导": conduction_results,
        "风险调整后KPI": risk_adjusted_kpis,
        "压力情景矩阵": stress_scenarios,
        "建议关注事项": watch_items,
    }
}
```

---

## 触发场景速查

```
"帮我做一次完整的财务分析"        → 引导输入企业数据
"分析一下这家公司的财务状况"      → 完整管道
"茅台和五粮液全方位对比"          → 两个企业数据→对标
"这家公司健康吗"                  → 财务体检
"一键生成财务分析报告"            → 全管道
```

---

> **版本**: v1.1 | **前置技能**: unified-risk-engine, financial-data-access, risk-conduction-mapper, investment-risk-engine, enterprise-benchmarking
> **分析框架**: financial-statement-analysis (热层)
> **风险增强**: Step 0/2.5/5 为 v1.1 新增，可跳过（仅跑标准分析时自动降级为 v1.0 四步管道）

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
