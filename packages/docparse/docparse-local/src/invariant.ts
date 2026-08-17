/**
 * Package-owned invariant companion for `@deepseek-ai/dsh-docparse-local`.
 * @module @deepseek-ai/dsh-docparse-local/invariant
 */

/* jscpd:ignore-start */
import type { Context } from '@deepseek-ai/cordis'
import type { InvariantInstaller } from '@deepseek-ai/dsh-invariants'

const PACKAGE_NAME = '@deepseek-ai/dsh-docparse-local'

/** Cordis companion plugin name. */
export const name = 'docparse-local-invariant'
/** Service required before the companion can reserve package ownership. */
export const inject = ['invariants']

/**
 * No runtime invariant while the provider assembly is not yet registered: the format adapters are
 * registered effect-scoped by the plugin entry (a later task) and their disposal is proven by that
 * package's HMR-safety test; the parsers themselves publish no independent registry stream.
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
