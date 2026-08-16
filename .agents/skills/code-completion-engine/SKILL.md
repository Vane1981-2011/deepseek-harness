---
name: code-completion-engine
description: 代码补全引擎。基于 tree-sitter AST 上下文 + 项目级符号索引，在对话中提供 上下文感知的代码补全建议。支持 Python/JavaScript/TypeScript/Go/Rust/Java
  6 语言。 This skill should be used when the task involves generating or completing code from a description, refactoring a snippet, or producing tests/docstrings. 填补 在 IDE
  级代码补全 (CR-02) 的核心缺口。
---


# Code Completion Engine — 代码补全引擎

## 触发条件

- 用户用自然语言描述要生成的代码 — 生成对应代码
- 用户给出代码片段要求重构/优化 — 基于上下文改写
- 用户要求为函数生成测试 — 生成测试用例
- 用户要求为函数生成文档注释 — 生成 docstring

## 核心能力

### 1. 上下文感知补全

补全时自动注入三层上下文：

```
用户: 实现一个 JWT token 验证中间件，支持过期检查和角色权限校验

补全引擎处理:
    │
    ├── L1: 当前文件上下文
    │       扫描当前文件: imports, 现有函数签名, 类型定义, 命名风格
    │       检测到: FastAPI app, pydantic BaseModel, 现有 auth.py 的 login 函数
    │
    ├── L2: 项目级符号索引
    │       查询项目符号表: User model, TokenPayload, get_db_session, Permission enum
    │       检测到: User 模型在 models/user.py:12, Permission 枚举在 common/enums.py:8
    │
    └── L3: 风格指纹
            提取: snake_case 命名, type hints 必用, docstring=Google style, async def 模式
            匹配: 项目 87% 函数使用 async def
```

### 2. 补全类型

| 补全类型 | 触发方式 | 示例 |
|:-----|:-----|:-----|
| **函数生成** | `实现 <自然语言描述>` | `实现一个 LRU 缓存装饰器，支持 TTL 过期` |
| **类生成** | `创建类 <自然语言描述>` | `创建类 RedisClient，支持连接池和自动重连` |
| **代码块优化** | 给出代码片段要求重构/优化 | 自动添加类型注解 + 异常处理 + 日志 |
| **测试生成** | 要求为当前函数生成测试 | 为当前函数生成 pytest/jest 测试 |
| **文档生成** | 要求为当前函数生成文档注释 | 为当前函数生成 Google-style docstring |
| **import 补全** | `import <库名>` 补全 | 自动补全常用导入语句 |

### 3. 补全质量门禁

生成后自动验证：

```
补全 → 语法检查 → 类型检查 → 风格检查 → 交付
         ↓失败       ↓失败       ↓失败
         自动修正 ←─── 最多 3 次，失败则标注 [需人工]
```

| 门禁 | 工具 | 阈值 |
|:-----|:-----|:--:|
| 语法正确 | tree-sitter 解析 | 必须通过 |
| 类型正确 | mypy / tsc --noEmit | 必须通过 |
| 风格一致 | ruff / eslint | ≤3 个新违规 |
| 命名一致 | 风格指纹比对 | 匹配项目命名约定 |

## 多语言支持

| 语言 | tree-sitter 语法 | 符号索引 | 补全模板数 |
|:-----|:-----|:--:|:--:|
| Python | `tree-sitter-python` | ✅ 完整 | 25 |
| JavaScript | `tree-sitter-javascript` | ✅ 完整 | 20 |
| TypeScript | `tree-sitter-typescript` | ✅ 完整 | 20 |
| Go | `tree-sitter-go` | ✅ 完整 | 15 |
| Rust | `tree-sitter-rust` | ✅ 完整 | 10 |
| Java | `tree-sitter-java` | ✅ 完整 | 10 |

## 项目符号索引集成

补全引擎依赖 `ast-refactor-engine` 的项目符号索引：

```bash
# 构建索引（项目打开时自动执行）
$AST_PYTHON ~/.dsh/skills/ast-refactor-engine/scripts/symbol_indexer.py --build .

# 查询符号（补全时自动查询）
$AST_PYTHON ~/.dsh/skills/ast-refactor-engine/scripts/symbol_indexer.py --query "User" --lang python
```

**符号索引缓存**：最近 50 个文件的 AST 解析结果缓存，命中率预期 80%，延迟 <500ms。

## 执行流程

```
用户输入 <自然语言描述>
    │
    ├── ① 上下文收集 ──── 当前文件符号 + 项目级符号索引 + 风格指纹
    │
    ├── ② 代码生成 ────── LLM 基于三层上下文生成代码
    │
    ├── ③ 自动验证 ────── 语法 → 类型 → 风格 三门禁
    │       通过 → 交付
    │       失败 → 自动修正（最多 3 次）
    │
    └── ④ 交付 ──────── 展示代码 + 质量报告 + 集成建议
```

## 边界（Boundary）

**何时适用**：
- 需要上下文感知的代码补全（项目风格匹配、类型正确、依赖完整）
- 多语言项目中的跨文件补全
- 重复性代码模板（CRUD/中间件/装饰器等）

**何时不适用**：
- 编辑器内联逐字符补全 — Agent 对话天然延迟 > 编辑器内联延迟
- 纯前端组件布局补全 — 使用 `spa-engineering-guard` 或 `frontend-dev`
- 已有 LSP 完美覆盖的场景 — 优先用 LSP，本引擎作备选

**架构约束**：
- 对话延迟（秒级），非编辑器内联（<300ms）。此为 Agent 架构天花板，不能达到 Copilot 级内联速度。
- 大文件（>5000 行）补全可能超出上下文窗口，需降级为分段补全。

## 与其他技能的协同

| 协同技能 | 触发时机 | 作用 |
|:-----|:-----|:-----|
| `ast-refactor-engine` | 每次补全 | 符号索引查询 + 风格指纹提取 |
| `tdd-workflow` | 生成测试时联动 | 自动生成测试并验证 |
| `docstring-generator` | 生成文档注释时联动 | 生成文档注释 |
| `code-review-enhanced` | 补全后可选 | 对生成的代码执行完整审查 |

## 交付验证清单

- [ ] 语法检查通过 (tree-sitter)
- [ ] 类型检查通过 (mypy/tsc)
- [ ] 风格违规 ≤ 3 个新违规
- [ ] 命名匹配项目约定
- [ ] 依赖引用正确（符号索引验证）
- [ ] 边界情况标注（如适用）
