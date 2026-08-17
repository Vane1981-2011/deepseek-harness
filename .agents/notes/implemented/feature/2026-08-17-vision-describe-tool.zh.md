# Agent Note: vision_describe 工具

Status: implemented

[English](2026-08-17-vision-describe-tool.md) | 中文

## 问题

`vision-proxy` 与 `multimodal-bridge` 技能只是以文字描述了看图、OCR 与视觉后端（本地 Ollama `minicpm-v` 模型或 DeepSeek-vision 代理）——curl 命令、缓存文件与一个 `:9091` 代理，却没有 harness 级能力。纯文本模型没有真正能「看」图的工具。

## 决策

新增 `packages/vision/tool-vision`，一个注册面向模型 `vision_describe` 工具的单一工具包：读取一张图片（本地文件路径、http(s) URL 或 base64 数据 URI）并返回文字描述。后端对本包私有——工具是它唯一的消费者，因此不声明公开服务（「单一内部调用者」的反面气味）。

- **后端**——私有 `VisionBackend` 接口配两个由配置 `backend` 选择的具体实现：`OllamaVisionBackend`（无鉴权原生 `POST /api/generate`，base64 `images`）与 `OpenAIVisionBackend`（OpenAI 兼容 `POST /chat/completions`，带 `image_url` 数据 URL，可选 bearer token）。默认：`ollama` 位于 `http://localhost:11434`，模型 `llama3.2-vision:11b`（目标机器已拉取的本地视觉模型；`minicpm-v:8b` 仍可作为 `model` 配置选择）。
- **图片来源**——工具解码数据 URI、抓取 http(s) URL 或读取本地路径，为 OpenAI 推断媒体类型，并在任何后端调用前执行 `maxImageBytes` 上限（默认 10 MiB）与空图片拒绝。
- **截止时间**——`AbortSignal.any([exec.signal, AbortSignal.timeout(timeoutMs)])` 同时约束图片来源与后端调用；工具声明同一 `timeoutMs` 作为其协作式预算。
- **错误**——结构化 `VisionError`（`VISION_IMAGE`、`VISION_OVERSIZE`、`VISION_TRANSPORT`、`VISION_BACKEND`、`VISION_EMPTY`）以错误工具结果呈现；未知 `backend`、空 `model` 或非正上限在加载时快速失败。

该包注册于 `tsconfig.host.json`、`tsconfig.base.json` 的 `vision/*` 路径通配，以及 `gen-tool-catalog` 引导清单，使其 schema 落入 `docs/tool-catalog.md`。

## 已考虑的替代方案

**公开的视觉能力缝（服务定义 / 服务提供者 / 消费者）。** 否决：视觉只有一个消费者（工具）和一个传输概念，因此只有一个调用者的公开 `ctx.vision` 服务会是被记录的反面气味；私有后端让各角色保持在一起，直到它们独立演化。

**复用 LLM 缝来跑视觉模型。** Ollama 的 chat-completions 适配器目前仅文本；经 `ctx.llm` 路由图片描述需要每个适配器都支持图片内容，远超一个工具所需的面。

**把 OCR/视频并入首个工具。** 视频抽帧与 OCR 优先流程属于技能的范围；静态图片描述工具是最小真实能力，暂缓事项已记入 README。

## 后果

模型获得一种真正可调用的、经本地或远程视觉模型读图的方式，并带已记录的自动降级失败路径（结构化 `VisionError`，绝不挂起）。无线格式或会话日志格式变化；工具是无状态 HTTP 客户端，因此其 invariant 伴生不注册运行时检查。默认为无鉴权本地后端（不处理凭据）；DeepSeek-vision 端点可通过 `backend: openai` 加 `baseURL`/`apiKey` 触达。
