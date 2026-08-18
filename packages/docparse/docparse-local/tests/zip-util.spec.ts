import { strToU8, zipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { zipEntryNames, zipUncompressedSize } from '../src/zip-util.ts'

const EOCD_SIGNATURE = 0x06054b50

/** Build a buffer whose final 22 bytes are an End Of Central Directory record. */
function eocdBuffer(entryCount: number, centralDirectoryOffset: number, prefixLength: number): Uint8Array {
  const buffer = new Uint8Array(prefixLength + 22)
  const view = new DataView(buffer.buffer)
  const eocd = prefixLength
  view.setUint32(eocd, EOCD_SIGNATURE, true)
  view.setUint16(eocd + 8, entryCount, true)
  view.setUint16(eocd + 10, entryCount, true)
  view.setUint32(eocd + 12, 0, true)
  view.setUint32(eocd + 16, centralDirectoryOffset, true)
  view.setUint16(eocd + 20, 0, true)
  return buffer
}

describe('zipUncompressedSize', () => {
  it('sums the declared uncompressed sizes of every entry', () => {
    const zip = zipSync({
      'a.txt': strToU8('hello'),
      'dir/b.txt': strToU8('world!!'),
    })
    expect(zipUncompressedSize(zip)).toBe(12)
  })

  it('returns 0 for bytes without an End Of Central Directory record', () => {
    expect(zipUncompressedSize(new Uint8Array([1, 2, 3, 4]))).toBe(0)
  })

  it('returns 0 when the central-directory offset does not point at an entry header', () => {
    // entryCount 1, offset 0: within bounds (0 + 46 <= 68) but the bytes are not a central-directory signature.
    expect(zipUncompressedSize(eocdBuffer(1, 0, 46))).toBe(0)
  })

  it('returns 0 when the central-directory offset lies beyond the buffer', () => {
    expect(zipUncompressedSize(eocdBuffer(1, 1000, 0))).toBe(0)
  })

  it('returns 0 for a buffer of at least 22 bytes with no End Of Central Directory record', () => {
    expect(zipUncompressedSize(new Uint8Array(64))).toBe(0)
  })
})

describe('zipEntryNames', () => {
  it('lists every entry path in central-directory order', () => {
    const zip = zipSync({
      'a.txt': strToU8('hello'),
      'dir/b.txt': strToU8('world!!'),
    })
    expect(zipEntryNames(zip)).toEqual(['a.txt', 'dir/b.txt'])
  })

  it('returns an empty array for bytes without an End Of Central Directory record', () => {
    expect(zipEntryNames(new Uint8Array([1, 2, 3, 4]))).toEqual([])
  })

  it('returns an empty array when the central-directory offset does not point at an entry header', () => {
    expect(zipEntryNames(eocdBuffer(1, 0, 46))).toEqual([])
  })

  it('returns an empty array when the central-directory offset lies beyond the buffer', () => {
    expect(zipEntryNames(eocdBuffer(1, 1000, 0))).toEqual([])
  })

  it('returns an empty array for a buffer of at least 22 bytes with no End Of Central Directory record', () => {
    expect(zipEntryNames(new Uint8Array(64))).toEqual([])
  })
})
