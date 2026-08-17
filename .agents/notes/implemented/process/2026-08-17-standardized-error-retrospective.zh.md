# Agent Note: 标准化错误复盘

Status: implemented

[English](2026-08-17-standardized-error-retrospective.md) | 中文

## 问题

Agent 在本仓库驱动的改动会反复命中一组不明显、且仓库特有的门禁失败——严格 TypeScript 选项违规、schemastery 字面量联合不匹配、oxlint/knip 规则、双语配对重新同步。每次都当场修复，但没有记录错误类型、根因与预防，因此同样的陷阱在下一次改动中仍会复发。

## 决策

为 Agent 捕获的开发期失败采用标准化复盘：每当某个门禁（`typecheck` / `lint` / `test` / `doc-sync` / `hygiene`）拒绝一次改动，就在本笔记的清单里按四个字段记录——**错误类型**、**根因**、**纠正**、**预防**——并依据根因分析对「纠正措施（修复本次）」与「预防措施（杜绝该类）」的区分。清单即可追溯的知识库；新条目在修复它的同一 PR 中追加进来。

这些是发布前被拦下的开发摩擦，不是事故：postmortem 树继续留给已发布缺陷，而本笔记承载「如何不再命中某条仓库约定」的记录。根因是真正触及用户的新缺陷时，仍归入 `docs/postmortem/`。

## 清单

### E1 — 测试辅助函数遮蔽了 `describe` 全局

- **错误类型**：测试命名冲突。
- **根因**：本地辅助函数命名为 `describe`，遮蔽了导入的 vitest `describe`，使 `describe('suite', …)` 调用了辅助函数并在模块加载时崩溃。
- **纠正**：重命名辅助函数（`describeImage`）。
- **预防**：绝不用 `describe` / `it` / `expect` / `test` / `vi` 命名测试辅助函数。

### E2 — 直接挂载测试里 `ctx.tools` 未定义

- **错误类型**：服务装配顺序。
- **根因**：`ToolRuntime` 构造函数读取 `ctx.systemPrompt`；直接 `ctx.plugin(ToolRuntime)` 不解析插件的 `inject` 列表（那是 Loader 的职责），因此先于 `SystemPrompt` 挂载会使依赖未定义。
- **纠正**：先挂 `SystemPrompt` 再挂 `ToolRuntime`。
- **预防**：工具测试优先用 `mountAgentLoopTestDependencies`；否则按声明 `inject` 的顺序挂载服务。

### E3 — `exactOptionalPropertyTypes` 拒绝

- **错误类型**：严格 TypeScript 选项。
- **根因**：仓库开启 `exactOptionalPropertyTypes`，因此可选字段携带显式 `undefined`（含 `fetch({ signal: undefined })`）无法通过类型检查。
- **纠正**：条件展开 `...(x === undefined ? {} : { x })`；字段必须携带显式 `undefined` 时声明为非可选的 `string | undefined`。
- **预防**：构造带可选字段的对象时用条件展开，绝不直接传 `undefined`。

### E4 — schemastery 字面量联合不匹配

- **错误类型**：配置 schema 类型。
- **根因**：`z.string().default('ollama')` 产出 `Schema<string, string>`，其默认值不可赋值给接口字段 `'ollama' | 'openai'`。
- **纠正**：`z.union(['ollama', 'openai'] as const).default('ollama')`。
- **预防**：`Config` 接口用字面量联合时，schema 用 `z.union([…] as const)` 建模，不用 `z.string()`。

### E5 — oxlint `no-misused-spread` 作用于接口展开

- **错误类型**：lint 规则。
- **根因**：oxlint 保守地把 `{ …config }`（`config` 为接口类型）判定为可能丢失类原型。
- **纠正**：`Object.assign({ default }, config)`。
- **预防**：合并配置对象用 `Object.assign` 或显式字段，而非展开接口类型的值。

### E6 — knip 把新增 `.e2e.ts` 判为 "unused file"

- **错误类型**：依赖/文件审计。
- **根因**：knip 默认测试 glob 不识别 `.e2e.ts` 后缀，使新增 e2e 文件从任何入口都不可达。
- **纠正**：为所属包添加 knip 工作区 entry（`entry: ["tests/**/*.spec.ts", "tests/**/*.e2e.ts"]`）。
- **预防**：任何包新增 `.e2e.ts` 时，在同一改动中补上其 knip 工作区 entry。

### E7 — 重生成后双语配对发散

- **错误类型**：双语文档配对。
- **根因**：重生成英文生成型源（tool/config catalog、event graph）使其审查中文对照过时；且 README 代码块内的行内注释在两种语言间不一致。
- **纠正**：更新 `.zh.md`（代码块字节级一致）并 `verify-translation-pairing --write <pair>`。
- **预防**：任何改动触发生成型文档或 README 时，同步更新中文对照并重录配对；跨语言代码块保持字节级一致。

## 已考虑的替代方案

**把这些记录进 `docs/postmortem/`。** 否决：postmortem 承载带事故范围的已发布缺陷；这些是发布前被门禁拦下的开发摩擦，混入会稀释事故树。

**新建一个门禁或脚本去检测这些陷阱。** 否决：现有门禁已经捕获每一条；缺口在于 Agent 对「最快修法」的知识，这是文档而非更多自动化。

**什么都不记录，依赖门禁重新教学。** 否决：每条陷阱的成本在每次复发时重新支付，而可搜索的清单把纠正/预防路径变成一次查找，而非又一次失败的运行。

## 后果

清单给每条仓库特有的陷阱一个唯一归宿，以可搜索的错误类型为键，使后续改动在命中同一门禁前即可查阅。它是知识库，不是新自动化：现有门禁仍是执行者，本笔记记录最快的纠正与预防路径。无运行时、线格式或落盘格式变化。
