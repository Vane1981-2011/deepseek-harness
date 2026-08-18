import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  decompressZstdFrame,
  scanZstdFrames,
} from '@deepseek-ai/dsh-session-persistence-jsonl/src/zstd.ts'
import { LOADER_SMOKE_TEST_TIMEOUT_MS, runLoaderSmoke } from '@deepseek-ai/dsh-loader-smoke'
import { describe, expect, it } from 'vitest'

const overlayPath = fileURLToPath(new URL('../cordis.yml', import.meta.url))
const docparseMockLlmPluginPath = fileURLToPath(new URL('./fixtures/docparse-mock-llm.ts', import.meta.url))
const sampleMdFixture = fileURLToPath(new URL('../../../packages/docparse/docparse-local/tests/fixtures/sample.md', import.meta.url))
const binScript = fileURLToPath(new URL('../../../apps/cli/src/bin.ts', import.meta.url))
const tsconfigPath = fileURLToPath(new URL('../../../tsconfig.json', import.meta.url))

interface JsonObject {
  [key: string]: unknown
}

interface PersistedLog {
  readonly content: string
  readonly header: JsonObject
}

function parseJsonl(content: string): JsonObject[] {
  return content.split('\n')
    .filter(line => line.trim().length > 0)
    .map(line => JSON.parse(line) as JsonObject)
}

async function readPersistedLog(file: string): Promise<string> {
  const content = await readFile(file)
  if (!file.endsWith('.zstd')) return content.toString('utf8')
  const scan = scanZstdFrames(content)
  if (scan.tornStart !== undefined) throw new Error(`persisted docparse log has a torn Zstandard frame: ${file}`)
  const decoded: Buffer[] = []
  for (const frame of scan.frames) {
    decoded.push(await decompressZstdFrame(content.subarray(frame.start, frame.end)))
  }
  return Buffer.concat(decoded).toString('utf8')
}

async function persistedLogs(root: string): Promise<PersistedLog[]> {
  const files = (await readdir(root, { recursive: true }))
    .filter(file => file.endsWith('.jsonl') || file.endsWith('.jsonl.zstd'))
  return Promise.all(files.map(async (file) => {
    const content = await readPersistedLog(join(root, file))
    return { content, header: parseJsonl(content)[0] ?? {} }
  }))
}

/** Install the keyless docparse adapter and sample document into the isolated cwd. */
async function prepareDocparseFixture(cwd: string): Promise<void> {
  const fixtureDir = join(cwd, '.dsh', 'profiles', 'headless', 'snapshot-fixtures')
  await mkdir(fixtureDir, { recursive: true })
  await Promise.all([
    copyFile(docparseMockLlmPluginPath, join(fixtureDir, 'docparse-mock-llm.ts')),
    copyFile(sampleMdFixture, join(cwd, 'sample.md')),
    writeFile(join(cwd, 'bad.pdf'), 'this is not a pdf'),
    writeFile(join(fixtureDir, 'package.json'), '{"type":"module"}\n'),
  ])
}

/** The `tool/result` whose call id matches the given `tool/call`. */
function toolResultFor(records: JsonObject[], callId: unknown): JsonObject | undefined {
  return records.find((record) => {
    if (record.type !== 'tool/result') return false
    const message = (record.data as JsonObject | undefined)?.message as JsonObject | undefined
    const source = message?.source as JsonObject | undefined
    return source?.callId === callId
  })
}

/** The model-facing rendered text of one `tool/result` (its durable projection). */
function resultText(result: JsonObject | undefined): string {
  const message = (result?.data as JsonObject | undefined)?.message as JsonObject | undefined
  const content = message?.content as JsonObject[] | undefined
  return (content ?? []).flatMap((block) => {
    if (block.type !== 'tool-result') return []
    return ((block.content as JsonObject[] | undefined) ?? [])
      .filter(inner => inner.type === 'text')
      .map(inner => inner.text as string)
  }).join('')
}

/** The concatenated text of every assistant message in the log. */
function assistantText(records: JsonObject[]): string {
  return records
    .filter(record => record.type === 'assistant/message')
    .flatMap((record) => {
      const message = (record.data as JsonObject | undefined)?.message as JsonObject | undefined
      const content = message?.content as JsonObject[] | undefined
      return (content ?? [])
        .filter(block => block.type === 'text')
        .map(block => block.text as string)
    })
    .join('')
}

describe('docparse-agent keyless smoke', () => {
  it('runs the docparse composition through the product headless profile without a key', async () => {
    const result = await runLoaderSmoke({
      label: 'docparse-agent overlay smoke',
      tempDirPrefix: 'docparse-agent-smoke-',
      binScript,
      configPath: overlayPath,
      binArgs: ['--profile', 'headless', '--patch', overlayPath, 'Parse sample.md and scan this directory.'],
      tsconfigPath,
      expectedExitCode: 0,
      env: {
        DSH_PERMISSION_MODE: 'danger-full-access',
        DSH_TELEMETRY_DISABLED: '1',
      },
      prepare: prepareDocparseFixture,
      inspect: async (cwd) => {
        const logs = await persistedLogs(join(cwd, '.dsh', 'sessions'))
        expect(logs).toHaveLength(1)
        const actual = logs[0]
        if (actual === undefined) throw new Error('the docparse overlay did not persist its session')
        const records = parseJsonl(actual.content)

        const calls = records
          .filter(record => record.type === 'tool/call')
          .map(record => record.data as JsonObject)

        const parseCall = calls.find(call => call?.name === 'parse_document')
        expect(parseCall).toBeDefined()
        const parseResult = toolResultFor(records, parseCall?.callId)
        expect(parseResult).toBeDefined()
        expect(resultText(parseResult)).toContain('markdown')
        expect(resultText(parseResult)).toContain('Chapter One')

        const scanCall = calls.find(call => call?.name === 'scan_documents')
        expect(scanCall).toBeDefined()
        const scanResult = toolResultFor(records, scanCall?.callId)
        expect(scanResult).toBeDefined()
        expect(resultText(scanResult)).toContain('ok markdown')
        expect(resultText(scanResult)).toContain('sample.md')
        expect(resultText(scanResult)).toContain('error pdf')
        expect(resultText(scanResult)).toContain('bad.pdf')

        expect(assistantText(records)).toContain('DOCPARSE_SMOKE_OK')
      },
    })

    expect(result.stdout).toBe('DOCPARSE_SMOKE_OK\n')
    expect(result.stderr).toBe('')
  }, LOADER_SMOKE_TEST_TIMEOUT_MS)
})
