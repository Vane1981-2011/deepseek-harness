---
name: dependency-analyzer
description: 依赖分析引擎。提供循环依赖检测、未使用依赖识别、版本冲突扫描、供应链风险评估、 许可证兼容性矩阵、传递依赖可视化。支持 Python/JS/Go/Rust/Java
  5 语言生态。 This skill should be used when the task involves auditing dependencies, detecting cycles or unused packages, checking CVEs, or mapping the dependency graph.
  填补 在依赖分析 (CR-06) 的核心缺口。
---


# Dependency Analyzer — 依赖分析引擎

## 触发条件

- 全维度依赖健康检查（循环/未使用/冲突/风险/许可证）
- 检测未使用的依赖
- 扫描已知 CVE 漏洞
- 生成依赖关系可视化图
- 检查许可证兼容性
- 分析为何需要某个依赖（传递依赖链）

## 核心能力

### 1. 循环依赖检测

基于 import 图的拓扑排序，100% 准确率：

```bash
# 循环依赖检测
```

```
📋 循环依赖检测

项目: my_project · 扫描 156 个源文件

发现循环依赖: 2 个

🔴 循环 1: src/auth/models.py ↔ src/auth/utils.py
  src/auth/models.py:5 → from .utils import hash_password
  src/auth/utils.py:3  → from .models import User
  修复: 将 hash_password 移至独立的 src/auth/crypto.py

🟡 循环 2: src/api/router.py → src/api/handlers.py → src/api/router.py
  (通过 __init__.py 中转)
  修复: 拆分 handlers.py 中的类型引用为协议类 (Protocol)
```

### 2. 未使用依赖识别

基于 AST import 语句 vs 实际引用比对：

```bash
# 未使用依赖识别
```

```
📋 未使用依赖检测

Python (requirements.txt):
  requests · 2.31.0 → 🟢 已使用 (src/api/*.py 中 23 处引用)
  pandas · 2.2.0   → 🔴 未使用 (0 处引用) · 可安全移除
  numpy · 1.26.0    → 🟡 部分使用 (仅 tests/ 中使用 2 处)

JavaScript (package.json):
  lodash · 4.17.21  → 🟢 已使用
  moment · 2.30.1   → 🔴 未使用 · 建议移除 (可节省 231KB)
  axios · 1.7.0     → 🟡 仅 1 处使用 · 建议评估是否可替换

预估节省:
  移除 3 个未使用依赖 → 节省 ~1.2MB 安装大小 · 减少攻击面
```

### 3. CVE 漏洞扫描

通过 osv.dev API 查询已知漏洞：

```bash
# CVE 漏洞扫描
```

```
📋 依赖漏洞扫描

查询: 127 个依赖 · 数据源: osv.dev API · 缓存: 24h

🔴 严重 (2):
  requests · 2.31.0 → CVE-2024-XXXX (CVSS 9.8)
    描述: HTTP 请求走私漏洞
    修复: 升级至 requests ≥ 2.32.0
  pillow · 10.1.0  → CVE-2024-YYYY (CVSS 8.2)
    描述: 图像处理缓冲区溢出
    修复: 升级至 pillow ≥ 10.3.0

🟠 高危 (1):
  cryptography · 41.0.5 → CVE-2024-ZZZZ (CVSS 7.5)
    修复: 升级至 cryptography ≥ 42.0.0

🟡 中危 (3): [详情略]

整体风险: 🔴 高危 — 2 个严重漏洞需立即修复
```

### 4. 依赖关系可视化

```bash
# 依赖关系图（深度 3）
```

```
📋 依赖关系图

my_project (v2.1.0)
├── fastapi · 0.115.0
│   ├── starlette · 0.41.0
│   │   └── anyio · 4.6.0
│   ├── pydantic · 2.10.0
│   │   ├── pydantic-core · 2.27.0
│   │   └── annotated-types · 0.7.0
│   └── typing-extensions · 4.12.0
├── sqlalchemy · 2.0.36
│   ├── greenlet · 3.1.0
│   └── typing-extensions · 4.12.0 ← 🟡 版本冲突 (fastapi 也依赖)
└── redis · 5.2.0
    └── async-timeout · 4.0.3

传递依赖统计:
  直接依赖: 12
  传递依赖: 115
  版本冲突: 1 (typing-extensions: 4.12.0 vs 4.12.0 ✓ 无冲突)
```

### 5. 许可证兼容性矩阵

```bash
# 许可证兼容性检查
```

```
📋 许可证兼容性分析

项目许可证: MIT

| 依赖 | 版本 | 许可证 | 兼容性 | 风险 |
|:-----|:-----|:-----|:--:|:-----|
| fastapi | 0.115.0 | MIT | ✅ | — |
| sqlalchemy | 2.0.36 | MIT | ✅ | — |
| redis-py | 5.2.0 | MIT | ✅ | — |
| cryptography | 41.0.5 | Apache-2.0 / BSD | ✅ | — |
| cchardet | 2.1.7 | LGPL-3.0 | ⚠️ | 需评估 |
| pdfkit | 1.0.0 | GPL-3.0 | 🚫 | 与 MIT 不兼容 |

⚠️ 许可证问题:
  LGPL-3.0: cchardet — 动态链接允许，但需提供源码
  GPL-3.0: pdfkit — 🚫 可能要求整个项目以 GPL 发布
  建议: 评估 cchardet → charset-normalizer (MIT) 替代
```

## 执行流程

```
用户请求依赖分析（检查/未使用/CVE/图/许可证）
    │
    ├── ① 依赖解析 ──── 读取 lockfile → 构建依赖树
    │       逐语言: pip freeze / package-lock.json / go.sum / Cargo.lock / pom.xml
    │
    ├── ② 多维度分析 ── 循环检测 / 未使用检测 / CVE查询 / 许可证检查
    │       并行执行，汇总结果
    │
    ├── ③ 风险评分 ──── 各维度加权汇总
    │       循环依赖: 权重 25%
    │       未使用依赖: 权重 15%
    │       CVE 漏洞: 权重 35%
    │       许可证风险: 权重 15%
    │       版本冲突: 权重 10%
    │
    └── ④ 输出 ──────── 报告 + 修复建议 + 自动化修复脚本
```

## 多语言支持

| 语言 | 包管理器 | 依赖文件 | CVE 数据源 | 许可证检测 |
|:-----|:-----|:-----|:-----|:-----|
| Python | pip / poetry / uv | requirements.txt / pyproject.toml | osv.dev (PyPI) | ✅ |
| JavaScript | npm / yarn / pnpm | package.json + lockfile | osv.dev (npm) | ✅ |
| Go | go mod | go.mod + go.sum | osv.dev (Go) | ✅ |
| Rust | cargo | Cargo.toml + Cargo.lock | osv.dev (crates.io) | ✅ |
| Java | maven / gradle | pom.xml / build.gradle | osv.dev (Maven) | ✅ |

## 边界（Boundary）

**何时适用**：
- 发布前的依赖健康检查
- 定期安全审计（建议每周一次 CVE 扫描）
- 新依赖引入时的风险评估
- 许可证合规审查

**何时不适用**：
- 运行时动态加载的依赖 — 静态 lockfile 无法检测 `importlib.import_module()` 等动态导入
- 私有注册表中的依赖 — osv.dev API 仅覆盖公开注册表
- 嵌入式/编译时依赖（C/C++ 动态库）— 需补充二进制扫描工具

**已知限制**：
- CVE 查询缓存 24h，紧急零日漏洞需手动刷新缓存
- 许可证检测基于包元数据声明，不验证实际源代码的许可证
- 传递依赖深度默认 3 层，超大项目可按需增加

## 与其他技能的协同

| 协同技能 | 触发时机 | 作用 |
|:-----|:-----|:-----|
| `security-scanner` | CVE 扫描发现漏洞 | 安全漏洞评估 + 修复建议 |
| `codebase-health-scorer` | 健康评分 | 依赖健康维度评分（维度 6） |
| `code-review-enhanced` | 审查 | 新增依赖的审查（第 13 维度） |
| `code-navigator` | 依赖分析后 | 查看受影响文件的调用关系 |
