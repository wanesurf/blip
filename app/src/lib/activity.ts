import type { EventStory, RunEvent } from './types'

/**
 * A run's history as rows a person wants to read: its trades, the stories it checked, what its owner
 * changed and what went wrong. Not every check the run made. Pure, so it is tested without a phone.
 */

export type ActivityKind = 'trade' | 'story' | 'you' | 'note' | 'problem'

export interface ActivityRow {
  key: string
  kind: ActivityKind
  /** When it happened; for a row that stands for several, the latest. */
  ts: number
  /** The sentence Afterhours wrote for it. A story row shows the story instead. */
  text: string
  story?: EventStory
  /** A link to open: the story, or what set a rule off. */
  url?: string
  /** How many times in a row the run said the same thing. */
  times: number
}

const SHOWN = new Set(['fill', 'notify', 'status', 'rejected', 'error', 'warning'])

/** Only web links are opened. */
export const webLink = (url?: string | null) => (url && /^https?:\/\//i.test(url) ? url : undefined)

function storyOf(e: RunEvent): EventStory | undefined {
  const s = e.data?.story
  return s && typeof s.title === 'string' && s.title.trim() ? s : undefined
}

function kindOf(e: RunEvent, story: EventStory | undefined): ActivityKind {
  if (story) return 'story'
  if (e.type === 'fill') return 'trade'
  if (e.type === 'error' || e.type === 'warning') return 'problem'
  if (e.data?.by === 'owner' || /^You /.test(e.message)) return 'you'
  return 'note'
}

/** Two rows that say the same thing: the same story with the same answer, or the same sentence. */
const same = (a: ActivityRow, b: ActivityRow) =>
  a.kind === b.kind &&
  (a.story && b.story
    ? a.story.title === b.story.title &&
      a.story.verdict === b.story.verdict &&
      Math.round((a.story.prob ?? -1) * 100) === Math.round((b.story.prob ?? -1) * 100)
    : !a.story && !b.story && a.text === b.text)

/**
 * The newest rows first. A rule that fired is shown when it names the story that set it off (the trade it
 * made is its own row). The same thing said several times in a row is one row with a count.
 */
export function activityRows(events: RunEvent[], max = 12): ActivityRow[] {
  const rows: ActivityRow[] = []
  const sorted = [...events].sort((a, b) => b.ts - a.ts)
  for (const [i, e] of sorted.entries()) {
    const story = storyOf(e)
    if (!SHOWN.has(e.type) && !(e.type === 'trigger_fired' && story)) continue
    const row: ActivityRow = {
      key: e.id ?? `${e.ts}-${i}`,
      kind: kindOf(e, story),
      ts: e.ts,
      text: e.message,
      ...(story ? { story } : {}),
      ...(webLink(story?.url ?? e.data?.source?.url) ? { url: webLink(story?.url ?? e.data?.source?.url) } : {}),
      times: 1,
    }
    const before = rows[rows.length - 1]
    if (before && same(before, row)) before.times += 1
    else rows.push(row)
    if (rows.length > max) break
  }
  return rows.slice(0, max)
}

/** How the check of a story came out, in a few words: "AI check: 45% sure, needs 70%". */
export function checkWords(s: EventStory): string {
  if (s.prob == null) return 'AI check: no answer'
  const sure = `${Math.round(s.prob * 100)}% sure`
  if (s.verdict === 'yes') return `AI check: yes, ${sure}`
  const need = `needs ${Math.round(s.need * 100)}%`
  return s.verdict === 'no' ? `AI check: no, ${sure}, ${need}` : `AI check: ${sure}, ${need}`
}

/** What a story row is, above its headline: "Story checked", "Post that set it off". */
export function storyLabel(s: EventStory): string {
  const what = s.kind === 'post_match' ? 'Post' : 'Story'
  return s.verdict === 'yes' ? `${what} that set it off` : `${what} checked`
}
