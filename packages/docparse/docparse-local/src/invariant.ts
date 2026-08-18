/**
 * Package-owned invariant companion for `@deepseek-ai/dsh-docparse-local`.
 * @module @deepseek-ai/dsh-docparse-local/invariant
 */

/* jscpd:ignore-start */
import type { Context } from '@deepseek-ai/cordis'
import type { InvariantFailure, InvariantInstaller } from '@deepseek-ai/dsh-invariants'
import { LOCAL_FORMAT_IDS } from './formats.ts'

const PACKAGE_NAME = '@deepseek-ai/dsh-docparse-local'

/** Cordis companion plugin name. */
export const name = 'docparse-local-invariant'
/** Service required before the companion can reserve package ownership. */
export const inject = ['invariants']

/** Install a startup check that every local format id is registered while docparse-local is active. */
const install: InvariantInstaller = Object.assign(
  (ctx: Context, fail: InvariantFailure): void => {
    const registered = ctx.docparse.formats()
    for (const id of LOCAL_FORMAT_IDS) {
      if (!registered.includes(id)) fail(`format "${id}" is not registered while docparse-local is active`)
    }
  },
  { inject: ['docparse'] as const },
)

/**
 * Register this package's invariant companion.
 * @param ctx - Cordis context carrying the invariant service.
 * @returns the installed registration's disposer after setup succeeds.
 */
export const apply = (ctx: Context): Promise<() => void> =>
  Promise.resolve(ctx.invariants.register(PACKAGE_NAME, install))
/* jscpd:ignore-end */
