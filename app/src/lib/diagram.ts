import type { Diagram, DiagramNode } from './types'

/**
 * Where each box of a strategy's diagram goes on a phone. Two groups, one under the other: the rules
 * that open the trade, then the rules that close it early. Each group reads top to bottom: what the
 * rules watch, the rules, what they do. A group holds only its own boxes, so no line ever runs behind
 * a box it has nothing to do with (something watched by both groups is drawn in both). Sizes are
 * fixed, so the lines can be drawn without measuring anything. Pure.
 */

export interface Box {
  x: number
  y: number
  w: number
  h: number
}

export type Tier = 'watches' | 'rule' | 'does'

export interface Placed {
  /** Unique on the page: a watched thing can be drawn once per group. */
  key: string
  node: DiagramNode
  tier: Tier
  box: Box
  /** The rule that opens the trade, or the trade itself. */
  lead: boolean
  /** When it appears as the diagram assembles, counting from 0. */
  step: number
}

export interface DiagramLayout {
  width: number
  height: number
  groups: { title: string; y: number; step: number }[]
  placed: Placed[]
  /** Curves from the bottom of one box to the top of the next. `lit` ones lead into a trade. */
  lines: {
    key: string
    from: string
    to: string
    d: string
    end: { x: number; y: number }
    lit: boolean
    step: number
  }[]
  /** How many steps the assembly takes. */
  steps: number
}

/** The most steps a diagram assembles in: five per group, two groups. */
export const MAX_STEPS = 10

const GAP = 8
const TITLE = 26
/** Room between tiers, where the lines run. */
const BETWEEN = 28
/** Room between the two groups. */
const APART = 30

/** A trade ("long", "short"), as opposed to a close or a message. */
export const isTrade = (n: DiagramNode) => n.kind === 'action' && n.side !== 'notify'

/** The diagram without the boxes that only send a message: Blip tells you what a run does anyway. */
export function withoutMessages(d: Diagram): Diagram {
  const gone = new Set(d.nodes.filter((n) => n.kind === 'action' && n.side === 'notify').map((n) => n.id))
  return { nodes: d.nodes.filter((n) => !gone.has(n.id)), edges: d.edges.filter(([, to]) => !gone.has(to)) }
}

function heightOf(n: DiagramNode, wide: boolean): number {
  if (n.kind === 'signal') return 52
  if (n.kind === 'trigger') return wide ? 62 : 78
  if (isTrade(n)) return 62 + (n.kind === 'action' ? (n.details?.length ?? 0) : 0) * 20
  return 54
}

const chunks = <T>(list: T[], n: number): T[][] => (list.length ? [list.slice(0, n), ...chunks(list.slice(n), n)] : [])

export function layoutDiagram(diagram: Diagram, width: number): DiagramLayout {
  const d = withoutMessages(diagram)
  const byId = new Map(d.nodes.map((n) => [n.id, n]))
  const trades = new Set(d.nodes.filter(isTrade).map((n) => n.id))
  const rules = d.nodes.filter((n) => n.kind === 'trigger')
  const opens = (rule: DiagramNode) => d.edges.some(([from, to]) => from === rule.id && trades.has(to))
  const entry = rules.filter(opens)
  const rest = rules.filter((r) => !opens(r))

  const out: DiagramLayout = { width, height: 0, groups: [], placed: [], lines: [], steps: 0 }
  let y = 0

  const group = (title: string, mine: DiagramNode[], lead: boolean) => {
    if (!mine.length) return
    const g = out.groups.length
    const step = g * 5
    const ids = new Set(mine.map((r) => r.id))
    const unique = (list: string[]) => [...new Set(list)].flatMap((id) => byId.get(id) ?? [])
    const watched = unique(d.edges.filter(([, to]) => ids.has(to)).map(([from]) => from)).filter(
      (n) => n.kind === 'signal',
    )
    // In the order of the rules that lead to them, the trade first.
    const done = unique(mine.flatMap((r) => d.edges.filter(([from]) => from === r.id).map(([, to]) => to)))
      .filter((n) => n.kind !== 'trigger' && n.kind !== 'signal')
      .sort((a, b) => Number(isTrade(b)) - Number(isTrade(a)))

    if (g) y += APART
    out.groups.push({ title, y, step })
    y += TITLE
    const at = new Map<string, Box>()
    const tier = (name: Tier, rows: DiagramNode[][], when: number) => {
      if (!rows.length) return
      if (name !== 'watches' && at.size) y += BETWEEN - GAP
      for (const row of rows) {
        // One thing watched doesn't need the whole width; it sits in the middle, over its rule.
        const alone = name === 'watches' && row.length === 1
        const w = alone ? Math.min(width, 200) : (width - GAP * (row.length - 1)) / row.length
        const h = Math.max(...row.map((n) => heightOf(n, row.length === 1)))
        row.forEach((n, i) => {
          const box = { x: alone ? (width - w) / 2 : i * (w + GAP), y, w, h }
          at.set(n.id, box)
          out.placed.push({
            key: `${g}:${n.id}`,
            node: n,
            tier: name,
            box,
            lead: lead && (n.kind === 'trigger' || isTrade(n)),
            step: when,
          })
        })
        y += h + GAP
      }
    }
    tier('watches', chunks(watched, 3), step)
    // The rule that opens the trade, and the trade, each get the full width.
    tier('rule', lead ? mine.map((r) => [r]) : chunks(mine, 2), step + 2)
    tier(
      'does',
      [
        ...done.filter(isTrade).map((n) => [n]),
        ...chunks(
          done.filter((n) => !isTrade(n)),
          2,
        ),
      ],
      step + 4,
    )
    y -= GAP

    const r = (n: number) => Math.round(n * 10) / 10
    for (const [from, to] of d.edges) {
      const a = at.get(from)
      const b = at.get(to)
      // Only between this group's own boxes, and only downward.
      if (!a || !b || !(ids.has(from) || ids.has(to)) || a.y + a.h >= b.y) continue
      const x1 = a.x + a.w / 2
      const y1 = a.y + a.h
      const x2 = b.x + b.w / 2
      const y2 = b.y
      const k = Math.max(10, (y2 - y1) * 0.5)
      out.lines.push({
        key: `${g}:${from}>${to}`,
        from,
        to,
        d: `M${r(x1)},${r(y1)} C${r(x1)},${r(y1 + k)} ${r(x2)},${r(y2 - k)} ${r(x2)},${r(y2)}`,
        end: { x: r(x2), y: r(y2) },
        lit: trades.has(to),
        step: step + (ids.has(to) ? 1 : 3),
      })
    }
    out.steps = step + 5
  }

  const closesOnly = rest.every((rule) =>
    d.edges.every(([from, to]) => from !== rule.id || byId.get(to)?.kind === 'exit'),
  )
  group(entry.length ? 'Opens the trade' : 'The rules', entry.length ? entry : rest, entry.length > 0)
  if (entry.length) group(closesOnly ? 'Closes it early' : 'Also', rest, false)
  out.height = y
  return out
}

/** "WTIOIL-PERP · Phoenix" is WTIOIL: the venue is always Phoenix here. */
export const marketName = (label: string) =>
  label
    .replace(/\s*·\s*Phoenix\s*$/i, '')
    .replace(/[-_ ]PERP$/i, '')
    .trim()

/** What a box says, in a phone's width. */
export function wording(n: DiagramNode): { title: string; note?: string } {
  if (n.kind === 'signal') return { title: marketName(n.title) }
  if (n.kind === 'trigger') return { title: n.title?.trim() || n.lines.join(n.logic === 'OR' ? ' or ' : ' and ') }
  if (n.kind === 'exit') {
    const all = n.subtitle === '100%'
    const half = n.subtitle === '50%'
    return { title: all ? 'Close the trade' : half ? 'Close half' : `Close ${n.subtitle}` }
  }
  if (n.side === 'notify') return { title: 'Tell you' }
  const lev = /(\d+(?:\.\d+)?)\s*×/.exec(n.subtitle)?.[1]
  return {
    title: `${n.side === 'long' ? 'Long' : 'Short'} ${marketName(n.title)}`,
    ...(lev ? { note: `${lev}×` } : {}),
  }
}
