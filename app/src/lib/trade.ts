import type { Level, Position } from './types'

/**
 * An open trade as a picture: where its stop and its target are as prices, how far the price has gone
 * between them, and the line of the chart that shows all of it. Pure, so it is tested without a phone.
 */

type Held = Pick<Position, 'side' | 'leverage' | 'entryPrice'>

/**
 * The price a stop or a target sits at. Strategies write one as a price, as a move of the price from the
 * entry, or as a gain or loss on the money put in (which leverage turns into a smaller move of the price).
 * Null when the trade has none, or it isn't a price.
 */
export function levelPrice(level: Level | undefined, kind: 'stop' | 'target', p: Held): number | null {
  if (!level || !(p.entryPrice > 0)) return null
  if (typeof level.price === 'number') return level.price > 0 ? level.price : null
  const move =
    typeof level.pct === 'number'
      ? level.pct
      : typeof level.positionPct === 'number'
        ? level.positionPct / Math.max(1, p.leverage || 1)
        : null
  if (move == null) return null
  // A long's stop is under its entry and its target above; a short's are the other way round.
  const dir = (kind === 'stop') === (p.side === 'long') ? -1 : 1
  return p.entryPrice * (1 + (dir * move) / 100)
}

export interface TradeLevels {
  entry: number
  stop: number | null
  target: number | null
}

export const tradeLevels = (p: Held & Pick<Position, 'exits'>): TradeLevels => ({
  entry: p.entryPrice,
  stop: levelPrice(p.exits?.stopLoss, 'stop', p),
  target: levelPrice(p.exits?.takeProfit, 'target', p),
})

/** How far a level is from the price now, as a percent of the price now. */
export const awayPct = (level: number, now: number) => (now > 0 ? (Math.abs(level - now) / now) * 100 : 0)

const clamp01 = (x: number) => Math.max(0, Math.min(1, x))

/** Where the price and the entry sit between the stop (0) and the target (1). Null without both. */
export function between(l: TradeLevels, now: number): { now: number; entry: number } | null {
  if (l.stop == null || l.target == null || l.stop === l.target) return null
  const at = (x: number) => clamp01((x - l.stop!) / (l.target! - l.stop!))
  return { now: at(now), entry: at(l.entry) }
}

/** The trade so far, in a few words: how much of the way to its target, or to its stop, the price has gone. */
export function progressWords(l: TradeLevels, now: number): string | null {
  const toward = (level: number | null) =>
    level != null && level !== l.entry ? (now - l.entry) / (level - l.entry) : null
  const toTarget = toward(l.target)
  const toStop = toward(l.stop)
  // Under 1% either way, it is still where it opened.
  if (toTarget != null && toTarget >= 0.01)
    return `${Math.round(Math.min(1, toTarget) * 100)}% of the way to the target`
  if (toStop != null && toStop >= 0.01) return `${Math.round(Math.min(1, toStop) * 100)}% of the way to the stop`
  return toTarget != null || toStop != null ? 'Still about where it opened' : null
}

export type LineName = 'Stop' | 'Entry' | 'Target' | 'Now'

export interface ChartLabel {
  name: LineName
  price: number
  /** Where the line is. */
  y: number
  /** Where its label goes: on the line, or moved off a neighbour it would cover. */
  labelY: number
}

export interface TradeChart {
  /** The price line, as an SVG path. */
  d: string
  /** The same line closed down to the bottom, for the tint under it. */
  area: string
  /** The newest price, where the dot goes. */
  last: { x: number; y: number }
  /** Stop, entry, target and the price now, top to bottom. */
  labels: ChartLabel[]
  /** Where the line and the level lines end; the labels are to the right of it. */
  plotWidth: number
}

/**
 * The chart of an open trade: the price as a line, with its stop, entry and target across it. The scale
 * always holds all three and the whole line, so nothing is drawn off the edge. `closes` are oldest first;
 * the last one is replaced by the live price. Null when there is too little to draw.
 */
export function tradeChart(
  closes: number[],
  l: TradeLevels,
  now: number,
  width: number,
  height: number,
  opts: { gutter?: number; pad?: number; labelHeight?: number } = {},
): TradeChart | null {
  const gutter = opts.gutter ?? 84
  const pad = opts.pad ?? 14
  const labelHeight = opts.labelHeight ?? 22
  const ps = closes.filter((p) => Number.isFinite(p) && p > 0)
  if (Number.isFinite(now) && now > 0) {
    if (ps.length) ps[ps.length - 1] = now
    else ps.push(now)
  }
  const plotWidth = width - gutter
  if (ps.length < 2 || plotWidth < 40 || height <= pad * 2) return null

  const named: { name: LineName; price: number }[] = [
    ...(l.stop != null ? [{ name: 'Stop' as const, price: l.stop }] : []),
    { name: 'Entry' as const, price: l.entry },
    ...(l.target != null ? [{ name: 'Target' as const, price: l.target }] : []),
    { name: 'Now' as const, price: ps[ps.length - 1]! },
  ]
  const all = [...ps, ...named.map((n) => n.price)]
  const low = Math.min(...all)
  const high = Math.max(...all)
  const y = (p: number) => (high === low ? height / 2 : pad + (1 - (p - low) / (high - low)) * (height - pad * 2))
  const x = (i: number) => (i / (ps.length - 1)) * (plotWidth - 6)

  const at = (i: number) => `${x(i).toFixed(1)} ${y(ps[i]!).toFixed(1)}`
  let d = `M${at(0)}`
  for (let i = 1; i < ps.length; i++) d += ` L${at(i)}`
  const last = { x: x(ps.length - 1), y: y(ps[ps.length - 1]!) }
  const area = `${d} L${last.x.toFixed(1)} ${height} L0 ${height} Z`

  // Labels sit on their lines unless two would overlap: then they are spread, top to bottom, and kept
  // inside the chart.
  const labels: ChartLabel[] = named.map((n) => ({ ...n, y: y(n.price), labelY: y(n.price) })).sort((a, b) => a.y - b.y)
  const top = labelHeight / 2
  const bottom = height - labelHeight / 2
  for (let i = 0; i < labels.length; i++) {
    const floor = i === 0 ? top : labels[i - 1]!.labelY + labelHeight
    labels[i]!.labelY = Math.max(labels[i]!.labelY, floor)
  }
  for (let i = labels.length - 1; i >= 0; i--) {
    const ceil = i === labels.length - 1 ? bottom : labels[i + 1]!.labelY - labelHeight
    labels[i]!.labelY = Math.min(labels[i]!.labelY, ceil)
  }
  return { d, area, last, labels, plotWidth }
}
