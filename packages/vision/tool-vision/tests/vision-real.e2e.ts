import { describe, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import SystemPrompt from '@deepseek-ai/dsh-system-prompt'
import ToolRuntime from '@deepseek-ai/dsh-tools'
import { CallId } from '@deepseek-ai/dsh-llm'
import * as ToolVision from '@deepseek-ai/dsh-tool-vision'

/**
 * Real-API end-to-end: `vision_describe` runs against a local Ollama vision
 * model and returns a description for a real image. Self-skips when Ollama is
 * unreachable or the configured model is not pulled, so keyless CI stays green;
 * a machine with `ollama pull <model>` runs it. Override the model with
 * `DSH_VISION_E2E_MODEL`.
 */

const OLLAMA_URL = 'http://127.0.0.1:11434'
const MODEL = process.env.DSH_VISION_E2E_MODEL ?? 'llama3.2-vision:11b'

/** A 64x64 solid-red PNG, decoded in-line so the test needs no fixture file. */
const RED_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAACXBIWXMAAAABAAAAAQBPJcTWAAAAYElEQVR4nO3PwQkAIBDAMAX3H/lwCB9BaCZo96y/HR3wqgGtAa0BrQGtAa0BrQGtAa0BrQGtAa0BrQGtAa0BrQGtAa0BrQGtAa0BrQGtAa0BrQGtAa0BrQGtAa0BrQHtAgK6AfwYG1VIAAAAAElFTkSuQmCC'

/** Cheap local usability check: is the configured model actually pulled? */
async function hasVisionModel(): Promise<boolean> {
  try {
    const response = await fetch(`${OLLAMA_URL}/api/tags`, { signal: AbortSignal.timeout(3000) })
    if (!response.ok) return false
    const data = await response.json() as { models?: Array<{ name?: string }> }
    return (data.models ?? []).some(model => model.name === MODEL)
  } catch {
    return false
  }
}

const visionModelAvailable = await hasVisionModel()

describe.skipIf(!visionModelAvailable)('vision_describe against a real Ollama model', () => {
  it('describes a real image end to end', async () => {
    const ctx = new Context()
    await ctx.plugin(SystemPrompt, {})
    await ctx.plugin(ToolRuntime, {})
    // Local inference can exceed the 30s default on a cold model load.
    await ctx.plugin(ToolVision, { baseURL: OLLAMA_URL, model: MODEL, timeoutMs: 120_000 })

    const result = await ctx.tools.execute({
      signal: new AbortController().signal,
      callId: CallId('vision-real-e2e'),
      name: 'vision_describe',
      arguments: {
        image: `data:image/png;base64,${RED_PNG_BASE64}`,
        prompt: 'What color is this image? Answer in one word.',
      },
    })

    expect(result.isError).toBe(false)
    expect(typeof result.value).toBe('string')
    expect((result.value as string).length).toBeGreaterThan(0)
  }, 180_000)
})
