# Agent Note: Local Ollama LLM Provider

Status: implemented

English | [中文](2026-08-14-local-ollama-llm-provider.zh.md)

## Problem

The LLM capability seam shipped two remote providers (`dsh-llm-deepseek`, `dsh-llm-pi-ai`), both of which resolve a bearer token per request through the credential seam and hot-reload connection facts from the settings document. Neither served a local, keyless model. A machine with a running Ollama server (OpenAI-compatible `/v1/chat/completions` on `http://localhost:11434/v1`) had no provider that could reach it, so offline and private inference were unreachable from the harness.

## Decision

Add `packages/llm/llm-ollama`, a keyless `LlmAdapter` for a local Ollama server. It reuses the provider seam's three-layer structure — `serialize` (harness messages to the OpenAI-compatible wire), `sse` (SSE framing to data payloads), `translate` (wire chunks to `StreamChunk`s) — simplified for Ollama's surface, which has no DeepSeek thinking or reasoning wire fields. The adapter registers the single `ollama` route via `ctx.llm.registerAdapter` and opens no socket until a request names that provider.

Connection facts resolve once at plugin load (`resolveAdapterOptions`) instead of per request, because Ollama is a local, static, keyless endpoint: there is no credential to resolve and no settings section to hot-reload. The default `baseURL` is `http://localhost:11434/v1`, `defaultContextWindow` 8192, `maxTokens` 4096, and an empty advisory model catalog — any installed model resolves by its wire name. The route is text-only: image blocks are rejected with `UNSUPPORTED_CONTENT`.

The package is mounted in the base bundle patch with a comment noting the lazy, keyless connection; the local server is the deployment dependency, and a request with no reachable server fails with `TRANSPORT`, which is expected behavior rather than a silent fallback.

## Alternatives considered

**Reuse the DeepSeek adapter wholesale.** Its credential, settings, launch-environment, and anonymous-user-id seams all exist to serve a remote, authenticated provider; a local provider needs none, and inheriting them would add a per-request re-resolution path with nothing to resolve.

**Extract a shared OpenAI-compatible adapter core.** A common serialize/sse/translate core would remove the near-identical framing and translation the two providers now carry, but it is a production refactor across the DeepSeek provider and its tests; the duplication is explicitly marked with `jscpd:ignore` — the same convention the `invariant.ts` companions use for their shared boilerplate — until a third provider justifies the extraction.

**Query `/api/tags` for a live model catalog.** Dynamic listing is friendlier than a static config, but it adds a fetch on `listModels`/`resolveModel` that the seam's current contracts resolve synchronously; a static, configurable catalog is the same shape the other providers expose.

## Consequences

The `ollama` route is always present in the base composition and resolves lazily. It is not declared in `ctx.llm.registerConfigurableProviders` (no settings section), so the web Models page does not list or edit it. Vision input and live model listing are deferred.
