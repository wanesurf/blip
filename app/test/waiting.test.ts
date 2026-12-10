import assert from 'node:assert/strict'
import { test } from 'node:test'

import type { Snapshot } from '../src/lib/types.ts'
import { entriesOf, startNowWords, tradeWords } from '../src/lib/waiting.ts'

const INTC = { kind: 'perp', venue: 'phoenix', symbol: 'INTC' }
const snap = (strategy: Record<string, unknown>, triggers?: Snapshot['triggers']): Snapshot => ({
  deployment: {
    id: 'r1',
    strategy: { name: 'INTC pullback that holds', ...strategy },
    mode: 'paper',
    allocationUsd: 50,
    status: 'running',
    createdAt: 1,
  },
  equityUsd: 50,
  realizedPnlUsd: 0,
  unrealizedPnlUsd: 0,
  returnPct: 0,
  positions: [],
  lastTickAt: 1,
  ...(triggers ? { triggers } : {}),
})
const rules = {
  triggers: [
    { id: 'entry', label: 'Pullback to 57.20 that holds on a 15-minute close', maxFires: 1 },
    { id: 'news_exit', label: 'Bearish INTC story scores 70+' },
  ],
  actions: [
    { id: 'long', on: ['entry'], type: 'open', instrument: INTC, side: 'long', leverage: 2 },
    { id: 'tell', on: ['entry'], type: 'notify' },
    { id: 'exit', on: ['news_exit'], type: 'close' },
  ],
}

test('a waiting run says the rule that opens its trade, in the strategy’s words', () => {
  const [entry, ...more] = entriesOf(snap(rules))
  assert.deepEqual(entry, {
    side: 'long',
    symbol: 'INTC',
    leverage: 2,
    rules: ['Pullback to 57.20 that holds on a 15-minute close'],
    spent: false,
  })
  assert.equal(more.length, 0)
  assert.equal(tradeWords(entry!), 'Long INTC 2×')
})

test('an entry that has fired as often as it may is marked spent', () => {
  assert.equal(entriesOf(snap(rules, [{ id: 'entry', met: false, fires: 1 }]))[0]!.spent, true)
  assert.equal(entriesOf(snap(rules, [{ id: 'entry', met: false, fires: 0 }]))[0]!.spent, false)
  // A rule with no limit is never spent.
  const open = { ...rules, triggers: [{ id: 'entry', label: 'Pullback to 57.20' }] }
  assert.equal(entriesOf(snap(open, [{ id: 'entry', met: true, fires: 4 }]))[0]!.spent, false)
})

test('a strategy it cannot read, or a rule with no words, says nothing', () => {
  assert.deepEqual(entriesOf(snap({})), [])
  assert.deepEqual(entriesOf(snap({ triggers: 'x', actions: [null, 3] })), [])
  assert.deepEqual(entriesOf(snap({ ...rules, triggers: [{ id: 'entry' }] })), [])
})

test('before starting now, the person is told the price, the exits, and when it is real money', () => {
  const trade = {
    side: 'long' as const,
    symbol: 'INTC',
    leverage: 2,
    price: 58.62,
    exits: ['Stop at 56.5', 'Take profit at 59'],
  }
  const words = startNowWords(trade, false)
  assert.match(words, /^INTC is at \$58\.62\. It opens at the market price now/)
  assert.match(words, /Stop at 56\.5\nTake profit at 59$/)
  assert.match(startNowWords(trade, true), /real money on Phoenix\. You can lose it\.$/)
  assert.match(
    startNowWords({ ...trade, price: null, exits: [] }, false),
    /^It opens at the market.*no stop and no take profit\.$/s,
  )
})
