/**
 * OpenAI-compatible vision backend: a `POST /chat/completions` call carrying
 * the image as a base64 data URL in an `image_url` content part. This covers a
 * local vision proxy and a remote DeepSeek-vision endpoint alike; the optional
 * bearer token is sent only when configured.
 * @module @deepseek-ai/dsh-tool-vision/openai
 */

import { VisionError } from './types.ts'
import type { VisionBackend, VisionDescribeRequest, VisionDescribeResult } from './types.ts'

/** The default instruction when the caller supplies none. */
export const DEFAULT_DESCRIBE_PROMPT = 'Describe this image in detail.'

/** Validated connection facts for an OpenAI-compatible vision backend. */
export interface OpenAIVisionOptions {
  /** Endpoint base; `/chat/completions` is appended. */
  readonly baseURL: string
  /** Wire model id accepted by the endpoint. */
  readonly model: string
  /** Optional bearer token; omitted for a keyless local proxy. */
  readonly apiKey?: string
}

/** One `chat/completions` response. */
interface ChatCompletionsResponse {
  choices?: Array<{ message?: { content?: unknown } }>
  error?: { message?: string }
}

/**
 * Render a `chat/completions` message content — a string, or an array of
 * text/refusal parts — as plain text. Returns `undefined` when nothing usable.
 */
function messageText(content: unknown): string | undefined {
  if (typeof content === 'string') return content.trim()
  if (!Array.isArray(content)) return undefined
  const parts = content
    .filter((part): part is { type: string; text?: string } => typeof part === 'object' && part !== null)
    .filter(part => part.type === 'text' && typeof part.text === 'string')
    .map(part => part.text as string)
  return parts.length === 0 ? undefined : parts.join('').trim()
}

/**
 * An OpenAI-compatible vision backend. The image travels as a data URL; the
 * caller owns the timeout and cancellation signal.
 */
export class OpenAIVisionBackend implements VisionBackend {
  readonly id = 'openai'

  constructor(private readonly options: OpenAIVisionOptions) {}

  async describe(request: VisionDescribeRequest, signal?: AbortSignal): Promise<VisionDescribeResult> {
    const mime = request.mimeType ?? 'image/png'
    const dataUrl = `data:${mime};base64,${Buffer.from(request.image).toString('base64')}`
    const payload = {
      model: this.options.model,
      messages: [{
        role: 'user',
        content: [
          { type: 'text', text: request.prompt ?? DEFAULT_DESCRIBE_PROMPT },
          { type: 'image_url', image_url: { url: dataUrl } },
        ],
      }],
    }
    const headers: Record<string, string> = { 'content-type': 'application/json' }
    const apiKey = this.options.apiKey?.trim()
    if (apiKey !== undefined && apiKey.length > 0) headers.authorization = `Bearer ${apiKey}`

    let response: Response
    try {
      response = await fetch(`${this.options.baseURL}/chat/completions`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        ...signal === undefined ? {} : { signal },
      })
    } catch (error: unknown) {
      throw new VisionError(
        `vision request to ${this.options.baseURL} failed`,
        'VISION_TRANSPORT',
        { cause: error },
      )
    }

    let data: ChatCompletionsResponse
    try {
      data = await response.json() as ChatCompletionsResponse
    } catch (error: unknown) {
      throw new VisionError(`vision endpoint returned a non-JSON response (HTTP ${response.status})`, 'VISION_BACKEND', { cause: error })
    }
    if (!response.ok) {
      throw new VisionError(
        data.error?.message ?? `vision endpoint failed (HTTP ${response.status})`,
        'VISION_BACKEND',
      )
    }
    const text = messageText(data.choices?.[0]?.message?.content)
    if (text === undefined || text === '') {
      throw new VisionError('vision endpoint returned no description', 'VISION_EMPTY')
    }
    return { text, model: this.options.model }
  }
}
