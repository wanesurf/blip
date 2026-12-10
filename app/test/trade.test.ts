import assert from 'node:assert/strict'
import { test } from 'node:test'

import { awayPct, between, levelPrice, progressWords, tradeChart, tradeLevels } from '../src/lib/trade.ts'

const short = { side: 'short' as const, leverage: 3, entryPrice: 458.92 }
const long = { side: 'long' as const, leverage: 5, entryPrice: 100 }

test('a stop or target written as a price is that price', () => {
  assert.equal(levelPrice({ price: 466 }, 'stop', short), 466)
  assert.equal(levelPrice({ price: 445 }, 'target', short), 445)
})

test("a move of the price goes against a long's stop and for its target, and the other way for a short", () => {
  assert.equal(levelPrice({ pct: 2 }, 'stop', long), 98)
  assert.equal(levelPrice({ pct: 4 }, 'target', long), 104)
  assert.ok(Math.abs(levelPrice({ pct: 2 }, 'stop', { ...short, entryPrice: 100 })! - 102) < 1e-9)
  assert.equal(levelPrice({ pct: 4 }, 'target', { ...short, entryPrice: 100 }), 96)
})

test('a gain or loss on the money in is a smaller move of the price with leverage', () => {
  // 10% of the money at 5x is 2% of the price.
  assert.equal(levelPrice({ positionPct: 10 }, 'stop', long), 98)
  assert.ok(Math.abs(levelPrice({ positionPct: 10 }, 'target', { ...long, leverage: 1 })! - 110) < 1e-9)
})

test('no level, or one that is not a price, is null', () => {
  assert.equal(levelPrice(undefined, 'stop', long), null)
  assert.equal(levelPrice({}, 'stop', long), null)
  assert.equal(levelPrice({ pct: 2 }, 'stop', { ...long, entryPrice: 0 }), null)
  assert.deepEqual(tradeLevels({ ...long, exits: { stopLoss: { price: 95 } } }), { entry: 100, stop: 95, target: null })
  assert.deepEqual(tradeLevels(long), { entry: 100, stop: null, target: null })
})

test('how far the price has gone between the stop and the target', () => {
  const l = { entry: 458.92, stop: 466, target: 445 }
  const at = between(l, 449.32)!
  assert.ok(Math.abs(at.now - (449.32 - 466) / (445 - 466)) < 1e-9)
  assert.ok(at.entry > 0.3 && at.entry < 0.4)
  assert.equal(progressWords(l, 449.32), '69% of the way to the target')
  assert.equal(progressWords(l, 462.46), '50% of the way to the stop')
  assert.equal(progressWords(l, 458.9), 'Still about where it opened')
  // Past the target is all of the way, not more.
  assert.equal(progressWords(l, 440), '100% of the way to the target')
  assert.equal(between(l, 440)!.now, 1)
  assert.equal(between({ entry: 100, stop: null, target: 110 }, 105), null)
  assert.equal(progressWords({ entry: 100, stop: null, target: null }, 105), null)
  assert.equal(progressWords({ entry: 100, stop: null, target: 110 }, 105), '50% of the way to the target')
})

test('how far a level is from the price now', () => {
  assert.ok(Math.abs(awayPct(466, 449.32) - 3.712) < 0.01)
  assert.equal(awayPct(100, 0), 0)
})

test('the chart holds the whole line and every level, and ends on the live price', () => {
  const l = { entry: 458.92, stop: 466, target: 445 }
  const c = tradeChart([459, 457, 452, 455, 450], l, 449.32, 300, 176, { gutter: 78 })!
  assert.equal(c.plotWidth, 222)
  assert.deepEqual(
    c.labels.map((x) => x.name),
    ['Stop', 'Entry', 'Now', 'Target'],
  )
  // The stop is the highest price, so it is at the top; the target at the bottom. Nothing is off the chart.
  for (const x of c.labels) assert.ok(x.y >= 0 && x.y <= 176)
  assert.equal(c.labels[0]!.y, 14)
  assert.equal(c.labels[3]!.y, 162)
  // The dot is on the live price, at the right end of the line.
  assert.equal(c.last.y, c.labels.find((x) => x.name === 'Now')!.y)
  assert.ok(c.last.x <= c.plotWidth)
  assert.ok(c.d.startsWith('M0.0 '))
  assert.ok(c.area.endsWith('Z'))
})

test('labels that would cover each other are spread apart, and stay inside the chart', () => {
  // The price is right at the entry and close to the target.
  const l = { entry: 100, stop: 90, target: 100.4 }
  const c = tradeChart([100.1, 100.2, 100.1], l, 100.2, 300, 176, { labelHeight: 22 })!
  const ys = c.labels.map((x) => x.labelY)
  for (let i = 1; i < ys.length; i++) assert.ok(ys[i]! - ys[i - 1]! >= 22 - 1e-9, `labels ${i - 1} and ${i} overlap`)
  assert.ok(ys[0]! >= 11)
  assert.ok(ys[ys.length - 1]! <= 176 - 11)
})

test('too little to draw is no chart', () => {
  const l = { entry: 100, stop: null, target: null }
  assert.equal(tradeChart([], l, Number.NaN, 300, 176), null)
  assert.equal(tradeChart([100], l, 100, 300, 176), null)
  assert.equal(tradeChart([100, 101], l, 101, 100, 176, { gutter: 78 }), null)
  // A trade with no stop and no target still has its entry and the price.
  assert.deepEqual(
    tradeChart([99, 100, 101], l, 102, 300, 176)!.labels.map((x) => x.name),
    ['Now', 'Entry'],
  )
})
