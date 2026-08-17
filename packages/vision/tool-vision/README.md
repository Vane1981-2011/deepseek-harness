# @deepseek-ai/dsh-tool-vision

English | [中文](README.zh.md)

The model-facing `vision_describe` tool: read an image (a local file path, an http(s) URL, or a base64 data URI) and return a text description from a vision backend. The backend is private to this package — the tool is its only consumer — and is selected by config: `ollama` (native keyless `/api/generate`) or `openai` (an OpenAI-compatible proxy, or a remote DeepSeek-vision endpoint with a bearer token). The tool owns image-source resolution, the byte cap, and the per-call deadline; a backend failure surfaces as a structured `VisionError` that `ToolRuntime.execute()` turns into an error tool result the model can read.

## Config

| Key | Default | Meaning |
|---|---|---|
| `backend` | `ollama` | Transport: `ollama` (native `/api/generate`) or `openai` (OpenAI-compatible `/chat/completions`). |
| `baseURL` | `''` | Endpoint base; empty uses the backend's default (`http://localhost:11434` or `http://localhost:11434/v1`). |
| `model` | `llama3.2-vision:11b` | Wire model id. |
| `timeoutMs` | `30000` | Per-call deadline; also the tool's cooperative `timeoutMs`. |
| `apiKey` | `''` | Bearer token for the `openai` backend; empty sends no Authorization header. |
| `maxImageBytes` | `10485760` | Cap on one image's bytes (10 MiB). |
| `maxOutputChars` | `4000` | Cap on one description's characters. |

An unknown `backend`, empty `model`, or non-positive `timeoutMs`/`maxImageBytes`/`maxOutputChars` fails loud at plugin load.

```yaml
- id: tool-vision
  name: '@deepseek-ai/dsh-tool-vision'
  config:
    backend: ollama
    model: llama3.2-vision:11b
```

## Tool

### vision_describe

| Parameter | Type | Meaning |
|---|---|---|
| `image` | string (required) | The image to read: a local file path, an http(s) URL, or a `data:image/...;base64,...` URI. |
| `prompt` | string | What to extract or answer (default: a detailed description). |

Returns the description text. The tool applies its own `AbortSignal.timeout` deadline and forwards `exec.signal`, so it reaches quiescence under the cooperative tool-call timeout policy; an over-cap or empty image is rejected before any backend call.

## Model Experience

### Tool schema

#### What the model sees

The model sees the generated [`vision_describe` schema](../../../docs/tool-catalog.md#deepseek-aidsh-tool-vision). The image argument accepts a path, URL, or data URI; the backend, model, and byte cap are deployment settings, not model arguments.

#### Token effect

Fixed schema cost per request.

#### KV Cache effect

Prefix-stable while the tool definition is unchanged.

### Tool result

#### What the model sees

On success, the backend's description text. On failure, a short `Error: <message>` tool result (the `VisionError` message, e.g. `VISION_OVERSIZE`); the image argument remains in call history.

#### Token effect

Data-dependent: one description string per call, resent until compaction. A malformed or over-cap image is rejected before any backend call.

#### KV Cache effect

Append-only; newly visible content follows the reusable request prefix and does not invalidate existing KV-cache entries.

## Known Limitations and Deferred Work

- **Local model quality** — the default `llama3.2-vision:11b` is a local model; dense charts or handwriting may need a stronger model set via `model`/`backend`.
- **Still images only** — video frame extraction and OCR-first workflows remain the `multimodal-bridge`/`vision-proxy` skills' territory, not a first-class tool path.
- **No result cache** — identical images re-run the backend; the vision-proxy skill's SHA-256 cache is not wired into this tool.
- **One backend per composition** — the tool registers a single backend from config; failover between Ollama and a proxy is not automatic.
