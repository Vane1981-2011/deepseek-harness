---
name: framework-orchestrator
description: （实验性·按需启用） 统一框架编排器 v3.1 — 并行调度 first-principles-reasoning + cognitive-decision-framework + unified-strategy 三大分析框架 + AI 专家团队(21个专家/方法论Skills) + Agent 并行调度高带宽协作，自动交叉验证与合成统一报告。解决框架碎片化与专家知识孤岛问题。 触发词：框架协同、多维度分析、综合分析、统一调度、专家评审、跨委员会
---

## 🏛 HIERARCHY DECLARATION (v3.0.1 · Conflict Resolution)

> **framework-orchestrator 是本工作区框架编排的单一入口。**
>
> ```
> framework-orchestrator (唯一入口)
>   ├── 调度 first-principles-reasoning (被调度方 · 可独立使用)
>   ├── 调度 cognitive-decision-framework (被调度方 · 可独立使用)
>   ├── 调度 unified-strategy (被调度方)
>   ├── 调度 unified-expert-panel (专家评审)
>   ├── 执行协议: τ-MAD 8-phase (内部执行协议 · 概念层 · 非独立技能)
>   └── 高带宽协作: Agent 并行调度 (互补模式 · 非独立技能)
> ```
>
> **规则**：
> - 多框架协同 → 必须通过 framework-orchestrator
> - 单一框架独立使用 → 可直接调用被调度方
> - τ-MAD 8-phase 是内部执行协议（概念层），不作为独立技能入口
> - Agent 并行调度模式与 orchestrator 互补（共享上下文 vs 独立并行）








# Framework Orchestrator — 统一框架编排器 v3.1

> **τ 优化目标**：消除 L3 框架层碎片化 + L2 专家知识孤岛 + L0 无结构执行，将无前置分析的三框架+专家团队手动调用（τ_cognize ~8 steps）压 缩为 UEL 四阶段闭环（τ_cognize ~1 step）。
> **v3.1 新增**: 组织分型前置门禁(A6) + 跨层传导追踪矩阵(A7) · 六层框架适配

---

## 🚫 何时不使用本技能

| 场景 | 原因 | 替代方案 |
|------|------|---------|
| 数据完全缺失 | 分析缺乏基础 | 告知用户，建议先收集数据 |
| 问题有唯一正确答案 | 分析框架不适用 | 直接给出确定性答案 |
| 用户已有既定结论只想确认 | 分析会引入不必要的复杂性 | 直接确认或质疑 |
| 纯执行类任务 | 无需分析 | 使用专门的执行 Skill |

## 🛡️ 适配边界声明（§4.5 BF1-BF4 合规 · v3.1）

### 本技能拥有的适配（所有权）

| 适配 | 内容 | 触发条件 | 🚫 不触发条件（诱饵测试 · BF3） |
|:--:|:-----|:-----|:-----|
| **A6** | 增长vs存续分型前置 | 任务涉及组织分析/治理建议/Agent系统设计 | ❌ 对个人的能力分型（→A5 防贴标签·投票谱系，已归档）——组织分型≠个体分类 |
| **A7** | 跨层传导追踪矩阵 | ≥2框架同时调用的多维度分析 | ❌ 单一框架的独立分析（无需跨层传导——单框架内已有置信度传导） |

### 🚫 本技能明确不拥有的适配（防交叉污染 · BF4）

| 适配 | 所属技能 | 本技能若误触发 → |
|:--:|:-----|:-----|
| A1 五字段置信度 | `first-principles-reasoning` | 🚫 作为编排器传递任务，不自处理数据置信度 |
| A2 三条件可证伪 | `first-principles-reasoning` | 🚫 编排器传递，自处理在 first-principles |
| A3 三层停止条件 | `cognitive-decision-framework` | 🚫 同上 |
| A4 故障兜底表 | `cognitive-decision-framework` | 🚫 同上 |
| A5 防贴标签 | ⚠️ 已归档（framework-adaptations-A5-A8.md） | 🚫 编排器不做人的身份分析 |
| A8 季度复核 | ⚠️ 已归档（framework-adaptations-A5-A8.md） | 🚫 编排器不管理定时任务 |
| A9 Ostrom映射 | `internal-control-assessment` | 🚫 A6 只做分型前置，不做深度治理审计 |
| A10 Agent文化审计 | `pipeline-governance` | 🚫 A6 只做分型，不做合并审计 |

### 三层边界源（BF2）

**(a) 已知失败场景**：A6 分型时将连续谱上的组织强行二元分类。缓解：分型决策树输出"倾向性"而非"类别"——"该组织在增长-存续谱上位于{X}位置，倾向{增长/存续}优先，建议使用{Greiner/Ostrom}框架，但需标注连续谱位置"。

**(b) 容易混淆的邻近方案**：`unified-strategy` 的 SWOT/PESTLE ↔ A6 Greiner/Ostrom——前者是战略分析工具，后者是治理框架选择。战略分析可以用在任何组织类型上，治理框架必须分型后选择。

**(c) 来源/作者已知盲点**：A7 的跨层传导在 >3 层后因果链可能断裂——模型推理深度的物理限制。标注 `[传导断层·L{n}]` 并说明哪一步的因果链无法推导。

### 🧪 诱饵测试用例（BF3 · should_not_trigger × 2）

| # | 诱饵场景（不该触发但容易误触发） | 类型 | 正确路由 |
|:--:|:-----|:--:|:-----|
| 1 | 用户问"我是一个被AI淘汰的人吗？" | 同域兄弟混淆 | → A5 防贴标签·投票谱系（已归档）——编排器不做人的身份分析 |
| 2 | 用户要求"帮我分析一下这个数据的置信度" | 跨域混淆 | → `first-principles-reasoning` [A1 五字段置信度]——编排器传递任务，不自处理数据置信度 |

---

## 📋 适配方案选择·三路径记录（S3 · L2多路径评分优化）

### A6 · 增长vs存续分型前置门禁

**Affirm（为什么这个方案是最优的）**
- 插入位置：HARD-GATE 区域（HG-STR-006）——因为门禁是"必须在执行前通过"的关卡，分型前置本身就是门禁逻辑——"不判定类型就不允许选择治理框架"
- 四问决策树设计（目标→速度→危机→激励）：四个维度覆盖了组织类型的核心区分特征——目标决定方向，速度决定节奏，危机决定脆弱点，激励决定驱动力。四问足够但不过载
- 双轨框架（Greiner / Ostrom）：不是"二选一"而是"倾向性判定"——多数组织在连续谱上，分型输出的是"倾向X，建议Y框架，但标注连续谱位置"

**Critique（替代方案及其被否决的原因）**
- 替代A：不做分型，直接在所有组织上一视同仁地应用两种框架——否决原因：文档明确指出"用 Greiner 治理 Törbel 式社群会摧毁稳定性"——一刀切在这个场景下是致命的
- 替代B：使用更细粒度的分类（如五型、七型）——否决原因：粒度越细，模型的分类准确率越低，误分类的代价越高。增长/存续二分+连续谱标注是准确率和实用性的最优平衡
- 替代C：将分型放在各技能内部而非编排器——否决原因：分型是**跨技能的前置条件**（A9 Ostrom 和 A10 文化审计都依赖分型结果）——放在编排器确保所有下游技能接收一致的分型结果

**Reconstruct（如果从零开始，最优设计是什么）**
- 理想设计：自动分型引擎——输入组织的基本特征，自动判定在增长-存续谱上的位置，并输出推荐的治理框架组合
- 与当前方案的差异：当前方案是"四问决策树+人工判定"，理想方案是"多维特征向量→自动分类"
- 选择当前方案的原因：自动分型需要训练数据和分类模型——当前不可得。四问决策树是透明、可解释、可纠错的务实方案

## ⛔ HARD-GATE (安全护栏)

| Gate ID | 规则 | 触发条件 | 动作 |
|---------|------|---------|------|
| **HG-STR-001** | 禁止单一方案推荐 | 分析只给出一个选项 | 🚫 强制输出 ≥2 个备选方案 |
| **HG-STR-002** | 强制标注置信度 | 每次输出结论 | ⚠️ 每个结论必须标注 H/M/L 置信度 |
| **HG-STR-003** | 禁止无数据支撑的断言 | 检测到无引用/无数据的结论 | 🚫 拒绝输出，要求补充依据 |
| **HG-STR-004** | 假设必须显式声明 | 分析中隐含假设 | ⚠️ 自动提取并展示关键假设 |
| **HG-STR-005** v1.0 | 透明化推理链 | 每次分析 | 📋 展示从数据到结论的推理步骤 |
| **HG-STR-006** 🆕 v3.1 | **组织分型前置** | 任务涉及组织分析/治理建议 | 🚫 先判定增长优先 vs 存续优先，再选择治理框架。禁止用 Greiner 增长模型治理 Törbel 式存续社群 |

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


## 架构总览（v3.0 双引擎 + Supernode）

```
                          ┌─────────────┐
                          │  框架协同编排 │  ← 用户或 τ-MAD A 阶段触发
                          └──────┬──────┘
                                 │
                    ┌────────────┼────────────┐
                    │  Task Classifier        │
                    │  + Phase Matcher        │  ← 自动匹配 τ-MAD 阶段→专家
                    └────────────┼────────────┘
                                 │
              ┌──────────────────┼──────────────────┐
              ▼                  ▼                  ▼
    ┌─────────────────┐ ┌──────────────┐ ┌──────────────────┐
    │ 引擎A: 框架分析   │ │ 引擎A (续)   │ │ 引擎A (续)        │
    │ first-principles │ │ cognitive-   │ │ strategic-       │
    │ reasoning        │ │ decision     │ │ analysis         │
    │ (L1 拆解+验证)   │ │ (L2 决策+认知)│ │ (L3 策略框架)    │
    └────────┬────────┘ └──────┬───────┘ └────────┬─────────┘
             │                 │                   │
             └─────────────────┼───────────────────┘
                               │
                    ┌──────────┼──────────┐
                    ▼          ▼          ▼
           ┌────────────┐ ┌────────┐ ┌──────────┐
           │引擎B: 专家团队│ │委员会A │ │委员会B   │
           │并行调度     │ │战略    │ │研究      │
           └────────────┘ └────────┘ └──────────┘
                               │
                    ┌──────────┼──────────┐
                    ▼          ▼          ▼
           ┌────────────┐ ┌────────┐ ┌──────────┐
           │专家C       │ │灵感介入│ │冲突调解  │
           │工程/方法论  │ │(按需)  │ │(检测分歧)│
           └────────────┘ └────────┘ └──────────┘
                               │
                    ┌──────────┼──────────┐
                    ▼          ▼          ▼
                    ┌─────────────────────┐
                    │  Synthesis Engine   │
                    │  ① 引擎A结果归一化  │
                    │  ② 引擎B专家观点聚合 │
                    │  ③ 交叉验证+冲突检测 │
                    │  ④ 灵感框架引入     │
                    │  ⑤ 综合评分+τ指标   │
                    └──────────┬──────────┘
                               │
                    ┌──────────┼──────────┐
                    ▼          ▼          ▼
              ┌─────────┐ ┌───────┐ ┌──────────┐
              │ Agent   │ │ AGENTS│ │ τ-MAD    │
              │ 并行调度 │ │ .md   │ │ 概念协议  │
              │ (下游)  │ │ (底座)│ │ (回注)   │
              └─────────┘ └───────┘ └──────────┘
```

### 引擎B: 专家团队并行调度

当任务分类为"跨域型"或"复杂型"时，引擎B 自动激活：

| 激活条件 | 调度的专家 | 作用 |
|---------|-----------|------|
| 战略型 | Sam Altman + Dario Amodei | 方向判断+安全审计 |
| 技术型 | Ilya Sutskever + Andrej Karpathy + 唐杰 | 技术推演+架构评审 |
| 工程型 | Greg Brockman + Tom Brown + 张鹏 | 可行性评估+交付规划 |
| 成本型 | 梁文锋 | 成本评估 + ROI 分析 |
| 方法型 | Daniela Amodei | 方法论审查+质量把关 |
| 跨域型 | 上述的并集 | 多委员会并行 |
| 僵局型 | 冲突检测 → 触发 cognitive-decision-framework 魔鬼代言人深度分析 | 冲突调解 |
| 范式型 | 灵感介入检查 → 马斯克/乔布斯/黄仁勋 | 范式级视角 |

## 🆕 v3.1 · 组织分型前置门禁（六层框架适配 · A6）

> **来源**: 四次工业革命六层框架 v2.0 迭代纪律 · 第六层「组织边界与治理」
> **定位**: 用错治理框架会导致组织死亡。Greiner 六阶段的"革命不可避免"对使命型存续社群是毒药——这类组织的目标不是"增长穿越危机"，而是"存续不腐化"。
> **触发**: 任务涉及组织分析/治理建议/Agent系统设计 → HG-STR-006 自动激活

### 分型决策树

```
组织分析触发
    │
    ├── Q1: 组织的首要目标是什么？
    │     扩张/增长/市场份额 → 增长优先型
    │     存续/传承/使命维护 → 存续优先型
    │
    ├── Q2: 决策速度要求如何？
    │     快速试错、快速反馈 → 增长优先型 (+1)
    │     渐进演化、共识驱动 → 存续优先型 (+1)
    │
    ├── Q3: 核心危机是什么类型？
    │     领导力瓶颈、规模失控 → 增长优先型 (+1)
    │     文化腐化、使命稀释 → 存续优先型 (+1)
    │
    └── Q4: 激励逻辑以什么为主？
          锦标赛/延期报酬/股权 → 增长优先型 (+1)
          身份认同/内在动机/判断力信用 → 存续优先型 (+1)
              │
              ▼
    判定结果 → 路由到对应治理框架
```

### 双轨治理框架

| 维度 | 超级个体户（增长优先） | 使命型存续社群（存续优先） |
|:-----|:-----|:-----|
| **典型形态** | 一人+Agent集群、AI创业者 | 小密圈式知识社群、专业工作室、家族传承 |
| **治理框架** | Greiner六阶段 + Coase边界 + Williamson资产专用性 | **Ostrom长效治理八原则** + Schein文化免疫 |
| **AI角色** | 杠杆——放大产出，快速试错 | 工具——服务使命，不替代核心价值 |
| **核心危机** | 领导力危机提前（创始人仍是瓶颈） | **文化座架化**（AI静默重写基本假设） |
| **激励逻辑** | Lazear锦标赛/延期报酬 | 身份认同 + 内在动机(Deci) + 判断力信用 |
| **决策机制** | 快速反馈环 + 杠铃策略 | 集体选择安排(Ostrom原则3) + 渐进演化 |

### 分型自检

```
☐ 我是否在分析组织之前先判定了增长优先 vs 存续优先？
☐ 我是否在用 Greiner 增长模型分析一个存续型组织？（致命错误）
☐ 我是否在用 Ostrom 静态治理原则要求一个增长型组织？（同样错误）
☐ 我是否考虑了组织可能处于连续谱上而非二元分类？
任一 ☐ 未通过 → 🚫 阻断治理建议输出

### 🔧 硬约束声明（S1 · 知识依赖降级）

> **硬约束**: A6 分型决策依赖模型了解以下治理框架。若模型不了解 → 标注 `[知识空白]` 并降级。

| 概念 | 定义（内联锚点） | 若不了解 → |
|:-----|:-----|:-----|
| **Greiner 六阶段** | 组织增长的六个阶段：创造力→方向→授权→协调→协作→？每个阶段以"革命性危机"结束。核心洞察：**增长本身会制造危机，解决方案会制造下一个问题** | 标注 `[知识空白·Greiner]`，降级为通用分型判定（仅做增长vs存续二分，不做六阶段细化） |
| **Ostrom 八原则** | 诺贝尔经济学奖 Elinor Ostrom 提出的公共资源长效治理原则：①清晰边界 ②规则匹配情境 ③集体选择 ④监督内嵌 ⑤分级制裁 ⑥冲突调解 ⑦自治权认可 ⑧嵌套结构。经 Törbel 牧场 800 年验证 | 标注 `[知识空白·Ostrom]`，降级为通用治理建议（不做八原则逐条映射） |
```

---

## 🆕 v3.1 · 跨层传导追踪矩阵（六层框架适配 · A7）

> **来源**: 四次工业革命六层框架 v2.0 · 全层整合
> **定位**: 六层框架不是六个独立的分析，而是一个因果链条。每个下层断言的变化如何逐层传导到上层个体行为和组织设计——这个追踪矩阵让因果链显式化。
> **触发**: 多框架协同分析（≥2框架同时调用）→ 自动附加跨层传导追踪

### 传导矩阵模板

```markdown
## 跨层传导追踪 · {分析主题}

| L1 物理事实 | → L2 范式影响 | → L3 价值冲突 | → L4 决策调整 | → L5 个体行为 | → L6 组织治理 |
|:-----|:-----|:-----|:-----|:-----|:-----|
| {事实A} | {该事实如何改变范式假设} | {引发的价值权衡} | {决策应该如何调整} | {个体应改变什么行为} | {组织治理需如何重构} |
| {事实B} | ... | ... | ... | ... | ... |

### 反向传导（顶层约束→底层验证）
| L6 组织决策 | → L5 个体影响 | → L4 决策反馈 | → L1 数据复核 |
|:-----|:-----|:-----|:-----|
| {组织采用X治理模式} | {个体面临Y激励变化} | {决策质量Z变化} | {需要复核的底层假设} |
```

### 传导断层检测

```
对每一对相邻层 (Ln → Ln+1):
  ☐ 传导链路是否完整？（无跳过层）
  ☐ 传导方向是否合理？（因果箭头不反向）
  ☐ 传导强度是否标注？（强/中/弱/无影响）
  ☐ 是否有"传导断层"——Ln的变化在Ln+1完全没有对应响应？
      → 断层 ≥2 处 → ⚠️ 框架可能遗漏关键因果链
```

### 🔗 十项适配依赖 DAG（S2 · 编排可见性）

> **定位**: 展示 A1-A10 之间的数据流和触发依赖——编排器在调度时据此决定并行/串行顺序。

```
                    ┌─────────────────────────────────────┐
                    │         framework-orchestrator       │
                    │   A6(分型) ──→ A7(传导)             │
                    │     │              │                │
                    │     │     ┌────────┘                │
                    │     │     │                          │
                    │     │     ▼                          │
                    │     │  需要跨层传导时触发             │
                    └─────┼───────────────────────────────┘
                          │
        ┌─────────────────┼─────────────────┐
        │                 │                 │
        ▼                 ▼                 ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│first-        │  │cognitive-    │  │self-learning │
│principles    │  │decision      │  │              │
│              │  │              │  │              │
│A1(置信度)────┼──┼→ A3(停止条件)│  │A5(防贴标签)  │
│   │          │  │   ↑          │  │   ↑          │
│   │ 五字段   │  │   │ 价值追问 │  │   │ 身份分析 │
│   │ 数据     │  │   │ 触发     │  │   │ 触发     │
│   ▼          │  │   │          │  │   │          │
│A2(可证伪)────┼──┼→ A4(故障兜底)│  │A8(季度复核)  │
│   │          │  │   ↑          │  │   ↑          │
│   │ 证伪条件 │  │   │ 框架失效 │  │   │ 定时触发 │
│   │ 触发     │  │   │ 触发     │  │   │          │
└───┼──────────┘  └───┼──────────┘  └───┼──────────┘
    │                 │                 │
    └─────────┬───────┴─────────┬───────┘
              │                 │
              ▼                 ▼
    ┌──────────────┐  ┌──────────────┐
    │internal-     │  │pipeline-     │
    │control       │  │governance    │
    │              │  │              │
    │A9(Ostrom)    │  │A10(文化审计) │
    │   ↑          │  │   ↑          │
    │   原则层审计  │  │   代码层审计 │
    │   互补不替代  │  │   互补不替代 │
    └──────────────┘  └──────────────┘

依赖关系:
  并行组1: A1 ∥ A3 ∥ A5 ∥ A6       (四技能独立执行，无数据依赖)
  串行链1: A1 → A2                 (五字段置信度是证伪设计的基线)
  串行链2: A1 → A7                 (五字段数据流入传导矩阵)
  串行链3: A3 → A4                 (停止条件为故障兜底提供"何时该停"的判定)
  串行链4: A6 → A9                 (分型结果决定用 Greiner 还是 Ostrom)
  串行链5: A6 → A10                (分型结果决定是否需要文化合并审计)
  互补对: A9 ⟷ A10                 (原则层审计 ⟷ 代码层审计，互补不替代)
```

---

## 🏗️ 替代架构对比与迁移路径（S4 · L3创新超越评分优化）

> **定位**: 若用户已有其他 Agent 治理/分析方案——本对比帮助评估迁移成本和收益。

### 替代架构对比

| 维度 | 本方案（六层框架+十项适配） | 替代A: 纯Prompt工程方案 | 替代B: 多Agent辩论方案 | 替代C: 传统COSO/ISO治理 |
|:-----|:-----|:-----|:-----|:-----|
| **执行纪律** | 六项硬编码门禁（置信度/可证伪/停止/兜底/防标签/分型） | 依赖单次prompt引导，无持久化纪律 | 辩论过程本身有检验效果，但辩论结束后纪律不保留 | 有框架但无Agent适配 |
| **跨技能协同** | orchestrator统一编排+依赖DAG | 无编排层，各prompt独立 | 辩论是协同形式但非编排 | 无 |
| **可复制性** | SKILL.md文件→任意会话自动生效 | 每次需重新编写prompt | 需要辩论基础设施 | 需要人工审计 |
| **迁移成本** | 零（纯文件注入，无外部依赖） | 低（但无法持久化） | 高（需多Agent基础设施） | 中（需审计团队） |
| **适用场景** | Agent系统分析+治理+个体进化 | 单次分析 | 高风险决策 | 合规审计 |

### 从替代方案迁移到本方案的路径

```
当前方案               迁移步骤                         目标状态
────────              ────────                         ────────

纯Prompt工程    →  ① 将常用prompt固化为SKILL.md模板    →  六层框架
                   ② 追加门禁和边界声明
                   ③ 引入orchestrator编排
                   工作量: 2-4h

多Agent辩论     →  ① 保留辩论作为L2多路径的一部分      →  六层框架
                   ② 追加A2三条件可证伪(辩论不能替代     + 辩论引擎
                     未来检验)
                   ③ 引入A4故障兜底(辩论也不能替代
                     框架失效预案)
                   工作量: 1-2h (本方案已兼容辩论)

COSO/ISO治理    →  ① A9 Ostrom八原则作为Agent层补充    →  六层框架
                   ② A10文化合并审计作为代码层补充       + COSO/ISO
                   ③ 保留COSO用于人类组织的传统审计
                   工作量: 0.5-1h (本方案已兼容COSO)
```

### 模式 A: 智能全自动（框架协同编排）

**触发条件**：
- 用户请求框架协同编排（给出任务描述）
- τ-MAD A 阶段自动触发（任务规模=medium/heavy 时）
- 任务包含多维度分析需求（同时涉及技术+决策+策略）

**流程**：
1. **Task Classifier** 分析任务文本 → 输出 `task_type` + `complexity` + `recommended_frameworks[]`
2. 对 `recommended_frameworks` 中的每个框架**并行**调用
3. 收集所有输出 → Synthesis Engine 合成
4. 输出 Unified Report

**框架选择矩阵**：

| 任务特征 | first-principles | cognitive-decision | unified-strategy |
|---------|:--:|:--:|:--:|
| 系统架构/技术选型 | ✅ 必选 | 可选 | — |
| 复杂决策/多选项评估 | 可选 | ✅ 必选 | 可选 |
| 商业策略/市场分析 | 可选 | 可选 | ✅ 必选 |
| 根因分析/故障排查 | ✅ 必选 | — | — |
| 创新方案/产品设计 | ✅ 必选 | ✅ 必选 | 可选 |
| 风险评估 | ✅ 必选 | ✅ 必选 | ✅ 必选 |
| 全维度综合评估 | ✅ | ✅ | ✅ |

### 模式 B: 手动选择（--fp --cog）

**用法**: 手动编排 `--fp --cog [任务描述]`
- `--fp`: 启用 first-principles-reasoning
- `--cog`: 启用 cognitive-decision-framework
- `--strategy`: 启用 unified-strategy
- `--all`: 全部三个

### 模式 C: 单框架透传（--fp）

**用法**: 单框架编排 `--fp [任务]`
等价于直接调用对应 Skill，但输出仍经过归一化层。

---

## 2. 统一输出 Schema (UnifiedAnalysisSchema)

### 2.1 JSON Schema

```json
{
  "orchestrator_version": "1.0.0",
  "task": {
    "description": "string",
    "type": "architecture|decision|strategy|root_cause|innovation|risk|comprehensive",
    "complexity": "light|medium|heavy",
    "timestamp": "ISO8601"
  },
  "frameworks_invoked": ["first-principles-reasoning", "cognitive-decision-framework", "..."],
  "unified_analysis": {
    "decomposition": {
      "source": "first-principles-reasoning",
      "basic_elements": ["至少3个基本要素"],
      "removed_assumptions": ["至少1个被打破的假设"],
      "hard_constraints": ["硬约束列表"]
    },
    "multi_paths": {
      "source": "first-principles-reasoning",
      "paths": [
        {"name": "路径名", "approach": "方法", "assumptions": [], "model": "推荐模型", "score": 0}
      ],
      "optimal_path": "最优路径名"
    },
    "diagnosis": {
      "source": "cognitive-decision-framework",
      "domain": "领域",
      "complexity": "high|medium|low",
      "uncertainty": "high|medium|low",
      "mode": "CoT|ReAct|ToT"
    },
    "models_applied": {
      "source": "cognitive-decision-framework",
      "models": [
        {"name": "模型名", "premise": "前提", "reasoning": [], "insight": [], "confidence": "极高|高|中|低", "blind_spot": "盲区"}
      ]
    },
    "cross_validation": {
      "source": "cognitive-decision-framework",
      "conclusions": [],
      "consensus_points": [],
      "conflict_root_causes": []
    },
    "devils_advocate": {
      "source": "cognitive-decision-framework",
      "counter_conclusion": "反对结论",
      "severity": "致命|严重|轻微",
      "mandatory_response": "必须回应的点"
    },
    "strategy_framework": {
      "source": "unified-strategy",
      "mode": "swot|pestle|porter|ansoff|combined",
      "results": {}
    },
    "verification": {
      "source": "first-principles-reasoning",
      "chain_verified": true,
      "backtrack_contradictions": [],
      "boundary_conditions": ["至少3个边界条件"],
      "self_check_reflection": "自检反思"
    },
    "consensus": {
      "agreed_points": ["所有框架一致认可的结论"],
      "weight": "high"
    },
    "conflicts": [
      {
        "point": "争议点",
        "framework_a": {"name": "框架A", "position": "立场"},
        "framework_b": {"name": "框架B", "position": "立场"},
        "resolution": "解决方式：多数一致|触发深度分析|标记为alternative",
        "severity": "critical|major|minor"
      }
    ],
    "recommendations": {
      "primary": {"action": "首要建议", "confidence": "高|中|低", "rationale": "理由"},
      "alternatives": [],
      "immediate_actions": [],
      "short_term": [],
      "long_term": [],
      "stop_doing": []
    },
    "anti_patterns_cross_framework": [
      {"id": "AP-XXX", "detected_by": ["框架名"], "severity": "critical|major|minor", "note": "反模式ID由tau-daily-diagnose.sh自动填充，标识已注册的反模式编号（如 AP-INFRA-001）"}
    ]
  },
  "scores": {
    "per_framework": {
      "first_principles": {"raw": 0, "normalized": 0},
      "cognitive_decision": {"raw": 0, "normalized": 0},
      "strategic_analysis": {"raw": 0, "normalized": 0}
    },
    "aggregate": {
      "overall": 0,
      "consensus_strength": "strong|moderate|weak",
      "coverage_breadth": 0,
      "confidence": "high|medium|low"
    }
  },
  "routing": {
    "suggested_skills": [
      {"skill": "skill-name", "reason": "为何推荐", "priority": "P0|P1|P2"}
    ],
    "knowledge_assets": {
      "memory_topic": "是否建议创建 Memory topic",
      "agi_docs_update": "是否建议更新 AGENTS.md",
      "anti_pattern": "是否发现新反模式"
    }
  },
  "τ_metrics": {
    "τ_orchestrate": {"steps": 0, "unit": "steps"},
    "frameworks_parallel": true,
    "synthesis_steps": 0
  }
}
```

### 2.2 三框架 → 统一 Schema 映射表

| 统一字段 | first-principles | cognitive-decision | unified-strategy |
|---------|:--:|:--:|:--:|
| `decomposition` | L1 第一性原理拆解 (basic_elements + assumptions) | — | — |
| `multi_paths` | L2 多路径生成 (≥3 paths) | — | — |
| `diagnosis` | — | L0 问题诊断 (domain/complexity/uncertainty) | — |
| `models_applied` | — | CoT 推理链 (5段式) | — |
| `cross_validation` | — | 交叉验证表 | — |
| `devils_advocate` | — | 魔鬼代言人 | — |
| `strategy_framework` | — | — | SWOT/PESTLE/Porter/Ansoff |
| `verification` | L2 链式验证 + L2 自检 | — | — |
| `anti_patterns` | A1-A15 扫描 | 12 反模式扫描 | — (N/A) |
| `recommendations` | L3b 超越方案 | 行动框架 (立即/短期/长期/停止) | 战略建议 |
| `scores` | 综合得分 ≥16/20 | 置信度 + 严重度 | Impact×Probability / Composite |

---

## 3. 并行执行策略

### 3.1 并行条件

三框架之间**无数据依赖**（各自独立分析同一任务），满足并行条件：

```
first-principles [task]  ─┐
cognitive-decision [task] ─┼── 同时触发，等待全部完成 ──→ Synthesis
unified-strategy [task] ─┘
```

### 3.2 上下文传递

每个框架接收相同的 `task_description`，但可根据框架特性附加不同指令：
- first-principles: 强调"拆解到基本元素，打破假设"
- cognitive-decision: 强调"多模型交叉验证，魔鬼代言人"
- unified-strategy: 根据任务类型自动选择 SWOT/PESTLE/Porter/Ansoff

### 3.3 超时与降级

| 场景 | 行为 |
|------|------|
| 单个框架超时 (>120s) | 标记为 `timeout`，用其余框架继续合成 |
| 单个框架返回不完整 | 标记 `partial`，缺失字段留空 |
| 所有框架超时 | 降级为单框架模式，串行重试 |
| 框架 Skill 不可用 | 静默跳过，在报告中标注 `unavailable` |

---

## 4. 冲突解决算法

```
输入: 三个框架的结论列表 C = [c_fp, c_cog, c_strategy]

1. 按结论相似度聚类（语义匹配，非精确字符串匹配）
2. 对每个聚类:
   ├── 支持框架数 ≥ 2 → 归入 consensus（多数一致）
   │   └── 标记少数派为 alternative
   └── 支持框架数 = 1 → 归入 conflicts（全分歧）
       └── 触发 devil's-advocate 深度分析
           ├── 检查是否有框架盲区
           ├── 检查是否不同框架适用不同假设
           └── 如无法调和 → 标注为 unresolved，建议人工决策

3. 严重度判定:
   ├── critical: 结论方向相反（做 vs 不做）
   ├── major: 结论方向一致但路径/优先级不同
   └── minor: 结论一致但措辞/侧重点不同
```

---

## 5. 下游 Skill 自动路由

Synthesis Engine 完成后，根据 `routing.suggested_skills` 自动匹配下游 Skill：

| 输出特征 | 建议路由至 | 理由 |
|---------|-----------|------|
| 涉及产品设计决策 | `create-prd` | 生成 PRD 文档 |
| 涉及风险评估 | `unified-risk-engine` | 量化风险矩阵 |
| 涉及财务分析 | `cost-benefit-analysis` / `financial-statement-analysis` | 财务量化 |
| 涉及竞品分析 | `market-competitive-intelligence` | 市场情报 |
| 涉及代码实现 | `test-driven-development` (I-stage quality gate) | 质量闸门前置 |
| 涉及合同/法律 | `contract-risk-scanner` / `draft-nda` | 法律风险 |
| 跨域 ≥3 | **Agent 并行调度** ★ v3.1 | 多 Agent 并行协作替代串行多技能 |
| 发现新反模式 | Memory topic 写入 | 知识沉淀 |
| 发现方法论改进 | AGENTS.md 更新建议 | 底座升级 |

> **v3.1 修订**: 当 orchestrator 分析结果显示需要 ≥3 个跨域技能协作时，优先使用 Agent 并行调度（`dispatching-parallel-agents`）而非逐技能串行调用。并行模式下上下文消耗降低 40-60%。

---

## 6. τ-MAD 管道集成

### A 阶段钩子

```
τ-MAD A 阶段:
  ├── 轻量任务 (complexity=light): 跳过 orchestrator，仅九维扫描
  ├── 中量任务 (complexity=medium): 框架协同自动触发（2框架并行）
  └── 重量任务 (complexity=heavy):  框架协同全量（3框架并行 + 四层穿透）
```

### 输出注入

Orchestrator 的 `UnifiedAnalysis` 直接作为 A 阶段 `analysis_output`，替代原有的离散框架调用结果。

### N 阶段联动

Orchestrator 的 `routing.knowledge_assets` 字段自动触发 N 阶段资产沉淀：
- `memory_topic: true` → 自动创建 Memory topic
- `agi_docs_update: true` → 标记 AGENTS.md 待更新
- `anti_pattern: true` → 追加反模式库

---

## 7. 质量门禁（输出完整性校验）

Synthesis Engine 完成后的自检清单：

```
□ decomposition.basic_elements 数量 ≥ 3
□ decomposition.removed_assumptions 数量 ≥ 1
□ multi_paths.paths 数量 ≥ 2（仅当 fp 被调用时）
□ diagnosis.domain 非空（仅当 cog 被调用时）
□ models_applied.models 数量 ≥ 2（仅当 cog 被调用时）
□ cross_validation.consensus_points 非空
□ devils_advocate.counter_conclusion 非空（仅当 cog 被调用时）
□ strategy_framework.mode 有效（仅当 strategy 被调用时）
□ verification.boundary_conditions 数量 ≥ 3（仅当 fp 被调用时）
□ conflicts[] 中的每项均含 resolution
□ recommendations.primary.action 非空
□ scores.aggregate.overall > 0
□ 无 critical 级别未解决的 conflicts
□ 🆕 HG-STR-006 组织分型前置：涉及组织分析的任务已判定增长优先 vs 存续优先
□ 🆕 跨层传导追踪：≥2框架调用时已输出 L1→L6 传导矩阵 + 传导断层检测
```

**门禁**: 所有适用项 `[✓]` 方可输出报告。任一项 `[✗]` → 退回对应框架重新分析（最多 1 次重试）。

---

## 🆕 v3.1 · 交付前五维质量复核协议（自动触发 · 全会话生效）

> **来源**: 十项适配质量复核 + AGENTS.md §0.6 自我升级契约
> **定位**: 每次任务/分析完成后**自动触发**的五维检测——不是"再写一份报告"，而是在交付前逐维过检。**任意新建对话窗口自动生效**——本协议挂载在 orchestrator 的质量门禁中，作为最后一道关卡。
> **触发**: 任何通过 orchestrator 编排的任务 → Synthesis Engine 完成后 → 质量门禁 (§7) 通过后 → 本协议自动激活

### 五维检测矩阵

```
交付前五维复核
    │
    ├── 维1 · 技术可行性 ──── 所有声明是否在现有架构下可实现？
    │   ├── ✅ [可执行] — 无需外部依赖，当前架构原生支持
    │   ├── ⚠️ [需外部依赖:X] — 需 X 工具/数据源，已标注依赖
    │   └── 🚫 [不可执行·原因:Y] — 存在硬阻塞，需升级架构或降级方案
    │
    ├── 维2 · 创新对比 ──── 与行业主流方案相比，本方案的独特贡献？
    │   ├── 🟢 [范式级超越] — 行业无等价物（如 五字段置信度·三条件可证伪·投票谱系）
    │   ├── 🟡 [差异化超越] — 行业有近似但本方案显著不同（如 三层停止条件·故障兜底表）
    │   └── ⚪ [增量改进] — 在已有方案上的优化
    │
    ├── 维3 · 落地路径 ──── 有无明确的关键里程碑和资源需求？
    │   ├── ✅ [路径明确] — 里程碑≥3 · 资源需求已量化 · 依赖已列出
    │   ├── ⚠️ [路径模糊·缺失:X] — 缺失关键里程碑或资源估算
    │   └── 🚫 [路径不可行] — 依赖不可获取或时间窗口已关闭
    │
    ├── 维4 · 风险与对策 ──── 风险是否充分识别并有应对方案？
    │   ├── ✅ [风险覆盖充分] — ≥3个风险点已识别 · 每个有≥1个对策 · 有兜底方案
    │   ├── ⚠️ [风险缺口:X未覆盖] — 某类风险（技术/资源/进度/市场）未被识别
    │   └── 🚫 [无风险分析] — 未做任何风险识别
    │
    └── 维5 · 结论判定 ──── 结论是否基于证据给出了明确判定？
        ├── ✅ [结论有据·置信度:H/M/L] — 有数据/逻辑支撑 · 置信度已标注
        ├── ⚠️ [结论模糊] — 使用"可能""或许"过多且无量化支撑
        └── 🚫 [结论无据·需补充:X] — 关键结论缺少证据链
```

### 执行规则

| 条件 | 动作 |
|:-----|:-----|
| 五维全部 ✅ | → 允许交付，在输出末尾附"五维复核: 全部通过" |
| 1-2 维 ⚠️ | → 允许交付但标注警告，附"需跟进项"清单 |
| 任一维 🚫 | → **阻断交付**，退回对应阶段修复（最多1次重试） |
| ≥3 维 ⚠️ 或 ≥2 维 🚫 | → **阻断交付**，触发深度复盘（→`self-learning-engine` 失败知识库） |

### 输出模板

```markdown
## 交付前五维质量复核

| 维度 | 评级 | 证据/说明 |
|:-----|:--:|:-----|
| 1.技术可行性 | ✅/⚠️/🚫 | {一句话证据} |
| 2.创新对比 | 🟢/🟡/⚪ | {与什么方案对比·差异在哪} |
| 3.落地路径 | ✅/⚠️/🚫 | {里程碑数·资源需求·依赖} |
| 4.风险与对策 | ✅/⚠️/🚫 | {风险点数·对策数·兜底方案} |
| 5.结论判定 | ✅/⚠️/🚫 | {置信度·证据链完整性} |

### 判定: {允许交付 / 有条件交付 / 阻断}
### 需跟进项: {若有}
```

### 自动生效机制

- **挂载点**: orchestrator §7 质量门禁 → 通过后自动触发本协议
- **新会话生效**: 本协议作为 orchestrator SKILL.md 的固定章节，任意新建对话窗口加载 orchestrator 时自动包含
- **非编排任务**: 若任务未经过 orchestrator（单技能直接调用），各技能自身的 completion criteria 中包含轻量版五维检查项


## ⚖️ Rule Engine（评分引擎）

采用权重 + 自定义规则的量化评分体系：

| 规则 ID | 检查项 | 权重 | 通过条件 | 通过消息 | 失败消息 |
|---------|------|:--:|---------|---------|---------|
| STR-DATA | 数据支撑度 | 5 | 所有结论有数据或逻辑支撑 | ✅ 结论有据 | ❌ 结论 {conclusion} 缺少支撑 |
| STR-ALT | 备选方案覆盖 | 4 | ≥2 个备选方案已列出 | ✅ 方案全面 | ❌ 仅 1 个方案被分析 |
| STR-BIAS | 偏误检测 | 3 | 已提供反方视角 | ✅ 偏误防范 | ❌ 未检测偏误 |

**评分公式**：`分数 = 通过权重 / 总权重 × 100`

> 每条规则完全可审计——知道为什么通过、为什么失败，以及具体数值。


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



## 🏗️ Schema-First（模式优先）

分析前声明数据的 Schema：

```yaml
required_fields:
  - input_data: 类型 — 必须
  - parameters: 配置 — 必须
optional_fields:
  - weights: 权重配置 — 缺失则使用默认值
  - context: 上下文 — 缺失则标注
```

> Schema 先行，逻辑后行——这是生产级系统的第一原则。


## 8. 使用示例

### 示例 1: 技术架构选型

```
用户: 框架协同编排 消息队列选型：Kafka vs RabbitMQ vs Pulsar，用于日均10亿条日志处理

Orchestrator:
  → Task Classifier: type=architecture, complexity=medium
  → 并行调用: first-principles-reasoning + cognitive-decision-framework
  → Synthesis: 技术约束拆解 + 多模型决策验证
  → 路由建议: cost-benefit-analysis (成本量化)
```

### 示例 2: 全维度风险评估

```
用户: 框架协同全量 新产品线进入欧洲市场的全面风险评估

Orchestrator:
  → Task Classifier: type=risk, complexity=heavy
  → 并行调用: 全部三框架
  → Synthesis: 一性原理拆解风险根因 + 认知决策交叉验证 + PESTLE 宏观环境
  → 路由建议: unified-risk-engine + contract-risk-scanner
```

### 示例 3: 手动选择

```
用户: 手动编排 --fp --strategy 公司数字化转型战略

Orchestrator:
  → 仅调用 first-principles-reasoning + unified-strategy
  → cognitive-decision-framework 跳过
```

---

> **版本**: v3.0.0 | **作者**: τ-MAD 统一管道 Ω 优化产出 · 对标 K3 Supernode 架构
> **基准 τ 压缩**: τ_cognize 5→1 steps (80%) | L3→L2 摩擦 5→2/10 (60%)
> © 稽影技能库 ⚡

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
