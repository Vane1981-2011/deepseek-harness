import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import Loader from '@deepseek-ai/cordis-plugin-loader'
import Include from '@deepseek-ai/cordis-plugin-include'
import SystemPrompt from '@deepseek-ai/dsh-system-prompt'
import ToolRuntime from '@deepseek-ai/dsh-tools'
import { CallId } from '@deepseek-ai/dsh-llm'
import * as ToolVision from '@deepseek-ai/dsh-tool-vision'
import { mockJsonServer } from './mock-server.ts'
import type { MockServer } from './mock-server.ts'

let root: string | undefined
let context: Context | undefined
let server: MockServer | undefined

afterEach(async () => {
  await context?.fiber.dispose()
  context = undefined
  await server?.close()
  server = undefined
  if (root !== undefined) await rm(root, { recursive: true, force: true })
  root = undefined
})

/** Boot a test `cordis.yml` through the real Loader; the module map resolves every named row. */
async function boot(rows: string[], modules: Record<string, unknown>): Promise<Context> {
  root = await mkdtemp(join(tmpdir(), 'dsh-tool-vision-loader-'))
  const configPath = join(root, 'cordis.yml')
  await writeFile(configPath, `${rows.join('\n')}\n`)

  const ctx = new Context()
  ctx.baseUrl = pathToFileURL(root).href + '/'
  await ctx.plugin(Loader)
  ctx.loader.builtins.include = Include
  const map = new Map(Object.entries(modules))
  ctx.loader.internal = {
    version: 'v2',
    async import(specifier: string) {
      if (!map.has(specifier)) throw new Error(`unexpected Loader import: ${specifier}`)
      return map.get(specifier)
    },
  } as unknown as NonNullable<typeof ctx.loader.internal>
  await ctx.loader.create({
    name: 'cordis:include',
    config: { path: pathToFileURL(configPath).href },
  })
  await ctx.loader.await()
  return ctx
}

describe('tool-vision real Loader composition', () => {
  it('assembles the vision_describe tool and executes it through a real cordis.yml', async () => {
    server = await mockJsonServer([{ body: { response: 'a lighthouse at dusk' } }])
    context = await boot(
      [
        "- name: '@deepseek-ai/dsh-system-prompt'",
        "- name: '@deepseek-ai/dsh-tools'",
        "- name: '@deepseek-ai/dsh-tool-vision'",
        '  config:',
        `    baseURL: ${server.url}`,
      ],
      {
        '@deepseek-ai/dsh-system-prompt': SystemPrompt,
        '@deepseek-ai/dsh-tools': ToolRuntime,
        '@deepseek-ai/dsh-tool-vision': ToolVision,
      },
    )

    // The model-facing assembly advertises the tool.
    const assembly = await context.systemPrompt.assemble()
    expect(assembly.tools.some(tool => tool.name === 'vision_describe')).toBe(true)

    // Dispatch through the assembled registry; the backend round-trips.
    const result = await context.tools.execute({
      signal: new AbortController().signal,
      callId: CallId('call-1'),
      name: 'vision_describe',
      arguments: { image: `data:image/png;base64,${Buffer.from('png').toString('base64')}` },
    })
    expect(result.isError).toBe(false)
    expect(result.value).toBe('a lighthouse at dusk')
  })
})
