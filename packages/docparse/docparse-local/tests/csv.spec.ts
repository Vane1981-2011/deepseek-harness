import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import type { ParseEvent } from '@deepseek-ai/dsh-docparse'
import { parseCsv } from '../src/parsers/csv.ts'

const fixture = fileURLToPath(new URL('./fixtures/sample.csv', import.meta.url))

describe('parseCsv', () => {
  it('emits one table block with the header row as headers and quoted fields parsed', async () => {
    const events: ParseEvent[] = []
    for await (const event of parseCsv(fixture)) events.push(event)

    expect(events[0]).toEqual({ type: 'metadata', value: {} })
    expect(events[1]).toEqual({ type: 'outline', items: [] })

    const blocks = events
      .filter((event): event is Extract<ParseEvent, { type: 'block' }> => event.type === 'block')
      .map(event => event.block)
    expect(blocks).toEqual([
      {
        kind: 'table',
        headers: ['name', 'note', 'city'],
        rows: [
          ['alice', 'a,b', 'nyc'],
          ['bob', 'line one\nline two', 'sf'],
          ['carol', 'plain', 'la'],
        ],
      },
    ])
  })

  it('rejects instead of hanging when the signal aborts the stream', async () => {
    const controller = new AbortController()
    const iterator = parseCsv(fixture, controller.signal)[Symbol.asyncIterator]()
    await iterator.next()
    await iterator.next()
    controller.abort()
    await expect(iterator.next()).rejects.toThrow()
  })
})
