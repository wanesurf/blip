import { coinKey } from './follow.ts'
import type { Market, NewsCoin, NewsItem } from './types'

/**
 * The followed coin a story matters most for, with its Phoenix market. The news can name a coin
 * differently from Phoenix (crude oil is CL in the news and WTIOIL on Phoenix), so Afterhours marks each
 * of a story's coins with its Phoenix market, and that is what is matched. The same name still counts.
 */
export function leadCoin(item: NewsItem, followed: Market[]): { coin: NewsCoin; market: Market } | null {
  let best: { coin: NewsCoin; market: Market } | null = null
  for (const coin of item.coins) {
    const market =
      followed.find((m) => m.instrumentKey === coin.marketKey) ??
      followed.find((m) => coinKey(m.instrument.symbol) === coinKey(coin.symbol))
    if (market && (!best || (coin.score ?? -1) > (best.coin.score ?? -1))) best = { coin, market }
  }
  return best
}

/** The name Phoenix lists a market by: "phx:perp:WTIOIL" is WTIOIL. */
export const phoenixName = (marketKey: string | null | undefined): string | null =>
  marketKey?.startsWith('phx:') ? (marketKey.split(':').pop() ?? null) : null

/** A story rated under this for your coin is mostly noise: it stays out of the list until you ask for it. */
export const QUIET_BELOW = 40

/** Stories worth a look, and the quieter rest, each in the order given. */
export function splitByNoise<S extends { coin: NewsCoin }>(stories: S[]): { loud: S[]; hushed: S[] } {
  const loud: S[] = []
  const hushed: S[] = []
  for (const s of stories) ((s.coin.score ?? 0) >= QUIET_BELOW ? loud : hushed).push(s)
  return { loud, hushed }
}
