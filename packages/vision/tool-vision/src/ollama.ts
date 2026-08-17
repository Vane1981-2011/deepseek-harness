/**
 * Native Ollama vision backend: a keyless `POST /api/generate` call carrying the
 * image as a base64 `images` entry. Ollama is a local server, so there is no
 * bearer token; the socket opens only when the tool executes.
 * @module @deepseek-ai/dsh-tool-vision/ollama
 */

import { VisionError } from './types.ts'
import type { VisionBackend, VisionDescribeRequest, VisionDescribeResult } from './types.ts'

/** The default instruction when the caller supplies none. */
export const DEFAULT_DESCRIBE_PROMPT = 'Describe this image in detail.'

/** Validated connection facts for the native Ollama backend. */
export interface OllamaVisionOptions {
  /** Endpoint base; `/api/generate` is appended. */
  readonly baseURL: string
  /** Wire model id (e.g. `llama3.2-vision:11b`). */
  readonly model: string
}

/** One native `/api/generate` response. */
interface OllamaGenerateResponse {
  response?: string
  error?: string
}

/**
 * A keyless native-Ollama vision backend. One instance serves the model it was
 * constructed with; the caller owns the timeout and cancellation signal.
 */
export class OllamaVisionBackend implements VisionBackend {
  readonly id = 'ollama'

  constructor(private readonly options: OllamaVisionOptions) {}

  async describe(request: VisionDescribeRequest, signal?: AbortSignal): Promise<VisionDescribeResult> {
    const payload = {
      model: this.options.model,
      prompt: request.prompt ?? DEFAULT_DESCRIBE_PROMPT,
      images: [Buffer.from(request.image).toString('base64')],
      stream: false,
    }

    let response: Response
    try {
      response = await fetch(`${this.options.baseURL}/api/generate`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
        ...signal === undefined ? {} : { signal },
      })
    } catch (error: unknown) {
      throw new VisionError(
        `Ollama vision request to ${this.options.baseURL} failed`,
        'VISION_TRANSPORT',
        { cause: error },
      )
    }

    let data: OllamaGenerateResponse
    try {
      data = await response.json() as OllamaGenerateResponse
    } catch (error: unknown) {
      throw new VisionError(`Ollama vision returned a non-JSON response (HTTP ${response.status})`, 'VISION_BACKEND', { cause: error })
    }
    if (!response.ok || typeof data.error === 'string') {
      const message = typeof data.error === 'string' && data.error.length > 0
        ? data.error
        : `Ollama vision failed (HTTP ${response.status})`
      // A missing model is the one failure with an obvious, user-runnable fix;
      // name it directly instead of forcing the reader to infer `ollama pull`.
      const hint = /not found/i.test(message) ? `; run \`ollama pull ${this.options.model}\`` : ''
      throw new VisionError(`${message}${hint}`, 'VISION_BACKEND')
    }
    const text = (data.response ?? '').trim()
    if (text === '') {
      throw new VisionError('Ollama vision returned no description', 'VISION_EMPTY')
    }
    return { text, model: this.options.model }
  }
}
