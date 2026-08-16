import { afterEach, describe, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import LlmRuntime, { CONTEXT_WINDOW_EXCEEDED_CODE, createUserMessage } from '@deepseek-ai/dsh-llm'
import * as LlmOllama from '@deepseek-ai/dsh-llm-ollama'
import { OllamaAdapter, resolveAdapterOptions } from '@deepseek-ai/dsh-llm-ollama'
import { closeMockServers, mockServer, textEvents } from './mock-server.ts'

afterEach(async () => {
  await closeMockServers()
})

async function harness(baseURL: string, config: object = {}): Promise<Context> {
  const ctx = new Context()
  await ctx.plugin(LlmRuntime)
  await ctx.plugin(LlmOllama, { baseURL, ...config })
  return ctx
}

async function streamKinds(ctx: Context, model = 'llama3.2-vision:11b'): Promise<string[]> {
  const kinds: string[] = []
  for await (const chunk of ctx.llm.stream({
    provider: 'ollama',
    model,
    messages: [createUserMessage({
      content: [{ type: 'text', text: 'hi' }],
      source: { kind: 'plugin', plugin: 'test' },
    })],
  })) {
    kinds.push(chunk.type)
  }
  return kinds
}

describe('OllamaAdapter against a mock server', () => {
  it('streams a text generation end to end with a keyless, thinking-free wire request', async () => {
    const server = await mockServer([{ kind: 'sse', events: textEvents }])
    const ctx = await harness(server.url)

    expect(await streamKinds(ctx)).toEqual(['block-start', 'text-delta', 'block-end', 'usage', 'finish'])

    expect(server.requests[0]).toMatchObject({
      model: 'llama3.2-vision:11b',
      stream: true,
      stream_options: { include_usage: true },
    })
    expect(server.requests[0]).not.toHaveProperty('thinking')
    expect(server.requests[0]).not.toHaveProperty('reasoning_effort')
    // Keyless local endpoint: no bearer token, no attribution identity.
    expect(server.headers[0]).not.toHaveProperty('authorization')
  })

  it('forwards an explicit request output cap to max_tokens', async () => {
    const server = await mockServer([{ kind: 'sse', events: textEvents }])
    const ctx = await harness(server.url)
    const kinds: string[] = []
    for await (const chunk of ctx.llm.stream({
      provider: 'ollama',
      model: 'm',
      maxTokens: 256,
      messages: [],
    })) kinds.push(chunk.type)
    expect(kinds.at(-1)).toBe('finish')
    expect(server.requests[0]).toMatchObject({ max_tokens: 256 })
  })

  it.each([
    [401, 'AUTH'],
    [403, 'AUTH'],
    [429, 'RATE_LIMIT'],
    [400, 'INVALID_REQUEST'],
    [500, 'SERVER'],
  ])('maps HTTP %d to failure code %s', async (status, code) => {
    const server = await mockServer([{
      kind: 'http-error',
      status,
      body: JSON.stringify({ error: { message: `failed with ${status}`, type: 't', code: 'c' } }),
    }])
    const ctx = await harness(server.url)
    const chunks: unknown[] = []
    for await (const chunk of ctx.llm.stream({ provider: 'ollama', model: 'm', messages: [] })) chunks.push(chunk)
    const finish = chunks.find(chunk => (chunk as { type: string }).type === 'finish') as { reason: { kind: string; failure: { code: string; status: number } } }
    expect(finish.reason).toEqual({ kind: 'error', failure: { message: `failed with ${status}`, code, status } })
  })

  it('classifies a context-length HTTP 400 with the canonical code', async () => {
    const server = await mockServer([{
      kind: 'http-error',
      status: 400,
      body: JSON.stringify({
        error: {
          message: 'This model maximum context length is 8192 tokens; your input exceeds that limit.',
          type: 'invalid_request_error',
          code: 'context_length_exceeded',
        },
      }),
    }])
    const ctx = await harness(server.url)
    const chunks: unknown[] = []
    for await (const chunk of ctx.llm.stream({ provider: 'ollama', model: 'm', messages: [] })) chunks.push(chunk)
    const finish = chunks.find(chunk => (chunk as { type: string }).type === 'finish') as { reason: { kind: string; failure: { code: string } } }
    expect(finish.reason.kind).toBe('error')
    if (finish.reason.kind !== 'error') throw new Error('expected an error finish')
    expect(finish.reason.failure.code).toBe(CONTEXT_WINDOW_EXCEEDED_CODE)
  })

  it('reports a transport failure with the endpoint in the message', async () => {
    const ctx = await harness('http://127.0.0.1:1')
    const chunks: unknown[] = []
    for await (const chunk of ctx.llm.stream({ provider: 'ollama', model: 'm', messages: [] })) chunks.push(chunk)
    const finish = chunks.find(chunk => (chunk as { type: string }).type === 'finish') as { reason: { kind: string; failure: { code: string; message: string } } }
    expect(finish.reason.failure).toMatchObject({
      code: 'TRANSPORT',
      message: 'Ollama API request to http://127.0.0.1:1 failed',
    })
  })
})

describe('plugin registration and config', () => {
  it('keeps wire helpers off the package root', () => {
    for (const helper of ['httpErrorCode', 'serializeMessages', 'serializeRequest', 'DONE', 'parseSse', 'mapFinishReason', 'mapUsage', 'translate']) {
      expect(LlmOllama).not.toHaveProperty(helper)
    }
  })

  it('registers the ollama provider and unregisters on dispose (HMR safety)', async () => {
    const ctx = new Context()
    await ctx.plugin(LlmRuntime)
    const fiber = await ctx.plugin(LlmOllama, { baseURL: 'http://127.0.0.1:1' })
    expect(ctx.llm.listProviders()).toEqual([{ id: 'ollama', name: 'Ollama' }])
    await fiber.dispose()
    expect(ctx.llm.listProviders()).toEqual([])
  })

  it('resolves any model by name under the empty default catalog', async () => {
    const ctx = new Context()
    await ctx.plugin(LlmRuntime)
    await ctx.plugin(LlmOllama, { baseURL: 'http://127.0.0.1:1' })
    await expect(ctx.llm.listModels('ollama')).resolves.toEqual([])
    await expect(ctx.llm.resolveModelInfo('ollama', 'llama3.2-vision:11b')).resolves.toMatchObject({
      provider: 'ollama',
      id: 'llama3.2-vision:11b',
      name: 'llama3.2-vision:11b',
      context: { contextWindow: 8192 },
      defaultMaxTokens: 4096,
    })
  })

  it('prefers a model\'s own capacity and cap over the profile defaults', async () => {
    const ctx = new Context()
    await ctx.plugin(LlmRuntime)
    await ctx.plugin(LlmOllama, {
      baseURL: 'http://127.0.0.1:1',
      models: [{ id: 'capped', contextWindow: 32768, maxTokens: 512 }],
    })
    await expect(ctx.llm.resolveModelInfo('ollama', 'capped')).resolves.toMatchObject({
      context: { contextWindow: 32768 },
      defaultMaxTokens: 512,
    })
  })

  it.each([
    [{ maxTokens: 0 }, /maxTokens/],
    [{ defaultContextWindow: 0 }, /defaultContextWindow/],
    [{ models: [{ id: '' }] }, /ids must be non-empty/],
    [{ models: [{ id: 'm' }, { id: 'm' }] }, /duplicate catalog model/],
  ])('rejects invalid config %# before registering', async (config, message) => {
    const ctx = new Context()
    await ctx.plugin(LlmRuntime)
    await expect(ctx.plugin(LlmOllama, { baseURL: 'http://127.0.0.1:1', ...config })).rejects.toThrow(message)
    expect(ctx.llm.listProviders()).toEqual([])
  })

  it('constructs the adapter directly over the shared resolver', () => {
    const adapter = new OllamaAdapter(resolveAdapterOptions({}))
    expect(adapter).toBeInstanceOf(OllamaAdapter)
    expect(resolveAdapterOptions({}).baseURL).toBe('http://localhost:11434/v1')
  })
})
