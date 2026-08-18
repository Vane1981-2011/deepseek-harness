import { describe, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import InvariantRegistry from '@deepseek-ai/dsh-invariants'
import * as DocParseLocalInvariant from '../src/invariant.ts'

describe('docparse-local invariant companion', () => {
  it('removes its registry contribution when its fiber is disposed (HMR safety)', async () => {
    const ctx = new Context()
    await ctx.plugin(InvariantRegistry)
    const fiber = await ctx.plugin(DocParseLocalInvariant)

    expect(() => {
      ctx.invariants.register('@deepseek-ai/dsh-docparse-local', () => {})
    }).toThrow(/already registered/u)

    await fiber.dispose()
    await expect(ctx.plugin(DocParseLocalInvariant).await()).resolves.toBeDefined()
    await ctx.fiber.dispose()
  })
})
