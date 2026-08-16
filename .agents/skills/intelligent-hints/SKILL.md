---
name: intelligent-hints
description: 智能提示引擎。提供类型推断、参数提示、调用示例、复杂度警告、潜在 Bug 模式预警。 基于 tree-sitter AST + mypy/pyright/tsc
  类型系统，为选中代码块生成上下文感知的智能提示。 This skill should be used when the task involves inferring types, providing usage examples, or flagging risky patterns in a code snippet. 填补 在 IDE 级智能提示
  (CR-03) 的核心缺口。
---


# Intelligent Hints — 智能提示引擎

## 触发条件

- 对某个代码片段获取类型/参数/复杂度提示
- 对某个函数获取智能提示
- 推断某表达式的类型
- 获取某函数的调用示例和最佳实践
- 扫描文件中的高风险代码模式

## 核心能力

### 1. 类型推断提示

基于 mypy/pyright/tsc 的类型系统，生成完整类型信息：

```
用户: 分析 process_data 函数

提示输出:
┌─────────────────────────────────────────────────────────┐
│ 📋 process_data                                          │
│                                                          │
│ 文件: src/utils/processor.py:42                          │
│ 签名: def process_data(                                  │
│           data: List[Dict[str, Any]],                    │
│           config: Optional[ProcessConfig] = None         │
│       ) -> ProcessResult:                                │
│                                                          │
│ 返回类型: ProcessResult (定义于 src/models/result.py:15)  │
│   - success: bool                                        │
│   - items: List[ProcessedItem]                           │
│   - errors: List[str]                                    │
│                                                          │
│ 参数约束:                                                 │
│   data: List length 1-1000 (超出会触发 ValidationError)    │
│   config: None → 使用默认配置 (config/default.yaml)       │
│                                                          │
│ 复杂度: 12 (🟡 中等) | 行数: 45                          │
│ 调用者: api.handle_upload (src/api.py:156)                │
│          cli.batch_process (src/cli.py:89)                │
└─────────────────────────────────────────────────────────┘
```

### 2. 调用示例生成

```bash
# 获取 authenticate 的调用示例
```

```
📋 调用示例: authenticate

# 基本用法
from src.auth import authenticate
user = authenticate(username="admin", password="s3cret")

# 带可选参数
user = authenticate(
    username="admin",
    password="s3cret",
    provider=LdapProvider(server="ldap.company.com"),
    timeout=30  # seconds
)

# 错误处理
try:
    user = authenticate(username, password)
except AuthError as e:
    logger.error(f"Auth failed: {e.code} - {e.message}")
    raise HTTPException(status_code=401)
```

### 3. 潜在 Bug 模式预警

```bash
# 扫描 src/api.py 的高风险代码模式
```

自动扫描以下模式：

| # | 模式 | 检测规则 | 严重度 | 示例 |
|:--:|:-----|:-----|:--:|:-----|
| 1 | **None 未处理** | 函数返回 `Optional[X]`，调用处无 `None` 检查 | 🟠 | `user.name` 但 `user` 可能为 `None` |
| 2 | **异常吞噬** | `except: pass` 或 `except Exception: pass` | 🔴 | 静默吞掉所有异常 |
| 3 | **资源未关闭** | `open()` 无 `with` / `close()` | 🟠 | 文件句柄泄漏 |
| 4 | **可变默认参数** | `def f(x=[])` | 🟡 | 经典 Python 陷阱 |
| 5 | **锁顺序不一致** | 多处 `acquire(A)` 然后 `acquire(B)` 但有一处反过来 | 🔴 | 潜在死锁 |
| 6 | **SQL 拼接** | `f"SELECT * FROM {table}"` | 🔴 | SQL 注入风险 |
| 7 | **不安全的反序列化** | `pickle.loads(user_input)` | 🔴 | RCE 风险 |
| 8 | **弱随机数** | `random.randint()` 用于安全场景 | 🟠 | 应用 `secrets` 模块 |

### 4. 性能提示

```
📋 性能提示: fetch_users

⚠️ 检测到 N+1 查询模式:
   for user in users:                    ← 第 42 行
       orders = db.query(Order)          ← 第 43 行 · 循环内查询
           .filter(Order.user_id == user.id)

   影响: users=100 → 101 次查询 (1+100)
   建议: orders = db.query(Order).filter(Order.user_id.in_(user_ids))
         预加载所有订单 → 1+1 次查询

⚡ 预期提升: ~95% 查询减少 (101→2)
```

## 执行流程

```
用户请求对 <目标> 智能提示
    │
    ├── ① 解析目标 ──── 函数名 / 表达式 / 文件路径
    │
    ├── ② 上下文收集 ── AST 解析 + 类型推断 + 符号索引查询 + 调用图分析
    │
    ├── ③ 多维度分析 ── 类型/参数/复杂度/Bug模式/性能/安全
    │
    └── ④ 输出提示 ──── 结构化展示 + 修复建议 + 置信度标注
```

## 类型推断准确率

基于项目级类型图（mypy/pyright/tsc daemon 模式增量更新）：

| 推断类型 | 准确率 | 置信度 |
|:-----|:--:|:--:|
| 函数返回类型 | ≥95% | H |
| 参数类型 | ≥90% | H |
| 变量类型 | ≥85% | M |
| 泛型类型 | ≥80% | M |
| 动态类型 (Any/unknown) | 标注为 [动态类型] | L |

## 多语言支持

| 语言 | 类型系统 | 类型推断 | 模式检测 |
|:-----|:-----|:--:|:--:|
| Python | mypy + pyright | ✅ | 8 条模式 |
| JavaScript | tsc (--noEmit) | ✅ | 6 条模式 |
| TypeScript | tsc strict | ✅ | 8 条模式 |
| Go | go vet + staticcheck | ✅ | 5 条模式 |
| Rust | rustc --check | ⚠️ 生命周期推断受限 | 4 条模式 |
| Java | javac + spotbugs | ✅ | 5 条模式 |

## 边界（Boundary）

**何时适用**：
- 探索不熟悉的代码库（类型推断 + 调用链展示）
- 调试类型相关 Bug（类型不匹配、None引用）
- Code Review 前的自检（风险模式扫描）
- 新人入门项目（理解函数签名和调用方式）

**何时不适用**：
- LSP 已提供实时悬停提示的编辑器场景 — 本引擎适合深度分析而非实时悬停
- 纯运行时类型分析 — 本引擎基于静态分析

## 与其他技能的协同

| 协同技能 | 触发时机 | 作用 |
|:-----|:-----|:-----|
| `ast-refactor-engine` | 每次提示 | AST 解析 + 符号索引 + 复杂度分析 |
| `code-review-enhanced` | 扫描高风险模式时联动 | 安全/性能反模式交叉验证 |
| `dependency-analyzer` | 类型跨模块推断 | 依赖图查询 |
| `profiling-pipeline` | 分析热点函数时联动 | 热点函数性能分析 |
