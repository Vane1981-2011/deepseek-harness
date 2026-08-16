# @deepseek-ai/dsh-code-quality-guard

[English](README.md) | 中文

这是一个仅提供建议的代码质量复核，而非面向模型的工具：它不会出现在工具列表中，不会否决或改写调用，只增加一种行为。它监视每个 agent（智能体）的代码写入工具调用（默认为 `write`／`edit`），对刚写入的载荷执行确定性的启发式扫描，检测两类高信号失败模式（固定标签的字符串替换解析、硬编码单位/量级），并在每次代码写入突发（burst）中注入一次复核通知，内容为扫描的具体发现，外加一份精炼的六类模式检查清单，用于静态扫描无法判定的语义问题。究竟是修复发现、复查某条语义模式还是结束任务，仍完全由模型决定。决策记录见 [code-quality-guard Agent Note](../../../.agents/notes/implemented/feature/2026-08-14-code-quality-guard-and-superpowers-skills.md)。

## 配置

```yaml
- id: code-quality-guard
  name: '@deepseek-ai/dsh-code-quality-guard'
  config:
    include: [write, edit]      # default; tool-name patterns whose payload is scanned
    exclude: []                 # tool-name patterns transparent to the guard
    maxFindings: 6              # default; cap on findings quoted in one review
    snippetChars: 140           # default; cap on a matched line quoted per finding
```

插件加载时，`maxFindings` 和 `snippetChars` 会对错误配置快速失败：非大于等于 1 的整数都会抛出错误，绝不静默回退。`include`／`exclude` 条目支持 `*` 通配符，并针对调用时实际存在的工具执行谓词判断，而不是引用注册表条目；与当前任何已注册工具都不匹配的模式并非错误。

## 扫描与检查清单

确定性扫描匹配两类模式，每行最多一条发现，受 `maxFindings` 约束：

- **R2.2 字符串替换解析**：`.replace('标签', …)`，首参数为字符串字面量。用替换固定标签来提取结构，假设了标签的精确形态；正则或字段解析器才能经受标签变化。
- **R3.1 硬编码量级**：常见单位量级的裸数字字面量（`10000`、`100000`、`1000000`、`1000000000` 及其下划线形式）。内联写死的换算因子隐藏了一次单位换算，应当命名并从权威来源取值。

每次复核还附带完整的六类模式检查清单（硬编码、边界锚定匹配、单位/口径归一化、结构优先解析、验证校准、语义对齐），使静态扫描无法判定的语义问题，恰好在模型查看刚写的代码时被提出来。

## 突发语义

- **每次突发一次。** 复核在用户消息之后第一次受跟踪的代码写入调用时触发；同一回合内后续的 `write`／`edit` 调用保持静默。该标志是一个 `WeakMap<Agent, boolean>`，因此按 agent 隔离，其生命周期受 agent 对象约束。
- **不受跟踪的调用对突发透明。** 被 `include`／`exclude` 排除的调用既不扫描也不重置突发，因此写入突发中穿插的记录类工具不会抑制复核。
- **载荷选择。** `write` 提供其 `content`；`edit` 提供其 `new_string`（被删除的 `old_string` 不参与复核）。其余载荷形态不可扫描，不产生复核。
- **被拒绝的调用也计数。** 检测位于 `tools/post-execute`；即便调用被 `tools/pre-execute` 监听器拒绝，该事件也会运行。
- **忽略没有 agent 的调用。** 直接调用 `ctx.tools.execute()` 的调用方没有需要复核的模型。
- **仅驻留内存。** 从持久化恢复的会话会从全新的突发标志开始：guard 是启发式提醒，并非有日志记录的不变量。

## 复核传递

复核通过 post-execute 决策中的 `additionalContexts`（来源为 `{kind: 'plugin', plugin: 'code-quality-guard'}`）传递，绝不替换 `content`；用于审计的 `tool/result` 事件仍保留工具自己的输出。循环会缓冲这段上下文，并在该步骤的工具结果之后将其作为注入的 `user/message` 追加，因此复核对模型可见、带有来源归属，并且无需增加会话事件即可从会话日志重建。guard 始终通过 `next()` 委派，并将自己的复核放在下游决策的上下文数组之前（两种结果都适用：被阻止的调用也会收到复核）。

## 模型体验

### 带发现的复核

#### 模型看到的内容

在每个突发的第一次 `write`／`edit` 之后，对应 agent 会收到一份复核，列出扫描发现（行号、规则、截断片段、指引），随后是六类模式检查清单。

##### 审查通知

```markdown
Code-quality guard reviewed the just-written code. Heuristic findings (verify each; the scan is advisory, not a build gate):
- line 1 [R3.1 hardcoded scale] `const scale = 1000000;` → name the unit/scale factor as a sourced constant; align units before cross-source comparison
- line 2 [R2.2 string-replace parse] `const year = title.replace("年度报告", "");` → extract structured values with a regex or parser, not a fixed-label string replace

Re-check the just-written code against the six code-quality failure patterns before continuing:
1. Hardcoding — …
```

#### Token 影响

每次突发一次复核，受 `maxFindings` 和 `snippetChars` 约束。固定检查清单是常量；只有发现随载荷变化。

#### KV Cache 影响

仅追加；新出现的内容位于可复用请求前缀之后，不会使现有 KV Cache 条目失效。

## 已知限制与暂缓事项

- **仅两项确定性检查**：扫描标记字符串替换解析与硬编码量级；其余四项模式（通用硬编码、边界锚定、结构优先解析、验证校准）作为语义指引随检查清单传递，而非静态发现。
- **启发式且仅提供建议**：发现是模式匹配，并非已证实的缺陷；guard 从不阻止调用，也未实现升级为 `block`。
- **不重读文件**：guard 只扫描写入工具调用的参数；通过 `bash` 写入的代码（heredoc、`tee`、脚本）不可见，除非把该工具加入 `include`。
- **压缩（compaction）不会重置突发**：跨越压缩检查点的突发会保持其标志。
- **刻意语言无关**：模式为方法名与字面量的启发式；能提高精度的按语言 AST 分析，在出现需求证据前暂缓。
