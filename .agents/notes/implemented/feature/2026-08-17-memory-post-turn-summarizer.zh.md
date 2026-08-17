# Agent Note: 轮后记忆摘要器

Status: implemented

[English](2026-08-17-memory-post-turn-summarizer.md) | 中文

## 问题

`memory-context` 只有在模型调用 `memory_remember` 时才能持久化笔记，因此除非模型记得写，否则常规决策与偏好都会丢失。[memory-context Agent Note](2026-08-14-memory-context.md) 曾以「会在没有所有者决策的情况下改变模型可见输出与 token 预算」为由推迟自动抽取。现在修正该决策：免手动记忆值得一次可选开启、尽力而为的辅助调用。

## 决策

为 `packages/context/memory-context` 扩展一个可选开启的轮后合并器。新增配置 `summarize`（`enabled` 默认 false，另有 `provider`/`model`/`maxTranscriptChars`/`maxNotes`/`maxConsolidateNotes`/`maxEntitiesPerNote`）：

- **钩子**——开启时，`ctx.on('agent/turn-stopping', …)` 监听器在每个已完成轮次运行（该钩子只为正常结束的轮次触发，绝不因中止/错误轮次触发）。
- **转录**——监听器自该轮的 `turn/start` 起抽取模型可见表面（用户、助手与工具结果文本），跳过本插件自己的注入快照以免记忆被重复摘要，并受 `maxTranscriptChars` 约束。
- **调用**——一次 `ctx.llm.stream()`，合并指令作为系统槽、最近 `maxConsolidateNotes` 条笔记在指令中编号、转录作为用户消息，路由到显式 `provider`/`model`，否则用 Agent 的路由头，再否则用 Agent 选项。输出上限 `1024`；`purpose: 'memory'` 将其标记为廉价合并，DeepSeek 适配器据此映射为 `thinking: disabled`（不烧全量推理）。
- **解析**——把补全解析为 `{"text", "tags", "entities", "refines"}` 的 JSON 数组（防御式：优先提取 ```json 围栏，否则取首个平衡 `[...]` 并跳过字符串内的 `]`，`JSON.parse`、逐项校验、`text` 限 500 字符、`tags` 限 8 个、`entities` 限 `maxEntitiesPerNote` 个名/值对）。
- **合并**——`refines` 的 1-based 索引（指向合并窗口）用合并后的文本替换被引用的笔记；否则精确（大小写不敏感、去首尾空白）匹配会就地重申（刷新时间戳、合并标签与实体），或追加新笔记。匹配失败的 `refines` 索引降级为 upsert。`maxEntries` 截断仍然生效。
- **实体**——每条笔记携带同一次调用抽取的可选扁平 `{"name", "value"}` 实体；`memory_recall` 除文本与标签外还匹配实体名/值。
- **尽力而为**——转录为空、路由缺失、非 `stop` 结束或解析失败都不追加任何内容并记录警告；监听器绝不向轮次抛错。

zhixi profiles（`cordis.patch.yml`、`global.cordis.yml` 与已安装的 home patch）以 `summarize.enabled: true` 开启。`maxTranscriptChars`/`maxNotes`/`maxConsolidateNotes`/`maxEntitiesPerNote` 在开启且非正时于加载阶段快速失败。

## 已考虑的替代方案

**只保留显式 `memory_remember`。**（现已）否决：它有损——模型从未提及的决策会丢失——而可选开关加上受约束的转录/输出上限使成本显式且可审计。

**独立的摘要器服务或插件。** 轮后摘要器只有一个消费者（本插件）且无独立生命周期，因此 `memory-context` 内的私有助手已足够；公开缝会是无用的抽象。

**不 await 地即发即弃。** 否决：在 `agent/turn-stopping` 内 await 调用使持久化在轮次关闭时确定，且让测试可观察；信号仍会在调用方中止时取消它。

**基于文本的 `refines` 目标。** 否决：让模型回显既有笔记的精确文本来命名合并目标会招致转述漂移；1-based 索引对模型更易产出，插件再把它解析回笔记文本，因此错误索引会安全降级。

**抽取后再做一次独立合并调用。** 否决：一次同时看到转录与窗口的合并调用，能在单趟内完成合并、细化与实体抽取；第二次合并调用会翻倍每轮成本却无额外确定性。

**用嵌入做语义相似度而非 LLM 判定。** 否决：摘要器手上已有 LLM，其判定还能产出合并文本；嵌入需引入向量存储与距离阈值，却写不出合并本身。

## 后果

开启合并器会为每个已完成轮次增加一次有界的辅助模型调用（转录至多 `maxTranscriptChars`、既有笔记至多 `maxConsolidateNotes` 条、输出至多 `1024` token），换取免手动、已合并、带实体标签的记忆。未开启的表面行为与之前完全一致。无工具 schema、线格式或会话日志格式变化；存储仍是会话日志旁的纯 JSONL 文件，带可选的每笔记 `entities` 字段（旧读者会忽略）。
