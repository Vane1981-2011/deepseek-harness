/**
 * Package-owned invariant companion for `@deepseek-ai/dsh-docparse`.
 * @module @deepseek-ai/dsh-docparse/invariant
 */

/* jscpd:ignore-start */
import type { Context } from '@deepseek-ai/cordis'
import type { InvariantInstaller } from '@deepseek-ai/dsh-invariants'

const PACKAGE_NAME = '@deepseek-ai/dsh-docparse'

/** Cordis companion plugin name. */
export const name = 'docparse-invariant'
/** Service required before the companion can reserve package ownership. */
export const inject = ['invariants']

/**
 * No runtime invariant: format registrations are effect-scoped and their disposal is proven by
 * the package HMR-safety test; parse/scan outcomes are per-call and the seam publishes no
 * independent registry stream.
 */
const install: InvariantInstaller = () => {}

/**
 * Register this package's invariant companion.
 * @param ctx - Cordis context carrying the invariant service.
 * @returns the installed registration's disposer after setup succeeds.
 */
export const apply = (ctx: Context): Promise<() => void> =>
  Promise.resolve(ctx.invariants.register(PACKAGE_NAME, install))
/* jscpd:ignore-end */
