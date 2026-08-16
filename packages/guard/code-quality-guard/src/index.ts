/**
 * Code-quality guard plugin. It watches the agent's code-writing tool calls
 * (`write` and `edit` by default), runs a deterministic heuristic scan over the
 * written payload for two high-signal failure patterns, and injects a compact
 * review notice — the scan's concrete findings plus the distilled six-pattern
 * checklist for the semantic questions the scan cannot decide — once per
 * code-writing burst. Advisory only: it never vetoes or rewrites a call, and
 * the decision (fix a finding, or conclude) stays with the model. Rationale
 * lives in the code-quality-guard Agent Note.
 * @module @deepseek-ai/dsh-code-quality-guard
 */

import type { Context } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import type { Agent, PreStepDecision } from '@deepseek-ai/dsh-agent'
import { createUserMessage } from '@deepseek-ai/dsh-llm'
import type { MessageSource } from '@deepseek-ai/dsh-llm'
import type { UserMessage } from '@deepseek-ai/dsh-session'
import type { PostToolDecision, ToolExecution } from '@deepseek-ai/dsh-tools'

export const name = 'code-quality-guard'

/**
 * Plugin config, validated by the same-named schemastery schema plus the
 * load-time checks in `apply` (misconfiguration fails loud: a non-integer or
 * sub-1 `maxFindings` or `snippetChars` throws at plugin load). `include` /
 * `exclude` entries are `*`-wildcard predicates over tool names at call time,
 * not references to registry entries.
 */
export interface Config {
  /** Tool-name patterns whose written payload is scanned (default `['write', 'edit']`). */
  include?: string[]
  /** Tool-name patterns transparent to the guard (neither scanned nor counted). */
  exclude?: string[]
  /** Maximum findings quoted in one review (default 6). */
  maxFindings?: number
  /** Maximum characters of a matched line quoted per finding (default 140). */
  snippetChars?: number
}

export const Config: z<Config> = z.object({
  include: z.array(z.string()).default(['write', 'edit']),
  exclude: z.array(z.string()).default([]),
  maxFindings: z.number().default(6),
  snippetChars: z.number().default(140),
})

/**
 * The `{kind:'plugin'}` source stamped on every review this guard injects —
 * the label is load-bearing (an unlabeled context would render as a user
 * prompt in derived history).
 */
const PLUGIN_SOURCE: MessageSource = { kind: 'plugin', plugin: 'code-quality-guard' }

/** Review frame when the scan found concrete hits. */
const REVIEW_HEADER =
  'Code-quality guard reviewed the just-written code. Heuristic findings '
  + '(verify each; the scan is advisory, not a build gate):'

/** Review frame when the scan found nothing checkable, but semantic checks still apply. */
const REVIEW_CLEAN =
  'Code-quality guard reviewed the just-written code and found no checkable '
  + 'patterns. Still apply the six failure-pattern checks below to the semantic '
  + 'questions the scan cannot decide.'

/**
 * The distilled six-pattern checklist, language-agnostic. It rides every
 * review so the semantic checks — which no static scan can decide — are
 * surfaced exactly when the agent is looking at freshly written code.
 */
const RULES_TEXT = [
  'Re-check the just-written code against the six code-quality failure patterns before continuing:',
  '',
  '1. Hardcoding — nothing that varies by scenario (exchange, page number, org id, unit, column order, threshold) is a literal; identifiers resolve from an authoritative source, positions are located by keyword.',
  '2. Boundary-anchored matching — substring matches anchor a boundary so they cannot hit a longer label; structured extraction uses a regex or parser, not a fixed-label string replace.',
  '3. Unit/caliber normalization — units (元/千元/百万元, percent/decimal) are normalized before any cross-source comparison; amounts, ratios, and per-share values are never formatted by one function.',
  '4. Structure-first parsing — probe column order, units, terminology, and negative-number formats before parsing; disambiguate same-name columns across tables by context.',
  '5. Validation calibration — a failing check first suspects its own formula or detection window, not the input data; tighten detection windows to the adjacent value.',
  '6. Semantic alignment — destructured names match field semantics; verify end-to-end on a real, non-trivial sample before claiming it works.',
].join('\n')

/** A single deterministic finding: the rule it violates, the line, and a bounded snippet. */
interface Finding {
  rule: string
  line: number
  snippet: string
  guidance: string
}

/** The `(rule, guidance)` pair a matched line produces. */
interface RuleHit {
  rule: string
  guidance: string
}

/** `.replace('label', …)` with a string literal — fixed-label replace instead of a regex/parser. */
const STRING_REPLACE_PARSE = /\.replace\s*\(\s*['"]/

/** A bare magnitude literal of a common unit scale (万元/亿元 and above) — a hidden unit conversion. */
const HARDCODED_SCALE =
  /\b(?:10_000|10000|100_000|100000|1_000_000|1000000|10_000_000|10000000|100_000_000|100000000|1_000_000_000|1000000000)\b/

/** Match one line against the deterministic checks; the first hit wins. */
function checkLine(line: string): RuleHit | undefined {
  if (STRING_REPLACE_PARSE.test(line)) {
    return {
      rule: 'R2.2 string-replace parse',
      guidance: 'extract structured values with a regex or parser, not a fixed-label string replace',
    }
  }
  if (HARDCODED_SCALE.test(line)) {
    return {
      rule: 'R3.1 hardcoded scale',
      guidance: 'name the unit/scale factor as a sourced constant; align units before cross-source comparison',
    }
  }
  return undefined
}

/** Head-truncate a matched line for quoting, marking nothing — the cap bounds only the notice text. */
function previewLine(line: string, cap: number): string {
  const trimmed = line.trim()
  return trimmed.length <= cap ? trimmed : `${trimmed.slice(0, cap)}…`
}

/** Scan one written payload line-by-line, stopping at `maxFindings`. */
function scan(text: string, snippetChars: number, maxFindings: number): Finding[] {
  const findings: Finding[] = []
  const lines = text.split('\n')
  for (let index = 0; index < lines.length && findings.length < maxFindings; index++) {
    const line = lines[index]
    if (line === undefined) continue
    const hit = checkLine(line)
    if (hit === undefined) continue
    findings.push({
      rule: hit.rule,
      line: index + 1,
      snippet: previewLine(line, snippetChars),
      guidance: hit.guidance,
    })
  }
  return findings
}

/* jscpd:ignore-start */
/** Compile one `*`-wildcard pattern to an anchored RegExp (every other regex metacharacter is matched literally). */
function wildcardToRegExp(pattern: string): RegExp {
  const escaped = pattern.replace(/[|\\{}()[\]^$+?.]/g, String.raw`\$&`)
  return new RegExp(`^${escaped.replaceAll('*', '.*')}$`)
}
/* jscpd:ignore-end */

/** Render one review notice: findings (when present) followed by the semantic checklist. */
function renderReview(findings: Finding[]): string {
  if (findings.length === 0) return `${REVIEW_CLEAN}\n\n${RULES_TEXT}`
  const lines = findings.map(
    finding => `- line ${finding.line} [${finding.rule}] \`${finding.snippet}\` → ${finding.guidance}`,
  )
  return `${REVIEW_HEADER}\n${lines.join('\n')}\n\n${RULES_TEXT}`
}

/**
 * The code payload a tool call just wrote: a `write` carries `content`, an
 * `edit` carries `new_string`. Any other payload shape is not scannable and
 * yields no review.
 */
function writtenText(argumentsValue: unknown): string | undefined {
  if (typeof argumentsValue !== 'object' || argumentsValue === null) return undefined
  const record = argumentsValue as Record<string, unknown>
  const content = record['content']
  if (typeof content === 'string' && content.length > 0) return content
  const newString = record['new_string']
  if (typeof newString === 'string' && newString.length > 0) return newString
  return undefined
}

/** Prepend the guard's review while preserving every downstream context's source and metadata. */
function prependContext(ours: UserMessage, theirs: UserMessage[] | undefined): UserMessage[] {
  return [ours, ...theirs ?? []]
}

/**
 * Install the guard's listeners.
 * @param ctx - plugin context; listeners are scoped to it and disposed with it.
 * @param config - validated {@link Config}; `maxFindings` and `snippetChars` are re-checked fail-loud here.
 */
export function apply(ctx: Context, config: Config): void {
  const includePatterns = (config.include as string[]).map(wildcardToRegExp)
  const excludePatterns = (config.exclude as string[]).map(wildcardToRegExp)
  const maxFindings = config.maxFindings as number
  const snippetChars = config.snippetChars as number
  if (!Number.isInteger(maxFindings) || maxFindings < 1) {
    throw new Error(`code-quality-guard: invalid maxFindings ${maxFindings} — must be an integer >= 1`)
  }
  if (!Number.isInteger(snippetChars) || snippetChars < 1) {
    throw new Error(`code-quality-guard: invalid snippetChars ${snippetChars} — must be an integer >= 1`)
  }

  // One review per agent per code-writing burst. A `WeakMap` keyed by the live
  // agent object bounds the entry's lifetime without a disposal listener.
  const reviewed = new WeakMap<Agent, boolean>()

  /* jscpd:ignore-start */
  /** Whether a tool's payload participates in review (untracked calls neither scan nor reset). */
  function tracked(toolName: string): boolean {
    if (includePatterns.length > 0 && !includePatterns.some(pattern => pattern.test(toolName))) return false
    return !excludePatterns.some(pattern => pattern.test(toolName))
  }
  /* jscpd:ignore-end */

  /**
   * Produce the review to deliver for one tool call, if this agent's current
   * burst has not already been reviewed. Reviewing happens here — in
   * post-execute — so a denied call also flows through this waterfall and the
   * guard never hangs a direct execute (which has no agent).
   */
  function observe(exec: ToolExecution): UserMessage | undefined {
    if (!exec.agent) return undefined
    if (!tracked(exec.name)) return undefined
    if (reviewed.get(exec.agent) === true) return undefined
    const text = writtenText(exec.arguments)
    if (text === undefined) return undefined
    const findings = scan(text, snippetChars, maxFindings)
    reviewed.set(exec.agent, true)
    return createUserMessage({
      content: [{ type: 'text', text: renderReview(findings) }],
      source: { ...PLUGIN_SOURCE, form: 'notice', summary: `${exec.name} → ${findings.length} finding${findings.length === 1 ? '' : 's'}` },
    })
  }

  // Observe-and-enrich, never veto: review first (the burst flag advances
  // regardless of the downstream outcome), DELEGATE so a later listener can
  // still block or replace, then fold the review onto whatever came back —
  // additionalContexts rides both decision variants, so a blocked call still
  // gets the review.
  ctx.on('tools/post-execute', async (exec, _result, next): Promise<PostToolDecision> => {
    const review = observe(exec)
    const downstream = await next()
    if (!review) return downstream
    if (downstream.kind === 'block') {
      return { kind: 'block', feedback: downstream.feedback, additionalContexts: prependContext(review, downstream.additionalContexts) }
    }
    return {
      ...downstream,
      additionalContexts: prependContext(review, downstream.additionalContexts),
    }
  })

  // A user interjection changes the context; the next code-writing burst earns
  // a fresh review. Pure reset hook: always delegates (attaching nothing,
  // vetoing nothing).
  ctx.on('agent/pre-step', ({ agent, messages }, next): Promise<PreStepDecision> => {
    if (messages.some(message => message.source.kind === 'user')) reviewed.delete(agent)
    return next()
  })
}
