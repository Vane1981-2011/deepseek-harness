---
name: mcp-cli-auto-init
description: 自动检测任务对 MCP（Model Context Protocol）服务或 CLI（命令行界面）工具的依赖需求，并在会话/任务启动时自动完成初始化、认证、连接建立与可用性验证。触发条件：任意包含外部服务调用、数据库操作、文件系统访问、API 接口调用、Git/Docker/包管理器等 CLI 工具使用的任务。全局持久化——所有新建对话窗口自动生效，无需用户手动指定。NOT for 纯信息查询、纯对话交流、或用户显式指令 /skip-mcp-check。
---


# mcp-cli-auto-init — MCP/CLI 自动初始化引擎 v1.0

## 使命

确保 Agent 在任何任务启动时，其所需的 MCP 服务和 CLI 工具均已就绪——自动检测、自动连接、自动验证。消除"工具不可用才发现"的被动模式，将能力空间扩展固化为系统默认行为。

> **理论基础**: AGENTS.md §2.4 观察空间与动作空间——Agent 能感知和执行的边界由可用工具定义。本技能是该理论的工程实现：在任务执行前，自动将所需的 MCP/CLI 资源纳入动作空间，而非等待碰壁后手动补救。

## 边界（Boundary-First · §4.5 BF1-BF4）

### ❌ 不做什么（先写边界，再写能力 · BF1）

- **不修改** MCP 配置文件（只读扫描，不写入）
- **不安装** 未授权的软件包（仅报告缺失和推荐安装命令，需用户确认）
- **不绕过** 权限控制（不尝试 sudo、不修改系统配置）
- **不替代** diagnosing-mcp（发现故障后调用它，而非重写诊断逻辑）
- **不强制连接** 用户显式禁用的 MCP 服务器（`"enabled": false` 被尊重）
- **不在纯信息查询任务中激活**（"今天星期几""什么是 XXX"等无外部依赖的任务跳过）

### ✅ 做什么（边界之后的合法能力）

- 会话/任务启动时自动扫描所有已配置的 MCP 服务器状态
- 分析任务语义 → 推断所需的 MCP 服务类型与 CLI 工具
- 对已配置但未连接的服务自动触发重连
- 对已配置但启动失败的服务自动诊断（调用 diagnosing-mcp）
- 对缺失的 CLI 工具报告安装路径（brew/pip/npm）
- 输出可验证的 MCP/CLI 就绪状态报告

### 容易混淆的邻近方案（BF2-b · 防止互相抢调用）

| 场景 | 用本技能 | 用其他 |
|:-----|:--:|:-----|
| MCP 服务器连接失败，需诊断修复 | ❌ | 用 `diagnosing-mcp` |
| 需要安装新的 MCP 服务器 | ❌ | 手动配置后，本技能下次自动检测 |
| 需要编写新的 CLI 工具 | ❌ | 代码生成任务，与本技能无关 |
| 任务开始前检查工具就绪状态 | ✅ | **本技能的核心场景** |
| 任务执行中发现工具缺失，需搜索替代方案 | ❌ | 用 `self-learning-engine` (§0.8) |

### 已知盲点（BF2-c · 本技能不能做什么 · 避免误用）

> 以下为本技能 v1.0 的已知限制。标注盲点并非免责，而是防止用户在"不该用的地方"抱有过高期望。

| # | 盲点 | 为何是盲点 | 何时会被误用 | 正确做法 |
|:--:|:-----|:-----|:-----|:-----|
| **B1** | **不验证 CLI 工具版本兼容性** | `which git` 返回成功 ≠ git 版本满足任务需求（如需要 git 3.x feature 但本地是 2.x）。全量版本兼容矩阵维护成本与收益不匹配 | 用户说"用 git worktree"但本地 git < 2.5 不支持 | 任务执行中若出现 `unknown option` 错误，Agent 自行判断版本不足并提示升级 |
| **B2** | **不监控 MCP 运行时健康** | 本技能仅检测连接状态（connected/disconnected/failed），不监控运行时指标（内存泄漏、响应延迟升高、间歇性超时） | MCP 服务器"已连接"但实际响应极慢 | 运行时健康属 APM 范畴，不在此技能职责边界内 |
| **B3** | **不验证 MCP 工具列表完整性** | 连接成功 ≠ 该 MCP 服务器提供的 tool list 满足任务需求。这是语义层判断，无法预先静态分析 | filesystem MCP 已连接，但不支持用户需要的 `move` 操作 | Agent 在首次调用失败后自行发现并报告 |
| **B4** | **平台特定安装路径可能过时** | `cli-compatibility-matrix.md` 基于 2026-08 的快照。Homebrew formulae、apt 包名、npm 包名随时可能变化 | 用户执行 `brew install xxx` 但 formula 已改名 | 安装失败后触发 `self-learning-engine` 搜索正确包名 |
| **B5** | **不检测间接依赖** | 本技能只检测显式关键词对应的工具，不追踪传递依赖。例如检测到 `docker` 可用，不检查 `docker-compose` 插件 | 任务需要 `docker compose` 子命令但插件未安装 | 执行失败后 Agent 自行诊断缺失的插件 |

## 触发条件 (A2 触发器)

### 自动触发（无需用户声明）

以下任一条件满足时，本技能自动激活：

| 触发信号 | 检测方式 | 示例 |
|:-----|:-----|:-----|
| **任务语义匹配** | prompt 中含 MCP/CLI 依赖关键词 | "查询数据库" → 需 database MCP |
| **会话启动** | 新对话/新任务创建 | §0.1 S1 Superpowers 前置检查的一部分 |
| **工具调用失败** | `mcp__*` 工具返回连接错误 | 自动触发重连诊断 |
| **CLI 命令未找到** | `command not found` 错误 | 自动检测缺失工具并报告安装路径 |
| **workspace 配置变更** | `.zcode/config.json` 的 mtime 更新 | 重新扫描 MCP 服务清单 |

### 关键词 → MCP/CLI 映射表

| 任务关键词 | 推断需要 | 类型 |
|:-----|:-----|:--:|
| 数据库/MySQL/PostgreSQL/SQLite/MongoDB/查询/CRUD | database MCP server | MCP |
| 文件/目录/读写/文件系统/批量处理 | filesystem MCP server | MCP |
| API/接口/HTTP/REST/请求/响应/curl/fetch | HTTP fetch / web MCP | MCP |
| Git/提交/分支/合并/PR/commit/push/pull | git CLI | CLI |
| Docker/容器/镜像/部署/container | docker CLI | CLI |
| npm/yarn/pnpm/安装依赖/node_modules | npm/yarn/pnpm CLI | CLI |
| pip/conda/Python包/requirements | pip/conda CLI | CLI |
| brew/Homebrew/安装工具/macOS包 | brew CLI | CLI |
| 搜索/web/上网/查找/Google/Bing | search MCP server | MCP |
| 代码仓库/GitHub/仓库/开源 | gh CLI | CLI |
| 构建/编译/build/make/cmake | build tools CLI | CLI |
| 测试/pytest/jest/vitest 运行 | test runner CLI | CLI |
| PDF/文档/导出/报告生成 | document MCP | MCP |
| 部署/publish/发布/上线 | deployment CLI | CLI |

## 执行流程

### 主流程：会话启动初始化

```
┌─────────────────────────────────────────────────────────┐
│              会话启动 / 任务创建入口                       │
│    (由 §0.1 S1 Superpowers 前置检查自动调用)              │
└────────────────────────────┬────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────┐
│  Phase 1: 配置扫描 (MCP Inventory)                       │
│  ┌───────────────────────────────────────────────────┐  │
│  │ 扫描以下位置的 MCP 配置（按优先级）:                │  │
│  │ ① ~/.zcode/cli/config.json  (mcp.servers)         │  │
│  │ ② ~/.agents/mcp.json        (mcpServers)          │  │
│  │ ③ <workspace>/.zcode/config.json                  │  │
│  │ ④ <workspace>/.agents/mcp.json                    │  │
│  │                                                    │  │
│  │ 对每个服务器记录: name, type, status, enabled      │  │
│  └───────────────────────────────────────────────────┘  │
└────────────────────────────┬────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────┐
│  Phase 2: 任务分析 (Task Semantic Analysis)              │
│  ┌───────────────────────────────────────────────────┐  │
│  │ 解析用户 prompt → 提取 MCP/CLI 依赖关键词          │  │
│  │ 对照映射表 → 生成 required_mcp[] + required_cli[]  │  │
│  │                                                    │  │
│  │ 若无外部依赖关键词 → 跳过, 输出 [无 MCP/CLI 需求]  │  │
│  └───────────────────────────────────────────────────┘  │
└────────────────────────────┬────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────┐
│  Phase 3: 差距检测 (Gap Detection)                       │
│  ┌───────────────────────────────────────────────────┐  │
│  │ required vs. available 交叉对比:                    │  │
│  │                                                    │  │
│  │ 🟢 AVAILABLE + CONNECTED     → 就绪, 无需操作       │  │
│  │ 🟡 AVAILABLE + DISCONNECTED   → 触发重连            │  │
│  │ 🟠 AVAILABLE + FAILED         → 调用 diagnosing-mcp │  │
│  │ 🔴 NOT CONFIGURED             → 报告缺口 + 建议配置  │  │
│  │ ⚪ DISABLED (enabled: false)   → 尊重用户选择, 跳过  │  │
│  └───────────────────────────────────────────────────┘  │
└────────────────────────────┬────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────┐
│  Phase 4: CLI 工具验证 (CLI Tool Verification)           │
│  ┌───────────────────────────────────────────────────┐  │
│  │ for each tool in required_cli[]:                   │  │
│  │   which <tool> 2>/dev/null || <tool> --version     │  │
│  │                                                    │  │
│  │ 🟢 FOUND     → 记录版本号                           │  │
│  │ 🔴 NOT FOUND → 报告安装路径 (brew install / pip / …)│  │
│  └───────────────────────────────────────────────────┘  │
└────────────────────────────┬────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────┐
│  Phase 5: 就绪报告 (Readiness Report)                    │
│  ┌───────────────────────────────────────────────────┐  │
│  │ 📊 MCP: <connected>/<total> connected              │  │
│  │ 🔧 CLI: <available>/<required> available           │  │
│  │ ⚠️  Gaps: <n> items need attention                 │  │
│  │                                                    │  │
│  │ 输出格式: 紧凑单行 + 可展开详情                     │  │
│  │ 若无缺口: 静默通过, 不占用上下文                    │  │
│  │ 若有缺口: 在任务开始时主动报告                      │  │
│  └───────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

### Phase 3 详细：MCP 重连与诊断

```
检测到 MCP 服务器状态异常
    │
    ├── DISCONNECTED (已配置但未连接)
    │   → 检查 enabled 字段
    │       enabled: false → ⚪ 跳过（用户禁用的）
    │       enabled: true / 未设置 → 🔄 尝试重连
    │           → 提示用户: "检测到 MCP 服务器 '<name>' 已配置但未连接，是否尝试连接？"
    │           → 用户确认后触发连接
    │
    ├── FAILED (连接失败)
    │   → 自动调用 diagnosing-mcp skill
    │   → 输出诊断结果 + 修复建议
    │   → 不自动修改配置文件
    │
    └── NOT CONFIGURED (未配置)
        → 分析任务需求 → 推荐合适的 MCP 服务器类型
        → 输出配置模板（json 片段）
        → 不自动写入配置
```

### Phase 4 详细：CLI 工具检测

```bash
# 对每个推断的 CLI 工具执行:
which <tool> 2>/dev/null && <tool> --version 2>/dev/null || echo "NOT_FOUND"

# 按包管理器分类的安装建议:
# brew  → brew install <tool>
# pip   → pip install <tool>   (或 pipx install <tool>)
# npm   → npm install -g <tool>
# gem   → gem install <tool>
# cargo → cargo install <tool>
# go    → go install <tool>@latest
```

## 适用范围

### MCP 服务端类型支持

| 传输类型 | 连接方式 | 自动检测 | 自动重连 |
|:-----|:-----|:--:|:--:|
| **stdio** | 本地进程 (npx/node/python) | ✅ | ✅ (需用户确认) |
| **HTTP/SSE** | 远程 URL + headers 认证 | ✅ | ✅ (需用户确认) |
| **Plugin-provided** | 插件内置 | ✅ | ✅ (自动) |

### CLI 工具链支持

| 类别 | 工具示例 |
|:-----|:-----|
| **版本控制** | git, gh (GitHub CLI), glab (GitLab CLI) |
| **容器化** | docker, docker-compose, podman |
| **包管理器** | npm, yarn, pnpm, pip, pipx, conda, brew, gem, cargo, go |
| **构建工具** | make, cmake, gradle, maven, ninja |
| **测试框架** | pytest, jest, vitest, go test, cargo test |
| **云服务 CLI** | aws, gcloud, az, doctl, flyctl |
| **数据库 CLI** | psql, mysql, sqlite3, mongosh, redis-cli |
| **网络工具** | curl, wget, httpie |
| **文档处理** | pandoc, ffmpeg, imagemagick |

## 持久化机制

```
┌──────────────────────────────────────────────┐
│           全局持久化三层保障                    │
├──────────────────────────────────────────────┤
│                                              │
│  Layer 1: SKILL.md                           │
│  ~/.agents/skills/mcp-cli-auto-init/SKILL.md │
│  → 文件系统自动发现, 所有会话自动加载          │
│                                              │
│  Layer 2: AGENTS.md §0 注入                  │
│  ~/dshProject/AGENTS.md          │
│  → 作为 Superpowers 前置检查的组成部分         │
│  → 任意新建对话窗口自动生效                   │
│                                              │
│  Layer 3: Memory 固化                         │
│  → 已知的 MCP/CLI 配置状态持久化              │
│  → 避免每次会话重复扫描                       │
│                                              │
└──────────────────────────────────────────────┘
```

## 输出规范

### 静默模式（无缺口）

```
[MCP/CLI·✅] 全部就绪 — MCP 3/3 connected | CLI git/docker/npm available
```

### 报告模式（有缺口）

```markdown
## 🔧 MCP/CLI 就绪状态

### MCP 服务
| 服务 | 状态 | 操作 |
|:-----|:--:|:-----|
| filesystem | 🟢 connected | — |
| mysql-local | 🟡 disconnected | `enabled: true`, 建议连接 |
| web-search | 🔴 not configured | 任务需要搜索能力, 建议配置 |

### CLI 工具
| 工具 | 状态 | 版本/路径 |
|:-----|:--:|:-----|
| git | 🟢 available | 2.47.0 |
| docker | 🟢 available | 27.3.1 |
| gh | 🔴 not found | `brew install gh` |

### 建议操作
1. 连接 MCP 服务器 `mysql-local`: [用户确认后执行]
2. 配置 search MCP 服务器: 参考 `references/mcp-config-templates.md`
3. 安装 gh CLI: `brew install gh`
```

## 集成点

### 与 Superpowers (§0) 的集成

```
Superpowers 前置检查 (§0.2)
    │
    ├── ① S1: Superpowers 已加载?
    │
    ├── ② 技能匹配: 根据任务类型匹配 Superpowers 技能
    │
    ├── ③ 🆕 MCP/CLI 就绪检查 (本技能)
    │       扫描 → 分析 → 差距 → 诊断 → 报告
    │
    └── ④ 执行: 在 MCP/CLI 就绪后执行任务
```

### 与其他技能的联动

| 技能 | 联动方式 |
|:-----|:-----|
| `diagnosing-mcp` | Phase 3 发现 FAILED 状态 → 自动调用诊断 |
| `diagnosing-commands` | CLI 工具行为异常 → 调用诊断 |
| `self-learning-engine` | 工具缺失且无已知安装路径 → 调用搜索替代方案 |
| `financial-data-access` | 数据源 API 需要 MCP → 确保 HTTP MCP 就绪 |
| `security-pentest` | 需要特定 CLI 工具 → 预检工具链 |

## 禁止行为

- 🚫 以"不需要"为由跳过 MCP/CLI 就绪检查
- 🚫 在 MCP 服务器 FAILED 时静默忽略
- 🚫 修改用户 MCP 配置文件（只读操作）
- 🚫 在未获用户确认的情况下安装软件包
- 🚫 在纯信息查询任务中激活完整检查流程
- 🚫 将 MCP 连接失败归因为"任务不需要该服务"而跳过诊断
- 🚫 绕过 `enabled: false` 强制连接

## 诱饵测试 (should_not_trigger)

以下场景不应触发本技能的完整流程（仅执行轻量 Phase 1 扫描）：

| # | 场景 | 期望行为 |
|:--:|:-----|:-----|
| T1 | 用户问"今天星期几" | 跳过 Phase 2-5，仅 Phase 1 扫描 |
| T2 | 用户说"帮我解释一下什么是 MCP" | 纯知识查询，不触发完整流程 |
| T3 | 用户说"总结一下刚才的对话" | 无外部依赖，跳过 |
| T4 🆕 | 用户说"帮我修 bug"且 bug 在纯本地代码中 | 无 MCP/CLI 依赖关键词 → 跳过 Phase 2-5 |
| T5 🆕 | 邻近技能混淆: "帮我诊断 MCP 连接问题" | 应触发 diagnosing-mcp，非本技能（本技能是自动层，diagnosing-mcp 是手动修复层） |

## failure modes

| 模式 | 触发条件 | 降级策略 |
|:-----|:-----|:-----|
| **配置文件不可读** | `~/.zcode/cli/config.json` 权限拒绝 | 降级为 [未验证·权限], 标注缺失的可见性 |
| **全部 MCP 未配置** | 无任何 MCP 配置 | 静默通过, 不报错 — 用户可能不需要 MCP |
| **CLI 检测超时** | `which` 命令挂起 | 5s 超时 → 标记为 [未验证·超时] |
| **循环依赖** | diagnosing-mcp 本身需要 MCP | 标记为 [无法自检], 跳过本次 |
| **配置解析失败** | JSON 格式错误 | 报告语法错误位置, 不静默丢弃 |

## 测试用例

### 正向测试 (should_trigger)

```json
[
  {
    "prompt": "帮我查询数据库中的用户表",
    "expect": "检测到 database MCP 需求, 触发 Phase 1-5"
  },
  {
    "prompt": "用 git 提交这些改动并推送到远程",
    "expect": "检测到 git CLI 需求, Phase 4 验证 git 可用性"
  },
  {
    "prompt": "用 docker 部署这个应用",
    "expect": "检测到 docker CLI 需求"
  },
  {
    "prompt": "搜索最新的 React 19 文档",
    "expect": "检测到 search MCP 需求"
  },
  {
    "prompt": "批量处理 data/ 目录下的所有 CSV 文件",
    "expect": "检测到 filesystem MCP 需求"
  }
]
```

### 负向测试 (should_not_trigger)

```json
[
  {
    "prompt": "今天天气怎么样",
    "expect": "纯信息查询, 仅 Phase 1 扫描"
  },
  {
    "prompt": "帮我解释一下 closure 的概念",
    "expect": "纯知识查询, 跳过完整流程"
  },
  {
    "prompt": "这个代码有什么问题",
    "prompt_context": "纯本地代码审查",
    "expect": "无外部依赖关键词, 跳过 Phase 2-5"
  }
]
```

## 版本历史

| 版本 | 日期 | 变更 |
|:--:|:--:|:-----|
| v1.0.0 | 2026-08-03 | 初始发布: 5 阶段检测流水线、关键词映射表、MCP/CLI 双轨支持、三重持久化、边界优先门禁、诱饵测试 |

## 参考文档

- `references/mcp-config-templates.md` — 常见 MCP 服务端配置模板
- `references/cli-compatibility-matrix.md` — CLI 工具兼容性矩阵 (macOS/Linux/Windows)
- AGENTS.md §2.4 — 观察空间与动作空间理论基础
- AGENTS.md §0 — Superpowers 强制前置
- `diagnosing-mcp` Skill — MCP 故障诊断与修复
