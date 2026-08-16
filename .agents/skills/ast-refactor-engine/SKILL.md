---
name: ast-refactor-engine
description: AST 级代码重构引擎。基于 Python ast 模块和 tree-sitter 提供 IDE 级安全重构能力： 引用追踪重命名、函数/变量提取、死代码检测、复杂度分析、安全重构校验。
  填补 在 CR-01（IDE级安全重构）的核心缺口。 This skill should be used when the task involves code
  refactoring, renaming, dead code removal, complexity analysis, or any scenario requiring
  AST-level code understanding beyond text-based search-and-replace.
---


# AST Refactor Engine — AST 级代码重构引擎

## 触发条件

- 变量/函数/类重命名（需引用追踪）
- 函数/代码块提取重构
- 死代码检测与清理
- 代码复杂度分析
- 重复代码检测
- 安全重构验证（确保行为不变）

## 能力矩阵

### Python AST 分析（`ast` 模块）

| 能力 | 实现方式 | 安全等级 |
|------|---------|:------:|
| **引用追踪** | 扫描所有 `Name` 节点，构建 def-use chain | 🟢 安全 |
| **函数提取** | 识别可提取的代码块 → 新建函数 → 替换调用 | 🟡 需测试验证 |
| **死代码检测** | 检测 `if False` / `return` 后不可达代码 / 未使用变量 | 🟢 安全 |
| **复杂度分析** | 遍历 AST 计算 Cyclomatic Complexity (McCabe) | 🟢 只读 |
| **导入排序** | 重组 import 语句，移除未使用导入 | 🟡 需检查副作用 |
| **类型注解补全** | 基于函数体推断缺失的类型注解 | 🟡 需人工确认 |

### JavaScript/TypeScript (tree-sitter)

| 能力 | tree-sitter 语法 | 安全等级 |
|------|-----------------|:------:|
| **变量重命名** | 追踪 `identifier` → 所有 `variable_declarator` + `call_expression` | 🟢 安全 |
| **提取组件** | 识别 JSX/模板 → 新建组件函数 | 🟡 需测试 |
| **死代码检测** | 检测未引用导出 / 不可达分支 | 🟢 安全 |
| **Hook 依赖分析** | 分析 `useEffect`/`useMemo` 依赖数组完整性 | 🟢 安全 |

## 执行流程

### ① AST 解析

**内置脚本**：`scripts/ast_analyzer.py`（tree-sitter 引擎，支持 Python / JavaScript / TypeScript）

```bash
# Python 3.13+ venv 路径
AST_PYTHON=~/.dsh/binaries/python/envs/default313/bin/python3

# 复杂度分析
$AST_PYTHON scripts/ast_analyzer.py src/auth.py --complexity

# 死代码检测
$AST_PYTHON scripts/ast_analyzer.py src/auth.py --dead-code

# 引用追踪
$AST_PYTHON scripts/ast_analyzer.py src/auth.py --refs login

# 全量分析
$AST_PYTHON scripts/ast_analyzer.py src/auth.py --all

# Hunk 分析（PR review）
$AST_PYTHON scripts/ast_analyzer.py src/auth.py --hunk 100 150
```

**输出格式**：JSON 结构化报告（可直接作为 code-review-enhanced 输入）

**已验证能力**：

| 能力 | 测试结果 | 示例 |
|------|:------:|------|
| 函数名提取 | ✅ | `complex_function` (14 个字符) |
| 复杂度评分 | ✅ | `complex_function` = 18 (中等风险) |
| 死代码检测 | ✅ | 第 59-60 行 (return 后不可达) |
| 引用追踪 | ✅ | 1 定义 + 2 使用，safe_to_rename=true |

### ①B 统一诊断（多工具并行）

**内置脚本**：`scripts/diagnose.py`（ruff + pyright + bandit + mypy + AST 五工具并行）

```bash
# 全量诊断（5 工具并行，4 workers）
$AST_PYTHON scripts/diagnose.py src/auth.py

# 自动修复（ruff --fix + 标注可修复项）
$AST_PYTHON scripts/diagnose.py src/auth.py --auto-fix

# 输出 JSON（供 CI/CD 或 code-review-enhanced 消费）
$AST_PYTHON scripts/diagnose.py src/auth.py --json report.json

# 并行执行工具链
ruff (lint+auto-fix) | pyright (type check) | bandit (security) | mypy (strict type) | ast (complexity+dead code)
```

**已验证**：

| 场景 | 结果 |
|------|------|
| 5 工具并行耗时 | <5s |
| 自动修复 | unused imports 全部修复，Health Score 95→100 |
| 输出格式 | 结构化终端报告 + JSON 文件 |

### ② 引用追踪 (Def-Use Chain)

```
定义点 (Definition)
    ├── 局部作用域: 函数参数 / 赋值语句
    ├── 全局作用域: 模块级赋值
    └── 导入: import / require

使用点 (Use)
    ├── 直接引用: 变量名出现在表达式中
    ├── 属性访问: obj.attr
    └── 调用: func(args)

重构安全性检查:
    ✅ 所有 Use 点都在重命名范围内 → 安全
    ⚠️ 有 Use 点在当前文件外 → 需手动确认
    ❌ 有 Use 点通过动态名字访问(getattr/eval) → 高风险
```

### ③ 重构执行

**变量重命名**：
```python
# 1. 扫描所有引用点
# 2. 确认无动态访问
# 3. 生成 Edit 操作列表
# 4. 逐文件执行 Edit(replace_all)
```

**函数提取**：
```python
# 1. 识别候选代码块（连续语句，共享局部变量）
# 2. 分析输入/输出变量 → 确定函数签名
# 3. 创建新函数 → 替换原位置为函数调用
# 4. 验证：原逻辑与新函数等效
```

**死代码清理**：
```python
# 1. 检测不可达代码: return/raise/break/continue 后的语句
# 2. 检测无用变量: 赋值后从未读取
# 3. 检测无用导入: import 后从未引用
# 4. 生成清理建议（标注置信度）
```

### ④ 安全验证

重构后自动执行：

```
重构后验证清单:
├── [ ] 原测试套件全部通过
├── [ ] AST 结构对比（重构前后语义等价）
│       └── 重命名: 仅 Name 节点变化，AST 拓扑不变
│       └── 提取: 新函数 + 调用替代原代码块
├── [ ] 类型检查无新增错误 (mypy / tsc)
├── [ ] Linter 无新增警告
└── [ ] 如果任一失败 → 回滚 + 报告
```

## 复杂度分析

### Cyclomatic Complexity (McCabe)

```
复杂度 = E - N + 2P
E = 边数 (控制流)
N = 节点数 (基本块)
P = 连通分量数

评分:
  1-10  🟢 简单，风险低
 11-20  🟡 中等，建议拆分
 21-50  🟠 复杂，必须重构
 51+    🔴 不可维护，重写
```

### 认知复杂度 (Cognitive Complexity)

加分项 (每出现一次加1):
- 嵌套控制流 (if 内嵌套 if/for/while)
- 多逻辑运算符 (&&, ||)
- 递归调用

## 批量重构检查清单

| 重构类型 | 自动化程度 | 人工确认 |
|---------|:--------:|:------:|
| 局部变量重命名 | 100% | 否 |
| 函数/类重命名（单文件） | 100% | 否 |
| 函数/类重命名（跨文件） | 90% | 确认跨文件引用 |
| 死代码删除 | 95% | 确认无副作用 |
| 函数提取 | 80% | 确认函数签名 |
| 重复代码合并 | 70% | 确认语义等价 |
| 模块拆分 | 60% | 确认模块边界 |

---

## 🔧 v2.0 增强：项目级符号索引 + 跨模块重构 + 自动安全锁（追加，不修改原有能力矩阵）

### 项目级符号索引 (Project Symbol Index)

**内置脚本**：`scripts/symbol_indexer.py`（新增）

```bash
$AST_PYTHON scripts/symbol_indexer.py --build /path/to/project
# 输出: symbol_index.json — 全仓库函数/类/变量/类型定义索引

$AST_PYTHON scripts/symbol_indexer.py --query "authenticate" --lang python
# 输出: 所有匹配符号的定义位置 + 引用列表 + 文档字符串
```

**索引结构**：
```json
{
  "symbols": {
    "auth.login": {
      "type": "function",
      "file": "src/auth.py",
      "line": 42,
      "signature": "def login(username: str, password: str) -> User",
      "references": ["src/api.py:156", "src/cli.py:89"],
      "callers": ["api.handle_request", "cli.main"],
      "callees": ["db.verify_user", "session.create"],
      "docstring": "Authenticate user and return User object...",
      "complexity": 8
    }
  },
  "import_graph": { ... },
  "type_graph": { ... }
}
```

**增量更新**：文件保存时仅重新索引变更文件（<500ms），项目打开时全量索引（<10s / 10K 符号）。

### 跨模块引用追踪与影响分析

**新增能力**：跨模块重构前自动生成影响分析报告。

```bash
# 重命名预检：分析跨模块影响面
$AST_PYTHON scripts/symbol_indexer.py --impact-analyze auth.login --rename-to auth.authenticate
```

**影响分析报告模板**：
```markdown
### 重构影响分析: `auth.login` → `auth.authenticate`

| 影响范围 | 文件数 | 引用点 | 风险 |
|:-----|:--:|:--:|:--:|
| 同模块引用 | 1 | 3 | 🟢 自动重命名 |
| 跨模块引用 | 4 | 8 | 🟡 需确认上下文 |
| 外部 API 暴露 | 1 | 2 | 🟠 可能破坏调用方 |
| 动态访问 | — | 0 | 🟢 未检测到 |

**建议**：跨模块引用 8 处将在确认后批量重命名。外部 API 暴露需手动发布弃用通知。
```

### 自动安全验证增强

**对原有 ④ 安全验证清单的升级**（原清单保留，新增自动执行层）：

```bash
# 重构后自动执行（无需手动逐项检查）
$AST_PYTHON scripts/safe_refactor.py --refactor-type rename --target auth.login --new-name auth.authenticate
```

**自动执行流程**：
```
① 生成重构操作列表
② 逐文件执行 Edit
③ 自动运行原有测试套件（如存在）
④ AST 拓扑对比（重构前后语义等价校验）
⑤ 类型检查（mypy / tsc --noEmit）
⑥ Linter 检查
⑦ 任一失败 → 自动回滚 + 输出差异报告
```

### 多语言 tree-sitter 扩展

| 语言 | tree-sitter 语法 | 新增能力 | 安全等级 |
|:-----|:-----|:-----|:--:|
| **Go** | `tree-sitter-go` | 变量/函数重命名、死代码检测、import 追踪 | 🟢 安全 |
| **Rust** | `tree-sitter-rust` | 变量/函数重命名、match 穷举检测、unsafe 标记 | 🟡 部分（生命周期需人工） |
| **Java** | `tree-sitter-java` | 类/方法重命名、import 清理、注解追踪 | 🟢 安全 |

**Go 专项能力**：
| 能力 | 实现方式 | 安全等级 |
|:-----|:-----|:--:|
| 变量重命名 | `identifier` → 所有 `short_var_declaration` + `call_expression` | 🟢 |
| 死代码检测 | 检测未使用变量（`_` 前缀除外）+ 未导出函数引用 | 🟢 |
| 循环依赖检测 | import 图拓扑排序 + 循环检测 | 🟢 |

**Rust 专项能力**：
| 能力 | 实现方式 | 安全等级 |
|:-----|:-----|:--:|
| 函数重命名 | `identifier` → 所有 `call_expression` + `use_declaration` | 🟢 |
| match 穷举检测 | 分析 `match` 表达式是否覆盖所有枚举变体 | 🟢 |
| unsafe 范围标记 | 检测 `unsafe` 块边界 + 影响范围 | 🟡 |

**Java 专项能力**：
| 能力 | 实现方式 | 安全等级 |
|:-----|:-----|:--:|
| 类/方法重命名 | 跨文件 `type_identifier` + `method_invocation` 追踪 | 🟢 |
| import 清理 | 检测未使用 import → 移除 + 通配符展开 | 🟡 |
| 注解分析 | `@Override`/`@Deprecated` 一致性检查 | 🟢 |

### 与 tdd-workflow 的安全锁集成

重构操作完成后，自动触发 `tdd-workflow` 回归测试：

```
ast-refactor-engine 重构完成
    │
    ├── 自动触发 tdd-workflow 回归测试
    │       ├── 全量测试通过 → ✅ 重构安全
    │       ├── 测试失败 → ❌ 自动回滚
    │       └── 无测试覆盖 → ⚠️ 标注 [待验证·无测试]
    │
    └── 生成重构安全报告
```
