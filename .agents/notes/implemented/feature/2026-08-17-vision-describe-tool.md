# Agent Note: vision_describe Tool

Status: implemented

English | [中文](2026-08-17-vision-describe-tool.zh.md)

## Problem

The `vision-proxy` and `multimodal-bridge` skills described image reading, OCR, and vision backends (a local Ollama `minicpm-v` model or a DeepSeek-vision proxy) only as prose the model had to hand-execute — curl commands, cache files, and a `:9091` proxy with no harness-level capability. A text-only model had no real tool to "see" an image.

## Decision

Add `packages/vision/tool-vision`, a single tool package registering the model-facing `vision_describe` tool: read an image (a local file path, an http(s) URL, or a base64 data URI) and return a text description. The backend is private to the package — the tool is its only consumer, so no public service is declared (the "one internal caller" inverse smell).

- **Backends** — a private `VisionBackend` interface with two concrete implementations selected by config `backend`: `OllamaVisionBackend` (keyless native `POST /api/generate`, base64 `images`) and `OpenAIVisionBackend` (OpenAI-compatible `POST /chat/completions` with an `image_url` data URL, optional bearer token). Defaults: `ollama` at `http://localhost:11434`, model `llama3.2-vision:11b` (the local vision model pulled on the target machine; `minicpm-v:8b` remains a `model` config choice).
- **Image resolution** — the tool decodes a data URI, fetches an http(s) URL, or reads a local path, infers a media type for OpenAI, and enforces a `maxImageBytes` cap (default 10 MiB) plus an empty-image rejection before any backend call.
- **Deadline** — one `AbortSignal.any([exec.signal, AbortSignal.timeout(timeoutMs)])` bounds both image resolution and the backend call; the tool declares the same `timeoutMs` as its cooperative budget.
- **Errors** — a structured `VisionError` (`VISION_IMAGE`, `VISION_OVERSIZE`, `VISION_TRANSPORT`, `VISION_BACKEND`, `VISION_EMPTY`) surfaces as an error tool result; an unknown `backend`, empty `model`, or non-positive cap fails loud at load.

The package is registered in `tsconfig.host.json`, the `tsconfig.base.json` `vision/*` path wildcards, and the `gen-tool-catalog` boot manifest so its schema lands in `docs/tool-catalog.md`.

## Alternatives considered

**A public vision capability seam (Service Definition / Provider / Consumer).** Rejected: vision has one consumer (the tool) and one transport concept, so a public `ctx.vision` service with a single caller would be the documented inverse smell; the private backend keeps the roles together until they evolve independently.

**Reuse the LLM seam for vision models.** Ollama's chat-completions adapter is text-only today; routing image descriptions through `ctx.llm` would require image content support across every adapter, far more surface than one tool needs.

**Fold OCR/video into this first tool.** Video frame extraction and OCR-first workflows are the skills' territory; a still-image description tool is the minimal real capability, and the deferred work is recorded in the README.

## Consequences

The model gains a real, callable way to read an image through a local or remote vision model, with a documented self-degrading failure path (structured `VisionError`, never a hang). No wire or session-log format changes; the tool is a stateless HTTP client, so its invariant companion registers no runtime check. Default is a keyless local backend (no credential handling); a DeepSeek-vision endpoint is reachable via `backend: openai` plus `baseURL`/`apiKey`.
