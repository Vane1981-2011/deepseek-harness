---
name: dual-agent-orchestration
description: 双 Agent 协同编排 + 通用基础层 v1.0 — 审计工程师 Agent 与财务分析师 Agent 的工程编排层。 覆盖：LangGraph 状态机编排（独立任务/协同任务双工作流 + 状态转移表）、 协同中间件（事件总线/Agent 服务注册/结果聚合/统一任务接口契约）、 本地模型推理（Ollama + MLX 多模型路由：主模型/复杂推理/工具调用/长文档）、 财务数据解析（财务软件导出 Excel/CSV 科目余额表/明细账/凭证 → 标准 schema）、 数据口径对齐约定（双 Agent 输入同源、输出标准化）。 触发词：双Agent编排、多Agent协同、LangGraph、状态机、事件总线、服务注册、 本地模型推理、Ollama、MLX、多模型路由、财务数据解析、科目余额表解析、统一任务接口。
---


# 双 Agent 协同编排 + 通用基础层 v1.0

> **定位**: 让审计 Agent 与财务分析 Agent **既独立可运行、又能协同联动**的工程编排层。方法论上承 `audit-engineer-agent` + `financial-analysis-pipeline`，下接本地算力（Ollama/MLX）与财务数据解析。
> **⚠️ 边界**: 本技能是"**业务 Agent 的工程编排**"（状态机/事件总线/模型路由），与 `framework-orchestrator` 的"**分析框架编排**"（方法论调度）不同（见边界声明）。

---

## When to Use

- 「把审计 Agent 和分析 Agent 编排成协同任务」
- 「设计双 Agent 独立/协同的工作流状态机」
- 「配置本地模型（Ollama/MLX）的多模型路由」
- 「解析财务软件导出的科目余额表/明细账/凭证 Excel」
- 「定义双 Agent 的统一任务接口和结果格式」
- 「事件总线 / Agent 服务注册 / 结果聚合」相关设计
- 编排审计／分析／双 Agent、本地模型路由、财务数据解析等任务

## 🚫 When NOT to Use

| 场景 | 原因 | 替代方案 |
|:-----|:-----|:-----|
| 分析框架的调度（first-principles + cognitive-decision + unified-strategy） | 那是**方法论框架**编排，非业务 Agent 工程编排 | → `framework-orchestrator` |
| 审计主干程序本身（函证/抽凭/底稿） | 编排层不重复业务逻辑 | → `audit-engineer-agent` |
| 经营分析管道本身（报表/对标/量化） | 同上 | → `financial-analysis-pipeline` |
| 上市公司行情/财报数据拉取（akshare/yfinance） | 那是公开市场数据源，非客户导出的底稿数据 | → `financial-data-access` |
| MCP 服务器状态扫描与 CLI 就绪检查 | 那是动作空间初始化，非业务编排 | → `mcp-cli-auto-init` |

## Explicit Arguments

| Argument | Description | Example |
|----------|-------------|---------|
| `$WORKFLOW` | 编排的工作流类型 | "independent-audit / independent-analyst / dual" |
| `$TASKS` | 任务清单（含 project_id/task_id） | "协同项目 P-001: 审计任务 + 分析任务" |
| `$MODELS` | 本地模型路由配置 | "主模型 Qwen 14B / 复杂推理 DeepSeek-R1" |
| `$DATA_PATH` | 财务导出数据路径 | "/path/科目余额表.xlsx" |

---

## ⛔ HARD-GATE（安全护栏 · 不可违反）

| Gate ID | 规则 | 触发条件 | 动作 |
|:--|:-----|:-----|:-----|
| **ORC-GATE-001** | 数据不出本地 | 任何数据处理/模型推理/存储 | 🚫 禁止将客户财务数据上传公网，禁止调用外部云端 API（除非客户显式授权） |
| **ORC-GATE-002** | 协同任务必须关联 project_id | 发起协同任务 | 🚫 双 Agent 结果未关联同一 project_id → 无法交叉验证，阻断 |
| **ORC-GATE-003** | 独立/协同状态不可混用 | 工作流状态机 | 🚫 协同模式下单侧 Agent 未完成就进入交叉验证 → 阻断，等待双侧完成 |
| **ORC-GATE-004** | 模型路由必须降级路径 | 本地模型加载 | 🚫 主模型加载失败 → 必须有降级模型，禁止静默失败 |
| **ORC-GATE-005** | 财务数据解析禁止猜测 | 解析 Excel/CSV | 🚫 无法识别的科目/列 → 标注 `[未识别]`，禁止猜测填充 |

---

## 🛡️ 边界声明（§4.5 BF1-BF4 合规 · v1.0）

### 本技能拥有的适配（所有权）

| 适配 | 内容 | 触发条件 | 🚫 不触发条件（诱饵测试 · BF3） |
|:--:|:-----|:-----|:-----|
| **A1** | 业务 Agent 的工程编排（状态机/事件总线/服务注册/模型路由/数据解析） | 任务涉及双 Agent 工程协同 | ❌ 方法论框架的调度（→`framework-orchestrator`） |

### 🚫 本技能明确不拥有的适配（防交叉污染 · BF4）

| 适配 | 所属技能 | 本技能若误触发 → |
|:--:|:-----|:-----|
| 分析框架调度 + τ-MAD 8-phase | `framework-orchestrator` | 🚫 框架编排调度"思考方式"，本技能调度"业务 Agent 执行"，层不同 |
| 上市公司数据拉取（akshare/yfinance） | `financial-data-access` | 🚫 公开市场数据源 ≠ 客户导出的底稿数据，数据对象不同 |
| 审计业务程序 | `audit-engineer-agent` | 🚫 编排层不重复业务逻辑 |
| 分析业务管道 | `financial-analysis-pipeline` | 🚫 同上 |

### 三层边界源（BF2）

**(a) 已知失败场景**：把协同模式当"同时跑两个任务"而忽略**状态同步**——单侧完成就触发交叉验证，导致验证缺一侧输入。缓解：状态机强制双侧 `completed` 后才允许进入交叉验证（ORC-GATE-003）。

**(b) 容易混淆的邻近方案**：`framework-orchestrator` 的"Agent 并行调度" ↔ 本技能的"双 Agent 编排"——前者并行调度**分析专家框架**共享上下文，后者编排**业务 Agent** 独立上下文 + 事件总线解耦。同名"编排"，工程实现不同。

**(c) 来源/作者已知盲点**：本地模型多模型路由的推理性能依赖 Mac 统一内存，模型并发加载可能内存不足。缓解：模型动态卸载 + 数据分片 + 降级路径（见 §5 模型路由）。

### 🧪 诱饵测试用例（BF3 · should_not_trigger × 2）

| # | 诱饵场景（不该触发但容易误触发） | 类型 | 正确路由 |
|:--:|:-----|:--:|:-----|
| 1 | 用户说"用框架协同把 first-principles 和 unified-strategy 框架调度起来" | 同域兄弟混淆 | → `framework-orchestrator`——分析框架编排，非业务 Agent 工程编排 |
| 2 | 用户说"帮我拉一下茅台的最新财报数据" | 跨域混淆 | → `financial-data-access`——公开市场数据源，非客户底稿数据解析 |

---

## 一、工作流编排（LangGraph 状态机）

### 1.1 双工作流状态转移表

```
独立任务工作流:
  INIT → PLANNING → EXECUTING → VALIDATING → REPORTING → DONE
    └──────── 任一步 FAILED → RETRY(≤3) → FAILED

协同任务工作流:
  INIT → DUAL_DISPATCH → (AUDIT_RUNNING ∥ ANALYST_RUNNING)
       → BOTH_DONE → CROSS_VALIDATING → AGGREGATING → DONE
       └─ 单侧 FAILED → 重试/降级为独立任务
```

| 状态 | 说明 | 转移条件 |
|:-----|:-----|:-----|
| `INIT` | 任务创建 | 校验输入 → `PLANNING`/`DUAL_DISPATCH` |
| `PLANNING` | 审计规划/分析指标计算 | 完成 → `EXECUTING` |
| `EXECUTING` | 审计执行/动因分析 | 完成 → `VALIDATING` |
| `VALIDATING` | 审计验证/方案生成 | 完成 → `REPORTING` |
| `REPORTING` | 报告生成 | 完成 → `DONE` |
| `DUAL_DISPATCH` | 双任务分发 | 双侧启动 → `AUDIT_RUNNING ∥ ANALYST_RUNNING` |
| `BOTH_DONE` | 双侧完成 | 双方均 `DONE` → `CROSS_VALIDATING`（ORC-GATE-003） |
| `CROSS_VALIDATING` | 交叉验证 | → `audit-analyst-cross-validation` |
| `AGGREGATING` | 方案聚合 | 完成 → `DONE` |

### 1.2 LangGraph 状态机模式

```python
# 协同工作流状态（概念示例，非运行代码）
class DualAgentState(TypedDict):
    project_id: str          # 协同项目ID
    task_id: str             # 任务ID
    audit_status: str        # 审计侧状态
    analyst_status: str      # 分析侧状态
    audit_result: dict       # 审计标准结果
    analyst_result: dict     # 分析标准结果
    cross_validation: dict   # 交叉验证结果
    final_solution: dict     # 聚合方案

# 节点: dispatch → [audit_node ∥ analyst_node] → both_done → cross_validate → aggregate
# 边: audit_node → both_done ← analyst_node（双侧汇聚）
# 条件边: both_done 检查 audit_status==DONE and analyst_status==DONE
```

---

## 二、协同中间件

### 2.1 事件消息总线

| 事件 | 发布方 | 订阅方 | 触发时机 |
|:-----|:-----|:-----|:-----|
| `task.created` | 调度器 | 审计 Agent / 分析 Agent | 任务创建 |
| `task.completed` | 各 Agent | 事件总线 → 交叉验证中枢 | 任务完成 |
| `task.failed` | 各 Agent | 调度器 | 任务失败 |
| `validation.requested` | 事件总线 | 交叉验证中枢 | 双侧完成 |
| `validation.completed` | 交叉验证中枢 | 方案聚合器 | 验证完成 |

### 2.2 Agent 服务注册与发现

```
Agent 服务注册中心
  ├── audit-engineer-agent    → 注册: [能力, 接口, 状态]
  ├── analyst-agent (pipeline) → 注册: [能力, 接口, 状态]
  └── cross-validation-center → 注册: [能力, 接口, 状态]

服务发现: 调度器按任务类型路由到已注册 Agent
```

### 2.3 统一任务接口契约（TaskRequest/TaskResponse）

```json
// 标准任务请求体
{
  "task_id": "T-001",
  "project_id": "P-001",
  "agent_type": "audit | analyst",
  "task_type": "independent | dual",
  "input_data": { "data_path": "...", "config": {} },
  "callback_url": null
}

// 标准响应体
{
  "task_id": "T-001",
  "status": "pending | running | success | failed",
  "message": "...",
  "result_path": null
}
```

---

## 三、本地模型推理（Ollama + MLX 多模型路由）

### 3.1 多模型路由表

| 模型角色 | 推荐模型 | 用途 | 参数规模 |
|:-----|:-----|:-----|:--:|
| 主模型 | Qwen 3.5-14B | 审计/分析推理 | 14B |
| 复杂推理 | DeepSeek-R1-Distill-14B | 分录校验 / 动因拆解 | 14B |
| 工具调用 | Qwen 3.5-9B | 数据解析 / 格式转换 | 9B |
| 长文档 | Mistral Nemo 12B | 内控 / 合同解析 | 12B |

### 3.2 路由规则 + 降级路径（ORC-GATE-004）

```
任务类型 → 模型角色
  ├── 审计规划/指标计算 → 主模型
  ├── 分录校验/动因拆解 → 复杂推理模型
  ├── 数据解析/格式转换 → 工具调用模型
  └── 内控/合同长文档 → 长文档模型

降级路径:
  主模型加载失败 → 降级到 9B 工具调用模型 + 标注 [降级·精度下降]
  复杂推理失败 → 降级到主模型 + 标注 [降级·无深度推理]
  全部本地模型失败 → 标注 [模型不可用] + 提示用户，禁止静默猜测
```

### 3.3 统一内存管理（M5 优化）

| 优化项 | 配置 |
|:-----|:-----|
| 模型动态卸载 | 非推理阶段释放闲置模型内存 |
| 数据分片加载 | 大 Excel 分块解析 |
| 量化 | 4bit 量化，平衡精度与速度 |
| 降级边界 | 双 14B 模型并发 + 预留 4GB 系统缓存 |

---

## 四、财务数据解析（财务软件导出 → 标准 schema）

### 4.1 解析对象

| 数据对象 | 常见格式 | 关键字段 |
|:-----|:-----|:-----|
| 科目余额表 | Excel/CSV | 科目编码、科目名称、期初余额、本期借方、本期贷方、期末余额 |
| 明细账 | Excel/CSV | 日期、凭证号、摘要、科目、借方、贷方、余额 |
| 凭证 | Excel/CSV | 凭证号、日期、摘要、分录行（科目+借贷+金额） |

### 4.2 标准 schema（解析目标）

```yaml
# 科目余额表标准 schema
trial_balance:
  entity: "公司名"
  period: "2025年度"
  currency: "CNY"
  accounts:
    - code: "1001"            # 科目编码
      name: "库存现金"        # 科目名称
      opening_debit: 0        # 期初借方
      opening_credit: 0       # 期初贷方
      period_debit: 0         # 本期借方
      period_credit: 0        # 本期贷方
      closing_debit: 0        # 期末借方
      closing_credit: 0       # 期末贷方
```

### 4.3 解析铁律（ORC-GATE-005）

- 🚫 无法识别的科目/列 → 标注 `[未识别]`，禁止猜测填充
- 🚫 借贷方向混乱 → 先做方向校验（资产借增/负债贷增），再解析
- 🚫 合并单元格/多表头 → 先展平，再解析
- ✅ 解析后执行勾稽校验：期初 + 本期发生 = 期末

---

## Output Format

```markdown
# 双 Agent 协同编排配置：{$PROJECT}

## 1. 工作流
- 类型: [独立审计 / 独立分析 / 协同]
- 状态机: [状态转移图]
- 协同关联: project_id=[P-001]

## 2. 协同中间件
- 事件总线: [事件清单]
- 服务注册: [已注册 Agent 清单]
- 任务接口: [TaskRequest/TaskResponse 契约]

## 3. 本地模型路由
- 主模型: [Qwen 14B] / 复杂推理: [DeepSeek-R1] / 工具: [Qwen 9B] / 长文档: [Mistral Nemo]
- 降级路径: [配置]

## 4. 财务数据解析
- 数据对象: [科目余额表/明细账/凭证]
- 标准 schema: [已标准化]
- 勾稽校验: [通过/差异]

## 5. 数据口径对齐约定
- 输入同源: [双 Agent 同一份未审数据]
- 输出标准化: [统一 JSON schema，供交叉验证中枢消费]
```

---

## ✅ Completion Criteria

- [ ] 工作流类型明确（独立/协同），状态转移表完整
- [ ] 协同任务关联 project_id + task_id（ORC-GATE-002）
- [ ] 双侧完成才进入交叉验证（ORC-GATE-003）
- [ ] 事件总线 + 服务注册 + 统一接口契约定义完整
- [ ] 多模型路由含降级路径（ORC-GATE-004）
- [ ] 财务数据解析含勾稽校验 + 未识别标注（ORC-GATE-005）
- [ ] 数据不出本地（ORC-GATE-001），无外部 API 依赖
- [ ] 双 Agent 输出标准化，供交叉验证中枢消费

---

## Cross-Skill Integration

| 场景 | 联动技能 | 触发条件 |
|:-----|:-----|:-----|
| 审计任务编排 | `audit-engineer-agent` | 独立/协同审计任务 |
| 分析任务编排 | `financial-analysis-pipeline` | 独立/协同分析任务 |
| 协同交叉验证 | `audit-analyst-cross-validation` | 双侧完成 → 触发交叉验证 |
| 公开市场数据 | `financial-data-access` | 需要上市公司对标数据时 |
| 环境/工具就绪 | `mcp-cli-auto-init` | 本地模型/CLI 工具就绪检查 |
| 模型缺失自学习 | `self-learning-engine` | 本地模型不可用 → 搜索替代 |

---
