import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { DocumentBlock, ParseEvent } from '@deepseek-ai/dsh-docparse'
import { parseJson } from '../src/parsers/json.ts'

const objectFixture = fileURLToPath(new URL('./fixtures/sample.json', import.meta.url))
const arrayFixture = fileURLToPath(new URL('./fixtures/big-array.json', import.meta.url))

async function collect(path: string, signal?: AbortSignal): Promise<ParseEvent[]> {
  const events: ParseEvent[] = []
  for await (const event of parseJson(path, signal)) events.push(event)
  return events
}

function jsonBlocks(events: ParseEvent[]): Extract<DocumentBlock, { kind: 'json' }>[] {
  return events
    .filter((event): event is Extract<ParseEvent, { type: 'block' }> => event.type === 'block')
    .map(event => event.block)
    .filter((block): block is Extract<DocumentBlock, { kind: 'json' }> => block.kind === 'json')
}

let tmpDir = ''
let malformed = ''
let scalar = ''
let nullRoot = ''

beforeAll(async () => {
  tmpDir = await mkdtemp(join(tmpdir(), 'docparse-json-'))
  malformed = join(tmpDir, 'malformed.json')
  scalar = join(tmpDir, 'scalar.json')
  nullRoot = join(tmpDir, 'null.json')
  await writeFile(malformed, '{"a":')
  await writeFile(scalar, '42')
  await writeFile(nullRoot, 'null')
})

afterAll(async () => {
  await rm(tmpDir, { recursive: true, force: true })
})

describe('parseJson', () => {
  it('object root emits one json block with the whole value and scalar top-level metadata', async () => {
    const events = await collect(objectFixture)

    expect(events[0]).toEqual({ type: 'metadata', value: { title: 'T', body: 'hello' } })
    expect(events[1]).toEqual({ type: 'outline', items: [] })
    expect(jsonBlocks(events)).toEqual([
      { kind: 'json', value: { title: 'T', tags: ['a', 'b'], body: 'hello' } },
    ])
  })

  it('array root emits one json block per element in order', async () => {
    const events = await collect(arrayFixture)

    expect(events[0]).toEqual({ type: 'metadata', value: {} })
    expect(events[1]).toEqual({ type: 'outline', items: [] })

    const blocks = jsonBlocks(events)
    expect(blocks).toHaveLength(100)
    expect(blocks.map(block => block.value)).toEqual([...Array(100).keys()])
  })

  it('scalar root emits empty metadata and one json block holding the scalar', async () => {
    const events = await collect(scalar)

    expect(events[0]).toEqual({ type: 'metadata', value: {} })
    expect(events[1]).toEqual({ type: 'outline', items: [] })
    expect(jsonBlocks(events)).toEqual([{ kind: 'json', value: 42 }])
  })

  it('null root emits empty metadata and one json block holding null', async () => {
    const events = await collect(nullRoot)

    expect(events[0]).toEqual({ type: 'metadata', value: {} })
    expect(events[1]).toEqual({ type: 'outline', items: [] })
    expect(jsonBlocks(events)).toEqual([{ kind: 'json', value: null }])
  })

  it('rejects malformed JSON with code malformed-document', async () => {
    await expect(collect(malformed)).rejects.toMatchObject({ code: 'malformed-document' })
  })

  it('rejects with code cancelled when the signal aborts the read', async () => {
    const controller = new AbortController()
    controller.abort()
    await expect(collect(objectFixture, controller.signal)).rejects.toMatchObject({ code: 'cancelled' })
  })

  it('rethrows a non-abort read failure unchanged', async () => {
    await expect(collect(join(tmpDir, 'missing.json'))).rejects.toMatchObject({ code: 'ENOENT' })
  })
})
