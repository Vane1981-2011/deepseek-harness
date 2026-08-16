import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { spawnSync } from 'node:child_process'
import { afterEach, describe, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import Loader from '@deepseek-ai/cordis-plugin-loader'
import Include from '@deepseek-ai/cordis-plugin-include'
import SystemPrompt from '@deepseek-ai/dsh-system-prompt'
import ToolRuntime, { RUN_CODE_NAME, defineTool } from '@deepseek-ai/dsh-tools'
import type { Context as CordisContext } from '@deepseek-ai/cordis'
import PythonCodeRuntime from '@deepseek-ai/dsh-code-runtime-python'
import { LocalBashExecutor } from '@deepseek-ai/dsh-bash-local'
import LocalSubprocessRuntime from '@deepseek-ai/dsh-subprocess-local'
import * as BashEnvPlugin from '@deepseek-ai/dsh-shell-env'
import * as ToolBash from '@deepseek-ai/dsh-tool-bash'
import { CallId } from '@deepseek-ai/dsh-llm'

const hasPython = spawnSync('python3', ['--version']).status === 0

/** A minimal tool registered through the Loader, so run_code has a real target to bridge into. */
const echoTool = {
  name: 'echo-tool',
  inject: ['tools'],
  apply(ctx: CordisContext): void {
    ctx.tools.register(defineTool({
      name: 'echo',
      description: 'Echo the given value back.',
      parameters: { value: { type: 'string', required: true } },
      output: {
        schema: { type: 'string' },
        render: (_args, value) => [{ type: 'text', text: value }],
      },
      execute(args) {
        return Promise.resolve(`echo:${args.value}`)
      },
    }))
  },
}

let root: string | undefined
let context: Context | undefined

afterEach(async () => {
  await context?.fiber.dispose()
  context = undefined
  if (root !== undefined) await rm(root, { recursive: true, force: true })
  root = undefined
})

/** Boot a test `cordis.yml` through the real Loader; the module map resolves every named row. */
async function boot(rows: string[], modules: Record<string, unknown>): Promise<Context> {
  root = await mkdtemp(join(tmpdir(), 'dsh-code-runtime-python-loader-'))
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

/** Dispatch `run_code` through the assembled registry, as the loop would. */
function runCode(ctx: Context, code: string) {
  return ctx.tools.execute({
    signal: new AbortController().signal,
    callId: CallId('call-1'),
    name: RUN_CODE_NAME,
    arguments: { code, description: 'Run the Python program' },
  })
}

describe.skipIf(!hasPython)('code-runtime-python real Loader composition', () => {
  it('boots the Python runtime and dispatches run_code through the real python3 process', async () => {
    context = await boot(
      [
        "- name: '@deepseek-ai/dsh-system-prompt'",
        "- name: '@deepseek-ai/dsh-tools'",
        '  config:',
        "    mode: 'code'",
        "- name: '@deepseek-ai/dsh-code-runtime-python'",
        "- name: '@test/echo-tool'",
      ],
      {
        '@deepseek-ai/dsh-system-prompt': SystemPrompt,
        '@deepseek-ai/dsh-tools': ToolRuntime,
        '@deepseek-ai/dsh-code-runtime-python': PythonCodeRuntime,
        '@test/echo-tool': echoTool,
      },
    )

    // The seam resolves to the real Python backend.
    expect(context.codeRuntime.language).toBe('python')
    expect(context.codeRuntime.isolation).toBe('process')

    // The model-facing presentation is the Python SDK + a Python-flavored run_code.
    const assembly = await context.systemPrompt.assemble()
    const sdk = assembly.sections.find(section => section.name === 'tools:sdk')
    expect(sdk?.text).toContain('class Tools(Protocol):')
    expect(sdk?.text).toContain('async def echo(self, args:')
    const runCodeSchema = assembly.tools.find(tool => tool.name === RUN_CODE_NAME)
    expect(runCodeSchema?.description).toContain('Execute a Python program')

    // Dispatch run_code: the program is exec'd by a real python3 process and
    // its `await tools.echo(...)` round-trips through the binding bridge.
    const result = await runCode(context, 'return await tools.echo({"value": "hello"})')
    expect(result.isError).toBe(false)
    expect(result.value).toEqual({ logs: [], result: 'echo:hello' })
    expect(result.content).toEqual([{ type: 'text', text: 'echo:hello' }])
  })

  it('bridges a real bash tool result through a Python program (the akshare-motivated path)', async () => {
    context = await boot(
      [
        "- name: '@deepseek-ai/dsh-system-prompt'",
        "- name: '@deepseek-ai/dsh-tools'",
        '  config:',
        "    mode: 'code'",
        "- name: '@deepseek-ai/dsh-subprocess-local'",
        "- name: '@deepseek-ai/dsh-bash-local'",
        "- name: '@deepseek-ai/dsh-shell-env'",
        "- name: '@deepseek-ai/dsh-tool-bash'",
        "- name: '@deepseek-ai/dsh-code-runtime-python'",
      ],
      {
        '@deepseek-ai/dsh-system-prompt': SystemPrompt,
        '@deepseek-ai/dsh-tools': ToolRuntime,
        '@deepseek-ai/dsh-subprocess-local': LocalSubprocessRuntime,
        '@deepseek-ai/dsh-bash-local': LocalBashExecutor,
        '@deepseek-ai/dsh-shell-env': BashEnvPlugin,
        '@deepseek-ai/dsh-tool-bash': ToolBash,
        '@deepseek-ai/dsh-code-runtime-python': PythonCodeRuntime,
      },
    )

    // The assembled SDK now declares the real `bash` tool as a Python method.
    const assembly = await context.systemPrompt.assemble()
    const sdk = assembly.sections.find(section => section.name === 'tools:sdk')
    expect(sdk?.text).toContain('async def bash(self, args:')

    // A Python program calls the real bash tool and returns its structured result.
    const result = await runCode(context, [
      'r = await tools.bash({"command": "printf PYTHON_BRIDGE_OK", "description": "Print a bridge marker"})',
      'return {"exit": r["exitCode"], "out": r["stdout"]["text"]}',
    ].join('\n'))
    expect(result.isError).toBe(false)
    expect(result.value).toEqual({ logs: [], result: { exit: 0, out: 'PYTHON_BRIDGE_OK' } })
  })
})
