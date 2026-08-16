/**
 * Security guard plugin. It watches the agent's code-writing tool calls
 * (`write` and `edit` by default), runs a deterministic heuristic scan over the
 * written payload for hardcoded secrets and unsafe code patterns, and injects
 * a compact security review — the scan's concrete findings plus the distilled
 * six-pattern security checklist for the semantic questions the scan cannot
 * decide — once per code-writing burst. Advisory only: it never vetoes or
 * rewrites a call, and the decision (fix a finding, or conclude) stays with
 * the model. Rationale lives in the security-guard Agent Note.
 * @module @deepseek-ai/dsh-security-guard
 */

import type { Context } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import type { Agent, PreStepDecision } from '@deepseek-ai/dsh-agent'
import { createUserMessage } from '@deepseek-ai/dsh-llm'
import type { MessageSource } from '@deepseek-ai/dsh-llm'
import type { UserMessage } from '@deepseek-ai/dsh-session'
import type { PostToolDecision, ToolExecution } from '@deepseek-ai/dsh-tools'

export const name = 'security-guard'

/**
 * Plugin config, validated by the same-named schemastery schema plus the
 * load-time checks in `apply` (misconfiguration fails loud: a non-integer or
 * sub-1 `maxFindings` or `snippetChars` throws at plugin load). `include` /
 * `exclude` entries are `*`-wildcard predicates over tool names at call time,
 * not references to registry entries.
 */
// The Config interface/schema and the source-stamp skeleton are the shared
// sibling-guard surface (identical to code-quality-guard's); each guard stays
// self-contained and independently loadable.
/* jscpd:ignore-start */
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
const PLUGIN_SOURCE: MessageSource = { kind: 'plugin', plugin: 'security-guard' }
/* jscpd:ignore-end */

/** Review frame when the scan found concrete hits. */
const REVIEW_HEADER =
  'Security guard reviewed the just-written code. Heuristic findings '
  + '(verify each; the scan is advisory, not a build gate):'

/** Review frame when the scan found nothing checkable, but semantic checks still apply. */
const REVIEW_CLEAN =
  'Security guard reviewed the just-written code and found no checkable '
  + 'patterns. Still apply the six security failure-pattern checks below to the '
  + 'semantic questions the scan cannot decide.'

/**
 * The distilled six-pattern security checklist, language-agnostic. It rides
 * every review so the semantic checks — which no static scan can decide — are
 * surfaced exactly when the agent is looking at freshly written code. The six
 * map to the OWASP Top 10 categories the security-scanner skill enumerates.
 */
const RULES_TEXT = [
  'Re-check the just-written code against the six security failure patterns before continuing:',
  '',
  '1. Secrets — no credential, key, token, or password is a literal; it resolves from the credentials seam, an env var, or a secret store, and is never logged, echoed, or committed.',
  '2. Injection — every query, command, and path is built with a parameterized API (prepared statement, argument array, no shell string interpolation); user input is never concatenated into SQL or a command.',
  '3. Execution — never eval/exec/deserialize untrusted input; subprocesses run with shell=False and an argument list, not a shell string.',
  '4. Crypto — passwords and tokens hash with a purpose-built KDF (argon2/bcrypt/scrypt), never md5/sha1; encryption uses a current authenticated mode (AES-GCM, TLS 1.3) with a fresh nonce/IV.',
  '5. Output — user-controlled text is escaped/encoded at the sink (HTML escaping, no raw innerHTML); redirects and file paths are validated against traversal.',
  '6. Access & trust — every endpoint/action re-checks authorization; SSRF-prone fetches validate the target; secrets and PII never reach logs.',
].join('\n')

/** One deterministic security pattern: its rule label, the regex, and the fix guidance. */
interface SecurityPattern {
  /** The finding's rule label, e.g. `S1 hardcoded secret (AWS access key)`. */
  rule: string
  regex: RegExp
  guidance: string
}

/**
 * The scan's curated pattern set. Each pattern is high-signal and
 * deterministic (no entropy analysis, which is noisy), so a match is a strong
 * hint to verify rather than a proven defect. Grouped into two rules: S1
 * hardcoded secrets (credential literals with known formats or named
 * assignments) and S2 unsafe patterns (execution, shell, weak-hash, and XSS
 * sinks that invite an injection/execution/crypto hazard).
 */
const PATTERNS: readonly SecurityPattern[] = [
  { rule: 'S1 hardcoded secret (AWS access key)', regex: /\bAKIA[0-9A-Z]{16}\b/, guidance: 'resolve the credential from the credentials seam or env, never a literal' },
  { rule: 'S1 hardcoded secret (GitHub token)', regex: /\bgh[pousr]_[A-Za-z0-9]{36,}\b/, guidance: 'resolve the token from a secret store, never a literal' },
  { rule: 'S1 hardcoded secret (LLM API key)', regex: /\bsk-(?:ant-)?[A-Za-z0-9]{20,}\b/, guidance: 'resolve the key from the credentials seam or env, never a literal' },
  { rule: 'S1 hardcoded secret (private key block)', regex: /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/, guidance: 'load the key from a secret store or file, never inline' },
  { rule: 'S1 hardcoded secret (named credential)', regex: /(?:api[_-]?key|secret|password|passwd|access[_-]?token|auth[_-]?token)\s*[:=]\s*["'][^"'\n]{8,}["']/i, guidance: 'resolve the credential from a secret store or env; never log it' },
  { rule: 'S2 unsafe pattern (arbitrary exec)', regex: /\b(?:eval|exec)\s*\(/, guidance: 'never eval/exec untrusted input; prefer a safe parser or a fixed allowlist' },
  { rule: 'S2 unsafe pattern (shell string)', regex: /\bshell\s*=\s*True\b/, guidance: 'run subprocesses with shell=False and an argument list, not a shell string' },
  { rule: 'S2 unsafe pattern (weak hash)', regex: /\b(?:md5|sha1)\s*\(/i, guidance: 'hash passwords/tokens with argon2/bcrypt/scrypt, not md5/sha1' },
  { rule: 'S2 unsafe pattern (XSS sink)', regex: /\.innerHTML\s*=/, guidance: 'escape/encode user-controlled text at the sink; avoid raw innerHTML' },
]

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

/** Match one line against the deterministic checks; the first hit wins. */
function checkLine(line: string): RuleHit | undefined {
  for (const pattern of PATTERNS) {
    if (pattern.regex.test(line)) {
      return { rule: pattern.rule, guidance: pattern.guidance }
    }
  }
  return undefined
}

// The delivery plumbing below — line preview, scan loop, review rendering,
// payload selection, context prepend, and the post-execute/pre-step listeners —
// is the shared sibling-guard skeleton (identical to code-quality-guard's);
// each guard stays self-contained and independently loadable. Only the scan
// patterns, checklist text, and labels above differ.
/* jscpd:ignore-start */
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

/** Compile one `*`-wildcard pattern to an anchored RegExp (every other regex metacharacter is matched literally). */
function wildcardToRegExp(pattern: string): RegExp {
  const escaped = pattern.replace(/[|\\{}()[\]^$+?.]/g, String.raw`\$&`)
  return new RegExp(`^${escaped.replaceAll('*', '.*')}$`)
}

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
    throw new Error(`security-guard: invalid maxFindings ${maxFindings} — must be an integer >= 1`)
  }
  if (!Number.isInteger(snippetChars) || snippetChars < 1) {
    throw new Error(`security-guard: invalid snippetChars ${snippetChars} — must be an integer >= 1`)
  }

  // One review per agent per code-writing burst. A `WeakMap` keyed by the live
  // agent object bounds the entry's lifetime without a disposal listener.
  const reviewed = new WeakMap<Agent, boolean>()

  /** Whether a tool's payload participates in review (untracked calls neither scan nor reset). */
  function tracked(toolName: string): boolean {
    if (includePatterns.length > 0 && !includePatterns.some(pattern => pattern.test(toolName))) return false
    return !excludePatterns.some(pattern => pattern.test(toolName))
  }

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
/* jscpd:ignore-end */
