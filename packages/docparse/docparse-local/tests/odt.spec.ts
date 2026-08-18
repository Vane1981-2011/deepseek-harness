import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { DocumentParseOptions, ParseEvent } from '@deepseek-ai/dsh-docparse'
import { parseOdt } from '../src/parsers/odt.ts'
import { makeOdt } from './helpers/make-fixtures.ts'

async function collect(path: string, signal?: AbortSignal, options?: DocumentParseOptions): Promise<ParseEvent[]> {
  const events: ParseEvent[] = []
  for await (const event of parseOdt(path, signal, options)) events.push(event)
  return events
}

let tmpDir = ''
let odt = ''
let invalidOdt = ''

beforeAll(async () => {
  tmpDir = await mkdtemp(join(tmpdir(), 'docparse-odt-'))
  odt = join(tmpDir, 'sample.odt')
  invalidOdt = join(tmpDir, 'invalid.odt')
  await writeFile(odt, makeOdt())
  await writeFile(invalidOdt, Buffer.from('not an odt at all', 'latin1'))
})

afterAll(async () => {
  await rm(tmpDir, { recursive: true, force: true })
})

describe('parseOdt', () => {
  it('streams metadata, a heading outline, then heading/paragraph/table blocks', async () => {
    const events = await collect(odt)

    expect(events[0]).toEqual({ type: 'metadata', value: {} })

    const outline = events.find((event): event is Extract<ParseEvent, { type: 'outline' }> => event.type === 'outline')
    expect(outline).toEqual({ type: 'outline', items: [{ level: 1, text: 'Title' }] })

    const blocks = events
      .filter((event): event is Extract<ParseEvent, { type: 'block' }> => event.type === 'block')
      .map(event => event.block)

    expect(blocks).toEqual([
      { kind: 'heading', level: 1, text: 'Title' },
      { kind: 'paragraph', inline: [{ text: 'bold', bold: true }, { text: 'italic', italic: true }] },
      { kind: 'table', headers: ['a', 'b'], rows: [['1', '2']] },
    ])
  })

  it('rejects with code inflated-too-large when maxInflatedBytes is tiny', async () => {
    await expect(collect(odt, undefined, { maxInflatedBytes: 1 })).rejects.toMatchObject({ code: 'inflated-too-large' })
  })

  it('rejects with code cancelled when the signal aborts the read', async () => {
    const controller = new AbortController()
    controller.abort()
    await expect(collect(odt, controller.signal)).rejects.toMatchObject({ code: 'cancelled' })
  })

  it('rejects a non-zip buffer with code malformed-document', async () => {
    await expect(collect(invalidOdt)).rejects.toMatchObject({ code: 'malformed-document' })
  })
})
