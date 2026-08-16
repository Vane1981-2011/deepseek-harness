/**
 * Cross-session memory for the exclusive agent. On the first step of each
 * session it reads a JSONL memory store and injects a compact summary of prior
 * notes as context, and it registers `memory_remember` + `memory_recall` tools
 * so the model can persist and search notes across sessions. The store is a
 * plain append-only JSONL file under the harness home by default; a missing or
 * corrupt file is treated as empty, never an error.
 * @module @deepseek-ai/dsh-memory-context
 */

import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import type { Agent, PreStepDecision } from '@deepseek-ai/dsh-agent'
import { createUserMessage } from '@deepseek-ai/dsh-llm'
import { defineTool } from '@deepseek-ai/dsh-tools'
import { resolveDshHome } from '@deepseek-ai/dsh-home-paths'

export const name = 'memory-context'

/** The agent registry (pre-step injection) and the tool registry (memory tools). */
export const inject = ['agents', 'tools']

/**
 * Plugin config, validated by the same-named schemastery schema plus the
 * load-time checks in `apply` (a non-positive `maxInjectChars` or `maxEntries`
 * throws at plugin load).
 */
export interface Config {
  /** Memory-store path; empty uses `<dsh home>/memory.jsonl`. */
  file?: string
  /** Cap on the injected memory summary, in characters (default 4000). */
  maxInjectChars?: number
  /** Cap on retained notes; the oldest drop when exceeded (default 200). */
  maxEntries?: number
}

export const Config: z<Config> = z.object({
  file: z.string().default(''),
  maxInjectChars: z.number().default(4000),
  maxEntries: z.number().default(200),
})

/** One persisted note. */
interface MemoryEntry {
  ts: number
  text: string
  tags: string[]
}

/** Read every note from the JSONL store; a missing file or corrupt line yields nothing. */
function readEntries(file: string): MemoryEntry[] {
  if (!existsSync(file)) return []
  const entries: MemoryEntry[] = []
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (line.trim() === '') continue
    try {
      const parsed = JSON.parse(line) as MemoryEntry
      if (typeof parsed.text === 'string' && parsed.text.length > 0 && Array.isArray(parsed.tags)) entries.push(parsed)
    } catch {
      // skip a corrupt line
    }
  }
  return entries
}

/** Append one note and truncate to the newest `maxEntries`; returns the retained count. */
function appendEntry(file: string, text: string, tags: string[], maxEntries: number): number {
  mkdirSync(dirname(file), { recursive: true })
  appendFileSync(file, `${JSON.stringify({ ts: Date.now(), text, tags } satisfies MemoryEntry)}\n`)
  const entries = readEntries(file)
  if (entries.length > maxEntries) {
    writeFileSync(file, `${entries.slice(-maxEntries).map(entry => JSON.stringify(entry)).join('\n')}\n`)
    return maxEntries
  }
  return entries.length
}

/** Render the newest notes, newest first, bounded by `maxChars`. */
function renderMemory(entries: MemoryEntry[], maxChars: number): string {
  const lines: string[] = []
  let used = 0
  for (const entry of [...entries].reverse()) {
    const tagText = entry.tags.length > 0 ? ` [${entry.tags.join(', ')}]` : ''
    const line = `- ${entry.text}${tagText}`
    if (used + line.length + 1 > maxChars) break
    lines.push(line)
    used += line.length + 1
  }
  if (lines.length === 0) return ''
  return `Cross-session memory (recent notes):\n${lines.join('\n')}`
}

/**
 * Mount the memory store: a prepended pre-step listener that injects the
 * summary once per agent, and the two model-facing memory tools.
 * @param ctx - plugin context carrying the agent and tool registries.
 * @param config - validated {@link Config}; the caps are re-checked fail-loud here.
 */
export function apply(ctx: Context, config: Config): void {
  const file = (config.file as string).trim() === '' ? join(resolveDshHome(), 'memory.jsonl') : (config.file as string)
  const maxInjectChars = config.maxInjectChars as number
  const maxEntries = config.maxEntries as number
  if (!Number.isInteger(maxInjectChars) || maxInjectChars < 1) {
    throw new Error(`memory-context: invalid maxInjectChars ${maxInjectChars} — must be an integer >= 1`)
  }
  if (!Number.isInteger(maxEntries) || maxEntries < 1) {
    throw new Error(`memory-context: invalid maxEntries ${maxEntries} — must be an integer >= 1`)
  }

  // One injection per agent; the store is read once at session start. The
  // pre-step skeleton below (WeakMap guard + decision prepend) is the shared
  // context-plugin shape, identical to toolchain-context's.
  /* jscpd:ignore-start */
  const injected = new WeakMap<Agent, boolean>()

  ctx.on('agent/pre-step', async (
    { agent, step, signal },
    next,
  ): Promise<PreStepDecision> => {
    const decision = await next()
    if (decision.kind === 'reject' || signal.aborted || step !== 1) return decision
    if (injected.get(agent) === true) return decision
    injected.set(agent, true)
    const text = renderMemory(readEntries(file), maxInjectChars)
    if (text === '') return decision
    return {
      kind: 'enter',
      messages: [
        createUserMessage({
          content: [{ type: 'text', text }],
          source: { kind: 'plugin', plugin: name, form: 'snapshot', sections: [{ name: 'memory', text }] },
        }),
        ...decision.messages,
      ],
    }
  })
  /* jscpd:ignore-end */

  ctx.tools.register(defineTool({
    name: 'memory_remember',
    description: 'Persist a fact, preference, or decision to cross-session memory; it is re-injected as context at the start of later sessions.',
    parameters: {
      text: { type: 'string', required: true, description: 'A self-contained note to remember for future sessions.' },
      tags: { type: 'array', items: { type: 'string' }, description: 'Optional tags for later recall.' },
    },
    output: {
      schema: { type: 'string' },
      render: (_args, value) => [{ type: 'text', text: value }],
    },
    execute(args) {
      const count = appendEntry(file, args.text, args.tags ?? [], maxEntries)
      return Promise.resolve(`remembered (${count} note${count === 1 ? '' : 's'} retained)`)
    },
  }))

  ctx.tools.register(defineTool({
    name: 'memory_recall',
    description: 'Search cross-session memory for notes whose text or tags contain a query substring.',
    parameters: {
      query: { type: 'string', required: true, description: 'Substring matched against note text and tags (case-insensitive).' },
    },
    output: {
      schema: { type: 'array', items: { type: 'string' } },
      render: (_args, value) => value.length === 0
        ? [{ type: 'text', text: '(no matching notes)' }]
        : [{ type: 'text', text: value.join('\n') }],
    },
    execute(args) {
      const query = args.query.toLowerCase()
      const matches = readEntries(file)
        .filter(entry => entry.text.toLowerCase().includes(query) || entry.tags.some(tag => tag.toLowerCase().includes(query)))
        .map(entry => entry.text)
      return Promise.resolve(matches)
    },
  }))
}
