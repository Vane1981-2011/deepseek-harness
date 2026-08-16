---
name: knowledge-graph-memory
description: 项目级知识图谱记忆系统。从简单 Memory 升级为实体→关系→影响分析的知识图谱， 实现项目知识的结构化存储、关联查询和影响面分析。This
  skill should be used when the project grows beyond simple key-value memory, when
  multiple related decisions need cross-reference, or when impact analysis is needed
  before changes.
---


# Knowledge Graph Memory — 知识图谱记忆系统

## 触发条件

- 项目复杂度 ≥ 中型（10+ 文件、3+ 模块）
- 多次决策之间存在依赖关系
- 需要影响面分析
- 知识检索需求超过简单 Memory 查找
- 用户显式要求知识图谱

## 数据模型

### 实体类型 (Entity Types)

| 类型 | 说明 | 属性 | 示例 |
|------|------|------|------|
| **Module** | 代码模块/包 | name, path, responsibility, complexity | `auth`, `payment` |
| **Function** | 关键函数 | name, signature, module, cyclomatic | `login()`, `processPayment()` |
| **Class** | 关键类 | name, module, parent_class, interfaces | `User`, `OrderService` |
| **Decision** | 架构/设计决策 | id, date, rationale, alternatives, impact | ADR-001 |
| **Dependency** | 外部/内部依赖 | name, version, type, CVE | `django==4.2`, `redis` |
| **Bug** | 已修复的 Bug | id, type(E1-E7), root_cause, fix, prevention | K1-K6 |
| **Risk** | 已识别的风险 | id, severity, likelihood, mitigation | 安全漏洞、性能瓶颈 |
| **Convention** | 项目约定 | rule, scope, source | 命名规范、架构模式 |

### 关系类型 (Relation Types)

| 关系 | 源实体 → 目标实体 | 说明 |
|------|-------------------|------|
| `DEPENDS_ON` | Module/Function → Dependency | 模块/函数依赖某库 |
| `CALLS` | Function → Function | 函数 A 调用函数 B |
| `IMPLEMENTS` | Class → Interface | 类实现接口 |
| `AFFECTED_BY` | Decision → Module | 决策影响模块 |
| `FIXED_BY` | Bug → Decision | Bug 由某决策修复 |
| `MITIGATES` | Decision → Risk | 决策缓解风险 |
| `INTRODUCES` | Decision → Risk | 决策引入新风险 |
| `RELATED_TO` | Entity → Entity | 通用关联 |

## 图谱存储结构

存储在 `the platform skills/knowledge-graph-memory/references/project_graph.yaml`：

```yaml
knowledge_graph:
  project: "项目名称"
  last_updated: "ISO 8601"

  entities:
    modules:
      - id: "mod_auth"
        type: "Module"
        name: "auth"
        path: "src/auth/"
        responsibility: "用户认证与授权"
        complexity: "medium"
        key_functions: ["login", "logout", "verify_token"]

    decisions:
      - id: "ADR-001"
        type: "Decision"
        date: "2026-08-04"
        title: "使用 JWT 替代 Session 认证"
        rationale: "微服务架构需要无状态认证"
        alternatives: ["Session + Redis", "OAuth2 Proxy"]
        impact: "影响所有服务间认证"
        status: "accepted"

    bugs:
      - id: "K1"
        type: "Bug"
        error_type: "E1+E2"
        root_cause: "分类缺陷: 分析任务未纳入质检范围"
        fix: "Critic+Defender 回溯 + 三路径补全"
        prevention: "M1+M2 阻断规则注入 AGENTS.md §0.6"

  relations:
    - source: "mod_auth"
      relation: "DEPENDS_ON"
      target: "dep_jwt"

    - source: "ADR-001"
      relation: "AFFECTED_BY"
      target: "mod_auth"

    - source: "ADR-001"
      relation: "INTRODUCES"
      target: "risk_token_expiry"

    - source: "K1"
      relation: "RELATED_TO"
      target: "ADR-001"
```

## 核心操作

### 1. 实体 CRUD

```
添加实体:
  输入: {type, id, properties}
  验证: id 唯一性检查
  操作: entities[type].append(entity)
  返回: entity_id

更新实体:
  输入: {type, id, property_updates}
  操作: merge properties
  返回: updated_entity

删除实体:
  输入: {type, id}
  检查: 是否有其他实体 RELATES_TO 此实体
  操作: 删除实体 + 删除所有关联关系
  返回: affected_relations
```

### 2. 关系管理

```
添加关系:
  输入: {source_id, relation_type, target_id}
  验证: 两端实体存在
  操作: relations.append(relation)
  返回: relation_id

查询关系:
  输入: {entity_id, direction: "in" | "out" | "both", depth: 1-3}
  返回: 子图 (entities + relations within depth)
```

### 3. 影响面分析

```
影响面分析:
  输入: {entity_id, change_type: "modify" | "delete" | "rename"}

  步骤:
    1. 从 entity_id 出发，BFS 遍历 DEPENDS_ON / CALLS / AFFECTED_BY (出方向)
    2. 每层标注影响类型: 直接(D) / 间接(I) / 潜在(P)
    3. 检查 Bug 实体中的关联 → 标记已知风险
    4. 检查 Risk 实体中的关联 → 标记已知风险

  输出:
    - 直接影响: [entity_list]
    - 间接影响 (2-hop): [entity_list]
    - 潜在影响 (3-hop): [entity_list]
    - 已知风险: [risk_list]
    - 建议检查点: [checklist]
```

### 4. 知识检索

```
语义查询:
  输入: {query_text, entity_types, max_results}
  步骤:
    1. 在 entity 的 name/responsibility/rationale 中全文搜索
    2. 在 relation 中搜索关联路径
    3. 返回匹配实体的子图

路径查询:
  输入: {source_id, target_id}
  步骤:
    BFS 寻找最短路径
  输出: path = [entity1 → relation → entity2 → ...]
```

## 与 Memory 系统协同

```
┌───────────────────────────────────────┐
│           Memory 三层        │
│                                       │
│  L1 · Cloud Memory (自动注入)          │
│      └── 用户长期偏好                 │
│                                       │
│  L2 · User MEMORY.md (the platform )  │
│      └── 跨项目约定                   │
│                                       │
│  L3 · Workspace Memory (.dsh/)   │
│      ├── YYYY-MM-DD.md (工作日志)      │
│      ├── MEMORY.md (项目长期记忆)       │
│      └── 🆕 project_graph.yaml (知识图谱) │ ← knowledge-graph-memory
└───────────────────────────────────────┘

协同规则:
  1. MEMORY.md 中的约定/决策 → 自动同步到 knowledge_graph.decisions
  2. rca-structured-debugging 错误 → 自动同步到 knowledge_graph.bugs
  3. 架构变更 → 自动更新 knowledge_graph 中的 AFFECTED_BY 关系
```

## 影响面分析模板

```markdown
# 影响面分析 · [变更描述]

**变更实体**: [entity_id] · [type]
**变更类型**: [modify/delete/rename]

## 直接影响 (1-hop)

| # | 实体 | 类型 | 关系 | 影响描述 |
|:--:|------|------|------|---------|
| 1 | | | DEPENDS_ON | |

## 间接影响 (2-hop)

| # | 实体 | 类型 | 路径 | 影响等级 |
|:--:|------|------|------|:------:|
| 1 | | | A→B→C | 🟠 |

## 已知风险

| 风险 ID | 描述 | 触发条件 | 缓解措施 |
|---------|------|---------|---------|
| | | | |

## 建议

1. 🔴 [关键检查点]
2. 🟠 [重要检查点]
3. 🟡 [建议检查点]
```
