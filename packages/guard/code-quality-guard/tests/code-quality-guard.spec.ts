import { describe, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { createUserMessage, CallId } from '@deepseek-ai/dsh-llm'
import { SessionId, type SessionEvent } from '@deepseek-ai/dsh-session'
import { defineContentToolFixture } from '@deepseek-ai/dsh-tools'
import type { Agent } from '@deepseek-ai/dsh-agent'
import AgentLoop from '@deepseek-ai/dsh-agent-loop'
import { mountAgentLoopTestDependencies } from '@deepseek-ai/dsh-agent-loop-testkit'
import * as CodeQualityGuard from '@deepseek-ai/dsh-code-quality-guard'
import type { Config } from '@deepseek-ai/dsh-code-quality-guard'
import { MockAdapter, textResponse, toolCallResponse } from '../../../core/agent-loop/tests/mock-adapter.ts'

const testToolSignal = new AbortController().signal

/**
 * Behavior suite for the code-quality guard: the deterministic scan
 * (string-replace parse, hardcoded scale), once-per-burst delivery and its
 * user-message reset, `content` vs `new_string` payload selection, finding and
 * snippet caps, fold-onto-downstream-decision, and fail-loud config validation
 * — all driven through a real agent loop against a scripted mock adapter.
 */

/** Boot the core spine + the guard; the caller registers adapters and extra listeners. */
async function harness(config: Config = {}): Promise<Context> {
  const ctx = new Context()
  await mountAgentLoopTestDependencies(ctx)
  await ctx.plugin(AgentLoop, { agents: [] })
  await ctx.plugin(CodeQualityGuard, config)
  ctx.tools.register(defineContentToolFixture({
    name: 'write',
    description: 'w',
    parameters: {
      file_path: { type: 'string', required: true },
      content: { type: 'string', required: true },
    },
    async execute() { return [{ type: 'text', text: 'ok' }] },
  }))
  ctx.tools.register(defineContentToolFixture({
    name: 'edit',
    description: 'e',
    parameters: {
      file_path: { type: 'string', required: true },
      old_string: { type: 'string', required: true },
      new_string: { type: 'string', required: true },
    },
    async execute() { return [{ type: 'text', text: 'ok' }] },
  }))
  ctx.tools.register(defineContentToolFixture({
    name: 'probe',
    description: 'p',
    parameters: { q: { type: 'string' } },
    async execute() { return [{ type: 'text', text: 'ok' }] },
  }))
  return ctx
}

function waitForIdle(ctx: Context, agent: Agent): Promise<void> {
  return new Promise((resolve) => { const d = ctx.on('agent/status', ({ agent: s, status: st }) => { if (s === agent && st === 'idle') { d(); resolve() } }) })
}

/** Every injected review user message in the agent's log, flattened to joined text + source. */
function reviews(agent: Agent): { text: string; source: unknown }[] {
  return [...agent.session.events]
    .filter((e): e is SessionEvent<'user/message'> => {
      if (e.type !== 'user/message' || e.data.source.kind !== 'plugin') return false
      return (e.data.source as { plugin?: string }).plugin === 'code-quality-guard'
    })
    .map(e => ({
      text: e.data.content.map(block => block.type === 'text' ? block.text : '').join('|'),
      source: e.data.source,
    }))
}

const guardSource = (tool: string, findings: number) => ({
  kind: 'plugin',
  plugin: 'code-quality-guard',
  form: 'notice',
  summary: `${tool} → ${findings} finding${findings === 1 ? '' : 's'}`,
})

describe('deterministic scan', () => {
  it('reports the string-replace-parse and hardcoded-scale findings with the semantic checklist', async () => {
    const ctx = await harness()
    const adapter = new MockAdapter([
      toolCallResponse('c1', 'write', {
        file_path: 'a.ts',
        content: 'const scale = 1000000;\nconst year = title.replace("年度报告", "");\n',
      }),
      textResponse('done'),
    ])
    ctx.llm.registerAdapter(['mock'], adapter)
    const agent = ctx.agentLoop.create(SessionId('a1'), { provider: 'mock', model: 'mock' })
    agent.followup(createUserMessage({ content: [{ type: 'text', text: 'go' }], source: { kind: 'user' } }))
    await waitForIdle(ctx, agent)

    const found = reviews(agent)
    expect(found).toHaveLength(1)
    expect(found[0]!.source).toEqual(guardSource('write', 2))
    expect(found[0]!.text).toContain('[R3.1 hardcoded scale]')
    expect(found[0]!.text).toContain('1000000')
    expect(found[0]!.text).toContain('[R2.2 string-replace parse]')
    expect(found[0]!.text).toContain('six code-quality failure patterns')
  })

  it('scans the `new_string` payload of an edit, not the `old_string`', async () => {
    const ctx = await harness()
    const adapter = new MockAdapter([
      toolCallResponse('c1', 'edit', {
        file_path: 'a.ts',
        old_string: 'const old = "1000000";',
        new_string: 'const fresh = label.replace("报告", "");',
      }),
      textResponse('done'),
    ])
    ctx.llm.registerAdapter(['mock'], adapter)
    const agent = ctx.agentLoop.create(SessionId('a1'), { provider: 'mock', model: 'mock' })
    agent.followup(createUserMessage({ content: [{ type: 'text', text: 'go' }], source: { kind: 'user' } }))
    await waitForIdle(ctx, agent)

    const found = reviews(agent)
    expect(found).toHaveLength(1)
    expect(found[0]!.text).toContain('string-replace parse')
    expect(found[0]!.text).toContain('label.replace')
    expect(found[0]!.text).not.toContain('1000000') // old_string is not scanned
  })

  it('injects the semantic checklist even when the scan finds nothing', async () => {
    const ctx = await harness()
    const adapter = new MockAdapter([
      toolCallResponse('c1', 'write', { file_path: 'a.ts', content: 'const x = 1 + 1;\n' }),
      textResponse('done'),
    ])
    ctx.llm.registerAdapter(['mock'], adapter)
    const agent = ctx.agentLoop.create(SessionId('a1'), { provider: 'mock', model: 'mock' })
    agent.followup(createUserMessage({ content: [{ type: 'text', text: 'go' }], source: { kind: 'user' } }))
    await waitForIdle(ctx, agent)

    const found = reviews(agent)
    expect(found).toHaveLength(1)
    expect(found[0]!.source).toEqual(guardSource('write', 0))
    expect(found[0]!.text).toContain('found no checkable patterns')
    expect(found[0]!.text).toContain('Unit/caliber normalization')
  })
})

describe('once-per-burst delivery', () => {
  it('reviews only the first code-writing call of a burst', async () => {
    const ctx = await harness()
    const adapter = new MockAdapter([
      toolCallResponse('c1', 'write', { file_path: 'a.ts', content: 'a' }),
      toolCallResponse('c2', 'write', { file_path: 'b.ts', content: 'b' }),
      toolCallResponse('c3', 'edit', { file_path: 'c.ts', old_string: 'x', new_string: 'y' }),
      textResponse('done'),
    ])
    ctx.llm.registerAdapter(['mock'], adapter)
    const agent = ctx.agentLoop.create(SessionId('a1'), { provider: 'mock', model: 'mock' })
    agent.followup(createUserMessage({ content: [{ type: 'text', text: 'go' }], source: { kind: 'user' } }))
    await waitForIdle(ctx, agent)

    expect(reviews(agent)).toHaveLength(1)
  })

  it('a new user prompt resets the burst and earns a fresh review', async () => {
    const ctx = await harness()
    const adapter = new MockAdapter([
      toolCallResponse('c1', 'write', { file_path: 'a.ts', content: 'a' }),
      textResponse('turn one done'),
      toolCallResponse('c2', 'write', { file_path: 'b.ts', content: 'b' }),
      textResponse('turn two done'),
    ])
    ctx.llm.registerAdapter(['mock'], adapter)
    const agent = ctx.agentLoop.create(SessionId('a1'), { provider: 'mock', model: 'mock' })
    agent.followup(createUserMessage({ content: [{ type: 'text', text: 'go' }], source: { kind: 'user' } }))
    await waitForIdle(ctx, agent)
    agent.followup(createUserMessage({ content: [{ type: 'text', text: 'again' }], source: { kind: 'user' } }))
    await waitForIdle(ctx, agent)

    expect(reviews(agent)).toHaveLength(2)
  })

  it('untracked tools neither scan nor reset (a probe between writes still reviews once)', async () => {
    const ctx = await harness()
    const adapter = new MockAdapter([
      toolCallResponse('c1', 'write', { file_path: 'a.ts', content: 'a' }),
      toolCallResponse('c2', 'probe', { q: 'x' }),
      toolCallResponse('c3', 'write', { file_path: 'b.ts', content: 'b' }),
      textResponse('done'),
    ])
    ctx.llm.registerAdapter(['mock'], adapter)
    const agent = ctx.agentLoop.create(SessionId('a1'), { provider: 'mock', model: 'mock' })
    agent.followup(createUserMessage({ content: [{ type: 'text', text: 'go' }], source: { kind: 'user' } }))
    await waitForIdle(ctx, agent)

    expect(reviews(agent)).toHaveLength(1)
  })
})

describe('bounds', () => {
  it('caps the number of findings at maxFindings', async () => {
    const ctx = await harness({ maxFindings: 2 })
    const content = ['1000000', '1000000', '1000000', '1000000'].join('\n')
    const adapter = new MockAdapter([
      toolCallResponse('c1', 'write', { file_path: 'a.ts', content }),
      textResponse('done'),
    ])
    ctx.llm.registerAdapter(['mock'], adapter)
    const agent = ctx.agentLoop.create(SessionId('a1'), { provider: 'mock', model: 'mock' })
    agent.followup(createUserMessage({ content: [{ type: 'text', text: 'go' }], source: { kind: 'user' } }))
    await waitForIdle(ctx, agent)

    const found = reviews(agent)
    expect(found).toHaveLength(1)
    expect(found[0]!.source).toEqual(guardSource('write', 2))
    expect(found[0]!.text.match(/\[R3.1 hardcoded scale\]/g)).toHaveLength(2)
  })

  it('head-truncates a matched line at snippetChars', async () => {
    const ctx = await harness({ snippetChars: 12 })
    const adapter = new MockAdapter([
      toolCallResponse('c1', 'write', { file_path: 'a.ts', content: 'const scale = 1000000; // a very long line that exceeds the cap' }),
      textResponse('done'),
    ])
    ctx.llm.registerAdapter(['mock'], adapter)
    const agent = ctx.agentLoop.create(SessionId('a1'), { provider: 'mock', model: 'mock' })
    agent.followup(createUserMessage({ content: [{ type: 'text', text: 'go' }], source: { kind: 'user' } }))
    await waitForIdle(ctx, agent)

    const found = reviews(agent)
    expect(found).toHaveLength(1)
    expect(found[0]!.text).toContain('…')
  })
})

describe('fold onto the downstream decision', () => {
  it('folds the review onto a downstream block and keeps its feedback', async () => {
    const ctx = await harness()
    ctx.on('tools/post-execute', async () => ({
      kind: 'block' as const,
      feedback: [{ type: 'text' as const, text: 'nope' }],
    }))
    const adapter = new MockAdapter([
      toolCallResponse('c1', 'write', { file_path: 'a.ts', content: 'a' }),
      textResponse('done'),
    ])
    ctx.llm.registerAdapter(['mock'], adapter)
    const agent = ctx.agentLoop.create(SessionId('a1'), { provider: 'mock', model: 'mock' })
    agent.followup(createUserMessage({ content: [{ type: 'text', text: 'go' }], source: { kind: 'user' } }))
    await waitForIdle(ctx, agent)

    expect(reviews(agent)).toHaveLength(1)
    const results = [...agent.session.events].filter((e): e is SessionEvent<'tool/result'> => e.type === 'tool/result')
    expect(results[0]!.data.message.content[0].isError).toBe(true)
    expect(results[0]!.data.message.content[0].content).toEqual([{ type: 'text', text: 'nope' }])
  })
})

describe('ignores non-agent callers', () => {
  it('a direct execute with no agent neither crashes nor reviews', async () => {
    const ctx = await harness()
    const direct = await ctx.tools.execute({
      signal: testToolSignal,
      callId: CallId('d1'),
      name: 'write',
      arguments: { file_path: 'a.ts', content: 'const scale = 1000000;' },
    })
    expect(direct.isError).toBe(false)

    ctx.llm.registerAdapter(['mock'], new MockAdapter([
      toolCallResponse('c1', 'write', { file_path: 'a.ts', content: 'a' }),
      textResponse('done'),
    ]))
    const agent = ctx.agentLoop.create(SessionId('a1'), { provider: 'mock', model: 'mock' })
    agent.followup(createUserMessage({ content: [{ type: 'text', text: 'go' }], source: { kind: 'user' } }))
    await waitForIdle(ctx, agent)

    expect(reviews(agent)).toHaveLength(1) // only the loop call reviewed; the direct one was ignored
  })
})

describe('config validation fails loud', () => {
  async function spine(): Promise<Context> {
    const ctx = new Context()
    await mountAgentLoopTestDependencies(ctx)
    await ctx.plugin(AgentLoop, { agents: [] })
    return ctx
  }

  it('rejects a non-positive or fractional maxFindings', async () => {
    const ctx = await spine()
    await expect(ctx.plugin(CodeQualityGuard, { maxFindings: 0 })).rejects.toThrow(/maxFindings/)
    const ctx2 = await spine()
    await expect(ctx2.plugin(CodeQualityGuard, { maxFindings: 2.5 })).rejects.toThrow(/maxFindings/)
  })

  it('rejects a non-positive or fractional snippetChars', async () => {
    const ctx = await spine()
    await expect(ctx.plugin(CodeQualityGuard, { snippetChars: 0 })).rejects.toThrow(/snippetChars/)
    const ctx2 = await spine()
    await expect(ctx2.plugin(CodeQualityGuard, { snippetChars: 12.5 })).rejects.toThrow(/snippetChars/)
  })
})
