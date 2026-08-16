# @deepseek-ai/dsh-security-guard

[English](README.md) | 中文

这是一个建议性的安全审查，而非面向模型的工具：它从不出现在工具列表中，从不否决或改写调用，只增加一个行为——它监视每个 Agent 的代码写入工具调用（默认 `write` 与 `edit`），对写入载荷运行确定性启发式扫描（硬编码密钥与不安全代码模式），并在每次代码写入突发中注入一次审查通知，携带扫描的具体发现，外加一份提炼的六模式安全清单，用于静态扫描无法判定的语义问题。决定权（修复发现、复核语义模式、还是收尾）完全留给模型。它是 `security-scanner` 技能的可执行核心：在每个代码写入突发上运行确定性的密钥／不安全模式检测，而非等待模型自行触发 `/sec` 命令。决策记录见 [security-guard Agent Note](../../../.agents/notes/implemented/feature/2026-08-14-security-guard.md)。

## 配置

```yaml
- id: security-guard
  name: '@deepseek-ai/dsh-security-guard'
  config:
    include: [write, edit]      # default; tool-name patterns whose payload is scanned
    exclude: []                 # tool-name patterns transparent to the guard
    maxFindings: 6              # default; cap on findings quoted in one review
    snippetChars: 140           # default; cap on a matched line quoted per finding
```

`maxFindings` 与 `snippetChars` 在插件加载时快速失败：任何非整数或小于 1 的值都会抛错，绝不静默回退。`include`/`exclude` 条目支持 `*` 通配符，是调用时对现有工具的谓词，而非注册表条目引用——匹配不到任何已注册工具的模式不是错误。

## 扫描与清单

确定性扫描匹配九个模式，每行一条发现，以 `maxFindings` 封顶，归入两条规则：

- **S1 硬编码密钥**——具有已知格式或命名赋值的凭据字面量：AWS 访问密钥（`AKIA…`）、GitHub 令牌（`ghp_…`／`gho_…`／`ghs_…`／`ghu_…`／`ghr_…`）、LLM API 密钥（`sk-…`／`sk-ant-…`）、`-----BEGIN … PRIVATE KEY-----` 块，或命名为 `apiKey`／`secret`／`password`／`token` 且赋值为 8+ 字符引号字面量。
- **S2 不安全模式**——诱发注入／执行／加密危害的 sink：`eval(`／`exec(`、`shell=True`、`md5(`／`sha1(`、或 `.innerHTML =`。

每次审查还携带完整的六模式安全清单（密钥、注入、执行、加密、输出、访问与信任——映射到 OWASP Top 10 类别），使静态扫描无法判定的语义问题恰好在 Agent 查看新写代码时被呈现。

## 突发语义

- **每次突发一次。** 审查在用户消息之后的第一个受跟踪的代码写入调用上触发；同一轮中后续的 `write`/`edit` 调用静默。标记是 `WeakMap<Agent, boolean>`，因此按 Agent 区分，其生命周期受 Agent 对象约束。
- **未跟踪调用透明。** 被 `include`/`exclude` 排除的调用既不扫描也不重置突发，因此穿插在写入突发中的簿记工具不会抑制审查。
- **载荷选择。** `write` 贡献其 `content`；`edit` 贡献其 `new_string`（被删除的 `old_string` 不审查）。其他载荷形态不可扫描，不产生审查。
- **被拒绝的调用也算。** 检测位于 `tools/post-execute`，对 `tools/pre-execute` 监听器拒绝的调用同样运行。
- **无 Agent 的调用被忽略。** 直接 `ctx.tools.execute()` 的调用者没有可审查的模型。
- **仅内存。** 从持久化恢复的会话以全新的突发标记开始——该守卫是启发式提醒，而非已记录的不变量。

## 审查投递

审查挂载在 post-execute 决策的 `additionalContexts`（source `{kind: 'plugin', plugin: 'security-guard'}`）上，从不替换 `content`：`tool/result` 事件仍保留工具自身的输出以供审计。循环缓冲该上下文，并在该步的工具结果之后作为注入的 `user/message` 追加，因此审查对模型可见、带来源归属、可从会话日志重建且无需新的会话事件。守卫始终经 `next()` 委托，并把其审查前置到下游决策的上下文数组（两种变体都如此——被阻止的调用仍会收到审查）。

## 模型体验

### 带发现的审查

#### 模型看到的内容

在一次突发的第一个 `write`/`edit` 之后，该 Agent 会收到一份列出扫描发现的审查（行、规则、有界片段、指导），随后是六模式清单。

##### 安全审查通知

```markdown
Security guard reviewed the just-written code. Heuristic findings (verify each; the scan is advisory, not a build gate):
- line 1 [S1 hardcoded secret (AWS access key)] `AWS_KEY = "AKIAIOSFODNN7EXAMPLE"` → resolve the credential from the credentials seam or env, never a literal
- line 2 [S2 unsafe pattern (arbitrary exec)] `eval(user_input)` → never eval/exec untrusted input; prefer a safe parser or a fixed allowlist

Re-check the just-written code against the six security failure patterns before continuing:
1. Secrets — …
```

#### Token 影响

每次突发一次审查，受 `maxFindings` 与 `snippetChars` 约束。固定清单不变；只有发现随载荷变化。

#### KV Cache 影响

仅追加；新可见内容位于可复用请求前缀之后，不会使已有 KV-cache 条目失效。

## 已知限制与暂缓事项

- **仅有九个确定性模式**——扫描标记凭据字面量与四类不安全 sink；其余 OWASP 类别（访问控制、错误配置、易受攻击组件、日志记录）以清单形式作为语义指导，而非静态发现。
- **启发式且仅建议**——发现是模式匹配，不是已证实的漏洞；守卫从不阻止，升级为 `block` 尚未实现。
- **不重读文件**——守卫只扫描写入工具调用的参数；经 `bash` 写入的代码（heredoc、`tee`、脚本）不可见，除非其工具被加入 `include`。
- **无熵或 CVE 分析**——高熵字符串检测与依赖 CVE 关联（两者均在 `security-scanner` 技能中）因噪声大或依赖网络而暂缓；凭据格式覆盖了高信号子集。
- **按设计语言无关**——模式为字面量与方法名启发式，因此按语言的 AST/SAST 分析（bandit、eslint-plugin-security、gosec）在需要证据出现前暂缓。
