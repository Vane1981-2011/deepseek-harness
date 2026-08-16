import { describe, expect, it } from 'vitest'
import { CallId } from '@deepseek-ai/dsh-llm'
import type { ContentBlock, GenerateOptions, Message } from '@deepseek-ai/dsh-llm'
import { serializeMessages, serializeRequest } from '../src/serialize.ts'

function msg(role: 'system' | 'user' | 'assistant', content: ContentBlock[]): Message {
  return { role, content } as unknown as Message
}

const text = (t: string): ContentBlock => ({ type: 'text', text: t })

describe('serializeMessages', () => {
  it('serializes system and user text verbatim', () => {
    expect(serializeMessages([
      msg('system', [text('be brief')]),
      msg('user', [text('hi')]),
    ])).toEqual([
      { role: 'system', content: 'be brief' },
      { role: 'user', content: 'hi' },
    ])
  })

  it('turns assistant tool calls into tool_calls and empty text into ""', () => {
    expect(serializeMessages([
      msg('assistant', [
        { type: 'tool-call', id: CallId('c1'), name: 'f', arguments: '{}' },
      ]),
    ])).toEqual([
      { role: 'assistant', content: '', tool_calls: [{ id: 'c1', type: 'function', function: { name: 'f', arguments: '{}' } }] },
    ])
  })

  it('expands tool results into separate role:tool messages after the user text', () => {
    expect(serializeMessages([
      msg('user', [
        text('please'),
        { type: 'tool-result', toolCallId: CallId('c1'), content: [{ type: 'text', text: 'done' }] },
      ]),
    ])).toEqual([
      { role: 'user', content: 'please' },
      { role: 'tool', tool_call_id: 'c1', content: 'done' },
    ])
  })

  it('substitutes "(no output)" for an empty tool result', () => {
    expect(serializeMessages([
      msg('user', [{ type: 'tool-result', toolCallId: CallId('c1'), content: [] }]),
    ])).toEqual([
      { role: 'tool', tool_call_id: 'c1', content: '(no output)' },
    ])
  })
})

describe('serializeRequest', () => {
  it('always streams with usage and emits no thinking fields', () => {
    const body = serializeRequest({
      model: 'llama3.2-vision:11b',
      system: 'sys',
      messages: [msg('user', [text('hi')])],
    } as unknown as GenerateOptions)
    expect(body).toEqual({
      model: 'llama3.2-vision:11b',
      messages: [
        { role: 'system', content: 'sys' },
        { role: 'user', content: 'hi' },
      ],
      stream: true,
      stream_options: { include_usage: true },
    })
    expect(body).not.toHaveProperty('thinking')
    expect(body).not.toHaveProperty('reasoning_effort')
  })

  it('maps harness tools to the wire tools array', () => {
    const body = serializeRequest({
      model: 'm',
      messages: [],
      tools: [{ name: 'f', description: 'd', parameters: { type: 'object' } }],
    } as unknown as GenerateOptions)
    expect(body.tools).toEqual([
      { type: 'function', function: { name: 'f', description: 'd', parameters: { type: 'object' } } },
    ])
  })

  it('forwards temperature, max_tokens, and stop when present', () => {
    const body = serializeRequest({
      model: 'm',
      messages: [],
      temperature: 0.3,
      maxTokens: 512,
      stop: ['END'],
    } as unknown as GenerateOptions)
    expect(body).toMatchObject({
      temperature: 0.3,
      max_tokens: 512,
      stop: ['END'],
    })
  })
})
