import assert from 'node:assert/strict'
import { test } from 'node:test'

import { layoutDiagram, marketName, MAX_STEPS, withoutMessages, wording } from '../src/lib/diagram.ts'
import type { Diagram } from '../src/lib/types.ts'

/** What Afterhours built from an oil story. */
const oil: Diagram = {
  nodes: [
    { id: 'px', kind: 'signal', signalKind: 'price', title: 'WTIOIL price', subtitle: 'price' },
    { id: 'bars', kind: 'signal', signalKind: 'indicator', title: 'WTIOIL 1h bars', subtitle: 'indicator' },
    { id: 'news', kind: 'signal', signalKind: 'news', title: 'Bearish CL news', subtitle: 'news' },
    {
      id: 'trim',
      kind: 'trigger',
      title: 'Bearish CL story scores 50+',
      logic: 'IF',
      lines: ['news.bearish_score_1h ≥ 50'],
    },
    {
      id: 'entry',
      kind: 'trigger',
      title: 'Pullback to 83.00',
      logic: 'AND',
      lines: ['px.price ≤ 83', 'bars.price > 82.75'],
    },
    { id: 'out', kind: 'trigger', logic: 'IF', lines: ['news.bearish_score_1h ≥ 70'] },
    { id: 'half', kind: 'exit', title: 'Close WTIOIL-PERP · Phoenix', subtitle: '50%' },
    { id: 'all', kind: 'exit', title: 'Close WTIOIL-PERP · Phoenix', subtitle: '100%' },
    {
      id: 'long',
      kind: 'action',
      side: 'long',
      title: 'WTIOIL-PERP · Phoenix',
      subtitle: 'long 3×',
      details: ['Stop at 82.4', 'Take profit at 83.65'],
    },
    { id: 'tell', kind: 'action', side: 'notify', title: 'Notify', subtitle: 'telegram' },
  ],
  edges: [
    ['px', 'entry'],
    ['bars', 'entry'],
    ['news', 'trim'],
    ['news', 'out'],
    ['entry', 'long'],
    ['entry', 'tell'],
    ['trim', 'half'],
    ['out', 'all'],
  ],
}

test('boxes that only send a message are left out, with their lines', () => {
  const d = withoutMessages(oil)
  assert.equal(
    d.nodes.some((n) => n.id === 'tell'),
    false,
  )
  assert.equal(
    d.edges.some(([, to]) => to === 'tell'),
    false,
  )
  assert.equal(d.edges.length, 7)
})

test('two groups: what opens the trade, then what closes it early', () => {
  const l = layoutDiagram(oil, 300)
  assert.deepEqual(
    l.groups.map((g) => g.title),
    ['Opens the trade', 'Closes it early'],
  )
  const at = (id: string) => l.placed.find((p) => p.node.id === id)!
  // The entry rule's two feeds share a row above it; the rule and the trade span the width.
  assert.equal(at('px').box.y, at('bars').box.y)
  assert.ok(Math.abs(at('px').box.w - (300 - 8) / 2) < 0.01)
  assert.equal(at('entry').box.w, 300)
  assert.equal(at('long').box.w, 300)
  assert.ok(at('entry').lead && at('long').lead && !at('trim').lead)
  assert.ok(at('px').box.y < at('entry').box.y && at('entry').box.y < at('long').box.y)
  // The trade is tall enough for its two exit lines.
  assert.ok(at('long').box.h > at('half').box.h)
  // The second group sits under the first: one feed in the middle, two rules, each over what it does.
  assert.ok(at('news').box.y > at('long').box.y + at('long').box.h)
  assert.equal(at('news').box.x + at('news').box.w / 2, 150)
  assert.equal(at('trim').box.y, at('out').box.y)
  assert.equal(at('trim').box.x, at('half').box.x)
  assert.equal(at('out').box.x, at('all').box.x)
  // Nothing overlaps, nothing sticks out.
  for (const a of l.placed)
    for (const b of l.placed) {
      if (a === b) continue
      const apart =
        a.box.x + a.box.w <= b.box.x ||
        b.box.x + b.box.w <= a.box.x ||
        a.box.y + a.box.h <= b.box.y ||
        b.box.y + b.box.h <= a.box.y
      assert.ok(apart, `${a.node.id} overlaps ${b.node.id}`)
    }
  assert.equal(Math.max(...l.placed.map((p) => p.box.y + p.box.h)), l.height)
  assert.ok(l.placed.every((p) => p.box.x >= 0 && p.box.x + p.box.w <= 300.01))
})

test('every line runs down to the next row of its own group, behind no other box', () => {
  const l = layoutDiagram(oil, 300)
  assert.equal(l.lines.length, 7)
  const box = (id: string) => l.placed.find((p) => p.node.id === id)!.box
  for (const line of l.lines) {
    const a = box(line.from)
    const b = box(line.to)
    assert.ok(a.y + a.h < b.y, `${line.from} → ${line.to}`)
    // No box sits in the gap the line crosses.
    for (const p of l.placed)
      assert.ok(p.box.y + p.box.h <= a.y + a.h || p.box.y >= b.y, `${line.from} → ${line.to} behind ${p.node.id}`)
  }
  assert.deepEqual(
    l.lines.filter((x) => x.lit).map((x) => x.to),
    ['long'],
  )
})

test('the diagram assembles in order: feeds, lines, rules, lines, outcomes, group by group', () => {
  const l = layoutDiagram(oil, 300)
  const step = (id: string) => l.placed.find((p) => p.node.id === id)!.step
  assert.deepEqual([step('px'), step('entry'), step('long')], [0, 2, 4])
  assert.deepEqual([step('news'), step('trim'), step('half')], [5, 7, 9])
  assert.deepEqual([...new Set(l.lines.map((x) => x.step))].sort(), [1, 3, 6, 8])
  assert.equal(l.steps, 10)
  assert.ok(l.steps <= MAX_STEPS)
})

test('something both groups watch is drawn in each', () => {
  const l = layoutDiagram({ nodes: oil.nodes, edges: [...oil.edges, ['px', 'out']] }, 300)
  assert.deepEqual(
    l.placed.filter((p) => p.node.id === 'px').map((p) => p.key),
    ['0:px', '1:px'],
  )
  assert.equal(new Set(l.placed.map((p) => p.key)).size, l.placed.length)
})

test('what the boxes say', () => {
  const say = (id: string) => wording(oil.nodes.find((n) => n.id === id)!)
  assert.deepEqual(say('long'), { title: 'Long WTIOIL', note: '3×' })
  assert.deepEqual(say('half'), { title: 'Close half' })
  assert.deepEqual(say('all'), { title: 'Close the trade' })
  assert.deepEqual(say('entry'), { title: 'Pullback to 83.00' })
  assert.deepEqual(say('out'), { title: 'news.bearish_score_1h ≥ 70' })
  assert.equal(marketName('SOL-PERP · Phoenix'), 'SOL')
  assert.equal(marketName('WTIOIL price'), 'WTIOIL price')
})

test('rules with nothing to watch, or with no trade, still lay out', () => {
  const bare = layoutDiagram({ nodes: oil.nodes.filter((n) => n.kind !== 'signal'), edges: oil.edges }, 280)
  assert.equal(bare.groups[0]!.y, 0)
  assert.equal(bare.placed.find((p) => p.node.id === 'entry')!.box.y, 26)

  const noTrade = layoutDiagram({ nodes: oil.nodes.filter((n) => n.id !== 'long'), edges: oil.edges }, 280)
  assert.deepEqual(
    noTrade.groups.map((g) => g.title),
    ['The rules'],
  )
})
