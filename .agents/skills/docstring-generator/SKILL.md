---
name: docstring-generator
description: 文档注释生成器。基于 AST 解析函数签名 + 类型注解 + 函数体逻辑，自动生成 Google/NumPy/Sphinx/JSDoc 四风格文档注释。支持
  Python/JS/TS/Go/Java 5 语言。 This skill should be used when the task involves generating or aligning docstrings for functions, classes, or whole files. 填补 在文档注释生成 (CR-04)
  的核心缺口。
---


# Docstring Generator — 文档注释生成器

## 触发条件

- 为指定函数生成文档注释
- 为指定类和所有公开方法生成文档注释
- 为整个文件生成文档注释
- 为选中代码片段生成注释
- 检测项目现有文档注释风格

## 核心能力

### 1. 四风格支持

| 风格 | 语言 | 示例 | 验证工具 |
|:-----|:-----|:-----|:-----|
| **Google Style** | Python | `Args:\n    name: Description` | `pydocstyle --convention=google` |
| **NumPy Style** | Python | `Parameters\n----------\nname : type\n    Description` | `pydocstyle --convention=numpy` |
| **Sphinx Style** | Python | `:param name: Description` | `pydocstyle --convention=pep257` |
| **JSDoc** | JavaScript/TypeScript | `@param {string} name - Description` | `eslint-plugin-jsdoc` |
| **Go Doc** | Go | `// FuncName does X.` | `go vet` |
| **JavaDoc** | Java | `@param name description` | `checkstyle` |

### 2. 文档质量校验

生成后自动运行合规检查：

```bash
# Python: pydocstyle 验证
pydocstyle --convention=google src/module.py

# JavaScript: eslint-plugin-jsdoc 验证
npx eslint src/module.js --rule 'jsdoc/require-jsdoc: error'

# Go: go vet 验证
go vet ./...
```

**质量门禁**：
| 指标 | 阈值 | 工具 |
|:-----|:--:|:-----|
| 公开 API 注释率 | ≥95% | AST 扫描 + regex |
| 文档风格合规率 | ≥95% | pydocstyle / eslint-plugin-jsdoc |
| 参数文档完整率 | 100%（所有参数有注释） | AST 类型提取 vs 文档参数比对 |
| 返回值文档完整率 | 100%（有返回值的函数必须有 Returns） | AST 返回值检测 |
| 异常文档完整率 | ≥80%（显式 raise 必须文档化） | AST raise 语句检测 |

### 3. 生成示例

```
用户: 为 authenticate 函数生成文档注释

输入函数:
    async def authenticate(
        username: str,
        password: str,
        provider: Optional[AuthProvider] = None,
        timeout: int = 30
    ) -> User:
        """(现有简短注释，将被保留)"""
        ...

生成结果 (Google Style):
    async def authenticate(
        username: str,
        password: str,
        provider: Optional[AuthProvider] = None,
        timeout: int = 30
    ) -> User:
        """Authenticate user against the configured auth provider.

        Verifies credentials against the default database auth provider,
        or an external LDAP/OAuth provider if specified. Supports
        configurable timeout for external provider calls.

        Args:
            username: User's login identifier. Case-insensitive.
            password: User's plain-text password. Will be hashed before
                comparison and never stored in plain text.
            provider: Optional external auth provider. If None, uses
                the default database-backed authentication.
            timeout: Connection timeout in seconds for external
                provider calls. Defaults to 30s.

        Returns:
            Authenticated User object with populated roles and
            permissions. Returns None if credentials are invalid.

        Raises:
            AuthError: If credentials are invalid or provider is
                unreachable. Error code indicates failure reason.
            ValidationError: If username is empty or password is None.

        Example:
            >>> user = await authenticate("admin", "s3cret")
            >>> user = await authenticate(
            ...     "admin", "s3cret",
            ...     provider=LdapProvider("ldap.company.com"),
            ...     timeout=60
            ... )

        Note:
            This function is rate-limited to 5 attempts per minute
            per IP address. See `rate_limiter.py` for configuration.
        """
```

### 4. 风格检测

```bash
# 检测项目文档注释风格
```

自动检测项目现有文档风格：

```
📋 文档风格检测

项目: my_project
检测范围: 156 个文件 · 1,243 个公开函数

| 风格 | 文件数 | 占比 | 示例 |
|:-----|:--:|:--:|:-----|
| Google Style | 98 | 62.8% | `Args:\n    name: Description` |
| Sphinx Style | 23 | 14.7% | `:param name: Description` |
| 无文档 | 35 | 22.4% | 缺少文档注释 |

**推荐**: 统一使用 Google Style（当前多数风格）
**未文档化函数**: 347 个 — 建议对整个文件批量生成
```

### 5. 批量生成模式

```bash
# 为整个模块生成文档注释
# 为 src/auth.py 生成文档注释

# 为整个目录生成文档注释（仅处理公开函数）
# 为 src/api/ 生成文档注释

# 仅生成缺失的文档注释（不覆盖已有）
# 仅为 src/ 中缺失注释的生成
```

*批量生成仍遵循逐函数确认原则（§12.8 逐张确认制）— 生成后展示摘要，用户确认后批量应用。

## 执行流程

```
用户请求生成文档注释（函数/类/文件/目录）
    │
    ├── ① AST 解析 ──── 提取函数签名、类型注解、raise 语句、return 语句
    │
    ├── ② 上下文注入 ── 项目级术语表 + 调用者上下文 + 类型依赖链
    │
    ├── ③ 语义分析 ──── LLM 分析函数体逻辑 → 生成自然语言描述
    │
    ├── ④ 风格匹配 ──── 检测项目现有风格 → 自动适配
    │
    ├── ⑤ 质量校验 ──── pydocstyle/eslint-plugin-jsdoc 合规检查
    │       通过 → 交付
    │       失败 → 自动修正（最多 2 次）
    │
    └── ⑥ 交付 ──────── 展示生成的注释 + 合规报告
```

## 多语言支持

| 语言 | AST 解析 | 类型提取 | 文档风格 | 验证工具 |
|:-----|:-----|:-----|:-----|:-----|
| Python | `ast` 模块 | ✅ 完整 | Google/NumPy/Sphinx | `pydocstyle` |
| JavaScript | tree-sitter | ✅ | JSDoc | `eslint-plugin-jsdoc` |
| TypeScript | tree-sitter | ✅ 完整 | JSDoc + TSDoc | `eslint-plugin-jsdoc` |
| Go | tree-sitter | ✅ | Go Doc | `go vet` |
| Java | tree-sitter | ✅ | JavaDoc | `checkstyle` |

## 边界（Boundary）

**何时适用**：
- 新项目快速建立文档规范
- CI/CD 门禁中自动检查文档完整率
- 外部 API 交付前文档补全
- 遗留代码的文档债偿还

**何时不适用**：
- 已有完整且高质量的文档注释 — 不覆盖已有注释，除非用户显式要求覆盖
- 纯内部工具函数（`_` 前缀）— 默认跳过
- 极度复杂的领域逻辑（如金融计算核心）— 需人工审查 LLM 生成的语义描述

**已知限制**：
- 语义描述由 LLM 生成，复杂业务逻辑可能需要人工审查
- 文档风格检测基于多数原则，如果项目风格不统一，需用户显式指定

## 与其他技能的协同

| 协同技能 | 触发时机 | 作用 |
|:-----|:-----|:-----|
| `ast-refactor-engine` | 每次生成 | AST 解析 + 复杂度分析 |
| `code-completion-engine` | 快速补全时联动 | 快补全模式复用 |
| `code-review-enhanced` | 审查时 | 文档完整度检查（第 12 维度） |
| `codebase-health-scorer` | 健康评分 | 文档完整度评分（维度 5） |
