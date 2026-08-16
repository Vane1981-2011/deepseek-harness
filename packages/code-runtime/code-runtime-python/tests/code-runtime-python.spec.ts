import { describe, expect, it } from 'vitest'
import { spawnSync } from 'node:child_process'
import { Context } from '@deepseek-ai/cordis'
import type { CodeJsonValue } from '@deepseek-ai/dsh-code-runtime'
import { PythonCodeRuntime } from '@deepseek-ai/dsh-code-runtime-python'
import type { Config } from '@deepseek-ai/dsh-code-runtime-python'

const hasPython = spawnSync('python3', ['--version']).status === 0

async function runtime(config: Config = {}): Promise<Context> {
  const ctx = new Context()
  await ctx.plugin(PythonCodeRuntime, config)
  return ctx
}

describe.skipIf(!hasPython)('PythonCodeRuntime', () => {
  it('captures print output as logs', async () => {
    const ctx = await runtime()
    const result = await ctx.codeRuntime.run({ program: 'print("hello")\nprint("world")\n', bindings: [] })
    expect(result.logs.join('')).toBe('hello\nworld\n')
    expect(result.value).toBeUndefined()
    expect(result.error).toBeUndefined()
  })

  it('returns the program return value as the completion value', async () => {
    const ctx = await runtime()
    const result = await ctx.codeRuntime.run({ program: 'return {"a": 1, "b": [2, 3]}', bindings: [] })
    expect(result.value).toEqual({ a: 1, b: [2, 3] })
  })

  it('reports a program exception with the traceback', async () => {
    const ctx = await runtime()
    const result = await ctx.codeRuntime.run({ program: 'raise ValueError("boom")', bindings: [] })
    expect(result.error?.kind).toBe('exception')
    expect(result.error?.message).toContain('ValueError')
  })

  it('reports a non-JSON completion as invalid-output', async () => {
    const ctx = await runtime()
    const result = await ctx.codeRuntime.run({ program: 'return object()', bindings: [] })
    expect(result.error).toEqual({ kind: 'invalid-output', message: 'program completion must be lossless JSON' })
  })

  it('kills a program that exceeds the wall-clock budget', async () => {
    const ctx = await runtime({ timeoutMs: 200 })
    const result = await ctx.codeRuntime.run({ program: 'import time\ntime.sleep(10)', bindings: [] })
    expect(result.error?.kind).toBe('timeout')
  })

  it('aborts an in-flight program on the request signal', async () => {
    const ctx = await runtime()
    const controller = new AbortController()
    const pending = ctx.codeRuntime.run({ program: 'import time\ntime.sleep(10)', bindings: [], signal: controller.signal })
    setTimeout(() => { controller.abort() }, 50)
    const result = await pending
    expect(result.error?.kind).toBe('abort')
  })

  it('bridges an awaited host binding call to a Python namespace method', async () => {
    const ctx = await runtime()
    const result = await ctx.codeRuntime.run({
      program: 'return await tools.add({"a": 1, "b": 2})',
      bindings: [{
        global: 'tools',
        functions: {
          add: async (args) => { const { a, b } = args as { a: number; b: number }; return a + b },
        },
      }],
    })
    expect(result.value).toBe(3)
    expect(result.error).toBeUndefined()
  })

  it('overlaps independent binding calls under asyncio.gather', async () => {
    const ctx = await runtime()
    const result = await ctx.codeRuntime.run({
      program: 'import asyncio\nreturn await asyncio.gather(tools.add({"a": 1, "b": 2}), tools.add({"a": 10, "b": 20}))',
      bindings: [{
        global: 'tools',
        functions: {
          add: async (args) => { const { a, b } = args as { a: number; b: number }; return a + b },
        },
      }],
    })
    expect(result.value).toEqual([3, 30])
    expect(result.error).toBeUndefined()
  })

  it('raises a Python exception when a binding resolves to non-lossless JSON', async () => {
    const ctx = await runtime()
    const result = await ctx.codeRuntime.run({
      program: 'try:\n    await tools.bad()\nexcept Exception as e:\n    return str(e)',
      bindings: [{ global: 'tools', functions: { bad: async () => undefined as unknown as CodeJsonValue } }],
    })
    expect(result.value).toContain('lossless JSON')
  })

  it('materializes a binding error class carrying the failing member name', async () => {
    const ctx = await runtime()
    const result = await ctx.codeRuntime.run({
      program: 'try:\n    await tools.fail()\nexcept ToolsError as e:\n    return {"member": e.member, "message": str(e)}',
      bindings: [{
        global: 'tools',
        functions: { fail: async () => { throw new Error('nope') } },
        errorClass: { name: 'ToolsError', memberNameProperty: 'member' },
      }],
    })
    expect(result.value).toEqual({ member: 'fail', message: 'nope' })
  })
})

describe('config validation fails loud', () => {
  it.each([
    [{ pythonExecutable: '  ' }, /pythonExecutable/],
    [{ timeoutMs: 0 }, /timeoutMs/],
    [{ maxOutputBytes: 0 }, /maxOutputBytes/],
    [{ maxOutputBytes: 1.5 }, /maxOutputBytes/],
  ])('rejects invalid config %#', async (config, message) => {
    const ctx = new Context()
    await expect(ctx.plugin(PythonCodeRuntime, config as Config)).rejects.toThrow(message)
  })
})
