// TypeScript port of ny-divorce-skills' cssa.py, limited to the inputs this page offers.
// test/cssa.test.ts compares it with figures produced by the Python original.
export const CAP = 193_000
const POVERTY = 15_960
const SSR = 21_546
const PCT = [0, 0.17, 0.25, 0.29, 0.31]
const cents = (v: number) => Math.round((v + Number.EPSILON) * 100) / 100

export interface Support {
  combined: number; percentage: number; obligation: number; share: number
  /** The payor's share before any low-income rule, which is the figure JD-4's pro rata line asks for. */
  proRata: number
  annual: number; monthly: number; overCap: boolean; lowIncome: null | 'poverty' | 'self_support_reserve'
}

/** `payor` pays support; `other` has the children most of the time. Annual net incomes. */
export function childSupport(payor: number, other: number, children: number): Support {
  const combined = payor + other
  if (combined <= 0) throw new Error('combined parental income is zero')
  const percentage = PCT[children] ?? 0.35
  const obligation = cents(Math.min(combined, CAP) * percentage)
  const share = payor / combined
  const proRata = cents(obligation * share)
  let annual = proRata
  let lowIncome: Support['lowIncome'] = null
  if (payor - annual < POVERTY) { annual = 300; lowIncome = 'poverty' }
  else if (payor - annual < SSR) { annual = cents(Math.max(600, payor - SSR)); lowIncome = 'self_support_reserve' }
  return { combined, percentage, obligation, share, proRata, annual, monthly: cents(annual / 12), overCap: combined > CAP, lowIncome }
}
