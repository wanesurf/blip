/**
 * The coins someone follows. Signed in, Afterhours keeps the list (it is the same one as on the web).
 * Before that, the phone keeps it, and it moves to the account at sign-in. Pure: the rules only.
 */

export const MAX_COINS = 20

/**
 * A coin's name as the list keeps it: in capitals, the way Afterhours stores it. Phoenix writes some markets
 * with a small k (kSHIB is 1,000 SHIB), so a followed coin is matched to its market by this, never by the
 * name as written.
 */
export const coinKey = (coin: string) => coin.trim().toUpperCase()

/** Whether the list has this coin, however either is written. */
export const followsCoin = (list: readonly string[], coin: string) => {
  const key = coinKey(coin)
  return list.some((c) => coinKey(c) === key)
}

/** The followed coins Phoenix lists, as its markets, in the order they were followed. */
export function followedMarkets<M extends { instrument: { symbol: string } }>(
  coins: readonly string[],
  markets: readonly M[],
): M[] {
  const byKey = new Map(markets.map((m) => [coinKey(m.instrument.symbol), m]))
  const seen = new Set<string>()
  const out: M[] = []
  for (const c of coins) {
    const key = coinKey(c)
    const m = byKey.get(key)
    if (m && !seen.has(key)) out.push(m)
    seen.add(key)
  }
  return out
}

/** The list after turning one coin on or off. Throws when it is full. */
export function nextCoins(list: string[], coin: string, on: boolean, max = MAX_COINS): string[] {
  const c = coinKey(coin)
  const rest = list.filter((x) => coinKey(x) !== c)
  if (!on) return rest
  if (rest.length >= max) throw new Error(`You can follow up to ${max} coins. Turn one off to add another.`)
  return [...rest, c]
}

/** Coins picked on this phone that the account doesn't follow yet, as many as still fit. */
export function coinsToCarryOver(onPhone: string[], onAccount: string[], max = MAX_COINS): string[] {
  const have = new Set(onAccount.map(coinKey))
  const room = Math.max(0, max - onAccount.length)
  return [...new Set(onPhone.map(coinKey))].filter((c) => !have.has(c)).slice(0, room)
}

export function parseCoins(raw: string | null): string[] {
  try {
    const v = raw ? (JSON.parse(raw) as unknown) : []
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, MAX_COINS) : []
  } catch {
    return []
  }
}
