/**
 * The zhixi bundle patch composes over dsh-base into the 智析 profile: the
 * Python code runtime, local toolchain context, Python Code Mode, the 智析
 * persona, and the reused headless one-shot runner. This pins the patch layer's
 * rows; the runtime contract of each row is owned by its own package.
 */

import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { composeEntries, loadOverlayPatches } from '@deepseek-ai/dsh-app-boot'
import type { EntryOptions } from '@deepseek-ai/cordis-plugin-loader'

const basePatch = fileURLToPath(new URL('../../base/cordis.patch.yml', import.meta.url))
const zhixiPatch = fileURLToPath(new URL('../cordis.patch.yml', import.meta.url))
const ptcPatch = fileURLToPath(new URL('../ptc.cordis.yml', import.meta.url))
const creativePatch = fileURLToPath(new URL('../creative.cordis.yml', import.meta.url))
const globalPatch = fileURLToPath(new URL('../global.cordis.yml', import.meta.url))

/** Compose dsh-base, the zhixi layer, and any overlays over the empty root, as the launcher would. */
function composed(overlays: string[] = []): EntryOptions[] {
  return composeEntries([
    loadOverlayPatches('dsh', basePatch),
    loadOverlayPatches('dsh', zhixiPatch),
    ...overlays.map(file => loadOverlayPatches('dsh', file)),
  ])
}

/** Compose dsh-base alone plus the global home patch, as the Web surface would on a home-patch install. */
function composedGlobal(): EntryOptions[] {
  return composeEntries([
    loadOverlayPatches('dsh', basePatch),
    loadOverlayPatches('dsh', globalPatch),
  ])
}

function rowsByIdGlobal(): Map<string, EntryOptions> {
  return new Map(composedGlobal().map(row => [typeof row.id === 'string' ? row.id : '', row]))
}

function rowsById(overlays: string[] = []): Map<string, EntryOptions> {
  return new Map(composed(overlays).map(row => [typeof row.id === 'string' ? row.id : '', row]))
}

function persona(overlays: string[] = []): string | undefined {
  return (rowsById(overlays).get('system-prompt')?.config as { persona?: string } | undefined)?.persona
}

describe('zhixi bundle composition', () => {
  it('swaps the code runtime to Python and enables Python Code Mode', () => {
    const rows = rowsById()
    expect(rows.get('code-runtime')).toMatchObject({ name: '@deepseek-ai/dsh-code-runtime-python' })
    expect(rows.get('tools')).toMatchObject({ config: { mode: 'code' } })
  })

  it('mounts the Python code runtime and the headless one-shot runner, leaving the shared capabilities to the global patch', () => {
    const rows = rowsById()
    expect(rows.get('headless-startup')).toMatchObject({ name: '@deepseek-ai/dsh-headless/startup' })
    expect(rows.get('headless-runner')).toMatchObject({ name: '@deepseek-ai/dsh-headless', inject: ['headlessStartup'] })
    // Memory, toolchain context, and vision are the shared 智析 capabilities
    // supplied by global.cordis.yml, not this one-shot patch — inserting them
    // here would duplicate the home patch's rows when both apply.
    expect(rows.get('memory-context')).toBeUndefined()
    expect(rows.get('toolchain-context')).toBeUndefined()
    expect(rows.get('tool-vision')).toBeUndefined()
  })

  it('sets the 智析 (standard) persona over the base deployment persona', () => {
    const text = persona()
    expect(text).toContain('智析')
    expect(text).toContain('akshare')
    expect(text).toContain('{{model}}')
    expect(text).toContain('{{cwd}}')
  })

  it('the PTC overlay swaps in the rigorous verification-first persona', () => {
    const text = persona([ptcPatch])
    expect(text).toContain('智析·严谨')
    expect(text).toContain('run_code')
    expect(text).toContain('验证先行')
    expect(text).not.toContain('智析·创造')
  })

  it('the Creative overlay swaps in the delivery-first persona', () => {
    const text = persona([creativePatch])
    expect(text).toContain('智析·创造')
    expect(text).toContain('绘本')
    expect(text).toContain('交付')
    expect(text).not.toContain('智析·严谨')
  })

  it('only the PTC overlay raises the DeepSeek reasoning effort to max', () => {
    expect(rowsById().get('llm-deepseek')?.config).toBeUndefined()
    expect(rowsById([creativePatch]).get('llm-deepseek')?.config).toBeUndefined()
    expect(rowsById([ptcPatch]).get('llm-deepseek')).toMatchObject({ config: { reasoningEffort: 'max' } })
  })

  it('the global home patch adds the persona, memory, vision, and toolchain without a Python runtime', () => {
    const rows = rowsByIdGlobal()
    const text = (rows.get('system-prompt')?.config as { persona?: string } | undefined)?.persona
    expect(text).toContain('智析')
    expect(rows.get('memory-context')).toMatchObject({ name: '@deepseek-ai/dsh-memory-context' })
    expect(rows.get('toolchain-context')).toMatchObject({ name: '@deepseek-ai/dsh-toolchain-context' })
    expect(rows.get('tool-vision')).toMatchObject({ name: '@deepseek-ai/dsh-tool-vision' })
    // The global patch leaves the code-execution seam untouched (no Python), so
    // the Web surface's TypeScript runtime is not displaced.
    expect(rows.get('code-runtime')).toBeUndefined()
  })
})
