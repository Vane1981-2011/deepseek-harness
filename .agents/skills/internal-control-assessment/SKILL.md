---
name: internal-control-assessment
description: Assess internal control systems using the COSO framework across five components： Control Environment, Risk Assessment, Control Activities, Information & Communication, and Monitoring. Includes control matrix design, deficiency classification (material weakness, significant deficiency, deficiency), and remediation planning. Use for internal audit, SOX compliance, pre-acquisition due diligence, or control environment evaluation.
---


# Internal Control Assessment v2.1

Systematic evaluation of internal control systems using the COSO Internal Control — Integrated Framework. Covers control environment evaluation, control matrix design, deficiency classification, and remediation roadmap.

## When to Use

- Internal audit engagements and control self-assessments
- SOX Section 404 compliance (management assessment or auditor attestation)
- Pre-acquisition due diligence (target's control environment)
- Post-incident control gap analysis
- New system/process implementation control design

## ⚠️ When NOT to Use

| 不适用场景 | 应使用技能 | 原因 |
|-----------|-----------|------|
| 单一事件的根本原因分析 | `root-cause-analysis` | 内控评估是系统性审视，RCA 是单点深入 |
| 项目/企业风险的评分与排序 | `unified-risk-engine` | 风险评估是前瞻性评分，内控评估关注控制设计有效性 |
| 战略层面的风险管理框架 | `unified-strategy` | 战略分析覆盖更宏观的维度 |
| 财务报表分析 | `financial-statement-analysis` | 内控评估不直接分析报表数字 |
| 纯IT安全技术审计 | 安全审计工具 | COSO 是管理框架，不替代技术渗透测试 |

## 🛡️ 适配边界声明（§4.5 BF1-BF4 合规 · v2.1）

### 本技能拥有的适配（所有权）

| 适配 | 内容 | 触发条件 | 🚫 不触发条件（诱饵测试 · BF3） |
|:--:|:-----|:-----|:-----|
| **A9** | Ostrom八原则 Agent-Human双层治理映射 | 评估对象涉及 Agent 系统/AI 自动化/人机协作组织 | ❌ 纯人类组织的传统内控审计（不需要 Ostrom Agent 映射——用标准 COSO 五组件即可） |

### 🚫 本技能明确不拥有的适配（防交叉污染 · BF4）

| 适配 | 所属技能 | 本技能若误触发 → |
|:--:|:-----|:-----|
| A6 增长vs存续分型 | `framework-orchestrator` | 🚫 本技能不判定组织类型——A9 的 Ostrom 映射假设分型已完成。若分型未做 → 先调 orchestrator 做 A6 |
| A10 Agent文化合并审计 | `pipeline-governance` | 🚫 A9 是治理结构的**原则层审计**，A10 是 Agent 系统的**代码层审计**——互补不替代 |

### 三层边界源（BF2）

**(a) 已知失败场景**：将 Ostrom 八原则当作"检查清单"逐条打勾，而非深入理解每条原则在 Agent 系统中的**具体工程含义**。缓解：每条原则的"审计问题"已嵌入模板——必须回答具体问题而非打勾。

**(b) 容易混淆的邻近方案**：COSO 五组件的"监控" ↔ Ostrom 原则4"监督内嵌"——COSO 监控是定期评估，Ostrom 监督内嵌是**实时持续**。Agent 治理的关键差异在于"人工抽查必然漏掉 99% 的窗口"。

**(c) 来源/作者已知盲点**：Ostrom 八原则在 Agent 系统的映射是理论外推——已在模板中标注"需工程实践检验"。

### 🧪 诱饵测试用例（BF3 · should_not_trigger × 2）

| # | 诱饵场景（不该触发但容易误触发） | 类型 | 正确路由 |
|:--:|:-----|:--:|:-----|
| 1 | 用户问"两个AI客服系统合并前需要检查什么？" | 同域兄弟混淆 | → `pipeline-governance` [A10 Agent文化合并审计]——代码层合并审计≠原则层治理审计 |
| 2 | 用户要求"帮我们公司设计Agent行为规则" | 跨域混淆 | → `framework-orchestrator` [A6 先分型] → 根据分型结果路由到 Greiner 或 Ostrom 治理框架 |

## Explicit Arguments

| Argument | Description | Example |
|----------|-------------|---------|
| `$ENTITY` | Organization or business unit being assessed | "Acme Corp — Finance and Accounting" |
| `$FRAMEWORK` | Assessment framework | "COSO 2013" / "COBIT 2019" / "ISO 31000" |
| `$SCOPE` | Assessment scope | "Entity-level controls + Procure-to-Pay process" |
| `$PURPOSE` | Purpose of assessment | "SOX 404" / "Internal Audit" / "Due Diligence" / "Self-Assessment" |

---

## 🛡️ Safety & Guardrails

> 违反以下规则 = 评估结论无效。

### 评估纪律

- **NEVER 在未获取证据的情况下给控制打"有效"。** 每个控制有效性评级必须可以追溯到具体证据（文档审查/穿行测试/抽样测试）。无证据时标注"未测试 — 无法评价"。
- **NEVER 将管理层陈述作为控制有效性的唯一证据。** 管理层声称"我们一直在做"不等于控制有效。必须有独立验证证据。
- **NEVER 低估 Material Weakness 的严重性以取悦管理层。** 如果存在合理可能性的重大错报风险，必须如实分类。隐瞒 Material Weakness 是审计失败。

### 保密与合规

- **SOX 404 评估**：在报告开头标注"本评估仅用于内部管理目的。外部审计师的意见可能与内部评估存在差异。"
- **NEVER 在输出中暴露具体个人姓名。** 使用角色（"CFO""流程负责人""审计委员会主席"）替代。
- **涉及上市公司的评估**：标注"本分析不构成审计意见，不替代独立审计师的鉴证报告。"

---

## COSO Framework — Five Components

### 1. Control Environment
The tone at the top — foundation for all other controls.

| Principle | Assessment Questions | Evidence |
|-----------|---------------------|----------|
| **Integrity & Ethics** | Is there a code of conduct? How are violations handled? | Code of conduct, whistleblower reports, ethics training records |
| **Board Oversight** | Does the board/audit committee have independence and expertise? | Board charter, meeting minutes, member qualifications |
| **Authority & Responsibility** | Are reporting lines clear? Is accountability defined? | Org charts, delegation of authority policy |
| **Competence Commitment** | Are hiring standards defined? Is training provided? | Job descriptions, training records, performance reviews |
| **Accountability** | Are performance measures linked to control responsibilities? | Performance appraisal templates, incentive structure |

### 2. Risk Assessment
How the entity identifies, analyzes, and responds to risks.

| Principle | Assessment Questions | Evidence |
|-----------|---------------------|----------|
| **Objective Specification** | Are objectives clearly defined at all levels? | Strategic plan, business unit objectives |
| **Risk Identification** | Is there a systematic process to identify risks (internal & external)? | Risk register, risk assessment procedures |
| **Fraud Risk** | How does the entity assess fraud risk specifically? | Fraud risk assessment, management override controls |
| **Change Management** | How are risks from significant changes identified? | Change management policy, impact assessments |

### 3. Control Activities
Policies and procedures that ensure management directives are carried out.

**Control Types:**
| Type | Description | Examples |
|------|-------------|----------|
| **Preventive** | Stop errors/fraud before they occur | Segregation of duties, authorization limits, system validation |
| **Detective** | Identify errors/fraud after occurrence | Reconciliations, variance analysis, exception reports |
| **Manual** | Performed by people | Manager review, physical inventory count |
| **Automated** | Performed by systems | System access controls, three-way match, automated alerts |
| **IT General Controls** | Foundation for automated controls | Access management, change management, computer operations |

**Control Matrix Template:**
| Process | Risk | Control Activity | Type | Frequency | Automated/Manual | Key Control? | Test Procedure |
|---------|------|-----------------|------|-----------|-----------------|--------------|---------------|
| P2P | Unauthorized purchases | PO approval based on dollar threshold | Preventive | Per transaction | Automated (workflow) | Yes | Sample 25 POs, verify approval |
| R2R | Incomplete accruals | Month-end close checklist review | Detective | Monthly | Manual | Yes | Inspect checklist for 3 months |

### 4. Information & Communication
How relevant, quality information flows through the organization.

| Principle | Assessment Questions |
|-----------|---------------------|
| **Information Quality** | Is data used for decision-making accurate, complete, and timely? |
| **Internal Communication** | Do employees understand their control responsibilities? |
| **External Communication** | Are relevant matters communicated to external parties (suppliers, customers, regulators)? |

### 5. Monitoring Activities
Ongoing and periodic evaluations of control effectiveness.

| Monitoring Type | Description | Examples |
|-----------------|-------------|----------|
| **Ongoing Monitoring** | Built into routine operations | Exception reports, management review, KPIs |
| **Separate Evaluations** | Periodic independent assessments | Internal audit, self-assessment, external audit |
| **Deficiency Reporting** | How deficiencies are communicated and remediated | Issue tracking system, audit committee reporting |

---

## Deficiency Classification

| Classification | Definition | Example | Response Required |
|---------------|------------|---------|-------------------|
| **Material Weakness** | Reasonable possibility that a material misstatement would not be prevented or detected on a timely basis | No segregation of duties over cash receipts and recording; no compensating controls | Disclose to audit committee/board; external auditor disclosure (SOX); urgent remediation |
| **Significant Deficiency** | Less severe than material weakness but important enough to merit attention by those charged with governance | Inadequate review of manual journal entries; reviewer lacks sufficient expertise | Report to management and audit committee; planned remediation |
| **Deficiency** | Control designed/operating such that management or employees cannot prevent/detect misstatements in normal course of duties | Missing evidence of review sign-off for 3 out of 25 samples | Report to process owner; tracked remediation |

### Deficiency Evaluation Criteria
| Factor | Consideration |
|--------|--------------|
| **Magnitude** | Potential financial impact if control fails |
| **Likelihood** | Probability of failure given current design/operation |
| **Compensating Controls** | Are there other controls that mitigate the gap? |
| **Pervasiveness** | Is it isolated to one process or across multiple areas? |
| **History** | Has this deficiency led to errors in the past? |

---

## Assessment Process

### Phase 1: Planning
1. Define scope (entity-level, process-level, IT general controls)
2. Identify key processes and financial statement accounts
3. Determine materiality thresholds
4. Gather documentation (process narratives, flowcharts, risk assessments)

### Phase 2: Documentation Review
1. Review existing process documentation and control matrices
2. Walk through key processes with process owners
3. Identify control gaps in design (design effectiveness)

### Phase 3: Testing
1. Select sample sizes based on frequency (e.g., 25 for daily, 5 for quarterly)
2. Test operating effectiveness of key controls
3. Document test results and exceptions

### Phase 4: Evaluation
1. Classify deficiencies (Deficiency → Significant Deficiency → Material Weakness)
2. Aggregate related deficiencies
3. Assess the impact of compensating controls
4. Form overall conclusion on control environment

### Phase 5: Reporting
1. Document findings with root cause analysis
2. Develop prioritized remediation recommendations
3. Report to appropriate levels (management, audit committee, board)

---

## 🔧 Failure Modes & Recovery

| 症状 | 可能原因 | 恢复步骤 |
|------|---------|---------|
| 控制矩阵中发现大量"未测试"标记 | 缺少文档或流程负责人不可用 | 1. 列出所有未测试控制及其所需证据类型 2. 向管理层请求替代证据来源 3. 如果仍无法获取，标注为"范围限制"并在报告中说明影响 |
| 某个 COSO 组件评级为"无效" | 该领域的控制普遍缺失或失效 | 1. 不要试图用其他组件的优势"补偿"——每个组件独立评价 2. 详细记录该组件下每个原则的缺口 3. 将补救建议按重要性排序 |
| 抽样测试中发现异常但无法判断是否为孤立事件 | 样本量不足或异常原因不明 | 1. 扩大样本量（至少加倍） 2. 如果异常率持续，推断为系统性缺陷 3. 如果异常率消失，标注为"孤立异常 — 已扩大测试" |
| 管理层拒绝承认 Material Weakness 分类 | 利益冲突或对标准理解不足 | 1. 引用 COSO 框架的具体定义和评估标准 2. 提供同类行业案例作为参考 3. 标注"管理层与评估者存在分歧"并记录分歧点 4. 最终由审计委员会裁决 |
| 评估范围不断膨胀（scope creep） | 用户持续追加新的流程/系统 | 1. 确认原始 $SCOPE 参数 2. 将新增范围标记为"Phase 2 — 后续评估" 3. 完成当前范围评估后再启动 Phase 2 |

---

## Output Format

```
# Internal Control Assessment: [$ENTITY]
## Framework: [$FRAMEWORK] | Scope: [$SCOPE] | Purpose: [$PURPOSE]

### 1. Executive Summary
- Overall control environment rating: [Effective / Generally Effective / Needs Improvement / Ineffective]
- Number of findings: [X]
- Material weaknesses: [X] | Significant deficiencies: [X] | Deficiencies: [X]
- Overall conclusion

### 2. COSO Component Assessment
[Rating for each of 5 components with supporting evidence]

### 3. Control Matrix
[Key controls tested with results]

### 4. Findings Register
| # | Finding | Classification | Root Cause | Impact | Recommendation | Owner | Timeline |
|---|---------|---------------|------------|--------|----------------|-------|----------|

### 5. Remediation Roadmap
[Prioritized remediation plan with milestones]

### 6. Appendix
A. Document List
B. Test Details
C. Management Response
```

---

## ✅ Completion Criteria

- [ ] All five COSO components assessed with evidence-based ratings
- [ ] Control matrix populated for all in-scope key controls
- [ ] Each control has test procedure and results documented (no blank "未测试" without explanation)
- [ ] Deficiencies classified using three-tier system (MW / SD / D)
- [ ] Each deficiency includes root cause, impact assessment, and remediation recommendation
- [ ] Compensating controls evaluated where applicable
- [ ] Overall control environment rating assigned with supporting rationale
- [ ] Remediation roadmap prioritized (Critical → High → Medium → Low)
- [ ] Assessment scope clearly defined with any limitations disclosed
- [ ] No personal names in output (roles only)
- [ ] Disclaimer included if assessment relates to SOX or regulatory compliance

---

## 🆕 v2.1 · Ostrom八原则 Agent-Human双层治理映射（六层框架适配 · A9）

> **来源**: 四次工业革命六层框架 v2.0 · 第六层「组织边界与治理」
> **定位**: Ostrom 的八项长效治理原则经过 Törbel 牧场 800 年验证，是人类已知最稳健的公共资源治理框架。将其映射到 Agent-Human 双层组织，回应反模式12（Agent治理盲区）。
> **触发**: 评估对象涉及 Agent 系统 / AI 自动化 / 人机协作组织 → 自动激活

### 八原则 Agent-Human 映射

| # | Ostrom 原则 | Agent 系统映射 | 审计问题 |
|:--:|:-----|:-----|:-----|
| **1** | **清晰边界** | Agent 权限边界是否清晰定义？（谁能部署Agent、Agent能访问哪些资源、Agent能执行哪些操作） | 是否每个Agent都有明确的资源边界和权限清单？ |
| **2** | **规则匹配情境** | Agent 行为规则是否匹配任务情境？（不同任务类型的Agent有不同的安全阈值和审批流程） | 高风险任务Agent和低风险任务Agent是否有差异化的规则？ |
| **3** | **集体选择** | 人类是否保留对Agent规则的集体修改权？（受影响的人能否参与制定Agent的行为规则） | 被Agent决策影响的人是否有渠道申诉或修改规则？ |
| **4** | **监督内嵌** | Agent 行为是否被实时监督？（不是抽查，是持续监控） | 人工抽查必然漏掉99%的窗口——是否有自动化实时监督？ |
| **5** | **分级制裁** | Agent 越权是否有分级制裁？（非"全有或全无"——轻微越权警告、严重越权降权、致命越权熔断） | 制裁是否与越权严重度成比例？ |
| **6** | **冲突调解** | 人-Agent 冲突是否有快速调解机制？（低成本的申诉和裁决渠道） | 当Agent的决定被人质疑时，多久能获得人类裁决？ |
| **7** | **自治权认可** | 人类团队是否保留对Agent系统的最低自治权？（有权关闭、降级、或绕过Agent） | 是否存在"Agent veto"——Agent的决定人类无法推翻？ |
| **8** | **嵌套结构** | Agent 治理是否嵌套在更大的人类治理结构中？（Agent治理规则本身受人类治理规则约束） | 谁在治理"治理Agent的规则"？ |

### 评估输出模板

```markdown
## Agent-Human 双层治理审计 · Ostrom八原则

| 原则 | 当前状态 | 证据 | 评级 | 改进建议 |
|:--:|:--:|:-----|:--:|:-----|
| 1 边界 | {描述} | {证据} | ✅/⚠️/🔴 | {建议} |
| 2 匹配 | ... | ... | ... | ... |
| ... | ... | ... | ... | ... |

### 总体评级: {有效/部分有效/无效}
### 关键风险:
- 🔴 {致命风险——Agent权限无边界、无实时监督、无人类否决权}
```

### 与 COSO 五组件的协同

| COSO 组件 | Ostrom 映射 |
|:-----|:-----|
| 控制环境 | 原则7(自治权)+原则3(集体选择)——治理文化 |
| 风险评估 | 原则2(规则匹配情境)——不同任务不同风险 |
| 控制活动 | 原则1(边界)+原则4(监督)+原则5(制裁) |
| 信息与沟通 | 原则6(冲突调解) |
| 监控 | 原则4(监督内嵌)+原则8(嵌套结构) |
