import assert from 'node:assert/strict'
import { test } from 'node:test'

import { activityRows, checkWords, storyLabel, webLink } from '../src/lib/activity.ts'
import type { EventStory, RunEvent } from '../src/lib/types.ts'

const story = (over: Partial<EventStory> = {}): EventStory => ({
  kind: 'news',
  title: 'MAI Code 2.1 hits AA Coding Index at 6th position',
  url: 'https://example.com/mai',
  source: 'Example Wire',
  prob: 0.45,
  need: 0.7,
  verdict: 'unsure',
  ...over,
})
const ev = (ts: number, type: string, message: string, data?: RunEvent['data']): RunEvent => ({
  id: `e${ts}`,
  ts,
  type,
  message,
  ...(data ? { data } : {}),
})

test('the newest first, and only what a person wants to read', () => {
  const rows = activityRows([
    ev(1, 'fill', 'Sold 0.32 MSFT at $458.92'),
    ev(2, 'trigger_met', 'Conditions met: Entry'),
    ev(3, 'intent', 'Short MSFT'),
    ev(4, 'notify', 'Exits changed on 1 open position', { by: 'owner' }),
    ev(5, 'status', 'Rules updated'),
    ev(6, 'warning', 'Price feed was late'),
  ])
  assert.deepEqual(
    rows.map((r) => [r.kind, r.text]),
    [
      ['problem', 'Price feed was late'],
      ['note', 'Rules updated'],
      ['you', 'Exits changed on 1 open position'],
      ['trade', 'Sold 0.32 MSFT at $458.92'],
    ],
  )
})

test('a story the run checked is a story row, with its link', () => {
  const [row] = activityRows([ev(1, 'rejected', '“MAI Code…” matches “MSFT”, but…', { story: story() })])
  assert.equal(row!.kind, 'story')
  assert.equal(row!.story!.title, 'MAI Code 2.1 hits AA Coding Index at 6th position')
  assert.equal(row!.url, 'https://example.com/mai')
})

test('a rule that fired is shown only when it names the story that set it off', () => {
  const rows = activityRows([
    ev(1, 'trigger_fired', 'Entry fired'),
    ev(2, 'trigger_fired', 'Entry fired · 93% this reports it', { story: story({ verdict: 'yes', prob: 0.93 }) }),
  ])
  assert.equal(rows.length, 1)
  assert.equal(rows[0]!.story!.verdict, 'yes')
})

test('the same thing said several times in a row is one row with a count, at its latest time', () => {
  const again = story({ title: 'AI in Medical Imaging Market Forecast', prob: 0.16, verdict: 'no' })
  const rows = activityRows([
    ev(10, 'rejected', 'a', { story: again }),
    ev(20, 'rejected', 'b', { story: { ...again, prob: 0.161 } }),
    ev(30, 'rejected', 'c', { story: story() }),
    ev(40, 'notify', 'Waiting for the open'),
    ev(50, 'notify', 'Waiting for the open'),
  ])
  assert.deepEqual(
    rows.map((r) => [r.ts, r.times]),
    [
      [50, 2],
      [30, 1],
      [20, 2],
    ],
  )
  // A different answer on the same story is its own row.
  assert.equal(
    activityRows([ev(1, 'rejected', 'a', { story: again }), ev(2, 'rejected', 'b', { story: { ...again, prob: 0.4 } })])
      .length,
    2,
  )
})

test('no more rows than asked for', () => {
  const many = Array.from({ length: 30 }, (_, i) => ev(i, 'fill', `Trade ${i}`))
  assert.equal(activityRows(many).length, 12)
  assert.equal(activityRows(many, 5)[0]!.text, 'Trade 29')
})

test('only web links are opened, and a story without a title is a plain row', () => {
  assert.equal(webLink('https://example.com'), 'https://example.com')
  assert.equal(webLink('javascript:alert(1)'), undefined)
  assert.equal(webLink(undefined), undefined)
  const [row] = activityRows([
    ev(1, 'rejected', 'Something matched, but no', { story: story({ title: ' ', url: 'intent://x' }) }),
  ])
  assert.equal(row!.kind, 'note')
  assert.equal(row!.url, undefined)
  // What set a rule off can be a link too.
  assert.equal(
    activityRows([ev(1, 'notify', 'Bought', { source: { url: 'https://solscan.io/tx/1' } })])[0]!.url,
    'https://solscan.io/tx/1',
  )
})

test('how a check came out, in words', () => {
  assert.equal(checkWords(story()), 'AI check: 45% sure, needs 70%')
  assert.equal(checkWords(story({ prob: 0.16, verdict: 'no' })), 'AI check: no, 16% sure, needs 70%')
  assert.equal(checkWords(story({ prob: 0.93, verdict: 'yes' })), 'AI check: yes, 93% sure')
  assert.equal(checkWords(story({ prob: null })), 'AI check: no answer')
  assert.equal(storyLabel(story()), 'Story checked')
  assert.equal(storyLabel(story({ verdict: 'yes' })), 'Story that set it off')
  assert.equal(storyLabel(story({ kind: 'post_match' })), 'Post checked')
})
