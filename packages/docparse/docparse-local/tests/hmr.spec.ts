import { describe, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { DOCUMENT_FORMAT_IDS, DocumentParseService } from '@deepseek-ai/dsh-docparse'
import InvariantRegistry from '@deepseek-ai/dsh-invariants'
import * as DocParseLocal from '../src/index.ts'
import * as DocParseLocalInvariant from '../src/invariant.ts'

const SERVICE_CONFIG = {
  maxBlocks: 10,
  maxBlockChars: 1000,
  maxFiles: 10,
  maxFileBytes: 64 * 1024 * 1024,
  maxInflatedBytes: 256 * 1024 * 1024,
}

describe('docparse-local plugin', () => {
  it('registers all eleven formats and removes them on disposal (HMR safety)', async () => {
    const ctx = new Context()
    await ctx.plugin(InvariantRegistry)
    await ctx.plugin(DocumentParseService, SERVICE_CONFIG)
    const fiber = await ctx.plugin(DocParseLocal)

    expect(ctx.docparse.formats().sort()).toEqual([...DOCUMENT_FORMAT_IDS].sort())

    await fiber.dispose()
    expect(ctx.docparse.formats()).toEqual([])

    await ctx.fiber.dispose()
  })

  it('installs its invariant companion without throwing when mounted alongside', async () => {
    const ctx = new Context()
    await ctx.plugin(InvariantRegistry)
    await ctx.plugin(DocumentParseService, SERVICE_CONFIG)
    await ctx.plugin(DocParseLocal)
    await expect(ctx.plugin(DocParseLocalInvariant)).resolves.toBeDefined()

    await ctx.fiber.dispose()
  })
})
