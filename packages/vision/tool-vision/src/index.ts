/**
 * Model-facing `vision_describe` tool over a pluggable vision backend. This
 * package owns the tool schema, image-source resolution (local path, http(s)
 * URL, or base64 data URI), the byte cap, and the concrete backends (native
 * Ollama or an OpenAI-compatible vision proxy/DeepSeek endpoint). There is no
 * public service: the backend is private because the tool is its only consumer.
 * @module @deepseek-ai/dsh-tool-vision
 */

import { readFile } from 'node:fs/promises'
import type { Context } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import { defineTool } from '@deepseek-ai/dsh-tools'
import { OllamaVisionBackend } from './ollama.ts'
import { OpenAIVisionBackend } from './openai.ts'
import { VisionError } from './types.ts'
import type { VisionBackend } from './types.ts'

export { OllamaVisionBackend } from './ollama.ts'
export type { OllamaVisionOptions } from './ollama.ts'
export { OpenAIVisionBackend } from './openai.ts'
export type { OpenAIVisionOptions } from './openai.ts'
export { VisionError } from './types.ts'
export type { VisionBackend, VisionDescribeRequest, VisionDescribeResult } from './types.ts'

export const name = 'tool-vision'

/** Services required by the vision tool. */
export const inject = ['tools']

/** Default native-Ollama base URL. */
export const DEFAULT_OLLAMA_BASE_URL = 'http://localhost:11434'
/** Default OpenAI-compatible base: Ollama's local `/v1` chat-completions facade. */
export const DEFAULT_OPENAI_BASE_URL = 'http://localhost:11434/v1'
/** Default vision model (a local Llama 3.2 Vision, also served by Ollama's OpenAI-compatible endpoint). */
export const DEFAULT_MODEL = 'llama3.2-vision:11b'
/** Default per-call deadline (ms). */
export const DEFAULT_TIMEOUT_MS = 30_000
/** Default image byte cap (10 MiB). */
export const DEFAULT_MAX_IMAGE_BYTES = 10_485_760
/** Default cap on one description's characters. */
export const DEFAULT_MAX_OUTPUT_CHARS = 4000

/**
 * Plugin config, validated by the same-named schemastery schema plus the
 * load-time checks in `apply` (an unknown backend, empty model, or non-positive
 * `timeoutMs`/`maxImageBytes` throws at plugin load).
 */
export interface Config {
  /** Backend transport: `ollama` (native `/api/generate`) or `openai` (OpenAI-compatible `/chat/completions`). Default `ollama`. */
  backend?: 'ollama' | 'openai'
  /** Endpoint base; empty uses the backend's default (`http://localhost:11434` or `http://localhost:11434/v1`). */
  baseURL?: string
  /** Wire model id (default `llama3.2-vision:11b`). */
  model?: string
  /** Per-call deadline in milliseconds (default 30000). */
  timeoutMs?: number
  /** Bearer token for the `openai` backend; empty sends no Authorization header. */
  apiKey?: string
  /** Cap on one image's bytes (default 10 MiB). */
  maxImageBytes?: number
  /** Cap on one description's characters (default 4000). */
  maxOutputChars?: number
}

export const Config: z<Config> = z.object({
  backend: z.union(['ollama', 'openai'] as const).default('ollama'),
  baseURL: z.string().default(''),
  model: z.string().default(DEFAULT_MODEL),
  timeoutMs: z.number().default(DEFAULT_TIMEOUT_MS),
  apiKey: z.string().default(''),
  maxImageBytes: z.number().default(DEFAULT_MAX_IMAGE_BYTES),
  maxOutputChars: z.number().default(DEFAULT_MAX_OUTPUT_CHARS),
})

/** Complete config after schemastery fills every default. */
type ResolvedConfig = Required<Config>

/** Media types by lowercase file extension, for local paths. */
const MIME_BY_EXTENSION: Readonly<Record<string, string>> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.bmp': 'image/bmp',
  '.tif': 'image/tiff',
  '.tiff': 'image/tiff',
}

/** One resolved image: decoded bytes plus a media type when it could be inferred. */
interface ResolvedImage {
  bytes: Uint8Array
  mimeType: string | undefined
}

/** Guess a media type from a local path's extension; `undefined` when unknown. */
function mimeFromExtension(source: string): string | undefined {
  const dot = source.lastIndexOf('.')
  if (dot === -1) return undefined
  return MIME_BY_EXTENSION[source.slice(dot).toLowerCase()]
}

/** Enforce the byte cap and reject an empty image. */
function checkSize(image: ResolvedImage, maxImageBytes: number): ResolvedImage {
  if (image.bytes.byteLength === 0) {
    throw new VisionError('vision_describe: the image is empty', 'VISION_IMAGE')
  }
  if (image.bytes.byteLength > maxImageBytes) {
    throw new VisionError(
      `vision_describe: the image is ${image.bytes.byteLength} bytes, over the ${maxImageBytes}-byte cap`,
      'VISION_OVERSIZE',
    )
  }
  return image
}

/**
 * Resolve a tool `image` argument to decoded bytes. Accepts a base64 data URI,
 * an http(s) URL (fetched), or a local file path. Honors `signal`.
 */
async function resolveImage(source: string, maxImageBytes: number, signal: AbortSignal): Promise<ResolvedImage> {
  const dataUri = source.match(/^data:([^;,]+)?;base64,(.+)$/s)
  if (dataUri !== null) {
    const bytes = Buffer.from(dataUri[2] ?? '', 'base64')
    return checkSize({ bytes, mimeType: dataUri[1] ?? undefined }, maxImageBytes)
  }
  if (source.startsWith('http://') || source.startsWith('https://')) {
    const response = await fetch(source, { signal })
    if (!response.ok) {
      throw new VisionError(`vision_describe: image download failed (HTTP ${response.status})`, 'VISION_IMAGE')
    }
    const bytes = new Uint8Array(await response.arrayBuffer())
    return checkSize({ bytes, mimeType: response.headers.get('content-type') ?? undefined }, maxImageBytes)
  }
  const bytes = await readFile(source)
  return checkSize({ bytes, mimeType: mimeFromExtension(source) }, maxImageBytes)
}

/** Resolve the backend from validated config, failing loud on an empty model. */
function resolveBackend(config: ResolvedConfig): VisionBackend {
  const backend = config.backend
  const model = config.model.trim()
  if (model.length === 0) throw new Error('tool-vision: model must be non-empty')
  const baseURL = config.baseURL.trim() === ''
    ? (backend === 'openai' ? DEFAULT_OPENAI_BASE_URL : DEFAULT_OLLAMA_BASE_URL)
    : config.baseURL
  if (backend === 'ollama') return new OllamaVisionBackend({ baseURL, model })
  return new OpenAIVisionBackend({ baseURL, model, apiKey: config.apiKey })
}

/**
 * Register the `vision_describe` tool. The backend is resolved once at load;
 * the tool resolves its image argument, applies one deadline, and returns the
 * description text. A backend failure surfaces as a structured tool error.
 * @param ctx - plugin context carrying the tool registry.
 * @param config - validated {@link Config}; the caps are re-checked fail-loud here.
 */
export function apply(ctx: Context, config: Config): void {
  const resolved = config as ResolvedConfig
  if (!Number.isInteger(resolved.timeoutMs) || resolved.timeoutMs < 1) {
    throw new Error(`tool-vision: timeoutMs must be a positive integer, got ${resolved.timeoutMs}`)
  }
  if (!Number.isInteger(resolved.maxImageBytes) || resolved.maxImageBytes < 1) {
    throw new Error(`tool-vision: maxImageBytes must be a positive integer, got ${resolved.maxImageBytes}`)
  }
  if (!Number.isInteger(resolved.maxOutputChars) || resolved.maxOutputChars < 1) {
    throw new Error(`tool-vision: maxOutputChars must be a positive integer, got ${resolved.maxOutputChars}`)
  }
  const backend = resolveBackend(resolved)

  ctx.tools.register(defineTool({
    name: 'vision_describe',
    description: 'Read an image (a local file path, an http(s) URL, or a base64 data URI) and return a text description or answer from a vision model. Use this to see an image, read text from a screenshot, or answer a question about a photo.',
    parameters: {
      image: {
        type: 'string',
        required: true,
        description: 'The image to read: a local file path, an http(s) URL, or a data:image/...;base64,... URI.',
      },
      prompt: {
        type: 'string',
        description: 'What to extract or answer (default: a detailed description).',
      },
    },
    output: {
      schema: { type: 'string' },
      render: (_args, value) => [{ type: 'text', text: value }],
    },
    timeoutMs: resolved.timeoutMs,
    isConcurrencySafe: () => true,
    async execute(args, exec) {
      const { image, prompt } = args
      const signal = AbortSignal.any([exec.signal, AbortSignal.timeout(resolved.timeoutMs)])
      const source = await resolveImage(image, resolved.maxImageBytes, signal)
      const result = await backend.describe({
        image: source.bytes,
        ...prompt === undefined ? {} : { prompt },
        ...source.mimeType === undefined ? {} : { mimeType: source.mimeType },
      }, signal)
      return result.text.slice(0, resolved.maxOutputChars)
    },
  }))
}
