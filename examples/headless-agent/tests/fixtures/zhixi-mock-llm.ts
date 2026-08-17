import type { Context } from '@deepseek-ai/cordis'
import { CallId, LlmAdapter, type GenerateOptions, type StreamChunk } from '@deepseek-ai/dsh-llm'

/** The program the scripted turn runs through the real `python3` backend. */
const PYTHON_PROGRAM = 'return "ZHIXI_PYTHON_OK:" + str(2 + 3)'

/**
 * Deterministic zhixi adapter: one `run_code` call, a final answer, then a
 * memory note for the post-turn summarizer (`purpose: 'memory'`).
 */
class ZhixiMockAdapter extends LlmAdapter {
  async * stream(options: GenerateOptions): AsyncIterable<StreamChunk> {
    if (options.purpose === 'memory') {
      const json = '[{"text": "user computed 2+3 via run_code", "tags": ["computation"], "entities": [{"name": "run_code", "value": "5"}]}]'
      yield { type: 'block-start', index: 0, blockType: 'text' }
      yield { type: 'text-delta', index: 0, text: json }
      yield { type: 'block-end', index: 0, block: { type: 'text', text: json } }
      yield { type: 'usage', usage: { inputTokens: 4, outputTokens: 4 } }
      yield { type: 'finish', reason: { kind: 'stop' } }
      return
    }

    const toolResult = options.messages.at(-1)?.content.find(block => block.type === 'tool-result')
    if (toolResult === undefined) {
      const args = JSON.stringify({ code: PYTHON_PROGRAM, description: 'Compute 2 + 3 in Python.' })
      yield { type: 'block-start', index: 0, blockType: 'tool-call' }
      yield { type: 'tool-call-delta', index: 0, id: CallId('zhixi-run-code'), name: 'run_code', argumentsDelta: args }
      yield { type: 'block-end', index: 0, block: { type: 'tool-call', id: CallId('zhixi-run-code'), name: 'run_code', arguments: args } }
      yield { type: 'usage', usage: { inputTokens: 6, outputTokens: 3 } }
      yield { type: 'finish', reason: { kind: 'tool-calls' } }
      return
    }

    const reply = 'computed via run_code'
    yield { type: 'block-start', index: 0, blockType: 'text' }
    yield { type: 'text-delta', index: 0, text: reply }
    yield { type: 'block-end', index: 0, block: { type: 'text', text: reply } }
    yield { type: 'usage', usage: { inputTokens: 3, outputTokens: 2 } }
    yield { type: 'finish', reason: { kind: 'stop' } }
  }
}

export const name = 'zhixi-mock-llm'
export const inject = ['llm']

/** Register the keyless `zhixi-mock` adapter. */
export function apply(ctx: Context): void {
  ctx.llm.registerAdapter(['zhixi-mock'], new ZhixiMockAdapter())
}
