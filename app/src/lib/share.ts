import { pct, price } from './format.ts'
import type { Position } from './types'

/**
 * What a shared trade says. A picture of the trade goes to the phone's share list, and these words are
 * copied for the post. Both show prices and the percent made, never the amount of money. Pure, so it is
 * tested without a phone.
 */

/** Afterhours on X, without the @. */
export const AFTERHOURS_X = 'AfterHoursDAO'

type Shared = Pick<
  Position,
  'side' | 'leverage' | 'entryPrice' | 'markPrice' | 'unrealizedPnlPct' | 'instrumentKey'
> & {
  instrument: { symbol?: string }
}

/** "Short MSFT 3×": the trade, as the card's headline. */
export function tradeName(p: Shared, symbol = p.instrument.symbol ?? p.instrumentKey): string {
  return `${p.side === 'long' ? 'Long' : 'Short'} ${symbol}${p.leverage > 1 ? ` ${p.leverage}×` : ''}`
}

/** A ticker X will link ($MSFT, $SOL). Anything else stays as it is written. */
const cashtag = (symbol: string) => (/^[A-Za-z]{1,6}$/.test(symbol) ? `$${symbol.toUpperCase()}` : symbol)

/**
 * The words for the post. A trade made with practice money says so first, so nobody reads it as a real
 * gain.
 */
export function shareCaption(p: Shared, real: boolean): string {
  const name = tradeName(p, cashtag(p.instrument.symbol ?? p.instrumentKey))
  const trade = real ? name : `Practice trade: ${name.charAt(0).toLowerCase()}${name.slice(1)}`
  return `${trade} from ${price(p.entryPrice)}, now ${price(p.markPrice)}: ${pct(p.unrealizedPnlPct)}. Entry found with Blip, powered by @${AFTERHOURS_X}.`
}
