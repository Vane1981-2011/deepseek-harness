# Agent Note: 安全守卫

Status: implemented

[English](2026-08-14-security-guard.md) | 中文

## 问题

`security-scanner` 技能（已迁入 `.agents/skills/`）是一个模型必须记得主动调用的知识体：它命名了从未注册的虚构斜杠命令（`/sec scan`、`/sec keys`），其 OWASP Top 10 覆盖依赖于模型在代码提交或合并之前选择触发它。真正确定性且高信号的两类检查——硬编码凭据与注入／执行 sink——恰恰是模型对它刚写出的代码最不可靠自我捕获的部分。harness 已有把提炼技能转化为可执行 loop-hygiene 守卫的 `code-quality-guard` 先例，但没有对应的安全侧守卫。

## 决策

新增 `packages/guard/security-guard`，属于 `guard/` 家族的 loop-hygiene 守卫，也是 `security-scanner` 的可执行核心。它监听 `tools/post-execute` 上的代码写入工具调用（默认 `write` 与 `edit`），对写入载荷（`write` 的 `content`、`edit` 的 `new_string`）运行确定性启发式扫描，并在每次代码写入突发中通过 post-execute 决策的 `additionalContexts` 注入一次建议性审查。

确定性扫描匹配九个模式，每行一条发现，以 `maxFindings` 封顶、以 `snippetChars` 头截断，归入两条规则：

- **S1 硬编码密钥**——具有已知格式或命名赋值的凭据字面量：AWS 访问密钥（`AKIA…`）、GitHub 令牌（`ghp_…`／`gho_…`／`ghs_…`／`ghu_…`／`ghr_…`）、LLM API 密钥（`sk-…`／`sk-ant-…`）、`-----BEGIN … PRIVATE KEY-----` 块，或命名为 `apiKey`／`secret`／`password`／`token` 且赋值为 8+ 字符引号字面量。
- **S2 不安全模式**——诱发注入／执行／加密危害的 sink：`eval(`／`exec(`、`shell=True`、`md5(`／`sha1(`、或 `.innerHTML =`。

每次审查还携带一份提炼的六模式安全清单（密钥、注入、执行、加密、输出、访问与信任——映射到 OWASP Top 10 类别），使静态扫描无法判定的语义问题恰好在 Agent 查看新写代码时被呈现。

守卫是建议性的，从不否决或改写调用，其每次突发一次标记以 `WeakMap<Agent, boolean>` 为键，由用户消息重置。`src/invariant.ts` 伴生注册无运行时检查（审查状态私有于单个 post-execute 监听器），符合 `verify-package-invariants` 门禁要求的空安装器约定。

## 已考虑的替代方案

**仅保留 `security-scanner` 技能。** 一个模型必须记得触发的知识体，正是它要防止的失败；守卫在代码写出的那一刻结构化地触发，而那也正是模型仍可低成本修复发现的时刻。

**把检查并入 `code-quality-guard`。** 两个守卫共享突发／管线骨架，但信号与受众不同：质量失败（单位／量级、字符串替换解析）是正确性风险，而安全发现是凭据暴露与注入危害，具有不同的清单与不同的升级姿态。单个插件会模糊二者，并强制两套模式共用一个配置面。

**在发现上阻止。** `PostToolDecision` 支持 `block`，但扫描是启发式的（模式匹配而非已证实的漏洞，且有承认的误报如测试夹具）；误阻止会卡住循环，因此守卫保持建议性，清单承载语义检查。

**增加熵检测与 CVE 关联。** 高熵字符串检测在无长度／位置上下文时噪声大，依赖 CVE 关联又依赖网络；二者保留在 `security-scanner` 技能中作为按需分析。已知凭据格式确定性地覆盖了高信号子集。

## 后果

守卫在每个 profile 的 base bundle patch 中挂载一次，每次突发注入一条有界审查，与 `code-quality-guard`（质量）并排且发现零重叠。`security-scanner` 技能保留为非确定性工作的按需入口（SAST 工具链、边界分析、CVE 关联）。该改动不改变任何工具 schema、线格式或持久会话格式。
