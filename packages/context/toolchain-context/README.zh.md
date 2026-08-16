# @deepseek-ai/dsh-toolchain-context

[English](README.md) | 中文

一个按需启用的请求准备上下文插件：每个会话探测一次本机 CLI 工具链，并追加一份紧凑、带来源归属的摘要，列出已安装与缺失的工具，使模型无需再耗费工具调用去发现哪些 CLI 可用。插件在会话的第一步通过 `ctx.shell` 执行器运行一次 `command -v` 探测，之后就什么都不注入；缺少 shell 缝、查询被拒或非零退出都是无操作，绝不报错。决策记录见 [toolchain-availability-context Agent Note](../../../.agents/notes/implemented/feature/2026-08-14-toolchain-availability-context.md)。

## 配置

```yaml
- id: toolchain-context
  name: '@deepseek-ai/dsh-toolchain-context'
  config:
    tools: [git, gh, node, pnpm, npm, python3, uv, pipx, docker, ffmpeg, ollama, tesseract, pandoc, jq, brew, fswatch]
```

`tools` 列出要探测的 CLI；省略时使用上面的精选默认列表。工具名必须是裸可执行令牌（`[A-Za-z0-9][A-Za-z0-9._-]*`）且不得重复；否则在插件加载时快速失败，而不是不安全地内插进探测命令行。

## 行为

- **每次会话一次**：第一个回合的第一步探测并注入；之后的回合保持静默。工具链在进程生命周期内是稳定的，因此没有刷新调度。
- **一次 shell 执行**：所有工具通过单条 `for t in …; do command -v …; done` 探测，而非每个工具各自 spawn。
- **按需启用**：与 `time-context`、`tmux-context` 一样，该插件被构建但不由基础 bundle 挂载；由 profile 显式挂载。

## 模型体验

### 注入的上下文

#### 模型看到的内容

在会话的第一步，模型收到一条 `snapshot` 形式的上下文消息，列出可用与缺失的 CLI：

##### 工具链可用性快照

```markdown
Toolchain availability (this machine):
available: git, gh, node, pnpm, npm, python3, uv, docker, ffmpeg, ollama, tesseract, pandoc, jq, brew, fswatch
missing: (none)
```

#### Token 影响

每个会话一条小型固定形态消息；其长度受所配置工具列表约束。

#### KV Cache 影响

仅追加；注入的消息位于可复用请求前缀之后，不会使现有 KV Cache 条目失效。

## 已知限制与暂缓事项

- **静态快照**：可用性只读一次且不再刷新；会话中途安装的工具要等到新会话才可见。
- **不探测版本**：只检查存在性（`command -v`），不检查版本或能力；过时或损坏的二进制仍读作 `available`。
- **`command -v` 语义**：不会解析别名与 shell 函数；探测反映的是非交互式 `PATH`，而非登录 shell。
