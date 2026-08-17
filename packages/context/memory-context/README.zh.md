# @deepseek-ai/dsh-memory-context

[English](README.md) | 中文

专属 Agent 的跨会话记忆。每个会话的第一步，它读取追加式 JSONL 记忆存储（默认 `<dsh home>/memory.jsonl`），把最新笔记的紧凑摘要作为上下文注入，使新会话一开始就能看到上一会话的偏好与决策。它还注册两个面向模型的工具——`memory_remember`（持久化一条笔记）与 `memory_recall`（按子串搜索笔记）——并在设置 `summarize.enabled` 时提供轮后摘要器，自动从每个已完成轮次提取持久记忆。缺失或损坏的存储按空处理，绝不报错。决策记录见 [memory-context Agent Note](../../../.agents/notes/implemented/feature/2026-08-14-memory-context.md)。

## 配置

```yaml
- id: memory-context
  name: '@deepseek-ai/dsh-memory-context'
  config:
    file: ''               # empty → <dsh home>/memory.jsonl
    maxInjectChars: 4000   # cap on the injected summary
    maxEntries: 200        # cap on retained notes; oldest drop first
    summarize:
      enabled: false       # opt-in post-turn auto-extraction
      provider: ''         # empty → the agent's routed provider
      model: ''            # empty → the agent's routed model
      maxTranscriptChars: 12000  # cap on the transcript fed to the summarizer
      maxNotes: 5          # cap on notes extracted per turn
```

`maxInjectChars`、`maxEntries`，以及（启用时）`summarize.maxTranscriptChars`/`summarize.maxNotes` 在插件加载时快速失败：非整数或小于 1 都抛错，绝不静默回退。

## 行为

- **每次会话注入一次**——第一轮的第一步读取存储并前置最新笔记（受 `maxInjectChars` 约束）；后续轮次静默。标记是 `WeakMap<Agent, boolean>`。
- **追加式存储**——`memory_remember` 追加一行 JSONL；超出 `maxEntries` 时重写文件保留最新笔记。
- **子串召回**——`memory_recall` 对笔记文本与标签做大小写不敏感匹配。
- **轮后摘要（可选开启）**——设置 `summarize.enabled` 后，每个已完成轮次的转录被摘要为 0..`maxNotes` 条持久笔记；精确匹配会就地重申既有笔记（刷新时间戳、合并标签）而非重复追加。摘要失败是尽力而为，绝不打断轮次。

## 工具

### memory_remember

| 参数 | 类型 | 含义 |
|---|---|---|
| `text` | string（必填） | 要持久化的自包含笔记。 |
| `tags` | string[] | 供后续召回的可选标签。 |

返回 `remembered (N notes retained)`。

### memory_recall

| 参数 | 类型 | 含义 |
|---|---|---|
| `query` | string（必填） | 与笔记文本和标签做大小写不敏感匹配的子串。 |

返回匹配笔记的文本，最新的在前。

## 模型体验

### 注入的上下文

#### 模型看到的内容

在有已存笔记的会话第一步，模型收到一条 `snapshot` 形式的上下文消息：

##### 跨会话记忆快照

```markdown
Cross-session memory (recent notes):
- user prefers DuPont-first analysis [preference]
- the client is a manufacturing group [client]
```

#### Token 影响

受 `maxInjectChars` 约束；只有能放入上限的最新笔记被注入。

#### KV Cache 影响

仅追加；注入的消息位于可复用请求前缀之后，不会使已有 KV-cache 条目失效。

### 轮后摘要器调用

#### 模型看到的内容

设置 `summarize.enabled` 后，每个已完成轮次结束后，一次辅助模型调用会收到该轮转录与抽取指令，返回笔记的 JSON 数组（`{"text", "tags"}`），插件将其追加到存储。模型的普通对话请求绝不携带该指令。

#### Token 影响

每个已完成轮次：受 `summarize.maxTranscriptChars` 约束的转录，加上固定指令与 `1024` token 的输出上限。调用携带 `purpose: 'memory'`，DeepSeek 适配器据此映射为 `thinking: disabled`，因此抽取不烧全量推理 token；精确（大小写不敏感）匹配会就地重申——刷新时间戳、合并标签——而非追加。

#### KV Cache 影响

一个全新、简短的请求（指令 + 转录），不复用对话前缀，因此既不预热也不使对话的 KV-cache 条目失效。

## 已知限制与暂缓事项

- **扁平笔记，非知识图谱**——记忆是文本笔记列表，不是实体/关系；若需要结构化召回，`knowledge-graph-memory` 技能描述了图谱升级路径。
- **自动抽取是可选的且尽力而为**——`summarize.enabled` 默认关闭，摘要或解析失败会静默不追加任何内容（记录日志，绝不抛错）；未开启的表面仍依赖手动 `memory_remember`。
- **摘要为每个已完成轮次多花一次模型调用**——开启后以每轮一次辅助请求换取免手动记忆。
- **单文件、无锁**——多个进程同时追加同一存储可能交错；一次性/Web 表面预期使用各自的存储。
- **仅子串搜索**——无嵌入或模糊匹配；召回依赖模型用可搜索的措辞书写笔记。
