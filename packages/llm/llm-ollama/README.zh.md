# @deepseek-ai/dsh-llm-ollama

[English](README.md) | 中文

一个面向本地 Ollama 服务器的无密钥 `LlmAdapter`。它使用 Ollama 在 `http://localhost:11434/v1` 提供的 OpenAI 兼容 `/v1/chat/completions` 接口，在 `ctx.llm` 上注册 `ollama` 提供者路由，并流式产出 harness `StreamChunk`。没有 bearer token，也没有按请求的凭据解析：连接事实就是解析后的插件配置，在适配器生命周期内保持不变，且只有某个请求指定 `provider: 'ollama'` 时才打开套接字。决策记录见 [local-ollama-provider Agent Note](../../../.agents/notes/implemented/feature/2026-08-14-local-ollama-llm-provider.md)。

## 配置

```yaml
- id: llm-ollama
  name: '@deepseek-ai/dsh-llm-ollama'
  config:
    baseURL: http://localhost:11434/v1   # default; local OpenAI-compatible root
    maxTokens: 4096                       # default per-request output cap
    defaultContextWindow: 8192            # capacity used for uncatalogued models
    models: []                            # advisory catalog; empty resolves any model by name
    streamIdleTimeoutMs: 300000           # default; per-read idle watchdog
    retryPolicy: {}                       # optional; provider-owned retry policy
```

插件在加载时解析一次，并对非法边界快速失败（非正的 `maxTokens` 或 `defaultContextWindow`、空目录或重复的模型 id、越界的 `streamIdleTimeoutMs`）。请求不受目录约束：任意模型 id 都会按其线名对照适配器默认值解析。

## 线格式

适配器把 harness 消息序列化为 OpenAI 兼容的 chat-completions 形态——system/user/assistant/tool 消息、函数工具、`stream: true` 加 `stream_options.include_usage`、`temperature`、`max_tokens` 与 `stop`。Ollama 接口没有 DeepSeek 的 thinking 或 reasoning 线字段，因此既不发送这些字段，也不会从流中打开 reasoning 块。该路由仅支持文本：消息中的图片块会以 `UNSUPPORTED_CONTENT` 拒绝，而不是被静默丢弃。

模型元数据以相同方式解析：目录内的模型贡献其名称、描述、上下文容量与输出上限；目录外的模型回退到适配器级的 `defaultContextWindow` 与 `maxTokens`，并声明仅文本模态。

## 模型体验

### 一次模型调用

#### 模型看到的内容

面向模型的一侧没有任何变化：harness 请求被序列化到本地端点，返回的流被翻译为每个适配器都会产出的同一 `StreamChunk` 协议。提供者按请求选择（`provider: 'ollama'`），并非作为行文注入。

#### Token 影响

Token 由 Ollama 报告的 `usage` 载荷（`prompt_tokens`／`completion_tokens`）计数；不会合成任何缓存或推理字段。

#### KV Cache 影响

不变：该提供者只是 `ctx.llm` 背后的又一层适配器，请求与历史处理与其他提供者完全一致。

## 已知限制与暂缓事项

- **不在 Web 模型目录中**：提供者使用静态 `cordis.yml` 配置且没有 settings 区段，因此未声明 `ctx.llm.registerConfigurableProviders`，Models 页面不会列出或编辑它。
- **仅支持文本**：Ollama 视觉模型（如 `llama3.2-vision`）可用于文本，但图片块会被拒绝；图片输入支持暂缓。
- **无动态模型列表**：目录是静态配置，而非实时的 `/api/tags` 查询；`listModels` 仅返回所配置的条目。
- **本地服务器是部署依赖**：在服务器不可达时，请求以 `TRANSPORT`（连接被拒）失败，这是预期行为而非静默回退。
- **仅解析一次**：与 DeepSeek 提供者不同，连接事实不会从 settings 文档热更新；修改 `baseURL` 或目录需要重新加载。
