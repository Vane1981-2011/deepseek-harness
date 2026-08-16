import { afterEach, describe, expect, it, vi } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { Session, SessionId } from '@deepseek-ai/dsh-session'
import AgentRegistry, { agentEvents, Inbox, type Agent } from '@deepseek-ai/dsh-agent'
import { createUserMessage } from '@deepseek-ai/dsh-llm'
import { ShellExecutor } from '@deepseek-ai/dsh-shell'
import type { ShellExecRequest, ShellExecSpec, ShellProcess, ShellRunResult } from '@deepseek-ai/dsh-shell'
import * as toolchainContext from '@deepseek-ai/dsh-toolchain-context'
import type { Config } from '@deepseek-ai/dsh-toolchain-context'

const SIGNAL = new AbortController().signal

function runResult(stdout: string, overrides: Partial<ShellRunResult> = {}): ShellRunResult {
  return {
    exitCode: 0,
    signal: null,
    timedOut: false,
    aborted: false,
    timeoutMs: 60_000,
    stdout: { text: stdout, truncated: false },
    stderr: { text: '', truncated: false },
    ...overrides,
  }
}

/** A scriptable fake `ctx.shell` recording the command it was asked to run. */
class FakeBash extends ShellExecutor {
  commands: string[] = []
  result: ShellRunResult = runResult('')
  runError?: Error

  override resolve(request: ShellExecRequest): ShellExecSpec {
    return {
      command: request.command,
      workdir: request.workdir ?? '/work',
      timeoutMs: request.timeoutMs ?? 60_000,
      stdoutMaxBytes: request.stdoutMaxBytes ?? 64_000,
      signal: request.signal,
      sandboxPolicy: request.sandboxPolicy,
    }
  }
  override async run(spec: ShellExecSpec): Promise<ShellRunResult> {
    this.commands.push(spec.command)
    if (this.runError) throw this.runError
    return this.result
  }
  override start(): ShellProcess {
    throw new Error('toolchain-context must never start a background job')
  }
}

async function mount(config: Config = {}, withBash = false): Promise<{ ctx: Context; bash: FakeBash | undefined }> {
  const ctx = new Context()
  await ctx.plugin(AgentRegistry)
  let bash: FakeBash | undefined
  if (withBash) {
    await ctx.plugin(FakeBash)
    bash = ctx.shell as FakeBash
  }
  await ctx.plugin(toolchainContext, config)
  return { ctx, bash }
}

function sessionAgent(session: Session, id = 'agent'): Agent {
  return {
    id: SessionId(id),
    options: {},
    session,
    inbox: new Inbox(session, { inserted: () => {}, discarded: () => {}, claimed: () => {} }),
    status: 'running',
    ctx: new Context(),
    send: () => {},
    followup: () => {},
    steer: () => {},
    inject: () => { throw new Error('toolchain-context must append directly to the open step') },
    cancel() {},
    runMaintenance: task => task(new AbortController().signal),
    whenIdle: () => Promise.resolve(),
  }
}

function openMessageTurn(session: Session, turn: number): void {
  session.append('turn/start', { turn })
  session.append('user/message', createUserMessage({
    content: [{ type: 'text', text: `turn ${turn}` }],
    source: { kind: 'user' },
  }), { surfaceOp: 'append' })
}

function contextTexts(session: Session): string[] {
  const texts: string[] = []
  for (const event of session.events) {
    if (event.type === 'user/message'
      && event.data.source.kind === 'plugin'
      && event.data.source.plugin === 'toolchain-context') {
      texts.push(event.data.content.find(block => block.type === 'text')?.text ?? '')
    }
  }
  return texts
}

async function fire(
  ctx: Context,
  agent: Agent,
  turn: number,
  step: number,
  signal: AbortSignal = SIGNAL,
): Promise<void> {
  const decision = await agentEvents(ctx, agent).waterfall(
    'agent/pre-step',
    { messages: [], turn, step, signal },
    () => Promise.resolve({ kind: 'enter' as const, messages: [] }),
  )
  if (decision.kind === 'enter') {
    for (const message of decision.messages) {
      agent.session.append('user/message', message, { surfaceOp: 'append' })
    }
  }
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('toolchain-context injection', () => {
  it('injects the availability summary on the first step of a turn', async () => {
    const { ctx, bash } = await mount({ tools: ['git', 'gh', 'node'] }, true)
    bash!.result = runResult('git=yes\ngh=no\nnode=yes\n')
    const session = Session.create(SessionId('first'))
    openMessageTurn(session, 1)

    await fire(ctx, sessionAgent(session), 1, 1)

    expect(contextTexts(session)).toEqual([
      'Toolchain availability (this machine):\n'
      + 'available: git, node\n'
      + 'missing: gh',
    ])
    const event = session.events.at(-1)
    if (event?.type !== 'user/message') throw new Error('missing toolchain context')
    expect(event.data.source).toMatchObject({
      kind: 'plugin',
      plugin: 'toolchain-context',
      form: 'snapshot',
      sections: [{ name: 'toolchain-context' }],
    })
    expect(event.surfaceOp).toBe('append')
  })

  it('probes every configured tool in one shell pass', async () => {
    const { ctx, bash } = await mount({ tools: ['git', 'gh', 'node'] }, true)
    bash!.result = runResult('git=yes\ngh=yes\nnode=yes\n')
    const session = Session.create(SessionId('command'))
    openMessageTurn(session, 1)

    await fire(ctx, sessionAgent(session), 1, 1)

    expect(bash!.commands).toHaveLength(1)
    const command = bash!.commands[0]!
    expect(command).toContain('for t in git gh node')
    expect(command).toContain('command -v "$t"')
    expect(command).toContain('echo "$t=yes"')
    expect(command).toContain('echo "$t=no"')
  })

  it('injects once per session, not once per turn', async () => {
    const { ctx, bash } = await mount({ tools: ['git'] }, true)
    bash!.result = runResult('git=yes\n')
    const session = Session.create(SessionId('once'))
    const agent = sessionAgent(session)
    openMessageTurn(session, 1)
    await fire(ctx, agent, 1, 1)
    openMessageTurn(session, 2)
    await fire(ctx, agent, 2, 1)

    expect(contextTexts(session)).toHaveLength(1)
    expect(bash!.commands).toHaveLength(1)
  })

  it('injects nothing when no shell seam is mounted', async () => {
    const { ctx } = await mount({ tools: ['git'] }, false)
    const session = Session.create(SessionId('no-bash'))
    openMessageTurn(session, 1)

    await fire(ctx, sessionAgent(session), 1, 1)

    expect(contextTexts(session)).toEqual([])
  })

  it('injects nothing when the probe exits nonzero', async () => {
    const { ctx, bash } = await mount({ tools: ['git'] }, true)
    bash!.result = runResult('', { exitCode: 1 })
    const session = Session.create(SessionId('failed'))
    openMessageTurn(session, 1)

    await fire(ctx, sessionAgent(session), 1, 1)

    expect(contextTexts(session)).toEqual([])
  })

  it('injects nothing when the executor rejects the query', async () => {
    const { ctx, bash } = await mount({ tools: ['git'] }, true)
    bash!.runError = new Error('denied')
    const session = Session.create(SessionId('rejected'))
    openMessageTurn(session, 1)

    await fire(ctx, sessionAgent(session), 1, 1)

    expect(contextTexts(session)).toEqual([])
  })
})

describe('config validation fails loud', () => {
  it('rejects a tool name that is not a bare executable token', async () => {
    const ctx = new Context()
    await ctx.plugin(AgentRegistry)
    await ctx.plugin(FakeBash)
    await expect(ctx.plugin(toolchainContext, { tools: ['bad name'] })).rejects.toThrow(/invalid tool name/)
  })

  it('rejects a duplicate tool name', async () => {
    const ctx = new Context()
    await ctx.plugin(AgentRegistry)
    await ctx.plugin(FakeBash)
    await expect(ctx.plugin(toolchainContext, { tools: ['git', 'git'] })).rejects.toThrow(/duplicate tool/)
  })
})
