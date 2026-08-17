# Agent Note: 跨会话记忆上下文

Status: implemented

[English](2026-08-14-memory-context.md) | 中文

## 问题

专属 Agent 的身份只有 persona 深度：`dsh --profile zhixi` 设置了静态 persona，但新会话对上一会话的偏好、决策或在途工作没有记忆。迁移的 `context-manager` 技能描述了读写用户文件（`~/Desktop/上下文/上下文文档.md`），但只是模型必须记得调用的正文；`knowledge-graph-memory` 技能描述了图谱升级路径却无支撑能力。会话持久化（`dsh-session-persistence-jsonl`）保存了每个会话的日志，却不跨会话携带事实。

## 决策

新增 `packages/context/memory-context`，属于 `context/` 家族的请求上下文插件（`toolchain-context` 的兄弟）。它拥有一个追加式 JSONL 存储（默认 `<dsh home>/memory.jsonl`，可配 `file`），贡献两种行为：

- **注入**——在会话第一步读取存储，把最新笔记（受 `maxInjectChars` 约束）作为 `snapshot` 形式的上下文消息前置，每个 Agent 一次，用 `WeakMap<Agent, boolean>` 标记。
- **工具**——`memory_remember`（持久化一条带可选标签的笔记）与 `memory_recall`（对笔记文本与标签做子串搜索），让模型显式地构建与查询记忆。

存储是纯 JSONL（每行 `{ts, text, tags}`）；缺失或损坏的行按空/跳过处理，绝不报错。超出 `maxEntries` 时重写文件保留最新笔记。`maxInjectChars` 与 `maxEntries` 在加载时快速失败。invariant 伴生不注册运行时检查：存储是外部文件状态，不是包所有的事件流或快照。

## 已考虑的替代方案

**用 `mcp-memory` 示例的外部记忆服务器。** MCP 后端为当前规模的小型本地笔记列表增加了网络/进程依赖与独立守护进程；本地 JSONL 存储是零依赖的第一版。

**现在就建知识图谱记忆缝。** 实体/关系与影响分析需要图谱存储加查询面；扁平笔记覆盖专属 Agent 当前需求（偏好+决策），`knowledge-graph-memory` 记录了需要结构化召回时的升级路径。

**在轮末自动抽取记忆。** 自动持久化决策的轮后摘要器会在没有显式所有者决策的情况下改变模型可见输出与 token 预算；显式 `memory_remember` 让持久化由模型驱动、可审计。这一立场后来被修正：一个可选开启、尽力而为的摘要器已在 [轮后记忆摘要器 Agent Note](2026-08-17-memory-post-turn-summarizer.md) 中落地。

## 后果

zhixi profile 挂载 `memory-context`，因此 `dsh --profile zhixi` 现在让每个一次性会话以上一会话的笔记开始，并能持久化新笔记。无任何工具 schema、线格式或持久会话格式变化；存储是会话日志旁的一个新的外部文件。
