import assert from 'node:assert/strict'
import { test } from 'node:test'

import { shareCaption, tradeName } from '../src/lib/share.ts'

const short = {
  side: 'short' as const,
  leverage: 3,
  entryPrice: 458.92,
  markPrice: 448.38,
  unrealizedPnlPct: 6.89,
  instrumentKey: 'phoenix:MSFT',
  instrument: { symbol: 'MSFT' },
}

test('the headline names the side, the market and the leverage', () => {
  assert.equal(tradeName(short), 'Short MSFT 3×')
  assert.equal(tradeName({ ...short, side: 'long', leverage: 1 }), 'Long MSFT')
})

test('a real trade is shared with its prices and its percent, and no amount of money', () => {
  const words = shareCaption(short, true)
  assert.equal(
    words,
    'Short $MSFT 3× from $458.92, now $448.38: +6.89%. Entry found with Blip, powered by @AfterHoursDAO.',
  )
  assert.ok(words.length <= 280)
})

test('a practice trade says so first', () => {
  assert.match(shareCaption(short, false), /^Practice trade: short \$MSFT 3× from \$458\.92/)
})

test('a loss is written as a loss', () => {
  assert.match(shareCaption({ ...short, markPrice: 462, unrealizedPnlPct: -2.01 }, true), /: −2\.01%\. /)
})

test('a market without a plain ticker is named as it is, with no cashtag', () => {
  const p = { ...short, instrument: {}, instrumentKey: 'phoenix:SOL-PERP' }
  assert.match(shareCaption(p, true), /^Short phoenix:SOL-PERP 3× /)
  assert.match(shareCaption({ ...short, instrument: { symbol: '1000BONK' } }, true), /^Short 1000BONK 3× /)
})
