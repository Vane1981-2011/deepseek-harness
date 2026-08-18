/**
 * Shared zip-metadata helpers for the zip-based format adapters (docx, xlsx, odt).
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
/** Fixed byte length of one central-directory entry header before its variable fields. */
const CENTRAL_ENTRY_FIXED_LENGTH = 46
/** Byte offset of the central-directory entry's filename length (2 bytes LE). */
const FILENAME_LENGTH_OFFSET = 28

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
  let total = 0
  walkCentralDirectory(buffer, (view, offset) => {
    total += view.getUint32(offset + UNCOMPRESSED_SIZE_OFFSET, true)
  })
  return total
}

/**
 * List every entry path in a zip archive by walking its central directory and
 * decoding each entry's filename — no inflation, so directory contents are
 * readable without decompressing any member.
 * @param buffer - the complete zip archive bytes.
 * @returns the entry paths in central-directory order, or an empty array when
 * no End Of Central Directory record is found (the archive is not a valid zip).
 */
export function zipEntryNames(buffer: Uint8Array): string[] {
  const decoder = new TextDecoder()
  const names: string[] = []
  walkCentralDirectory(buffer, (view, offset) => {
    const nameLength = view.getUint16(offset + FILENAME_LENGTH_OFFSET, true)
    names.push(decoder.decode(buffer.subarray(offset + CENTRAL_ENTRY_FIXED_LENGTH, offset + CENTRAL_ENTRY_FIXED_LENGTH + nameLength)))
  })
  return names
}

/** Visit each central-directory entry, passing its header offset to `visit`. */
function walkCentralDirectory(buffer: Uint8Array, visit: (view: DataView, offset: number) => void): void {
  const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength)
  const eocd = findEndOfCentralDirectory(buffer)
  if (eocd === -1) return
  const entryCount = view.getUint16(eocd + 10, true)
  let offset = view.getUint32(eocd + 16, true)
  for (let i = 0; i < entryCount; i++) {
    if (offset + CENTRAL_ENTRY_FIXED_LENGTH > buffer.length || view.getUint32(offset, true) !== CENTRAL_DIRECTORY_SIGNATURE) break
    visit(view, offset)
    const nameLength = view.getUint16(offset + 28, true)
    const extraLength = view.getUint16(offset + 30, true)
    const commentLength = view.getUint16(offset + 32, true)
    offset += CENTRAL_ENTRY_FIXED_LENGTH + nameLength + extraLength + commentLength
  }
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
