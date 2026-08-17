import { spawnSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { PythonCodeRuntime } from '@deepseek-ai/dsh-code-runtime-python'

/**
 * Real-API end-to-end: a local Python program pulls A-share financial data
 * through akshare and returns a structured summary through the Python runtime's
 * completion value. This proves the akshare path the `financial-data-access`
 * skill documents works end-to-end (install akshare, import it in a program the
 * runtime execs, and round-trip the DataFrame's facts back to the harness).
 *
 * Self-skips without a usable `python3` + `akshare` so keyless CI stays green;
 * `pip install akshare` on a machine with the interpreter turns it on.
 */

const hasPython = spawnSync('python3', ['--version']).status === 0
const hasAkshare = hasPython && spawnSync('python3', ['-c', 'import akshare']).status === 0

/** A real financial-data program: indicator rows × report-period columns from 东方财富. */
const PROGRAM = [
  'import akshare as ak',
  'df = ak.stock_financial_abstract(symbol="000001")',
  'indicators = [str(i) for i in df["指标"].tolist()]',
  'return {',
  '  "rows": int(len(df)),',
  '  "periods": int(len(df.columns) - 2),',
  '  "has_net_profit": any("净利润" in i for i in indicators),',
  '  "has_revenue": any(("营业" in i) and ("收入" in i) for i in indicators),',
  '}',
].join('\n')

describe.skipIf(!hasAkshare)('akshare real financial-data pull', () => {
  it('pulls 000001 financial abstracts and returns a structured summary', async () => {
    const ctx = new Context()
    // akshare's first import and the provider round-trip can exceed the default
    // 60s wall clock; widen it without changing the product default.
    await ctx.plugin(PythonCodeRuntime, { timeoutMs: 120_000 })

    const result = await ctx.codeRuntime.run({ program: PROGRAM, bindings: [] })
    expect(result.error, JSON.stringify(result.error)).toBeUndefined()

    const value = result.value as { rows: number; periods: number; has_net_profit: boolean; has_revenue: boolean }
    expect(value.rows).toBeGreaterThan(0)
    expect(value.periods).toBeGreaterThan(0)
    expect(value.has_net_profit).toBe(true)
    expect(value.has_revenue).toBe(true)
  }, 180_000)
})
