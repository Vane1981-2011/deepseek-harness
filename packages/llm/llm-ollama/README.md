# @deepseek-ai/dsh-llm-ollama

English | [中文](README.zh.md)

A keyless `LlmAdapter` for a local Ollama server. It speaks the OpenAI-compatible `/v1/chat/completions` surface Ollama serves at `http://localhost:11434/v1`, registers the `ollama` provider route on `ctx.llm`, and streams harness `StreamChunk`s. There is no bearer token and no per-request credential resolution: the connection facts are the resolved plugin config, held for the adapter's lifetime, and the socket opens only when a request names `provider: 'ollama'`. Decision record: [the local-ollama-provider Agent Note](../../../.agents/notes/implemented/feature/2026-08-14-local-ollama-llm-provider.md).

## Config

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

The plugin resolves this once at load and fails loud on invalid bounds (a non-positive `maxTokens` or `defaultContextWindow`, an empty or duplicate catalog-model id, an out-of-range `streamIdleTimeoutMs`). Requests remain unrestricted by the catalog: any model id resolves by its wire name against the adapter defaults.

## Wire format

The adapter serializes harness messages into the OpenAI-compatible chat-completions shape — system/user/assistant/tool messages, function tools, `stream: true` with `stream_options.include_usage`, `temperature`, `max_tokens`, and `stop`. Ollama's surface has no DeepSeek thinking or reasoning wire fields, so none are emitted and no reasoning block is ever opened from a stream. The route is text-only: an image block in a message is rejected with `UNSUPPORTED_CONTENT` rather than silently flattened away.

Model metadata resolves the same way: a catalogued model contributes its name, description, context capacity, and output cap; an uncatalogued model falls back to the adapter-wide `defaultContextWindow` and `maxTokens` with a text-only modality.

## Model Experience

### A model call

#### What the model sees

Nothing changes on the model-facing side: the harness request is serialized to the local endpoint and the returned stream is translated into the same `StreamChunk` protocol every adapter emits. The provider is selected per request (`provider: 'ollama'`), not injected as prose.

#### Token effect

Tokens are counted from the `usage` payload Ollama reports (`prompt_tokens`/`completion_tokens`); no cache or reasoning fields are synthesized.

#### KV Cache effect

Unchanged: the provider is one more adapter behind `ctx.llm`, so request and history handling are identical to any other provider.

## Known Limitations and Deferred Work

- **Not in the web Models directory** — the provider uses static `cordis.yml` config and has no settings section, so `ctx.llm.registerConfigurableProviders` is not declared and the Models page does not list or edit it.
- **Text-only** — Ollama vision models (e.g. `llama3.2-vision`) are callable for text, but image blocks are rejected; image input support is deferred.
- **No dynamic model listing** — the catalog is static config, not a live `/api/tags` query; `listModels` returns exactly the configured entries.
- **Local server is the deployment dependency** — a request with no reachable server fails with `TRANSPORT` (connection refused), which is the expected behavior rather than a silent fallback.
- **Resolve-once** — unlike the DeepSeek provider, connection facts do not hot-reload from the settings document; changing `baseURL` or the catalog requires a reload.
