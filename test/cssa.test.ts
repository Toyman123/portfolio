import { expect, test } from 'vitest'
import { childSupport } from '../src/lib/cssa'
import reference from './cssa-reference.json'

test('matches the Python calculator on every reference case', () => {
  for (const [payor, other, children, annual, monthly, obligation, share, low] of reference as any[]) {
    const r = childSupport(payor, other, children), at = `${payor}/${other}/${children}`
    expect(Math.abs(r.annual - annual), at).toBeLessThan(0.011)
    expect(Math.abs(r.monthly - monthly), at).toBeLessThan(0.011)
    expect(Math.abs(r.obligation - obligation), at).toBeLessThan(0.011)
    expect(Math.abs(r.share * 100 - share), at).toBeLessThan(0.0051)
    expect(r.lowIncome, at).toBe(low)
    if (!low) expect(r.proRata, at).toBe(r.annual)
  }
})

test('keeps the full share for JD-4 when the low-income rule lowers the payment', () => {
  const r = childSupport(24_000, 10_000, 3)
  expect([r.proRata, r.annual, r.monthly]).toEqual([6960, 2454, 204.5])
})
