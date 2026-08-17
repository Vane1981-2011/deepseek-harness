/**
 * Vocabulary for the vision capability exposed by `@deepseek-ai/dsh-tool-vision`.
 * The seam is private to this package: one Consumer (the `vision_describe` tool)
 * and a small set of concrete backends, so no public service is declared. A
 * backend turns image bytes plus an optional instruction into a text
 * description, honoring the caller's cancellation signal.
 * @module @deepseek-ai/dsh-tool-vision/types
 */

import { HarnessError } from '@deepseek-ai/dsh-llm'

/** What one vision backend is asked to describe. */
export interface VisionDescribeRequest {
  /** Raw image bytes. */
  readonly image: Uint8Array
  /** Optional instruction; absent means "describe this image in detail". */
  readonly prompt?: string
  /** Media type (e.g. `image/png`), used by OpenAI-compatible backends. */
  readonly mimeType?: string
}

/** Normalized description outcome. */
export interface VisionDescribeResult {
  /** The model's text description, never empty on success. */
  readonly text: string
  /** Wire model id that produced the description. */
  readonly model: string
}

/** A vision-capable backend. Registered once at plugin load from validated config. */
export interface VisionBackend {
  /** Stable backend id for diagnostics (`ollama` | `openai`). */
  readonly id: string
  /** Describe one image; must honor `signal` for cancellation. */
  describe(request: VisionDescribeRequest, signal?: AbortSignal): Promise<VisionDescribeResult>
}

/**
 * Typed vision error with a machine-routable code. Codes: `VISION_IMAGE` (the
 * image source could not be read or decoded), `VISION_OVERSIZE` (the image
 * exceeds the configured byte cap), `VISION_TRANSPORT` (the backend request
 * failed), `VISION_BACKEND` (the backend returned an error), and
 * `VISION_EMPTY` (a successful call carried no description).
 */
export class VisionError extends HarnessError {}
