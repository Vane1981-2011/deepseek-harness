/**
 * Shared whole-file read and zip-inflation guards for the local format
 * adapters. Each read helper translates an abort into the seam's typed
 * `cancelled` code and rethrows every other read failure unchanged; the
 * inflation guard rejects archives whose declared uncompressed total exceeds
 * the configured byte limit before any entry is decompressed.
 * @module @deepseek-ai/dsh-docparse-local/io
 */

import { readFile } from 'node:fs/promises'
import type { DocumentParseOptions } from '@deepseek-ai/dsh-docparse'
import { DocumentParseError } from '@deepseek-ai/dsh-docparse'
import { zipUncompressedSize } from './zip-util.ts'

/**
 * Read a whole file into a Buffer, translating an abort into the seam's
 * `cancelled` code and rethrowing every other read failure unchanged.
 * @param path - absolute path of the file to read.
 * @param signal - optional cancellation signal forwarded to the read.
 * @returns the complete file bytes.
 */
export async function readDocumentBuffer(path: string, signal?: AbortSignal): Promise<Buffer> {
  try {
    return await readFile(path, { signal })
  } catch (cause) {
    if (signal?.aborted) throw new DocumentParseError(`parse cancelled: ${path}`, 'cancelled', cause)
    throw cause
  }
}

/**
 * Read a whole UTF-8 file into a string, translating an abort into the seam's
 * `cancelled` code and rethrowing every other read failure unchanged.
 * @param path - absolute path of the UTF-8 file to read.
 * @param signal - optional cancellation signal forwarded to the read.
 * @returns the complete file text.
 */
export async function readDocumentText(path: string, signal?: AbortSignal): Promise<string> {
  try {
    return await readFile(path, { encoding: 'utf8', signal })
  } catch (cause) {
    if (signal?.aborted) throw new DocumentParseError(`parse cancelled: ${path}`, 'cancelled', cause)
    throw cause
  }
}

/**
 * Reject a zip-based document whose declared uncompressed total exceeds
 * `options.maxInflatedBytes`, before any entry is decompressed.
 * @param path - the document path, used only in the error message.
 * @param buffer - the complete archive bytes.
 * @param options - optional per-parse limits; `maxInflatedBytes` is the ceiling on the declared uncompressed total.
 */
export function guardZipInflation(path: string, buffer: Uint8Array, options?: DocumentParseOptions): void {
  const inflated = zipUncompressedSize(buffer)
  if (options?.maxInflatedBytes !== undefined && inflated > options.maxInflatedBytes) {
    throw new DocumentParseError(`inflated content of ${path} is ${inflated} bytes, above maxInflatedBytes ${options.maxInflatedBytes}`, 'inflated-too-large')
  }
}
