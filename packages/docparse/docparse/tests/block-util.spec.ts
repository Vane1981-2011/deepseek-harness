import { describe, expect, it } from 'vitest'
import { blockChars, blockPreview, paragraph, splitBlock, span } from '../src/block-util.ts'

describe('block-util', () => {
  it('counts rendered characters per kind', () => {
    expect(blockChars({ kind: 'heading', level: 1, text: 'abc' })).toBe(3)
    expect(blockChars(paragraph([{ text: 'ab' }, span('cd', { bold: true })]))).toBe(4)
    expect(blockChars({ kind: 'table', headers: ['a'], rows: [['b', 'c']] })).toBe(4)
    expect(blockChars({ kind: 'page-break', page: 3 })).toBe(0)
  })

  it('splits splittable blocks at the char budget', () => {
    expect(splitBlock(paragraph([{ text: 'abcdef' }]), 3))
      .toEqual({ head: paragraph([{ text: 'abc' }]) })
    expect(splitBlock({ kind: 'code', language: 'ts', text: 'abcdef' }, 3))
      .toEqual({ head: { kind: 'code', language: 'ts', text: 'abc' } })
    expect(splitBlock({ kind: 'heading', level: 1, text: 'abcdef' }, 3)).toBeNull()
    expect(splitBlock({ kind: 'image', alt: 'x' }, 3)).toBeNull()
  })

  it('previews json roots, tables, and headings', () => {
    expect(blockPreview({ kind: 'json', value: [1, 2, 3] })).toBe('JSON array of 3 elements')
    expect(blockPreview({ kind: 'table', headers: ['a', 'b'], rows: [['1', '2']] })).toBe('1 rows x 2 cols')
    expect(blockPreview({ kind: 'heading', level: 2, text: 'Hi' })).toBe('Hi')
  })
})
