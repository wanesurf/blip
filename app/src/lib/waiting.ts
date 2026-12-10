import { price } from './format.ts'
import type { Snapshot, StartTrade } from './types'

/**
 * What a run with no position is waiting for: the rules that open its trade, in the strategy's own words.
 * A run carries its strategy, so this is read from it; anything not shaped as expected is left out.
 */

export interface Entry {
  side: 'long' | 'short'
  /** The market, as Phoenix names it. */
  symbol: string
  leverage: number | null
  /** The rules that open the trade, each as the strategy words it. Any one of them opens it. */
  rules: string[]
  /** Every one of those rules has fired as often as it may, so the trade won't be opened again. */
  spent: boolean
}

type Obj = Record<string, unknown>
const objects = (x: unknown): Obj[] =>
  Array.isArray(x) ? x.filter((o): o is Obj => typeof o === 'object' && o !== null) : []
const text = (x: unknown): string | null => (typeof x === 'string' && x.trim() ? x.trim() : null)
const ids = (x: unknown): string[] => (Array.isArray(x) ? x : [x]).flatMap((v) => text(v) ?? [])

export function entriesOf(snap: Snapshot): Entry[] {
  const strategy = snap.deployment.strategy
  const rules = new Map(objects(strategy.triggers).flatMap((t) => (text(t.id) ? [[text(t.id)!, t] as const] : [])))
  const fired = new Map((snap.triggers ?? []).map((t) => [t.id, t.fires ?? 0]))
  const out: Entry[] = []
  for (const a of objects(strategy.actions)) {
    if (a.type !== 'open' || (a.side !== 'long' && a.side !== 'short')) continue
    const symbol = text((a.instrument as Obj | undefined)?.symbol)
    if (!symbol) continue
    const on = ids(a.on).flatMap((id) => (rules.has(id) ? [{ id, rule: rules.get(id)! }] : []))
    const worded = [...new Set(on.flatMap(({ rule }) => text(rule.label) ?? []))]
    if (!worded.length) continue
    const spent = on.every(({ id, rule }) => typeof rule.maxFires === 'number' && (fired.get(id) ?? 0) >= rule.maxFires)
    const leverage = typeof a.leverage === 'number' && a.leverage > 1 ? a.leverage : null
    // The same trade under the same rules is said once.
    if (out.some((e) => e.side === a.side && e.symbol === symbol && e.rules.join('|') === worded.join('|'))) continue
    out.push({ side: a.side, symbol, leverage, rules: worded, spent })
  }
  return out
}

/** "Long INTC 2×". */
export const tradeWords = (e: Pick<Entry, 'side' | 'symbol' | 'leverage'>) =>
  `${e.side === 'long' ? 'Long' : 'Short'} ${e.symbol}${e.leverage ? ` ${e.leverage}×` : ''}`

/** What the person agrees to before "Start now" opens the trade: the price, what changes, and the exits. */
export function startNowWords(trade: StartTrade, real: boolean): string {
  const at = trade.price != null ? `${trade.symbol} is at ${price(trade.price)}. ` : ''
  const exits = trade.exits.length ? `\n\n${trade.exits.join('\n')}` : '\n\nThis trade has no stop and no take profit.'
  const money = real ? '\n\nThis is real money on Phoenix. You can lose it.' : ''
  return `${at}It opens at the market price now instead of waiting for its entry.${exits}${money}`
}
