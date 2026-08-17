import { afterEach, describe, expect, it } from 'vitest'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Context } from '@deepseek-ai/cordis'
import SystemPrompt from '@deepseek-ai/dsh-system-prompt'
import ToolRuntime from '@deepseek-ai/dsh-tools'
import { CallId } from '@deepseek-ai/dsh-llm'
import * as ToolVision from '@deepseek-ai/dsh-tool-vision'
import type { Config } from '@deepseek-ai/dsh-tool-vision'
import { mockJsonServer } from './mock-server.ts'
import type { JsonBehavior, MockServer } from './mock-server.ts'

const signal = new AbortController().signal

let server: MockServer | undefined
let root: string | undefined

afterEach(async () => {
  await server?.close()
  server = undefined
  if (root !== undefined) await rm(root, { recursive: true, force: true })
  root = undefined
})

/** Boot the tool registry plus tool-vision against a scripted JSON server. */
async function harness(config: Config = {}, responses: JsonBehavior[]): Promise<{ ctx: Context; server: MockServer }> {
  server = await mockJsonServer(responses)
  const ctx = new Context()
  await ctx.plugin(SystemPrompt, {})
  await ctx.plugin(ToolRuntime, {})
  await ctx.plugin(ToolVision, Object.assign({ baseURL: server.url }, config))
  return { ctx, server }
}

/** Dispatch `vision_describe` through the registry, as the loop would. */
function describeImage(ctx: Context, image: string, prompt?: string) {
  return ctx.tools.execute({
    signal,
    callId: CallId('c1'),
    name: 'vision_describe',
    arguments: { image, ...prompt === undefined ? {} : { prompt } },
  })
}

describe('vision_describe tool', () => {
  it('describes a data-URI image through the native Ollama backend', async () => {
    const { ctx, server } = await harness({}, [{ body: { response: 'a cat on a mat' } }])
    const png = Buffer.from('fake-png-bytes')
    const result = await describeImage(ctx, `data:image/png;base64,${png.toString('base64')}`)

    expect(result.isError).toBe(false)
    expect(result.value).toBe('a cat on a mat')
    expect(server.requests[0]!.path).toBe('/api/generate')
    expect(server.requests[0]!.body).toMatchObject({
      model: ToolVision.DEFAULT_MODEL,
      prompt: 'Describe this image in detail.',
      stream: false,
    })
    expect((server.requests[0]!.body as { images: string[] }).images[0]).toBe(png.toString('base64'))
  })

  it('describes a local file through the OpenAI-compatible backend', async () => {
    root = await mkdtemp(join(tmpdir(), 'dsh-tool-vision-'))
    const path = join(root, 'photo.png')
    await writeFile(path, Buffer.from('fake-png-bytes'))

    const { ctx, server } = await harness(
      { backend: 'openai' },
      [{ body: { choices: [{ message: { content: 'a dog running' } }] } }],
    )
    const result = await describeImage(ctx, path, 'what animal?')

    expect(result.isError).toBe(false)
    expect(result.value).toBe('a dog running')
    expect(server.requests[0]!.path).toBe('/chat/completions')
    const body = server.requests[0]!.body as {
      model: string
      messages: Array<{ role: string; content: Array<{ type: string; text?: string; image_url?: { url: string } }> }>
    }
    expect(body.model).toBe(ToolVision.DEFAULT_MODEL)
    expect(body.messages[0]!.content[0]).toEqual({ type: 'text', text: 'what animal?' })
    expect(body.messages[0]!.content[1]!.image_url!.url).toBe(`data:image/png;base64,${Buffer.from('fake-png-bytes').toString('base64')}`)
    // Keyless local proxy: no Authorization header.
    expect(server.requests[0]!.headers.authorization).toBeUndefined()
  })

  it('rejects an image over the byte cap without calling the backend', async () => {
    const { ctx, server } = await harness({ maxImageBytes: 4 }, [])
    const result = await describeImage(ctx, `data:image/png;base64,${Buffer.from('a much larger image').toString('base64')}`)

    expect(result.isError).toBe(true)
    expect(server.requests).toHaveLength(0)
  })

  it('surfaces a backend error as a structured tool failure', async () => {
    const { ctx } = await harness({}, [{ status: 500, body: { error: 'model missing' } }])
    const result = await describeImage(ctx, `data:image/png;base64,${Buffer.from('x').toString('base64')}`)

    expect(result.isError).toBe(true)
  })

  it('suggests ollama pull when the model is not found', async () => {
    const { ctx } = await harness({}, [{ status: 404, body: { error: `model '${ToolVision.DEFAULT_MODEL}' not found` } }])
    const result = await describeImage(ctx, `data:image/png;base64,${Buffer.from('x').toString('base64')}`)

    expect(result.isError).toBe(true)
    const text = result.content.map(block => block.type === 'text' ? block.text : '').join('')
    expect(text).toContain(`ollama pull ${ToolVision.DEFAULT_MODEL}`)
  })

  it('caps the description to maxOutputChars', async () => {
    const { ctx } = await harness({ maxOutputChars: 100 }, [{ body: { response: 'x'.repeat(5000) } }])
    const result = await describeImage(ctx, `data:image/png;base64,${Buffer.from('x').toString('base64')}`)

    expect(result.isError).toBe(false)
    expect(result.value).toHaveLength(100)
  })
})

describe('config validation fails loud', () => {
  it.each([
    [{ backend: 'bogus' }, /backend/],
    [{ model: '   ' }, /model/],
    [{ timeoutMs: 0 }, /timeoutMs/],
    [{ maxImageBytes: 0 }, /maxImageBytes/],
    [{ maxOutputChars: 0 }, /maxOutputChars/],
  ])('rejects invalid config %#', async (config, message) => {
    const ctx = new Context()
    await ctx.plugin(SystemPrompt, {})
    await ctx.plugin(ToolRuntime, {})
    await expect(ctx.plugin(ToolVision, config as Config)).rejects.toThrow(message)
  })
})
