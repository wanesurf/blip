import assert from 'node:assert/strict'
import { test } from 'node:test'

import { coinKey, coinsToCarryOver, followedMarkets, followsCoin, nextCoins, parseCoins } from '../src/lib/follow.ts'

test('turning a coin on and off', () => {
  assert.deepEqual(nextCoins([], 'sol', true), ['SOL'])
  assert.deepEqual(nextCoins(['SOL', 'BTC'], 'SOL', true), ['BTC', 'SOL'])
  assert.deepEqual(nextCoins(['SOL', 'BTC'], 'SOL', false), ['BTC'])
  assert.throws(() => nextCoins(['A', 'B'], 'C', true, 2), /up to 2/)
  // A full list still lets you turn one off, or keep one that's already on.
  assert.deepEqual(nextCoins(['A', 'B'], 'A', false, 2), ['B'])
  assert.deepEqual(nextCoins(['A', 'B'], 'B', true, 2), ['A', 'B'])
})

test('coins picked before signing in move to the account, as far as they fit', () => {
  assert.deepEqual(coinsToCarryOver(['SOL', 'BTC'], []), ['SOL', 'BTC'])
  assert.deepEqual(coinsToCarryOver(['SOL', 'BTC', 'SOL'], ['BTC']), ['SOL'])
  assert.deepEqual(coinsToCarryOver(['SOL', 'BTC'], ['ETH'], 2), ['SOL'])
  assert.deepEqual(coinsToCarryOver([], ['ETH']), [])
})

test('what the phone kept is read back safely', () => {
  assert.deepEqual(parseCoins('["SOL","BTC"]'), ['SOL', 'BTC'])
  assert.deepEqual(parseCoins(null), [])
  assert.deepEqual(parseCoins('not json'), [])
  assert.deepEqual(parseCoins('{"a":1}'), [])
})

const market = (symbol: string) => ({ instrument: { symbol } })

test('a followed coin finds its market however Phoenix writes the name', () => {
  const markets = [market('SOL'), market('kSHIB'), market('kBONK'), market('BTC')]
  // The list keeps names in capitals; Phoenix writes its by-the-thousand markets with a small k.
  assert.deepEqual(
    followedMarkets(['KSHIB', 'BTC', 'HYPE', 'kBONK'], markets).map((m) => m.instrument.symbol),
    ['kSHIB', 'BTC', 'kBONK'],
  )
  // The same coin kept twice under two spellings is one market.
  assert.deepEqual(followedMarkets(['KSHIB', 'kSHIB'], markets).length, 1)
  assert.deepEqual(followedMarkets(['KSHIB'], []), [])
})

test('following and unfollowing a small-k market is the same coin either way it is written', () => {
  assert.equal(coinKey(' kShib '), 'KSHIB')
  assert.deepEqual(nextCoins(['SOL'], 'kSHIB', true), ['SOL', 'KSHIB'])
  assert.deepEqual(nextCoins(['SOL', 'KSHIB'], 'kSHIB', false), ['SOL'])
  // A list an older build kept with the small k is still turned off, and not doubled when turned on.
  assert.deepEqual(nextCoins(['kSHIB', 'SOL'], 'kSHIB', false), ['SOL'])
  assert.deepEqual(nextCoins(['kSHIB', 'SOL'], 'kSHIB', true), ['SOL', 'KSHIB'])
  assert.equal(followsCoin(['SOL', 'KSHIB'], 'kSHIB'), true)
  assert.equal(followsCoin(['SOL'], 'kSHIB'), false)
  assert.deepEqual(coinsToCarryOver(['kSHIB', 'SOL'], ['KSHIB']), ['SOL'])
})
