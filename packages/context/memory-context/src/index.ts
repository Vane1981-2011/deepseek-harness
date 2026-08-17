/**
 * Cross-session memory for the exclusive agent. On the first step of each
 * session it reads a JSONL memory store and injects a compact summary of prior
 * notes as context, and it registers `memory_remember` + `memory_recall` tools
 * so the model can persist and search notes across sessions. When
 * `summarize.enabled` is set, a post-turn summarizer additionally extracts
 * durable memories from each completed turn and appends them automatically,
 * so routine decisions are remembered without the model calling
 * `memory_remember`. The store is a plain append-only JSONL file under the
 * harness home by default; a missing or corrupt file is treated as empty,
 * never an error.
 * @module @deepseek-ai/dsh-memory-context
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import type { Agent, PreStepDecision } from '@deepseek-ai/dsh-agent'
import { BlockAssembler, createUserMessage } from '@deepseek-ai/dsh-llm'
import type { ContentBlock, GenerateOptions } from '@deepseek-ai/dsh-llm'
import { defineTool } from '@deepseek-ai/dsh-tools'
import { resolveDshHome } from '@deepseek-ai/dsh-home-paths'

export const name = 'memory-context'

/** The agent registry (pre-step injection), the tool registry (memory tools), and the LLM service (post-turn summarizer). */
export const inject = ['agents', 'tools', 'llm']

/** Config for the optional post-turn summarizer. Disabled unless `enabled` is set. */
export interface SummarizeConfig {
  /** Enable the post-turn summarizer. Default false (opt-in). */
  enabled?: boolean
  /** Provider route for the summary call; empty defaults to the agent's routed provider. */
  provider?: string
  /** Model for the summary call; empty defaults to the agent's routed model. */
  model?: string
  /** Cap on the turn transcript characters fed to the summarizer (default 12000). */
  maxTranscriptChars?: number
  /** Cap on notes extracted from one turn (default 5). */
  maxNotes?: number
  /** Cap on existing notes fed to the summarizer for consolidation (default 20). */
  maxConsolidateNotes?: number
  /** Cap on entities extracted per note (default 5). */
  maxEntitiesPerNote?: number
}

/**
 * Plugin config, validated by the same-named schemastery schema plus the
 * load-time checks in `apply` (a non-positive `maxInjectChars`, `maxEntries`,
 * `maxTranscriptChars`, `maxNotes`, `maxConsolidateNotes`, or
 * `maxEntitiesPerNote` throws at plugin load).
 */
export interface Config {
  /** Memory-store path; empty uses `<dsh home>/memory.jsonl`. */
  file?: string
  /** Cap on the injected memory summary, in characters (default 4000). */
  maxInjectChars?: number
  /** Cap on retained notes; the oldest drop when exceeded (default 200). */
  maxEntries?: number
  /** Post-turn auto-extraction of memories; see {@link SummarizeConfig}. */
  summarize?: SummarizeConfig
}

const summarizeSchema: z<SummarizeConfig> = z.object({
  enabled: z.boolean().default(false),
  provider: z.string().default(''),
  model: z.string().default(''),
  maxTranscriptChars: z.number().default(12000),
  maxNotes: z.number().default(5),
  maxConsolidateNotes: z.number().default(20),
  maxEntitiesPerNote: z.number().default(5),
})

export const Config: z<Config> = z.object({
  file: z.string().default(''),
  maxInjectChars: z.number().default(4000),
  maxEntries: z.number().default(200),
  summarize: summarizeSchema,
})

/** One structured fact within a note: a short type label and its concrete value. */
interface MemoryEntity {
  name: string
  value: string
}

/** One persisted note. */
interface MemoryEntry {
  ts: number
  text: string
  tags: string[]
  entities?: MemoryEntity[]
}

/** Hard cap on one summarizer-extracted note's text, in characters. */
const MAX_NOTE_CHARS = 500
/** Hard cap on one entity name/value, in characters. */
const MAX_ENTITY_CHARS = 100
/** Hard cap on entities a single explicit `memory_remember` call may persist. */
const MAX_TOOL_ENTITIES = 20

/** Sanitize a raw `entities` value into validated name/value pairs; anything malformed yields nothing. */
function sanitizeEntities(raw: unknown): MemoryEntity[] {
  if (!Array.isArray(raw)) return []
  const entities: MemoryEntity[] = []
  for (const item of raw) {
    if (typeof item !== 'object' || item === null) continue
    const { name, value } = item as { name?: unknown; value?: unknown }
    if (typeof name !== 'string' || name.trim().length === 0) continue
    if (typeof value !== 'string' || value.trim().length === 0) continue
    entities.push({ name: name.trim().slice(0, MAX_ENTITY_CHARS), value: value.trim().slice(0, MAX_ENTITY_CHARS) })
  }
  return entities
}

/** Union two entity lists by name; a later value supersedes an earlier one for the same name. */
function mergeEntities(left: MemoryEntity[], right: MemoryEntity[]): MemoryEntity[] {
  const byName = new Map<string, string>()
  for (const entity of [...left, ...right]) byName.set(entity.name, entity.value)
  return [...byName.entries()].map(([name, value]) => ({ name, value }))
}

/** Read every note from the JSONL store; a missing file or corrupt line yields nothing. */
function readEntries(file: string): MemoryEntry[] {
  if (!existsSync(file)) return []
  const entries: MemoryEntry[] = []
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (line.trim() === '') continue
    try {
      const parsed = JSON.parse(line) as MemoryEntry
      if (typeof parsed.text === 'string' && parsed.text.length > 0 && Array.isArray(parsed.tags)) {
        entries.push({ ts: parsed.ts, text: parsed.text, tags: parsed.tags, entities: sanitizeEntities(parsed.entities) })
      }
    } catch {
      // skip a corrupt line
    }
  }
  return entries
}

/**
 * Merge-or-append one note: an exact (case-insensitive, trimmed) match
 * refreshes the matched note's timestamp and unions its tags and entities, so a
 * fact the summarizer re-extracts across turns is re-affirmed rather than
 * skipped or duplicated. Otherwise a new note is appended. Truncates to the
 * newest `maxEntries`; returns the retained count.
 */
function upsertEntry(file: string, text: string, tags: string[], entities: MemoryEntity[], maxEntries: number): number {
  mkdirSync(dirname(file), { recursive: true })
  const key = text.trim().toLowerCase()
  const entries = readEntries(file)
  const existing = entries.find(entry => entry.text.trim().toLowerCase() === key)
  if (existing !== undefined) {
    existing.ts = Date.now()
    existing.tags = [...new Set([...existing.tags, ...tags])]
    existing.entities = mergeEntities(existing.entities ?? [], entities)
  } else {
    entries.push({ ts: Date.now(), text, tags, entities })
  }
  const retained = entries.length > maxEntries ? entries.slice(-maxEntries) : entries
  writeFileSync(file, `${retained.map(entry => JSON.stringify(entry)).join('\n')}\n`)
  return retained.length
}

/**
 * Replace the note whose exact (case-insensitive, trimmed) text is `targetText`
 * with `replacement` (fresh timestamp). Used when the summarizer reports that a
 * new fact refines an existing note. When no target matches, falls back to an
 * upsert so a stale or mistyped reference degrades safely. Truncates to the
 * newest `maxEntries`; returns the retained count.
 */
function replaceEntryByText(
  file: string,
  targetText: string,
  replacement: { text: string; tags: string[]; entities: MemoryEntity[] },
  maxEntries: number,
): number {
  mkdirSync(dirname(file), { recursive: true })
  const key = targetText.trim().toLowerCase()
  const entries = readEntries(file)
  const index = entries.findIndex(entry => entry.text.trim().toLowerCase() === key)
  if (index === -1) {
    return upsertEntry(file, replacement.text, replacement.tags, replacement.entities, maxEntries)
  }
  entries[index] = { ts: Date.now(), text: replacement.text, tags: replacement.tags, entities: replacement.entities }
  const retained = entries.length > maxEntries ? entries.slice(-maxEntries) : entries
  writeFileSync(file, `${retained.map(entry => JSON.stringify(entry)).join('\n')}\n`)
  return retained.length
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

/** Render model-visible content blocks as plain text for the summarizer. */
function contentText(content: readonly ContentBlock[]): string {
  const parts: string[] = []
  for (const block of content) {
    switch (block.type) {
      case 'text':
        parts.push(block.text)
        break
      case 'tool-call':
        parts.push(`[tool-call ${block.name} ${block.arguments}]`)
        break
      case 'tool-result':
        parts.push(`[tool-result] ${contentText(block.content)}`)
        break
      case 'image':
        parts.push('[image]')
        break
      case 'reasoning':
        break
      default:
        // Merge-extensible union: unknown blocks carry no summarizable text.
        break
    }
  }
  return parts.join('')
}

/**
 * Extract the just-finished turn's model-visible transcript, bounded to
 * `maxChars`. The turn's surface events follow its `turn/start`; this plugin's
 * own injected snapshot is skipped so the summarizer never re-summarizes memory.
 */
function turnTranscript(agent: Agent, turn: number, maxChars: number): string {
  const events = agent.session.events
  const turnStart = events.findLast(event => event.type === 'turn/start' && event.data.turn === turn)
  if (turnStart === undefined) return ''
  const lines: string[] = []
  let used = 0
  for (const event of events) {
    if (event.seq <= turnStart.seq) continue
    let label: string
    let text: string
    if (event.type === 'user/message') {
      if (event.data.source.kind === 'plugin' && event.data.source.plugin === name) continue
      label = 'User'
      text = contentText(event.data.content)
    } else if (event.type === 'assistant/message') {
      label = 'Assistant'
      text = contentText(event.data.message.content)
    } else if (event.type === 'tool/result') {
      label = 'Tool result'
      text = contentText(event.data.message.content)
    } else {
      continue
    }
    if (text.trim() === '') continue
    const line = `${label}: ${text}`
    if (used + line.length + 1 > maxChars) break
    lines.push(line)
    used += line.length + 1
  }
  return lines.join('\n')
}

/** Resolve the summarizer's provider/model: explicit config, then the agent's routed header, then its options. */
function summarizeTarget(
  agent: Agent,
  summarize: SummarizeConfig,
): { provider: string; model: string } | undefined {
  const provider = summarize.provider
  const model = summarize.model
  if (provider !== undefined && provider.length > 0 && model !== undefined && model.length > 0) {
    return { provider, model }
  }
  const routed = agent.session.requestHeader()?.config
  if (routed !== undefined && routed.provider.length > 0 && routed.model.length > 0) {
    return { provider: routed.provider, model: routed.model }
  }
  const options = agent.options
  if (options.provider !== undefined && options.provider.length > 0
    && options.model !== undefined && options.model.length > 0) {
    return { provider: options.provider, model: options.model }
  }
  return undefined
}

/** The summarizer's consolidation directive, delivered as the system slot. */
function memorySystemPrompt(maxNotes: number, maxEntitiesPerNote: number, existing: MemoryEntry[]): string {
  const existingBlock = existing.length === 0
    ? '(no existing notes)'
    : existing.map((entry, index) => `${index + 1}. ${entry.text}`).join('\n')
  return [
    'You maintain a cross-session memory of durable facts, decisions, and user preferences for an AI agent.',
    'Consolidate the EXISTING notes (numbered below) with the latest conversation turn (the message that follows):',
    '- If a new fact refines or extends an existing note (same subject), output ONE note whose "refines" is that note\'s 1-based index, and whose "text" is the combined, still-true fact.',
    '- Otherwise output a standalone note (omit "refines").',
    '- Preserve every still-true fact; never drop a fact that remains true.',
    `- Optionally attach up to ${maxEntitiesPerNote} entities per note as "entities": [{"name": "client", "value": "ACME"}], where "name" is a short type label and "value" is the concrete value.`,
    `Output a JSON array of at most ${maxNotes} notes: {"text": "...", "tags": ["..."], "entities": [...], "refines": <index>}. All fields except "text" are optional. Output only the JSON array.`,
    '',
    'EXISTING NOTES:',
    existingBlock,
  ].join('\n')
}

/** One summarizer-extracted note, after defensive JSON parsing. */
interface SummarizedNote {
  text: string
  tags: string[]
  entities: MemoryEntity[]
  /** 1-based index into the consolidation window this note refines, when set. */
  refines?: number
}

/**
 * Locate the JSON array in a completion that may carry markdown fences or
 * surrounding prose. A fenced ```json block is preferred; otherwise the first
 * balanced `[...]` (skipping `]` inside string literals) is returned. Returns
 * `undefined` when no balanced array is present.
 */
function extractJsonArray(raw: string): string | undefined {
  const fence = raw.match(/```(?:json)?\s*([\s\S]*?)```/)
  const candidate = fence !== null ? (fence[1] ?? '') : raw
  const start = candidate.indexOf('[')
  if (start === -1) return undefined
  let depth = 0
  let inString = false
  let escaped = false
  for (let index = start; index < candidate.length; index += 1) {
    const char = candidate.charAt(index)
    if (inString) {
      if (escaped) { escaped = false; continue }
      if (char === '\\') { escaped = true; continue }
      if (char === '"') { inString = false; continue }
      continue
    }
    if (char === '"') { inString = true; continue }
    if (char === '[') { depth += 1; continue }
    if (char === ']') {
      depth -= 1
      if (depth === 0) return candidate.slice(start, index + 1)
    }
  }
  return undefined
}

/** Parse the summarizer's JSON-array output defensively; anything malformed yields no notes. */
function parseNotes(raw: string, maxNotes: number, maxEntitiesPerNote: number): SummarizedNote[] {
  const json = extractJsonArray(raw)
  if (json === undefined) return []
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch {
    return []
  }
  if (!Array.isArray(parsed)) return []
  const notes: SummarizedNote[] = []
  for (const item of parsed.slice(0, maxNotes)) {
    if (typeof item !== 'object' || item === null) continue
    const candidate = item as { text?: unknown; tags?: unknown; entities?: unknown; refines?: unknown }
    if (typeof candidate.text !== 'string' || candidate.text.trim().length === 0) continue
    const text = candidate.text.trim().slice(0, MAX_NOTE_CHARS)
    const tags = Array.isArray(candidate.tags)
      ? candidate.tags.filter((tag): tag is string => typeof tag === 'string').slice(0, 8)
      : []
    const entities = sanitizeEntities(candidate.entities).slice(0, maxEntitiesPerNote)
    const refines = typeof candidate.refines === 'number' && Number.isInteger(candidate.refines) && candidate.refines >= 1
      ? candidate.refines
      : undefined
    notes.push({ text, tags, entities, ...refines === undefined ? {} : { refines } })
  }
  return notes
}

/**
 * Summarize one completed turn into durable memories via a one-shot
 * `ctx.llm.stream()` call. Best-effort: an empty transcript, a missing target,
 * or any model/parse failure appends nothing and never propagates.
 */
async function summarizeTurn(
  ctx: Context,
  file: string,
  maxEntries: number,
  summarize: SummarizeConfig,
  agent: Agent,
  turn: number,
  signal: AbortSignal,
): Promise<void> {
  const transcript = turnTranscript(agent, turn, summarize.maxTranscriptChars as number)
  if (transcript.trim() === '') return
  const target = summarizeTarget(agent, summarize)
  if (target === undefined) {
    ctx.logger.warn('memory-context: summarizer enabled but no provider/model route available; skipping')
    return
  }

  // Feed the most recent notes (oldest → newest) so the summarizer can refine an
  // existing note by its 1-based index instead of duplicating a related fact.
  const existing = readEntries(file)
  const consolidationWindow = existing.slice(-(summarize.maxConsolidateNotes as number))

  const assembler = new BlockAssembler()
  const options: GenerateOptions = {
    provider: target.provider,
    model: target.model,
    system: memorySystemPrompt(summarize.maxNotes as number, summarize.maxEntitiesPerNote as number, consolidationWindow),
    messages: [
      createUserMessage({
        content: [{ type: 'text', text: transcript }],
        source: { kind: 'plugin', plugin: name },
      }),
    ],
    maxTokens: 1024,
    sessionId: agent.session.id,
    purpose: 'memory',
    signal,
  }
  for await (const chunk of ctx.llm.stream(options)) assembler.push(chunk)
  if (assembler.finish.kind !== 'stop') {
    ctx.logger.warn(`memory-context: summarizer did not stop cleanly (${assembler.finish.kind}); skipping`)
    return
  }
  const text = assembler.blocks()
    .filter(block => block.type === 'text')
    .map(block => block.text)
    .join('')
  // Apply each note: a `refines` index replaces the referenced existing note
  // (the summarizer's merged text); otherwise an exact match re-affirms the
  // note in place (fresh timestamp, tag + entity union) or appends a new one.
  for (const note of parseNotes(text, summarize.maxNotes as number, summarize.maxEntitiesPerNote as number)) {
    const targetText = note.refines === undefined ? undefined : consolidationWindow[note.refines - 1]?.text
    if (targetText !== undefined) {
      replaceEntryByText(file, targetText, note, maxEntries)
    } else {
      upsertEntry(file, note.text, note.tags, note.entities, maxEntries)
    }
  }
}

/**
 * Mount the memory store: a prepended pre-step listener that injects the
 * summary once per agent, the two model-facing memory tools, and — when
 * `summarize.enabled` is set — a post-turn summarizer.
 * @param ctx - plugin context carrying the agent, tool, and LLM registries.
 * @param config - validated {@link Config}; the caps are re-checked fail-loud here.
 */
export function apply(ctx: Context, config: Config): void {
  const file = (config.file as string).trim() === '' ? join(resolveDshHome(), 'memory.jsonl') : (config.file as string)
  const maxInjectChars = config.maxInjectChars as number
  const maxEntries = config.maxEntries as number
  const summarize = config.summarize as SummarizeConfig
  if (!Number.isInteger(maxInjectChars) || maxInjectChars < 1) {
    throw new Error(`memory-context: invalid maxInjectChars ${maxInjectChars} — must be an integer >= 1`)
  }
  if (!Number.isInteger(maxEntries) || maxEntries < 1) {
    throw new Error(`memory-context: invalid maxEntries ${maxEntries} — must be an integer >= 1`)
  }
  if (summarize.enabled === true) {
    if (!Number.isInteger(summarize.maxTranscriptChars) || (summarize.maxTranscriptChars as number) < 1) {
      throw new Error(`memory-context: invalid summarize.maxTranscriptChars ${summarize.maxTranscriptChars} — must be an integer >= 1`)
    }
    if (!Number.isInteger(summarize.maxNotes) || (summarize.maxNotes as number) < 1) {
      throw new Error(`memory-context: invalid summarize.maxNotes ${summarize.maxNotes} — must be an integer >= 1`)
    }
    if (!Number.isInteger(summarize.maxConsolidateNotes) || (summarize.maxConsolidateNotes as number) < 1) {
      throw new Error(`memory-context: invalid summarize.maxConsolidateNotes ${summarize.maxConsolidateNotes} — must be an integer >= 1`)
    }
    if (!Number.isInteger(summarize.maxEntitiesPerNote) || (summarize.maxEntitiesPerNote as number) < 1) {
      throw new Error(`memory-context: invalid summarize.maxEntitiesPerNote ${summarize.maxEntitiesPerNote} — must be an integer >= 1`)
    }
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

  if (summarize.enabled === true) {
    ctx.on('agent/turn-stopping', async ({ agent, turn, signal }): Promise<void> => {
      try {
        await summarizeTurn(ctx, file, maxEntries, summarize, agent, turn, signal)
      } catch (error: unknown) {
        ctx.logger.warn(`memory-context: summarizer failed: ${error instanceof Error ? error.message : String(error)}`)
      }
    })
  }

  ctx.tools.register(defineTool({
    name: 'memory_remember',
    description: 'Persist a fact, preference, or decision to cross-session memory; it is re-injected as context at the start of later sessions. Remembering an identical fact re-affirms it instead of duplicating it.',
    parameters: {
      text: { type: 'string', required: true, description: 'A self-contained note to remember for future sessions.' },
      tags: { type: 'array', items: { type: 'string' }, description: 'Optional tags for later recall.' },
      entities: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            name: { type: 'string', required: true, description: 'Short type label (e.g. client, preference, tool, project).' },
            value: { type: 'string', required: true, description: 'Concrete value (e.g. ACME manufacturing).' },
          },
          additionalProperties: false,
        },
        description: 'Optional structured facts extracted from the note, e.g. [{"name": "client", "value": "ACME"}].',
      },
    },
    output: {
      schema: { type: 'string' },
      render: (_args, value) => [{ type: 'text', text: value }],
    },
    execute(args) {
      const entities = sanitizeEntities(args.entities).slice(0, MAX_TOOL_ENTITIES)
      const count = upsertEntry(file, args.text, args.tags ?? [], entities, maxEntries)
      return Promise.resolve(`remembered (${count} note${count === 1 ? '' : 's'} retained)`)
    },
  }))

  ctx.tools.register(defineTool({
    name: 'memory_recall',
    description: 'Search cross-session memory for notes whose text, tags, or entities contain a query substring.',
    parameters: {
      query: { type: 'string', required: true, description: 'Substring matched against note text, tags, and entity names/values (case-insensitive).' },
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
        .filter(entry => entry.text.toLowerCase().includes(query)
          || entry.tags.some(tag => tag.toLowerCase().includes(query))
          || (entry.entities ?? []).some(entity => entity.name.toLowerCase().includes(query) || entity.value.toLowerCase().includes(query)))
        .map(entry => entry.text)
      return Promise.resolve(matches)
    },
  }))
}
