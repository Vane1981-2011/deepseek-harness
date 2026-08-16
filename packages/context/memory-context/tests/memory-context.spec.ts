import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { createUserMessage, CallId } from '@deepseek-ai/dsh-llm'
import { SessionId, type SessionEvent } from '@deepseek-ai/dsh-session'
import type { Agent } from '@deepseek-ai/dsh-agent'
import AgentLoop from '@deepseek-ai/dsh-agent-loop'
import { mountAgentLoopTestDependencies } from '@deepseek-ai/dsh-agent-loop-testkit'
import * as MemoryContext from '@deepseek-ai/dsh-memory-context'
import type { Config } from '@deepseek-ai/dsh-memory-context'
import { MockAdapter, textResponse } from '../../../core/agent-loop/tests/mock-adapter.ts'

const testToolSignal = new AbortController().signal

let root: string | undefined

afterEach(async () => {
  if (root !== undefined) await rm(root, { recursive: true, force: true })
  root = undefined
})

/** Boot the core spine + memory context, pointing at a fresh per-test store. */
async function harness(config: Config = {}): Promise<Context> {
  root = await mkdtemp(join(tmpdir(), 'dsh-memory-context-'))
  const ctx = new Context()
  await mountAgentLoopTestDependencies(ctx)
  await ctx.plugin(AgentLoop, { agents: [] })
  await ctx.plugin(MemoryContext, {
    file: config.file ?? join(root, 'memory.jsonl'),
    maxInjectChars: config.maxInjectChars ?? 4000,
    maxEntries: config.maxEntries ?? 200,
  })
  return ctx
}

function waitForIdle(ctx: Context, agent: Agent): Promise<void> {
  return new Promise((resolve) => { const d = ctx.on('agent/status', ({ agent: s, status: st }) => { if (s === agent && st === 'idle') { d(); resolve() } }) })
}

/** The injected memory context message, if any, in the agent's log. */
function injectedMemory(agent: Agent): string | undefined {
  return [...agent.session.events]
    .filter((e): e is SessionEvent<'user/message'> => {
      if (e.type !== 'user/message' || e.data.source.kind !== 'plugin') return false
      return (e.data.source as { plugin?: string }).plugin === 'memory-context'
    })
    .map(e => e.data.content.map(block => block.type === 'text' ? block.text : '').join('|'))
    .at(-1)
}

describe('memory injection', () => {
  it('injects prior notes as context on the first step of a session', async () => {
    const ctx = await harness()
    const file = join(root!, 'memory.jsonl')
    await writeFile(file, `${JSON.stringify({ ts: 1, text: 'user prefers DuPont-first analysis', tags: ['preference'] })}\n`)

    const adapter = new MockAdapter([textResponse('done')])
    ctx.llm.registerAdapter(['mock'], adapter)
    const agent = ctx.agentLoop.create(SessionId('a1'), { provider: 'mock', model: 'mock' })
    agent.followup(createUserMessage({ content: [{ type: 'text', text: 'go' }], source: { kind: 'user' } }))
    await waitForIdle(ctx, agent)

    expect(injectedMemory(agent)).toContain('user prefers DuPont-first analysis')
    expect(injectedMemory(agent)).toContain('Cross-session memory')
  })

  it('injects nothing when the store is empty', async () => {
    const ctx = await harness()
    const adapter = new MockAdapter([textResponse('done')])
    ctx.llm.registerAdapter(['mock'], adapter)
    const agent = ctx.agentLoop.create(SessionId('a1'), { provider: 'mock', model: 'mock' })
    agent.followup(createUserMessage({ content: [{ type: 'text', text: 'go' }], source: { kind: 'user' } }))
    await waitForIdle(ctx, agent)

    expect(injectedMemory(agent)).toBeUndefined()
  })
})

describe('memory tools', () => {
  it('memory_remember appends a note and memory_recall finds it by substring', async () => {
    const ctx = await harness()
    const file = join(root!, 'memory.jsonl')

    const remember = await ctx.tools.execute({
      signal: testToolSignal,
      callId: CallId('c1'),
      name: 'memory_remember',
      arguments: { text: 'the client is a manufacturing group', tags: ['client'] },
    })
    expect(remember.isError).toBe(false)
    expect(JSON.parse(await readFile(file, 'utf8'))).toMatchObject({ text: 'the client is a manufacturing group', tags: ['client'] })

    const recall = await ctx.tools.execute({
      signal: testToolSignal,
      callId: CallId('c2'),
      name: 'memory_recall',
      arguments: { query: 'manufacturing' },
    })
    expect(recall.isError).toBe(false)
    expect(recall.value).toEqual(['the client is a manufacturing group'])
  })

  it('memory_recall returns no matches for an absent query', async () => {
    const ctx = await harness()
    const recall = await ctx.tools.execute({
      signal: testToolSignal,
      callId: CallId('c1'),
      name: 'memory_recall',
      arguments: { query: 'nothing' },
    })
    expect(recall.isError).toBe(false)
    expect(recall.value).toEqual([])
  })

  it('truncates the store to maxEntries', async () => {
    const ctx = await harness({ maxEntries: 2 })
    const file = join(root!, 'memory.jsonl')
    for (let i = 1; i <= 4; i++) {
      await ctx.tools.execute({
        signal: testToolSignal,
        callId: CallId(`c${i}`),
        name: 'memory_remember',
        arguments: { text: `note ${i}` },
      })
    }
    const lines = (await readFile(file, 'utf8')).trim().split('\n')
    expect(lines).toHaveLength(2)
    expect(lines.map(line => (JSON.parse(line) as { text: string }).text)).toEqual(['note 3', 'note 4'])
  })
})

describe('config validation fails loud', () => {
  async function spine(): Promise<Context> {
    const ctx = new Context()
    await mountAgentLoopTestDependencies(ctx)
    await ctx.plugin(AgentLoop, { agents: [] })
    return ctx
  }

  it.each([
    [{ maxInjectChars: 0 }, /maxInjectChars/],
    [{ maxEntries: 0 }, /maxEntries/],
    [{ maxInjectChars: 1.5 }, /maxInjectChars/],
  ])('rejects invalid config %#', async (config, message) => {
    const ctx = await spine()
    await expect(ctx.plugin(MemoryContext, config as Config)).rejects.toThrow(message)
  })
})
