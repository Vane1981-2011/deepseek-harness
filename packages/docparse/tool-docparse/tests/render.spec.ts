import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { DirectoryScanResult, ParsedDocument } from '@deepseek-ai/dsh-docparse'
import { renderDocument, renderScan } from '../src/render.ts'

/** A document exercising every block kind, a warning, and paging bookkeeping. */
const fullDocument: ParsedDocument = {
  file: { path: '/x.txt', format: 'text', detectedBy: 'extension', sizeBytes: 1024 },
  metadata: {},
  outline: [{ level: 1, text: 'Title' }],
  blocks: [
    { kind: 'heading', level: 2, text: 'Section' },
    {
      kind: 'paragraph',
      inline: [
        { text: 'A ' },
        { text: 'bold', bold: true },
        { text: ' ' },
        { text: 'italic', italic: true },
        { text: ' ' },
        { text: 'code', code: true },
        { text: ' ' },
        { text: 'link', link: 'https://a.test' },
        { text: ' ' },
        { text: 'both', bold: true, italic: true },
        { text: '.' },
      ],
    },
    { kind: 'code', language: 'ts', text: 'const x = 1' },
    { kind: 'table', headers: ['a', 'b'], rows: [['1', '2']] },
    { kind: 'list', ordered: false, items: [{ text: 'one', depth: 1 }, { text: 'nested', depth: 2 }] },
    { kind: 'list', ordered: true, items: [{ text: 'first', depth: 1 }, { text: 'second', depth: 1 }] },
    { kind: 'quote', text: 'quoted' },
    { kind: 'image', alt: 'pic', src: 'img.png' },
    { kind: 'page-break', page: 3 },
    { kind: 'json', value: 'hi' },
    { kind: 'raw', text: 'plain raw' },
  ],
  chunk: { offset: 0, nextOffset: 11, hasMore: true },
  stats: { charCount: 200, blockCount: 11 },
  truncated: false,
  warnings: [{ code: 'scanned-page', message: 'no text on page 2', location: 'page 2' }],
}

describe('renderDocument', () => {
  it('renders a document with every block kind, warnings, and chunk bookkeeping', () => {
    expect(renderDocument(fullDocument)).toBe([
      '/x.txt (text, 1024 bytes, detected by extension)',
      '## Outline',
      '- Title',
      '## Section',
      'A **bold** *italic* `code` [link](https://a.test) ***both***.',
      '```ts',
      'const x = 1',
      '```',
      '| a | b |',
      '| --- | --- |',
      '| 1 | 2 |',
      '- one',
      '  - nested',
      '1. first',
      '2. second',
      '> quoted',
      '![pic](img.png)',
      '--- page 3 ---',
      'JSON: "hi"',
      'plain raw',
      '[warning: scanned-page] no text on page 2',
      'nextOffset=11, hasMore=true',
    ].join('\n'))
  })

  it('pretty-prints a json block with two-space indentation', () => {
    const document: ParsedDocument = {
      ...fullDocument,
      outline: [],
      blocks: [{ kind: 'json', value: { a: 1 } }],
      warnings: [],
      chunk: { offset: 0, nextOffset: 1, hasMore: false },
    }
    expect(renderDocument(document)).toBe([
      '/x.txt (text, 1024 bytes, detected by extension)',
      'JSON: {',
      '  "a": 1',
      '}',
      'nextOffset=1, hasMore=false',
    ].join('\n'))
  })

  it('marks a truncated window and renders a plain code fence', () => {
    const truncated: ParsedDocument = {
      file: { path: '/y.txt', format: 'pdf', detectedBy: 'magic', sizeBytes: 1 },
      metadata: {}, outline: [], blocks: [],
      chunk: { offset: 0, nextOffset: 0, hasMore: true },
      stats: { charCount: 0, blockCount: 0 }, truncated: true, warnings: [],
    }
    expect(renderDocument(truncated)).toBe('/y.txt (pdf, 1 bytes, detected by magic)\n[truncated]\nnextOffset=0, hasMore=true')

    const noLang: ParsedDocument = {
      ...truncated,
      file: { path: '/c.txt', format: 'text', detectedBy: 'explicit', sizeBytes: 0 },
      blocks: [{ kind: 'code', text: 'x' }],
      chunk: { offset: 0, nextOffset: 1, hasMore: false },
      stats: { charCount: 1, blockCount: 1 }, truncated: false,
    }
    expect(renderDocument(noLang)).toBe('/c.txt (text, 0 bytes, detected by explicit)\n```\nx\n```\nnextOffset=1, hasMore=false')
  })

  it('is pure: deterministic and never imports the filesystem', () => {
    const source = readFileSync(new URL('../src/render.ts', import.meta.url), 'utf8')
    expect(source).not.toMatch(/node:fs/)
    expect(renderDocument(fullDocument)).toBe(renderDocument(fullDocument))
  })
})

describe('renderScan', () => {
  it('renders a scan result as a summary line plus one line per file', () => {
    const scan: DirectoryScanResult = {
      root: '/tmp/scan',
      totals: { files: 2, parsed: 1, failed: 1, totalBytes: 2048 },
      files: [
        { path: '/tmp/scan/a.txt', format: 'text', sizeBytes: 1024, status: 'ok', summary: 'hello' },
        { path: '/tmp/scan/b.pdf', format: 'pdf', sizeBytes: 1024, status: 'error', error: 'bad pdf' },
      ],
      truncated: false,
    }
    expect(renderScan(scan)).toBe([
      'Scanned 2 file(s) under /tmp/scan: parsed 1, failed 1, 2048 bytes',
      'ok text /tmp/scan/a.txt — hello',
      'error pdf /tmp/scan/b.pdf — bad pdf',
    ].join('\n'))
  })

  it('omits the detail suffix for an ok file with no summary and notes truncation', () => {
    const bare: DirectoryScanResult = {
      root: '/tmp/scan',
      totals: { files: 1, parsed: 1, failed: 0, totalBytes: 0 },
      files: [{ path: '/tmp/scan/empty.txt', format: 'text', sizeBytes: 0, status: 'ok' }],
      truncated: false,
    }
    expect(renderScan(bare)).toBe('Scanned 1 file(s) under /tmp/scan: parsed 1, failed 0, 0 bytes\nok text /tmp/scan/empty.txt')

    const truncated: DirectoryScanResult = {
      root: '/tmp/scan', totals: { files: 3, parsed: 2, failed: 1, totalBytes: 0 }, files: [], truncated: true,
    }
    expect(renderScan(truncated)).toBe('Scanned 3 file(s) under /tmp/scan: parsed 2, failed 1, 0 bytes (truncated)')
  })
})
