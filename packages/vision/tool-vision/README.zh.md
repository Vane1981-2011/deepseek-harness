# @deepseek-ai/dsh-tool-vision

[English](README.md) | 中文

面向模型的 `vision_describe` 工具：读取一张图片（本地文件路径、http(s) URL 或 base64 数据 URI），从视觉后端返回文字描述。后端对本包私有——该工具是它唯一的消费者——由配置选择：`ollama`（原生无鉴权 `/api/generate`）或 `openai`（OpenAI 兼容代理，或带 bearer token 的远程 DeepSeek-vision 端点）。工具负责图片来源解析、字节上限与单次调用截止时间；后端失败以结构化 `VisionError` 呈现，`ToolRuntime.execute()` 会把它转成模型可读的错误工具结果。

## 配置

| 键 | 默认值 | 含义 |
|---|---|---|
| `backend` | `ollama` | 传输方式：`ollama`（原生 `/api/generate`）或 `openai`（OpenAI 兼容 `/chat/completions`）。 |
| `baseURL` | `''` | 端点基址；为空时用后端默认值（`http://localhost:11434` 或 `http://localhost:11434/v1`）。 |
| `model` | `llama3.2-vision:11b` | 线上模型 id。 |
| `timeoutMs` | `30000` | 单次调用截止时间；同时是工具的协作式 `timeoutMs`。 |
| `apiKey` | `''` | `openai` 后端的 bearer token；为空则不发送 Authorization 头。 |
| `maxImageBytes` | `10485760` | 单张图片的字节上限（10 MiB）。 |
| `maxOutputChars` | `4000` | 单条描述的字符上限。 |

未知的 `backend`、空的 `model`、或非正的 `timeoutMs`/`maxImageBytes`/`maxOutputChars` 会在插件加载时快速失败。

```yaml
- id: tool-vision
  name: '@deepseek-ai/dsh-tool-vision'
  config:
    backend: ollama
    model: llama3.2-vision:11b
```

## 工具

### vision_describe

| 参数 | 类型 | 含义 |
|---|---|---|
| `image` | string（必填） | 要读取的图片：本地文件路径、http(s) URL，或 `data:image/...;base64,...` URI。 |
| `prompt` | string | 要提取或回答的内容（默认：详细描述）。 |

返回描述文本。工具施加自身的 `AbortSignal.timeout` 截止并转发 `exec.signal`，因此在协作式工具调用超时策略下能达到静默；超限或空图片会在任何后端调用前被拒绝。

## 模型体验

### 工具 schema

#### 模型看到的内容

模型看到生成的 [`vision_describe` schema](../../../docs/tool-catalog.md#deepseek-aidsh-tool-vision)。`image` 参数接受路径、URL 或数据 URI；后端、模型与字节上限是部署设置，不是模型参数。

#### Token 影响

每次请求的固定 schema 开销。

#### KV Cache 影响

工具定义不变时前缀稳定。

### 工具结果

#### 模型看到的内容

成功时为后端描述文本；失败时为简短的 `Error: <message>` 工具结果（`VisionError` 消息，如 `VISION_OVERSIZE`）；`image` 参数保留在调用历史中。

#### Token 影响

数据相关：每次调用一条描述字符串，直到压缩才重发。格式错误或超限的图片会在任何后端调用前被拒绝。

#### KV Cache 影响

仅追加；新可见内容位于可复用请求前缀之后，不会使已有 KV-cache 条目失效。

## 已知限制与暂缓事项

- **本地模型质量**——默认 `llama3.2-vision:11b` 是本地模型；密集图表或手写识别可能需要通过 `model`/`backend` 设置更强模型。
- **仅静态图片**——视频抽帧与 OCR 优先流程仍是 `multimodal-bridge`/`vision-proxy` 技能的范围，尚未成为一等工具路径。
- **无结果缓存**——相同图片会重复调用后端；vision-proxy 技能的 SHA-256 缓存尚未接入本工具。
- **每个组合单一后端**——工具从配置注册单一后端；Ollama 与代理之间的自动故障转移尚未实现。
