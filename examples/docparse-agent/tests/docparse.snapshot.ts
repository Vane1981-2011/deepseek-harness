import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { normalizeSessionLog, scrubRequestHeaders, type NormalizeContext } from '@deepseek-ai/dsh-acp-snapshot'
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
const sessionExpected = join(dirname(fileURLToPath(import.meta.url)), 'snapshots', 'docparse', 'session.expected.jsonl')

const refreshing = process.env.DSH_SNAPSHOT === 'refresh'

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

function contextFromLogs(contents: readonly string[]): NormalizeContext {
  const headers = contents.map(content => parseJsonl(content)[0])
  return {
    sessionIds: headers.flatMap(header => typeof header?.id === 'string' ? [header.id] : []),
    cwd: typeof headers[0]?.cwd === 'string' ? headers[0].cwd : '\0no-cwd\0',
  }
}

/** Install the keyless docparse adapter plus sample and bad documents into the isolated cwd. */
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

describe('docparse headless snapshot', () => {
  it('pins the normalized session transcript of the docparse composition', async () => {
    const task = 'Parse sample.md and scan this directory.'
    const result = await runLoaderSmoke({
      label: 'docparse-agent overlay snapshot',
      tempDirPrefix: 'docparse-agent-snapshot-',
      binScript,
      configPath: overlayPath,
      binArgs: ['--profile', 'headless', '--patch', overlayPath, task],
      tsconfigPath,
      mode: 'src',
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
        const context = contextFromLogs([actual.content])
        const session = scrubRequestHeaders(normalizeSessionLog(actual.content, context))
        if (refreshing) {
          await mkdir(dirname(sessionExpected), { recursive: true })
          await writeFile(sessionExpected, session)
        }
        expect(session).toBe(await readFile(sessionExpected, 'utf8'))
        expect(session).toContain('parse_document')
        expect(session).toContain('scan_documents')
        expect(session).toContain('DOCPARSE_SMOKE_OK')
      },
    })

    expect(result.stdout).toBe('DOCPARSE_SMOKE_OK\n')
    expect(result.stderr).toBe('')
  }, LOADER_SMOKE_TEST_TIMEOUT_MS)
})
