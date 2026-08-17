import { createServer } from 'node:http'
import type { IncomingMessage, Server, ServerResponse } from 'node:http'

/** One scripted JSON response. */
export interface JsonBehavior {
  status?: number
  body: unknown
}

export interface MockServer {
  url: string
  /** Received requests, in order: path, parsed JSON body, and headers. */
  requests: Array<{ path: string; body: unknown; headers: IncomingMessage['headers'] }>
  close(): Promise<void>
}

/** A minimal JSON HTTP stand-in that replays scripted responses per request. */
export async function mockJsonServer(responses: JsonBehavior[]): Promise<MockServer> {
  const requests: MockServer['requests'] = []
  const server: Server = createServer((request: IncomingMessage, response: ServerResponse) => {
    let raw = ''
    request.on('data', (chunk: Buffer) => { raw += chunk.toString('utf8') })
    request.on('end', () => {
      let body: unknown
      try {
        body = raw.length > 0 ? JSON.parse(raw) : undefined
      } catch {
        body = raw
      }
      requests.push({ path: request.url ?? '', body, headers: request.headers })
      const next = responses.shift()
      if (!next) {
        response.writeHead(500, { 'content-type': 'application/json' })
        response.end('{"error":"mock script exhausted"}')
        return
      }
      response.writeHead(next.status ?? 200, { 'content-type': 'application/json' })
      response.end(typeof next.body === 'string' ? next.body : JSON.stringify(next.body))
    })
  })
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  if (address === null || typeof address === 'string') throw new Error('no port')
  return {
    url: `http://127.0.0.1:${address.port}`,
    requests,
    close: () => new Promise(resolve => server.close(() => { resolve() })),
  }
}
