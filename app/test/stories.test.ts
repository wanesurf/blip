import assert from 'node:assert/strict'
import { test } from 'node:test'

import { leadCoin, phoenixName, QUIET_BELOW, splitByNoise } from '../src/lib/stories.ts'
import type { Market, NewsItem } from '../src/lib/types.ts'

const market = (symbol: string): Market => ({
  instrumentKey: `phx:perp:${symbol}`,
  instrument: { kind: 'perp', venue: 'phoenix', symbol, assetClass: 'crypto' },
  label: `${symbol}-PERP`,
  price: 1,
  change24hPct: null,
})
const story = (coins: NewsItem['coins']): NewsItem => ({
  id: 's',
  kind: 'news',
  headline: 'h',
  source: 'x',
  at: 1,
  coins,
})

test('a story on CL is a story on WTIOIL, the name Phoenix lists crude by', () => {
  const oil = market('WTIOIL')
  const lead = leadCoin(story([{ symbol: 'CL', marketKey: 'phx:perp:WTIOIL', score: 80 }]), [market('SOL'), oil])
  assert.equal(lead?.market, oil)
  assert.equal(lead?.coin.symbol, 'CL')
})

test('the followed coin with the highest rating leads', () => {
  const lead = leadCoin(
    story([
      { symbol: 'BTC', marketKey: 'phx:perp:BTC', score: 90 },
      { symbol: 'SOL', marketKey: 'phx:perp:SOL', score: 40 },
      { symbol: 'ETH', marketKey: 'phx:perp:ETH', score: 70 },
    ]),
    [market('SOL'), market('ETH')],
  )
  assert.equal(lead?.market.instrument.symbol, 'ETH')
})

test('a coin with no Phoenix market mark still matches by its own name; others do not', () => {
  assert.equal(leadCoin(story([{ symbol: 'SOL', marketKey: 'hl:perp:SOL' }]), [market('SOL')])?.coin.symbol, 'SOL')
  assert.equal(leadCoin(story([{ symbol: 'CL', marketKey: 'hl:perp:xyz:CL' }]), [market('WTIOIL')]), null)
  assert.equal(leadCoin(story([]), [market('SOL')]), null)
})

test('the Phoenix name of a market key', () => {
  assert.equal(phoenixName('phx:perp:WTIOIL'), 'WTIOIL')
  assert.equal(phoenixName('hl:perp:xyz:CL'), null)
  assert.equal(phoenixName(null), null)
})

test('stories rated under 40 for your coin are kept back, in order', () => {
  const s = (id: string, score?: number) => ({ id, coin: { symbol: 'SOL', ...(score != null ? { score } : {}) } })
  const { loud, hushed } = splitByNoise([s('a', 72), s('b', 12), s('c'), s('d', QUIET_BELOW)])
  assert.deepEqual(
    loud.map((x) => x.id),
    ['a', 'd'],
  )
  assert.deepEqual(
    hushed.map((x) => x.id),
    ['b', 'c'],
  )
})
