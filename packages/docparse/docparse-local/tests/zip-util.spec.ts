import { strToU8, zipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { zipUncompressedSize } from '../src/zip-util.ts'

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
})
