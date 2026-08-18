import { describe, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { DocumentParseService } from '@deepseek-ai/dsh-docparse'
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

describe('docparse-local invariant companion', () => {
  it('installs without throwing when every local format is registered', async () => {
    const ctx = new Context()
    await ctx.plugin(InvariantRegistry)
    await ctx.plugin(DocumentParseService, SERVICE_CONFIG)
    await ctx.plugin(DocParseLocal)
    await expect(ctx.plugin(DocParseLocalInvariant)).resolves.toBeDefined()
    await ctx.fiber.dispose()
  })

  it('fails when a local format id is not registered', async () => {
    const ctx = new Context()
    await ctx.plugin(InvariantRegistry)
    await ctx.plugin(DocumentParseService, SERVICE_CONFIG)
    await expect(ctx.plugin(DocParseLocalInvariant).then(() => undefined))
      .rejects.toThrow(/not registered while docparse-local is active/)
    await ctx.fiber.dispose()
  })

  it('releases its reservation when its fiber is disposed (HMR safety)', async () => {
    const ctx = new Context()
    await ctx.plugin(InvariantRegistry)
    await ctx.plugin(DocumentParseService, SERVICE_CONFIG)
    await ctx.plugin(DocParseLocal)
    const fiber = await ctx.plugin(DocParseLocalInvariant)
    expect(() => ctx.invariants.register('@deepseek-ai/dsh-docparse-local', () => {})).toThrow(/already registered/u)
    await fiber.dispose()
    await expect(ctx.plugin(DocParseLocalInvariant)).resolves.toBeDefined()
    await ctx.fiber.dispose()
  })
})
