---
name: security-scanner
description: 安全扫描引擎。基于 OWASP Top 10 + CWE 映射 + SAST 规则库，提供代码级 安全漏洞检测、硬编码密钥扫描、依赖 CVE
  关联、安全边界分析。集成 bandit/eslint-plugin-security/ gosec 三种 SAST 工具。支持 Python/JS/Go/Java
  4 语言。 This skill should be used when the task involves a security audit, secret/credential scan, vulnerability check, or security-boundary review of code. 填补 在安全扫描 (CR-07)
  的核心缺口。
---


# Security Scanner — 安全扫描引擎

## 触发条件

- 全量安全扫描（代码 + 依赖 + 配置）
- 硬编码密钥/令牌/密码检测
- 安全边界分析（认证/授权/加密/输入验证/输出编码）
- OWASP Top 10 逐项检查
- 增量安全扫描（仅扫描 git diff 变更）

## 核心能力

### 1. OWASP Top 10 逐项检查

| # | OWASP 类别 | 检测规则数 | 示例规则 | 严重度 |
|:--:|:-----|:--:|:-----|:--:|
| A01 | 访问控制失效 | 5 | 未授权的端点/缺少权限装饰器 | 🔴 |
| A02 | 加密失效 | 5 | 弱算法(MD5/SHA1)/硬编码密钥/弱随机数 | 🔴 |
| A03 | 注入 | 8 | SQL注入/命令注入/LDAP注入/XPath注入 | 🔴 |
| A04 | 不安全设计 | 5 | 缺少速率限制/缺少CSRF保护 | 🟠 |
| A05 | 安全配置错误 | 5 | DEBUG模式开启/默认密码/CORS宽松配置 | 🟠 |
| A06 | 易受攻击的组件 | 4 | CVE关联的依赖版本 | 🔴 |
| A07 | 认证失败 | 5 | 弱密码策略/会话固定/无MFA | 🔴 |
| A08 | 软件和数据完整性 | 4 | 不安全的反序列化/未验证的依赖 | 🔴 |
| A09 | 日志和监控失败 | 3 | 敏感信息记录/无审计日志 | 🟡 |
| A10 | SSRF | 3 | 未验证的URL获取/内部地址访问 | 🟠 |

**总计**: ≥50 条检测规则，覆盖 OWASP Top 10 全部 10 类别。

### 2. 硬编码密钥检测

```bash
# 硬编码密钥检测
```

```
📋 硬编码密钥检测

扫描范围: 156 个文件 · 匹配 3 项

🔴 高危 (2):
  src/config.py:12
    AWS_SECRET_ACCESS_KEY = "wJalrXUtn..."  ← 硬编码 AWS 密钥
    建议: 使用环境变量或 AWS Secrets Manager

  src/api/client.py:8
    API_TOKEN = "sk-abc123..."  ← 硬编码 API Token
    建议: 使用 .env 文件 + python-dotenv

🟡 疑似 (1):
  tests/test_auth.py:56
    test_password = "test123"  ← 测试文件中的假密码，可能安全
    建议: 确认是否为测试专用假数据
```

**检测规则**：
- 正则模式匹配：AWS Key / GitHub Token / OpenAI Key / JWT Secret / 数据库密码 / 私钥
- 熵检测：高熵字符串（疑似密钥）
- 已知格式验证：AWS ARN / JWT 结构 / SSH 私钥头部

### 3. 安全边界分析

```bash
# 安全边界分析
```

自动识别 5 个安全边界并聚焦扫描：

```
📋 安全边界分析

安全边界 1: 认证边界
  识别: src/auth/authenticator.py:42 · src/api/middleware/auth.py:12
  检查项:
    ✅ 密码哈希: bcrypt (cost=12)
    ⚠️ 会话管理: JWT 未设过期时间 (src/auth/token.py:34)
    ✅ 速率限制: 5次/分钟 (src/api/middleware/rate_limit.py:22)

安全边界 2: 授权边界
  识别: src/api/admin.py:23 · src/api/user.py:56
  检查项:
    ⚠️ /admin/users 端点缺少权限检查 (src/api/admin.py:89)
    ✅ RBAC 角色检查存在 (src/auth/permissions.py:15)

安全边界 3: 输入验证边界
  识别: src/api/*.py (8 个 API 端点)
  检查项:
    ✅ FastAPI pydantic 模型验证
    ⚠️ src/api/upload.py:45 文件类型未白名单限制

安全边界 4: 加密边界
  识别: src/crypto/encrypt.py · src/crypto/hash.py
  检查项:
    ✅ AES-256-GCM 加密
    ✅ TLS 1.3 配置
    ❌ src/legacy/old_crypto.py:12 使用 DES (已废弃)

安全边界 5: 输出编码边界
  识别: src/web/templates/*.html
  检查项:
    ✅ Jinja2 自动转义启用
    ⚠️ src/web/api.py:78 返回原始 HTML (可能 XSS)
```

### 4. 增量安全扫描

```bash
# 增量安全扫描
```

```
📋 增量安全扫描

变更范围: 3 files · +156/-42

🔴 新引入的阻断问题 (1):
  src/api/admin.py:89
    规则: OWASP A01 — 缺少权限装饰器
    代码: @app.get("/admin/users")  ← 缺少 @require_admin
    修复: 添加 @require_admin 装饰器

🟠 新引入的警告 (2):
  src/utils/parser.py:34
    规则: OWASP A03 — XML 外部实体 (XXE) 未禁用
    修复: parser = etree.XMLParser(resolve_entities=False)
```

### 5. SAST 工具链集成

三工具并行扫描，结果汇总：

```bash
# 并行执行
bandit -r src/ -f json -o bandit_report.json &           # Python
npx eslint src/ --rule 'plugin:security/recommended' &    # JavaScript
gosec -fmt=json -out gosec_report.json ./... &            # Go
wait
```

| 工具 | 语言 | 规则数 | 误报率 |
|:-----|:-----|:--:|:--:|
| bandit | Python | 70+ | 15% |
| eslint-plugin-security | JavaScript | 15+ | 10% |
| gosec | Go | 30+ | 12% |
| semgrep (补充) | 多语言 | 80+ | 20% |

## 执行流程

```
用户请求安全扫描
    │
    ├── ① 范围确定 ──── 全量扫描 / 增量扫描 (git diff)
    │
    ├── ② 并行扫描 ──── bandit + eslint + gosec + 自定义规则
    │       增量 <5s · 全量按项目大小
    │
    ├── ③ 结果汇聚 ──── 去重 + 去误报 + 严重度排序
    │
    ├── ④ OWASP 映射 ── 每个问题映射到 OWASP Top 10 类别
    │
    ├── ⑤ 修复建议 ──── 逐问题生成具体修复代码
    │
    └── ⑥ 门禁判定 ──── 🔴 阻断项 >0 → 🚫 阻断交付
```

## 门禁规则

| 条件 | 动作 |
|:-----|:-----|
| 🔴 严重问题 (OWASP A01-A03/A06-A08) ≥ 1 个 | 🚫 阻断交付/PR 合并 |
| 🟠 高危问题 (OWASP A04-A05/A10) ≥ 3 个 | 🚫 阻断 |
| 🟡 中危问题 (OWASP A09) ≥ 5 个 | ⚠️ 警告 |
| 增量扫描引入新 🔴 问题 | 🚫 阻断 |

## 多语言支持

| 语言 | SAST 工具 | CVE 查询 | 密钥检测 | 安全边界 |
|:-----|:-----|:-----|:--:|:--:|
| Python | bandit + semgrep | ✅ (dependency-analyzer) | ✅ | ✅ |
| JavaScript/TypeScript | eslint-plugin-security | ✅ | ✅ | ✅ |
| Go | gosec + govulncheck | ✅ | ✅ | ✅ |
| Java | spotbugs + OWASP dependency-check | ✅ | ✅ | ✅ |

## 边界（Boundary）

**何时适用**：
- 代码提交前/PR 创建时的自动安全门禁
- 发布前的安全审计
- 第三方依赖引入时的安全评估
- 合规审计前的自查

**何时不适用**：
- 运行时渗透测试 — 本引擎为静态分析，不覆盖运行时漏洞
- Web 应用的动态扫描（SQLi/XSS 实战验证）— 需补充 DAST 工具（如 OWASP ZAP）
- 二进制/固件安全分析 — 需补充专用工具
- 社会工程学/物理安全评估

**已知限制**：
- SAST 工具存在误报率（bandit ~15%, gosec ~12%），标注置信度供人工判断
- CVE 查询依赖 `dependency-analyzer` 的 osv.dev 缓存（24h），紧急零日需手动刷新
- 自定义加密算法的安全性无法自动评估，标记为 [需人工·密码学审查]

## 与其他技能的协同

| 协同技能 | 触发时机 | 作用 |
|:-----|:-----|:-----|
| `dependency-analyzer` | CVE 扫描 | 依赖漏洞数据源 |
| `code-review-enhanced` | PR 审查 | 安全维度审查（第 2/8 维度）+ 红色警戒 R1 |
| `predictive-bug-detection` | 发布前 | 安全反模式维度（维度 5） |
| `rca-structured-debugging` | 安全事件 | 安全漏洞 RCA 追踪 |
| `jiying` | 治理审计 | 宪法即代码合规检查 |
