---
name: code-navigator
description: 代码导航引擎。基于 tree-sitter 符号索引 + Def-Use Chain，提供跳转定义、 查找引用、符号搜索、调用层次图、文件结构概览。支持
  Python/JS/TS/Go/Rust/Java 6 语言。 This skill should be used when the task involves locating definitions, finding references, searching symbols, or mapping call hierarchies in a codebase. 填补 在代码导航 (CR-05) 的核心缺口。
---


# Code Navigator — 代码导航引擎

## 触发条件

- 定位符号定义（函数/类/变量）
- 查找某符号的所有引用位置
- 模糊搜索项目中的符号
- 梳理调用层次图（谁调用/被谁调用）
- 概览文件结构（类/函数/导入列表）或当前文件大纲

## 核心能力

### 1. 符号定义跳转

```bash
# 定位 authenticate 的定义
```

```
📋 符号定义: authenticate

类型: async function
文件: src/auth/authenticator.py
行号: 42-87

签名:
async def authenticate(
    username: str,
    password: str,
    provider: Optional[AuthProvider] = None,
    timeout: int = 30
) -> User:

文档:
    Authenticate user against the configured auth provider.
    ...

复杂度: 12 (🟡 中等)
最近修改: 2026-08-01 (@dev_user · commit a3f8e2c)
```

### 2. 引用查找

```bash
# 查找 authenticate 的引用
```

```
📋 引用: authenticate · 共 8 处

同模块:
  src/auth/__init__.py:15  ← 模块重新导出
  src/auth/router.py:23    ← 路由注册

跨模块:
  src/api/login.py:156     ← authenticate(username, password)
  src/api/admin.py:89      ← authenticate(username, password, provider=ldap)
  src/cli/user.py:42       ← authenticate(username, password, timeout=60)
  tests/test_auth.py:12    ← mock 引用
  tests/test_auth.py:34    ← mock 引用
  tests/test_api.py:78     ← 集成测试

符号搜索:
  authenticate_user (tests/test_auth.py:12)  ← 不同函数，名近
  Authenticator (src/auth/provider.py:22)    ← 相关类
```

### 3. 调用层次图

```bash
# authenticate 的调用层次
```

```
📋 调用层次: authenticate

▲ 调用者 (谁在调用 authenticate):
  ├── api.login.handle_login() ← HTTP POST /login
  ├── api.admin.handle_admin_login() ← HTTP POST /admin/login
  └── cli.user.main() ← CLI 工具

▼ 被调用者 (authenticate 调用了谁):
  ├── db.verify_user() ← 验证用户名/密码
  ├── LdapProvider.authenticate() ← LDAP 外部认证
  ├── token.generate() ← 生成 JWT token
  ├── audit.log() ← 审计日志
  └── rate_limiter.check() ← 速率限制检查
```

### 4. 符号搜索

```bash
# 搜索符号 token.*valid
```

模糊搜索匹配项目符号：

```
📋 符号搜索: "token.*valid" · 匹配 5 个符号

| 符号 | 类型 | 文件 | 匹配度 |
|:-----|:--:|:-----|:--:|
| TokenValidator | class | src/auth/validator.py:22 | ⭐⭐⭐ |
| validate_token | function | src/auth/utils.py:89 | ⭐⭐⭐ |
| token_is_valid | function | tests/test_auth.py:56 | ⭐⭐ |
| TokenValidationError | class | src/auth/exceptions.py:15 | ⭐⭐ |
| RedisTokenValidator | class | src/auth/cache.py:34 | ⭐ |
```

### 5. 文件结构概览

```bash
# authenticator.py 的结构概览
```

```
📋 文件结构: src/auth/authenticator.py · 289 行

导入 (8):
  from datetime import datetime, timedelta
  from typing import Optional, Dict, Any
  from .models import User, AuthProvider
  from .exceptions import AuthError, ValidationError
  ...

类 (2):
  Authenticator (line 22) · 复杂度: 18 · 公开方法: 5
  AuthProvider (line 12) · 复杂度: 5 · 公开方法: 2

函数 (4):
  authenticate (line 42) · 复杂度: 12
  _hash_password (line 88) · 复杂度: 3 [内部]
  _verify_hash (line 102) · 复杂度: 3 [内部]
  validate_credentials (line 120) · 复杂度: 8

类型/常量 (3):
  DEFAULT_TIMEOUT: int = 30 (line 8)
  MAX_ATTEMPTS: int = 5 (line 9)
  AuthResult: TypeAlias (line 10)
```

## 执行流程

```
用户请求代码导航（定义/引用/符号/层次/结构）
    │
    ├── ① 符号解析 ──── 查询项目级符号索引 (预构建, <100ms)
    │
    ├── ② 上下文补充 ── 定义位置 + 类型签名 + 引用列表 + Git blame
    │
    ├── ③ 结构化输出 ── 按导航类型格式化
    │
    └── ④ 可点击跳转 ── 输出文件路径:行号 (编辑器可 Ctrl+Click)
```

## 符号索引架构

基于 `ast-refactor-engine` 的 `symbol_indexer.py`：

```
项目打开时:
    │
    ├── 后台扫描: 遍历所有源文件 → AST 解析 → 提取符号
    │       6 语言自动识别 (按文件扩展名)
    │       10K 符号以下 <10s 完成
    │
    ├── 增量更新: 文件保存时 → 仅更新该文件的符号
    │       <500ms 完成
    │
    └── 查询: 内存索引 + LRU 缓存 → <100ms 响应
```

## 边界（Boundary）

**何时适用**：
- 探索大型/不熟悉的代码库
- Code Review 时理解变更的影响范围
- 重构前分析函数的调用链
- 新人入职快速理解项目结构

**何时不适用**：
- LSP 提供的实时跳转（Cmd/Ctrl+Click）已满足需求 — 优先用 LSP，本引擎作深度分析补充
- 动态语言中通过反射/动态导入的引用 — tree-sitter 静态分析无法追踪

**已知限制**：
- 索引为静态分析，不追踪运行时动态调用（如 `getattr(obj, method_name)()`）
- 符号搜索为模糊匹配，不含语义搜索（"找到所有做认证的函数"需要自然语言理解，非本引擎范围）

## 与其他技能的协同

| 协同技能 | 触发时机 | 作用 |
|:-----|:-----|:-----|
| `ast-refactor-engine` | 每次导航 | 符号索引 + Def-Use Chain |
| `code-review-enhanced` | 审查时 | 变更影响范围分析 |
| `dependency-analyzer` | 梳理调用层次时联动 | 跨模块依赖可视化 |
| `intelligent-hints` | 导航后可触发 | 查看符号的类型/复杂度提示 |
