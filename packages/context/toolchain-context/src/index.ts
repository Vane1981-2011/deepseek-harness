/**
 * Toolchain availability context. On the first step of each session, probes a
 * curated list of CLI tools in one shell pass and appends a compact,
 * source-attributed summary of what is and is not installed, so the model
 * spends no tool calls discovering the local toolchain. One probe per agent;
 * an absent shell seam or a failed query is a no-op, never an error.
 * @module @deepseek-ai/dsh-toolchain-context
 */

import type { Context, LoggerService } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import type { Agent, PreStepDecision } from '@deepseek-ai/dsh-agent'
import type { ShellExecutor, ShellRunResult } from '@deepseek-ai/dsh-shell'
import { createUserMessage } from '@deepseek-ai/dsh-llm'

/** Cordis plugin name used by loader diagnostics. */
export const name = 'toolchain-context'

/** The agent registry that owns pre-step processing. */
export const inject = ['agents']

/** Curated toolchain probed once per session, ordered for a stable rendered summary. */
const DEFAULT_TOOLS = [
  'git', 'gh', 'node', 'pnpm', 'npm', 'python3', 'uv', 'pipx',
  'docker', 'ffmpeg', 'ollama', 'tesseract', 'pandoc', 'jq', 'brew', 'fswatch',
]

/** A tool name is a bare executable token; anything else would need shell quoting on the probe line. */
const TOOL_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/

/** Per-session toolchain inventory. Invalid tool names fail plugin load. */
export interface Config {
  /** CLI tool names to probe; defaults to the curated toolchain list. */
  tools?: string[]
}

/** Schemastery validation for {@link Config}. */
export const Config: z<Config> = z.object({
  tools: z.array(z.string()).default([...DEFAULT_TOOLS]),
})

/**
 * Validate tool names fail-loud and return them. A name that is not a bare
 * executable token cannot be interpolated safely into the probe command line.
 * @param tools - the configured list, or `undefined` for the default.
 * @returns the validated, deduplicated list.
 */
function resolveTools(tools: readonly string[] | undefined): string[] {
  const list = tools ?? [...DEFAULT_TOOLS]
  const seen = new Set<string>()
  for (const tool of list) {
    if (!TOOL_NAME.test(tool)) {
      throw new Error(`toolchain-context: invalid tool name ${JSON.stringify(tool)} — must match ${TOOL_NAME.toString()}`)
    }
    if (seen.has(tool)) throw new Error(`toolchain-context: duplicate tool ${JSON.stringify(tool)}`)
    seen.add(tool)
  }
  return [...list]
}

/** Render the durable availability summary, one line per set. */
function renderInventory(entries: Array<[string, boolean]>): string {
  const available = entries.filter(([, ok]) => ok).map(([tool]) => tool)
  const missing = entries.filter(([, ok]) => !ok).map(([tool]) => tool)
  return 'Toolchain availability (this machine):\n'
    + `available: ${available.length > 0 ? available.join(', ') : '(none)'}\n`
    + `missing: ${missing.length > 0 ? missing.join(', ') : '(none)'}`
}

/**
 * Probe the configured tools in one shell pass. Availability is optional
 * context, so a rejection or a nonzero exit is a failed query, not a turn
 * failure: both are contained and reported as a warning.
 * @param shell - the executor service used to run the read-only `command -v` probes.
 * @param tools - validated tool names.
 * @param logger - receives a warning when the executor rejects the query.
 * @param signal - abort signal forwarded to the executor.
 * @returns `[tool, available]` entries in configured order, or `undefined` on any failure.
 */
async function probe(
  shell: ShellExecutor,
  tools: string[],
  logger: LoggerService,
  signal: AbortSignal,
): Promise<Array<[string, boolean]> | undefined> {
  const command = `for t in ${tools.join(' ')}; do command -v "$t" >/dev/null 2>&1 && echo "$t=yes" || echo "$t=no"; done`
  let result: ShellRunResult
  try {
    result = await shell.run(shell.resolve({ command, signal }))
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error)
    logger.warn(`toolchain-context: probe failed: ${message}; injecting no inventory this session`)
    return undefined
  }
  if (result.exitCode !== 0) return undefined
  const entries: Array<[string, boolean]> = []
  for (const line of result.stdout.text.split('\n')) {
    const match = /^([A-Za-z0-9._-]+)=(yes|no)$/.exec(line)
    if (match === null) continue
    entries.push([match[1] as string, match[2] === 'yes'])
  }
  return entries.length === tools.length ? entries : undefined
}

/**
 * Register a prepended pre-step listener for the lifetime of `ctx`.
 * @param ctx - plugin context; the listener is disposed with it.
 * @param config - the tool list to probe.
 * @throws when a tool name is not a bare executable token or is duplicated.
 */
export function apply(ctx: Context, config: Config): void {
  const tools = resolveTools(config.tools)
  // One probe per agent; the toolchain is stable for the process lifetime.
  const injected = new WeakMap<Agent, boolean>()

  ctx.on('agent/pre-step', async (
    { agent, step, signal },
    next,
  ): Promise<PreStepDecision> => {
    const decision = await next()
    if (decision.kind === 'reject' || signal.aborted || step !== 1) return decision
    if (injected.get(agent) === true) return decision
    const shell = ctx.get('shell')
    if (shell === undefined) return decision
    const entries = await probe(shell, tools, ctx.logger, signal)
    if (entries === undefined) return decision
    injected.set(agent, true)
    const text = renderInventory(entries)
    /* jscpd:ignore-start */
    return {
      kind: 'enter',
      messages: [
        createUserMessage({
          content: [{ type: 'text', text }],
          source: { kind: 'plugin', plugin: name, form: 'snapshot', sections: [{ name, text }] },
        }),
        ...decision.messages,
      ],
    }
    /* jscpd:ignore-end */
  }, { prepend: true })
}
