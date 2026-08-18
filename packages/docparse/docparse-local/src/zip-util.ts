/**
 * Shared zip-metadata helpers for the zip-based format adapters (docx, odt).
 * @module @deepseek-ai/dsh-docparse-local/zip-util
 */

/** Signature of the End Of Central Directory record (`PK\x05\x06`). */
const EOCD_SIGNATURE = 0x06054b50
/** Signature of one Central Directory entry (`PK\x01\x02`). */
const CENTRAL_DIRECTORY_SIGNATURE = 0x02014b50
/** Fixed length of the EOCD record before its trailing comment. */
const EOCD_FIXED_LENGTH = 22
/** Maximum zip comment length, bounding how far before the end an EOCD can sit. */
const MAX_COMMENT_LENGTH = 0xffff
/** Byte offset of the central-directory entry's uncompressed size (4 bytes LE). */
const UNCOMPRESSED_SIZE_OFFSET = 24

/**
 * Sum the declared uncompressed sizes of every entry in a zip archive by
 * walking its central directory — no inflation, so the result is a cheap
 * upper bound usable to reject archives that would expand past a byte limit
 * before any entry is actually decompressed.
 * @param buffer - the complete zip archive bytes.
 * @returns the total declared uncompressed byte size, or 0 when no End Of
 * Central Directory record is found (the archive is not a valid zip).
 */
export function zipUncompressedSize(buffer: Uint8Array): number {
  const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength)
  const eocd = findEndOfCentralDirectory(buffer)
  if (eocd === -1) return 0
  const entryCount = view.getUint16(eocd + 10, true)
  let offset = view.getUint32(eocd + 16, true)
  let total = 0
  for (let i = 0; i < entryCount; i++) {
    if (offset + 46 > buffer.length || view.getUint32(offset, true) !== CENTRAL_DIRECTORY_SIGNATURE) break
    total += view.getUint32(offset + UNCOMPRESSED_SIZE_OFFSET, true)
    const nameLength = view.getUint16(offset + 28, true)
    const extraLength = view.getUint16(offset + 30, true)
    const commentLength = view.getUint16(offset + 32, true)
    offset += 46 + nameLength + extraLength + commentLength
  }
  return total
}

/** Locate the EOCD record, scanning the last 22..65557 bytes for its signature. */
function findEndOfCentralDirectory(buffer: Uint8Array): number {
  const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength)
  const start = Math.max(0, buffer.length - EOCD_FIXED_LENGTH - MAX_COMMENT_LENGTH)
  for (let i = buffer.length - EOCD_FIXED_LENGTH; i >= start; i--) {
    if (view.getUint32(i, true) === EOCD_SIGNATURE) return i
  }
  return -1
}
