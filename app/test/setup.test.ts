import assert from 'node:assert/strict'
import { test } from 'node:test'

import { amountChoices, fundingNeeds, moneyFor, realMoneyUsd, walletStep } from '../src/lib/setup.ts'
import type { PhoenixStatus, Practice, SolanaStatus } from '../src/lib/types.ts'

const solana = (over: Partial<SolanaStatus> = {}): SolanaStatus => ({
  enabled: true,
  signerId: 's',
  policyId: 'p',
  wallet: { address: 'So1anaAddre55', delegated: true },
  balances: { sol: 0.05, usdc: 40, usd: 48 },
  ready: true,
  blockers: [],
  ...over,
})
const phoenix = (over: Partial<PhoenixStatus> = {}): PhoenixStatus => ({
  enabled: true,
  wallet: 'So1anaAddre55',
  registered: false,
  equityUsd: null,
  ready: false,
  blockers: [],
  walletUsdc: 40,
  walletSol: 0.05,
  freeUsd: null,
  swappableUsd: 0,
  ...over,
})
const practice = (over: Partial<Practice> = {}): Practice => ({
  enabled: true,
  budgetUsd: 10_000,
  usedUsd: 0,
  leftUsd: 10_000,
  running: 0,
  maxRuns: 5,
  ...over,
})

test('the wallet steps come in order: make it, allow Afterhours, add money, ready', () => {
  assert.equal(walletStep(null, solana({ wallet: null }), null), 'create')
  assert.equal(walletStep('So1anaAddre55', solana({ wallet: null }), null), 'allow')
  const notAllowed = solana({ wallet: { address: 'So1anaAddre55', delegated: false } })
  assert.equal(walletStep('So1anaAddre55', notAllowed, phoenix()), 'allow')
  const empty = solana({ balances: { sol: 0, usdc: 0, usd: 0 } })
  assert.equal(walletStep('So1anaAddre55', empty, phoenix({ walletUsdc: 0, walletSol: 0 })), 'fund')
  assert.equal(walletStep('So1anaAddre55', solana(), phoenix()), 'ready')
})

test('money counts wherever it is: free in Phoenix, in the wallet, or swappable from SOL', () => {
  assert.equal(realMoneyUsd(null), 0)
  assert.equal(realMoneyUsd(phoenix({ freeUsd: 12.4, walletUsdc: 3.2, swappableUsd: 5 })), 20)
  // USDC but no SOL for fees: still the fund step, and it says which part is missing.
  const noSol = solana({ balances: { sol: 0.001, usdc: 40, usd: 40 } })
  assert.equal(walletStep('a', noSol, phoenix({ walletSol: 0.001 })), 'fund')
  assert.deepEqual(fundingNeeds(noSol, phoenix({ walletSol: 0.001 })), ['About 0.03 SOL for network fees'])
  // Once the Phoenix account exists, a little SOL is enough.
  const littleSol = solana({ balances: { sol: 0.01, usdc: 0, usd: 0 } })
  assert.equal(walletStep('a', littleSol, phoenix({ registered: true, freeUsd: 30, walletUsdc: 0 })), 'ready')
  assert.deepEqual(fundingNeeds(solana(), phoenix()), [])
})

test('amounts offered never exceed what there is', () => {
  assert.deepEqual(amountChoices(5), [])
  assert.deepEqual(amountChoices(30), [10, 25])
  assert.deepEqual(amountChoices(10_000), [50, 100, 250, 500])
})

test('each kind of money says how much it has, or why it cannot be used', () => {
  const ready = moneyFor(practice(), 'ready', phoenix())
  assert.deepEqual(ready.practice, { maxUsd: 10_000, why: null })
  assert.deepEqual(ready.real, { maxUsd: 40, why: null })
  assert.match(moneyFor(practice(), 'allow', phoenix()).real.why ?? '', /Set up your wallet/)
  assert.match(moneyFor(practice(), 'fund', phoenix()).real.why ?? '', /Add money/)
  assert.match(moneyFor(practice({ running: 5 }), 'ready', phoenix()).practice.why ?? '', /5 practice runs/)
  assert.match(moneyFor(practice({ leftUsd: 0 }), 'ready', phoenix()).practice.why ?? '', /in use/)
  assert.match(moneyFor(practice({ enabled: false }), 'ready', phoenix()).practice.why ?? '', /off/)
  assert.equal(moneyFor(null, 'ready', phoenix()).practice.maxUsd, 0)
})
