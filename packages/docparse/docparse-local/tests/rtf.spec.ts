import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { ParseEvent } from '@deepseek-ai/dsh-docparse'
import { parseRtf } from '../src/parsers/rtf.ts'

async function collect(path: string, signal?: AbortSignal): Promise<ParseEvent[]> {
  const events: ParseEvent[] = []
  for await (const event of parseRtf(path, signal)) events.push(event)
  return events
}

let tmpDir = ''
let rtf = ''

beforeAll(async () => {
  tmpDir = await mkdtemp(join(tmpdir(), 'docparse-rtf-'))
  rtf = join(tmpDir, 'sample.rtf')
  await writeFile(rtf, '{\\rtf1\\ansi {\\b bold} text \\par {\\i italic}}', 'utf8')
})

afterAll(async () => {
  await rm(tmpDir, { recursive: true, force: true })
})

describe('parseRtf', () => {
  it('splits `\\par` runs into paragraph blocks with bold/italic spans', async () => {
    const events = await collect(rtf)

    expect(events[0]).toEqual({ type: 'metadata', value: {} })
    expect(events[1]).toEqual({ type: 'outline', items: [] })

    const blocks = events
      .filter((event): event is Extract<ParseEvent, { type: 'block' }> => event.type === 'block')
      .map(event => event.block)

    expect(blocks).toEqual([
      { kind: 'paragraph', inline: [{ text: 'bold', bold: true }, { text: ' text' }] },
      { kind: 'paragraph', inline: [{ text: 'italic', italic: true }] },
    ])
  })

  it('decodes `\\uN?` to the Unicode code point', async () => {
    const unicode = join(tmpDir, 'unicode.rtf')
    await writeFile(unicode, '{\\rtf1\\ansi \\u23383?}', 'utf8')
    const events = await collect(unicode)
    const blocks = events
      .filter((event): event is Extract<ParseEvent, { type: 'block' }> => event.type === 'block')
      .map(event => event.block)
    expect(blocks).toEqual([
      { kind: 'paragraph', inline: [{ text: '字' }] },
    ])
  })
})
