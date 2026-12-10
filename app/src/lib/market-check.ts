import type { PriceJolt } from './types'

/**
 * CoinGecko's part of Blip: price jolts in the news, and the market check under the AI's read.
 * Afterhours fetches the data (the API key never leaves its server); this is how Blip words and draws it.
 */

/** The credit shown wherever CoinGecko's data is, and where it links when the data has no page of its own. */
export const COINGECKO_CREDIT = 'Data by CoinGecko'
export const COINGECKO_URL = 'https://www.coingecko.com'

/** A price jolt's id. Jolts are listed and read like stories, and come from CoinGecko, not the news. */
export const isJoltId = (id: string) => id.startsWith('cg:')

const one = (x: number) => Math.abs(x).toFixed(1)

/** A jolt in a few words: "Down 5.5% in 1 h", and "5.2 times its usual hourly move". */
export function joltWords(j: PriceJolt): { up: boolean; move: string; unusual: string } {
  const up = j.changePct >= 0
  const span = j.windowMin === 60 ? '1 h' : `${j.windowMin} min`
  return {
    up,
    move: `${up ? 'Up' : 'Down'} ${one(j.changePct)}% in ${span}`,
    unusual: `${one(j.times)} times its usual hourly move`,
  }
}

/** Where the price sits in its week, in words. */
export function rangeWords(positionPct: number): string {
  if (positionPct >= 90) return 'At the top of its week'
  if (positionPct >= 65) return 'In the upper part of its week'
  if (positionPct > 35) return 'In the middle of its week'
  if (positionPct > 10) return 'In the lower part of its week'
  return 'At the bottom of its week'
}

/** "#7" for a ranked coin; a tokenized stock or a new coin has no rank. */
export const rankWords = (rank: number | null) => (rank != null ? `#${rank} by market cap` : null)

/**
 * A week of prices as an SVG path inside a width by height box, with the last point's place for a dot.
 * Null with fewer than two prices. A flat week draws a line through the middle.
 */
export function sparkPath(
  points: number[],
  width: number,
  height: number,
  pad = 4,
): { d: string; last: { x: number; y: number } } | null {
  const ps = points.filter((p) => Number.isFinite(p))
  if (ps.length < 2 || width <= pad * 2 || height <= pad * 2) return null
  const low = Math.min(...ps)
  const high = Math.max(...ps)
  const x = (i: number) => pad + (i / (ps.length - 1)) * (width - pad * 2)
  const y = (p: number) => (high === low ? height / 2 : pad + (1 - (p - low) / (high - low)) * (height - pad * 2))
  const at = (i: number) => `${x(i).toFixed(1)} ${y(ps[i]!).toFixed(1)}`
  let d = `M${at(0)}`
  for (let i = 1; i < ps.length; i++) d += ` L${at(i)}`
  return { d, last: { x: x(ps.length - 1), y: y(ps[ps.length - 1]!) } }
}
