---
name: maturity-model-assessment
description: Assess organizational capability maturity using established models (CMMI, COBIT, Agile, Digital Transformation, Lean/Operational Excellence, AI/ML Readiness) with defined maturity levels, quantitative scoring rubrics, gap analysis, current-vs-target state comparison, prioritized improvement roadmap, and implementation sequencing. v2.0 adds LRC™ Lean Competitiveness Index, AI/ML maturity, evidence-based scoring rubrics, and dimension inter-dependency mapping.
---


# Maturity Model Assessment

Structured capability maturity assessment using established maturity models. Evaluates current state, defines target state, identifies gaps, and produces prioritized improvement roadmaps.

## When to Use

- Organizational capability assessment and benchmarking
- Digital transformation readiness evaluation
- Process improvement initiative planning
- Pre-acquisition or pre-investment due diligence
- IT governance and service management assessment
- Agile/DevOps transformation baseline
## Explicit Arguments

| Argument | Description | Example |
|----------|-------------|---------|
| `$ORGANIZATION` | Organization or function being assessed | "Acme Corp — IT Service Management" |
| `$MODEL` | Maturity model to apply | "CMMI" / "COBIT" / "Agile" / "Digital Transformation" / "Custom" |
| `$DIMENSIONS` | Assessment dimensions | "Process, Technology, People, Governance, Data" |
| `$TARGET_LEVEL` | Desired maturity target | "Level 3 (Defined)" or "2 levels above current" |

---

## Generic Maturity Levels (Applicable to Most Models)

| Level | Name | Description | Key Characteristics |
|-------|------|-------------|---------------------|
| **1** | Initial / Ad-Hoc | Processes are unpredictable, poorly controlled, and reactive | No standard processes; success depends on individual heroics; firefighting culture |
| **2** | Managed / Repeatable | Processes are planned and executed per policy; projects managed | Basic project management; processes may differ between teams; reactive risk management |
| **3** | Defined / Standardized | Processes are standardized, documented, and consistently applied | Organizational standards; process training; proactive improvement; metrics beginning |
| **4** | Quantitatively Managed / Measured | Processes are measured and controlled using statistical techniques | KPIs drive decisions; predictable performance; data-driven improvement; trend analysis |
| **5** | Optimizing / Continuous Improvement | Focus on continuous process improvement through incremental and innovative change | Culture of experimentation; automated monitoring; self-healing systems; innovation embedded |

---

## Model-Specific Assessment Frameworks

### Model 1: CMMI (Capability Maturity Model Integration)

**Practice Areas Assessed:**
| Practice Area | Level 1 Questions | Level 3 Questions | Level 5 Questions |
|---------------|------------------|-------------------|-------------------|
| **Requirements Management** | Are requirements captured at all? | Are requirements traceable across lifecycle? | Are requirements continuously validated against outcomes? |
| **Project Planning** | Is there a project plan? | Are estimates based on organizational data? | Is planning continuously optimized using historical data? |
| **Process Quality** | Are there quality checks? | Are processes standardized across org? | Are processes systematically improved based on root cause analysis? |
| **Risk Management** | Are risks identified? | Are risks proactively managed with mitigation? | Is risk management predictive using leading indicators? |
| **Supplier Management** | Are suppliers evaluated? | Are supplier agreements standardized? | Are supplier relationships strategically optimized? |

### Model 2: COBIT 2019 (IT Governance)

**Domains Assessed:**
| Domain | Key Assessment Areas |
|--------|---------------------|
| **Evaluate, Direct, Monitor (EDM)** | IT governance framework, strategy alignment, risk appetite, resource management |
| **Align, Plan, Organize (APO)** | IT strategy, architecture, innovation, budget, human resources, security, data |
| **Build, Acquire, Implement (BAI)** | Solution identification, development, testing, change management, configuration |
| **Deliver, Service, Support (DSS)** | Operations, service requests, problems, continuity, security services, business process controls |
| **Monitor, Evaluate, Assess (MEA)** | Performance monitoring, internal control, compliance, assurance |

### Model 3: Agile / DevOps Maturity

| Dimension | Level 1 (Initial) | Level 3 (Defined) | Level 5 (Optimizing) |
|-----------|-------------------|-------------------|----------------------|
| **Team Structure** | Siloed functional teams | Cross-functional stable teams | Self-organizing, dynamically reconfigurable teams |
| **Delivery Cadence** | Ad-hoc releases, months apart | Regular sprint cadence (1-2 weeks) | Continuous delivery; multiple deploys/day |
| **Quality Practices** | Manual testing, post-development | Automated testing, TDD, CI | Continuous testing; production monitoring; chaos engineering |
| **Customer Feedback** | Annual surveys, anecdotal | Regular demos, NPS tracking | Real-time analytics; feature experimentation; A/B testing |
| **Automation** | Manual build/deploy | CI/CD pipeline | Self-service infrastructure; automated rollback; auto-scaling |

### Model 4: Digital Transformation Maturity

| Dimension | Assessment Criteria |
|-----------|-------------------|
| **Strategy & Leadership** | Digital vision clarity, leadership commitment, investment allocation |
| **Customer Experience** | Digital touchpoints, personalization, omnichannel integration |
| **Operations** | Process automation, data-driven decisions, agile operations |
| **Technology** | Cloud adoption, API-first, AI/ML integration, cybersecurity posture |
| **Data & Analytics** | Data governance, analytics capability, insight-to-action speed |
| **Culture & Skills** | Digital literacy, innovation culture, talent strategy |
| **Ecosystem** | Partner integration, platform thinking, open innovation |

### Model 5: LRC™ Lean/Operational Excellence Maturity (v2.0 新增)

> **来源**: 冠卓咨询 LRC™ 精益彩虹竞争力指数，基于 430+ 制造企业 26 年一线项目数据
> **适用范围**: 制造业运营体系诊断、精益转型规划、工厂竞争力评估

**七维评估模块：**

| 模块 | 评估要点 | Level 1 (经验驱动) | Level 3 (机制驱动) | Level 5 (自进化) |
|------|---------|-------------------|-------------------|-----------------|
| **1. 价值流管理 (VSM)** | 快准交付能力 | 无价值流意识，推动式生产 | 关键产品族完成 VSM 分析，拉动系统建立 | 端到端价值流可视化，动态优化，AI 辅助排程 |
| **2. 过程稳定与质量** | 质量内建能力 | 依赖最终检验，不良率 >5% | SPC 受控，CPK ≥ 1.33，质量门禁体系运作 | 零缺陷文化，预测性质控，自纠正系统 |
| **3. 单位资源产出** | 提效降本能力 | 无 OEE 概念，设备利用率 <50% | OEE 监控，快速换型 (SMED)，标准作业组合 | OEE ≥ 85%，资源动态调度，能耗最优调度 |
| **4. 作业标准化** | 执行一致性 | 口头传授，因人而异 | 标准作业指导书 (SOP) 全覆盖，班组认证上岗 | 数字化工位，AR 辅助标准作业，AI 合规检测 |
| **5. 管理标准化 (DMS/LDM)** | 管理透明度 | 凭经验管理，无例会体系 | 分层例会制度 (LDM)，可视化管理板，KPI 上墙 | 数字孪生驾驶舱，实时异常预警，AI 辅助决策 |
| **6. 持续改善系统 (CIP)** | 改善机制 | 无系统改善活动 | 改善提案制度，QC 小组活跃，年度改善主题 | 全员改善文化，AI 识别改善机会，自动 A3 报告 |
| **7. 数字化基础** | 数据驱动程度 | 纸质记录或 Excel | MES/ERP 核心模块上线，基础数据采集自动化 | 工业互联网平台，数字孪生，AI/ML 工艺优化 |

**LRC™ 综合评分 (0-100)：**
每个模块按 0-5 分打分（0.5 分一档），加权求和映射到 100 分制：
```
LRC™ Score = Σ (模块得分 × 权重) × 100 / 35
权重: VSM=1.2, 质量=1.2, 效率=1.0, 标准化=1.0, 管理=0.8, 改善=0.8, 数字化=0.6
```

| 分数区间 | 阶段 | 特征 | 中国企业分布 |
|---------|------|------|:---:|
| 0-30 | 经验驱动 | 无标准流程，依赖个人英雄 | ~15% |
| 31-50 | 标准化构建 | 基础 SOP + 5S，开始系统化管理 | ~40% |
| 51-70 | 机制驱动 | KPI 体系运作，持续改善机制建立 | ~43% |
| 71-85 | 数据驱动 | 数字系统支撑决策，预测性管理 | ~1.2% |
| 86-100 | 战略协同自进化 | AI 驱动、自适应、自优化 | <0.1% |

> 中国企业平均 LRC™ = 55.2 分，70 分以上仅 1.2% — 参考冠卓咨询 2026 白皮书

**未来竞争力公式：**
```
工厂未来竞争力 = 改善速度 (Lean) × 改善稳定性 (Six Sigma) × 数据透明度 (Digitalization)
```

### Model 6: AI/ML 组织成熟度 (v2.0 新增)

> **背景**: 2025-2026 年 AI 加速渗透企业运营，KOL 报告中 AI 从"工具"进化为"共创合伙人"。组织需要评估自身 AI 就绪度。

| 维度 | Level 1 (实验) | Level 3 (扩展) | Level 5 (原生) |
|------|---------------|---------------|---------------|
| **战略与领导力** | 无 AI 战略，零星实验 | AI 战略与业务目标对齐，CDO/CAIO 角色明确 | AI 是商业模式核心，董事会 AI 素养达标 |
| **数据基础** | 数据孤岛，质量不可靠 | 数据湖/仓建成，数据治理框架运作 | 实时数据网格，合成数据 + 真实数据融合，数据产品化 |
| **人才与技能** | 依赖外部顾问，内部无 AI 人才 | AI/ML 工程师团队建立，全员 AI 素养培训 | AI 原生工程师文化，人人可构建 AI Agent |
| **技术与基础设施** | 单机 GPU 实验，无 MLOps | MLOps 平台，模型版本管理，A/B 测试框架 | AI 工厂 (模型自动训练-部署-监控闭环)，边缘 AI 推理 |
| **治理与伦理** | 无 AI 治理政策 | AI 伦理委员会，偏见检测流程，可解释性要求 | 负责任的 AI 嵌入全生命周期，AI 审计自动化 |
| **价值交付** | ROI 不明确或为负 | 3+ 个生产级 AI 用例，年度 AI ROI > 投资 2x | AI 驱动收入占比 > 20%，AI 创造新业务线 |

---

## Assessment Methodology

### Phase 1: Define Assessment Scope

| Decision | Options |
|----------|---------|
| **Scope** | Enterprise-wide / Business unit / Specific function / Specific process area |
| **Model** | Standard (CMMI, COBIT, etc.) / Hybrid / Custom |
| **Evidence** | Document review / Interviews / Surveys / Direct observation |
| **Participants** | Self-assessment / Peer review / Third-party assessment |

### Phase 2: Collect Evidence

For each dimension/capability, gather:

| Evidence Type | Examples |
|---------------|----------|
| **Documents** | Policies, procedures, process maps, standards, charters |
| **Interviews** | Process owners, team leads, practitioners, stakeholders |
| **Data** | Metrics, KPIs, audit results, customer feedback, benchmarks |
| **Observation** | Walkthroughs, demos, meeting observation, tool inspection |

### Phase 3: Score Current State

| Dimension | Current Level (1-5) | Evidence Summary | Key Strengths | Key Weaknesses |
|-----------|--------------------|------------------|--------------|----------------|
| Process | 2 | Some teams have documented processes; others don't | Agile teams have good practices | No consistency across departments |
| Technology | 3 | CI/CD implemented; cloud migration 60% complete | Modern DevOps toolchain | Legacy systems in finance and HR |
| People | 2 | Skilled individuals but no formal training program | Strong engineering talent | No career framework; high turnover in ops |
| Governance | 1 | Ad-hoc decision making; no portfolio management | Fast decision making | Resource allocation not strategic |
| Data | 2 | Some dashboards exist; data quality inconsistent | Analytics team is strong | No data governance; siloed data sources |

### Phase 4: Define Target State

For each dimension, define:
- **Target Level** (1-5)
- **Rationale** (why this level? business driver?)
- **Timeframe** (when? 6 months, 1 year, 3 years?)

### Phase 5: Gap Analysis

| Dimension | Current | Target | Gap (Levels) | Key Gaps to Close | Priority |
|-----------|---------|--------|-------------|-------------------|----------|
| Process | 2 | 4 | 2 | Standardize processes across all teams; implement process training | 1 |
| Technology | 3 | 4 | 1 | Complete cloud migration; implement automated testing for legacy | 3 |
| People | 2 | 3 | 1 | Create career framework; implement skills matrix | 2 |
| Governance | 1 | 3 | 2 | Establish PMO; implement portfolio management | 4 |
| Data | 2 | 4 | 2 | Implement data governance; build unified data platform | 5 |

### Phase 6: Improvement Roadmap

| Phase | Timeframe | Focus | Key Initiatives | Success Metrics |
|-------|-----------|-------|---------------|-----------------|
| **Phase 1: Foundation** | 0-6 months | Close critical gaps | Process standardization, career framework | All teams on standard process; 100% roles defined |
| **Phase 2: Build** | 6-12 months | Reach Level 3 across core dimensions | PMO establishment, data governance, training program | Level 3 on 4 of 5 dimensions |
| **Phase 3: Optimize** | 12-24 months | Reach target state | Advanced analytics, continuous improvement culture, automation | Level 4 on all priority dimensions |

---

## Radar Chart (Text Description)

```
                    Process
                       ▲
                      /|\
                     / | \
                    /  |  \
         Data -----/---|----\----- Technology
                  /    |     \
                 /     |      \
                /      |       \
               ─────────────────
            People           Governance

Legend:
  ─── Current State
  ─ ─ Target State (2 years)
  ░░░ Gap to close
```

---

## Output Format

```
# Maturity Model Assessment: [$ORGANIZATION]
## Model: [$MODEL] | Target: Level [$TARGET_LEVEL]

### 1. Executive Summary
- Overall current maturity: Level [X]
- Overall target maturity: Level [Y] by [timeframe]
- Highest maturity dimension: [Dimension] (Level X)
- Lowest maturity dimension: [Dimension] (Level X)
- Critical gaps: [top 3 gaps requiring immediate attention]

### 2. Dimension Assessments
[For each dimension: current level, evidence, strengths, weaknesses]

### 3. Current vs. Target State
[Gap analysis table across all dimensions]

### 4. Maturity Radar
[Visual gap representation]

### 5. Improvement Roadmap
[Phased plan with initiatives, owners, timeline, success metrics]

### 6. Investment Requirements
[Estimated budget, resources, and organizational changes needed]

### 7. Risks and Dependencies
[Risks to achieving target maturity; dependencies between initiatives]

### Appendix
A. Evidence Register
B. Interview Summary
C. Detailed Scoring Rationale
```

## Key Principles

- **Evidence-based scoring.** Every maturity rating must be supported by objective evidence. Use the scoring rubric below.
- **Target maturity is contextual.** Not every organization needs Level 5. Many are well-served at Level 3-4.
- **Prioritize highest-impact gaps.** Don't try to close all gaps simultaneously.
- **Maturity takes time.** Plan realistic timeframes. Moving one level typically takes 6-18 months per dimension.
- **Combine models when useful.** CMMI for process, COBIT for IT governance, LRC™ for operations, AI/ML for readiness — they complement each other.
- **Re-assess periodically.** Annual maturity reassessment tracks progress and adjusts priorities.
- **Consider inter-dependencies.** Some dimensions cannot advance without others achieving certain levels first.

---

## v2.0 新增：证据型评分量规 (Evidence-Based Scoring Rubric)

> **原则**: 每个成熟度等级评分必须有对应的可验证证据类型支撑，杜绝主观臆断。

| 等级 | 所需证据类型 | 证据示例 |
|:---:|-------------|---------|
| **1** | 口述确认 | "我们有个 SOP" — 但找不到文档 |
| **2** | 存在文档，但未执行 | SOP 文档存在，但实际做法不一致；抽查符合率 < 60% |
| **3** | 文档 + 执行证据 | SOP + 培训记录 + 抽查符合率 ≥ 80% + 定期审计记录 |
| **4** | 文档 + 执行 + 度量数据 | 全部 Level 3 证据 + 连续 12 个月 KPI 趋势数据 + 统计过程控制图 |
| **5** | 文档 + 执行 + 度量 + 改进闭环 | 全部 Level 4 证据 + 持续改进案例 (≥ 3 个 A3/8D) + 创新成果量化 |

**评分规则**: 缺少任一证据类型 → 最多给前一级分数。

---

## v2.0 新增：维度间依赖关系矩阵 (Dimension Inter-Dependency Map)

> 部分维度之间存在强依赖关系 — 前置维度未达标时，后续维度无法向更高等级迈进。

| 依赖关系 | 前置维度 | → | 后续维度 | 门禁规则 |
|---------|---------|---|---------|---------|
| **数据 → AI** | 数据基础 (Level ≥ 3) | → | AI/ML 成熟度 | 数据未达 Level 3 时，AI 成熟度最高评 Level 2 |
| **标准化 → 改善** | 作业标准化 (Level ≥ 2) | → | 持续改善系统 | 无标准则无法衡量改善（改善的前提是基线） |
| **管理标准化 → 数据驱动** | DMS/LDM (Level ≥ 3) | → | 数字化基础 (Level ≥ 4) | 无管理机制的数字系统 = "自动化混乱" |
| **文化 → 持续改善** | 文化 & 技能 (Level ≥ 2) | → | CIP (Level ≥ 4) | 文化不支撑时，改善活动依赖强制推行，不可持续 |
| **治理 → AI 伦理** | 治理与伦理 (Level ≥ 3) | → | AI 价值交付 (Level ≥ 4) | 无伦理框架的 AI 规模化 = 系统性风险 |
