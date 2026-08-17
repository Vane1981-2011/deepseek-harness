import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { LOADER_SMOKE_TEST_TIMEOUT_MS, runLoaderSmoke } from '@deepseek-ai/dsh-loader-smoke'
import type { SessionEvent } from '@deepseek-ai/dsh-session'

/**
 * Keyless end-to-end: boot the zhixi capability set (Python Code Mode,
 * cross-session memory, local vision, toolchain context) through the real
 * Loader over a deterministic mock LLM, and drive one scripted turn that runs
 * a real `python3` program via `run_code` and lets the post-turn summarizer
 * persist a memory note. This pins the capabilities working TOGETHER in one
 * assembled application, which the per-package unit suites cannot.
 */

const binScript = fileURLToPath(new URL('../../../../examples/headless-agent/tests/fixtures/headless-driver.ts', import.meta.url))
const configPath = fileURLToPath(new URL('../../../../examples/headless-agent/tests/fixtures/zhixi.cordis.yml', import.meta.url))
const tsconfigPath = fileURLToPath(new URL('../../../../tsconfig.json', import.meta.url))

describe('zhixi capability end-to-end', () => {
  it('boots the assembled capabilities and runs a Python run_code turn with memory summarization', async () => {
    const { stdout, stderr } = await runLoaderSmoke({
      label: 'zhixi-e2e',
      tempDirPrefix: 'zhixi-e2e-',
      binScript,
      libBinScript: binScript,
      configPath,
      binArgs: [configPath, 'compute 2 + 3 via run_code'],
      tsconfigPath,
      inspect: async (cwd) => {
        // The post-turn summarizer persisted a note to the isolated DSH home.
        const memory = await readFile(join(cwd, '.dsh', 'memory.jsonl'), 'utf8')
        expect(memory).toContain('user computed 2+3 via run_code')
        expect(memory).toContain('"name":"run_code"')
      },
    })

    const lines = stdout.trimEnd().split('\n').map(line => JSON.parse(line) as Record<string, unknown>)
    const events = lines.slice(0, -1).map(line => line['event'] as SessionEvent)
    const result = lines.at(-1)

    expect(stderr).toBe('')
    // The model called run_code, and the real python3 computed 2 + 3.
    expect(events.some(event => event.type === 'tool/call' && event.data.name === 'run_code')).toBe(true)
    const toolResult = events.find(event => event.type === 'tool/result')
    expect(JSON.stringify(toolResult)).toContain('ZHIXI_PYTHON_OK:5')
    expect(String(result?.['output'])).toContain('computed via run_code')
  }, LOADER_SMOKE_TEST_TIMEOUT_MS)
})
