# Agent Note: 本地 Ollama LLM 提供者

Status: implemented

[English](2026-08-14-local-ollama-llm-provider.md) | 中文

## 问题

LLM 能力缝目前只提供两个远程提供者（`dsh-llm-deepseek`、`dsh-llm-pi-ai`），两者都通过凭据缝按请求解析 bearer token，并从 settings 文档热更新连接事实。二者都不服务于本地、无密钥的模型。一台运行着 Ollama 服务器的机器（在 `http://localhost:11434/v1` 提供 OpenAI 兼容的 `/v1/chat/completions`）没有任何提供者能到达它，因此离线与私有推理在 harness 中不可达。

## 决策

新增 `packages/llm/llm-ollama`，一个面向本地 Ollama 服务器的无密钥 `LlmAdapter`。它复用提供者缝的三层结构——`serialize`（harness 消息到 OpenAI 兼容线格式）、`sse`（SSE 帧到 data 载荷）、`translate`（线 chunk 到 `StreamChunk`）——并针对 Ollama 接口做了简化，因为该接口没有 DeepSeek 的 thinking 或 reasoning 线字段。适配器通过 `ctx.llm.registerAdapter` 注册唯一的 `ollama` 路由，并且只有在某个请求指定该提供者时才打开套接字。

连接事实在插件加载时解析一次（`resolveAdapterOptions`），而非按请求解析，因为 Ollama 是一个本地、静态、无密钥的端点：没有需要解析的凭据，也没有需要热更新的 settings 区段。默认 `baseURL` 为 `http://localhost:11434/v1`，`defaultContextWindow` 为 8192，`maxTokens` 为 4096，模型目录默认为空——任何已安装的模型都按其线名解析。该路由仅支持文本：图片块以 `UNSUPPORTED_CONTENT` 拒绝。

该包挂载在基础 bundle patch 中，并注释说明其惰性、无密钥的连接方式；本地服务器是部署依赖，服务器不可达时请求以 `TRANSPORT` 失败，这是预期行为而非静默回退。

## 已考虑的替代方案

**整体复用 DeepSeek 适配器。** 它的凭据、settings、launch-environment 与 anonymous-user-id 缝的存在都是为了服务远程、需认证的提供者；本地提供者一个都不需要，继承它们只会增加一条无可解析内容的按请求重解析路径。

**抽取共享的 OpenAI 兼容适配器核心。** 一个共享的 serialize/sse/translate 核心能消除两个提供者现在携带的近乎相同的帧与翻译逻辑，但这是跨 DeepSeek 提供者及其测试的生产重构；在有第三个提供者证明其必要之前，这份重复以 `jscpd:ignore` 显式标记——与 `invariant.ts` 伴生模块为其共享样板所用的约定一致。

**查询 `/api/tags` 获取实时模型目录。** 动态列表比静态配置更友好，但它给 `listModels`／`resolveModel` 增加了一次 fetch，而该缝当前的契约是同步解析的；静态、可配置的目录与其他提供者暴露的形态一致。

## 后果

`ollama` 路由始终存在于基础组合中，并惰性解析。它未在 `ctx.llm.registerConfigurableProviders` 中声明（无 settings 区段），因此 Web Models 页面不会列出或编辑它。视觉输入与实时模型列表暂缓。
