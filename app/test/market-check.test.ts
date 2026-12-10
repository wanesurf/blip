import assert from 'node:assert/strict'
import { test } from 'node:test'

import { isJoltId, joltWords, rangeWords, rankWords, sparkPath } from '../src/lib/market-check.ts'

test('a jolt is worded by its direction, its size and how unusual it is', () => {
  assert.deepEqual(joltWords({ changePct: -5.52, usualPct: 1.06, times: 5.2, windowMin: 60 }), {
    up: false,
    move: 'Down 5.5% in 1 h',
    unusual: '5.2 times its usual hourly move',
  })
  assert.equal(joltWords({ changePct: 7, usualPct: 1, times: 7, windowMin: 30 }).move, 'Up 7.0% in 30 min')
})

test('a jolt is told from a story by its id', () => {
  assert.equal(isJoltId('cg:SOL:htswo'), true)
  assert.equal(isJoltId('nl:123'), false)
})

test("where the price sits in its week, and a coin's rank, in words", () => {
  assert.equal(rangeWords(100), 'At the top of its week')
  assert.equal(rangeWords(70), 'In the upper part of its week')
  assert.equal(rangeWords(50), 'In the middle of its week')
  assert.equal(rangeWords(20), 'In the lower part of its week')
  assert.equal(rangeWords(3), 'At the bottom of its week')
  assert.equal(rankWords(7), '#7 by market cap')
  assert.equal(rankWords(null), null)
})

test('a week of prices becomes a line that fills its box, high prices at the top', () => {
  const path = sparkPath([10, 20, 15], 104, 44, 2)
  assert.ok(path)
  assert.equal(path.d, 'M2.0 42.0 L52.0 2.0 L102.0 22.0')
  assert.deepEqual(path.last, { x: 102, y: 22 })
})

test('a flat week is a line through the middle, and too little to draw is nothing', () => {
  assert.equal(sparkPath([5, 5, 5], 100, 40, 0)?.d, 'M0.0 20.0 L50.0 20.0 L100.0 20.0')
  assert.equal(sparkPath([5], 100, 40), null)
  assert.equal(sparkPath([], 100, 40), null)
  assert.equal(sparkPath([1, 2], 6, 40, 4), null)
})
