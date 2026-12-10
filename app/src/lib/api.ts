import { API_URL } from './config'
import type {
  Built,
  CoinAlerts,
  CoinBrief,
  Market,
  NewsIdea,
  NewsItem,
  PhoenixStatus,
  Position,
  Practice,
  Run,
  RunEvent,
  RunMarket,
  Snapshot,
  StartTrade,
  SolanaStatus,
  StoryHead,
  Strategy,
} from './types'

/** The Afterhours API. Signed in, every request carries Privy's access token; signed out, none does. */

export class ApiError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

let tokenSource: () => Promise<string | null> = async () => null
/** Set once sign-in is ready; asked on every request, so the token is always fresh. */
export function setTokenSource(fn: () => Promise<string | null>) {
  tokenSource = fn
}

async function req<T>(path: string, init: { method?: string; json?: unknown; timeoutMs?: number } = {}): Promise<T> {
  const token = await tokenSource().catch(() => null)
  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: init.method ?? 'GET',
      headers: {
        accept: 'application/json',
        ...(init.json !== undefined ? { 'content-type': 'application/json' } : {}),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      ...(init.json !== undefined ? { body: JSON.stringify(init.json) } : {}),
      signal: AbortSignal.timeout(init.timeoutMs ?? 20_000),
    })
  } catch {
    throw new ApiError(0, "Couldn't reach Afterhours. Check your connection and try again.")
  }
  const body = (await res.json().catch(() => null)) as (T & { error?: string }) | null
  if (!res.ok) {
    const said = body && typeof body.error === 'string' ? body.error : ''
    // Two kinds of "too many": the day's free AI drafts are used up (Afterhours says so in words worth
    // showing), or too many requests from this network, which isn't always this phone's doing.
    if (res.status === 429 && (!said || /slow down/i.test(said)))
      throw new ApiError(429, 'Afterhours is getting too many requests. Wait a minute and try again.')
    const fallback = res.status === 401 ? 'Sign in to continue.' : `Afterhours answered ${res.status}.`
    throw new ApiError(res.status, said || fallback)
  }
  return body as T
}

const id = encodeURIComponent
/** Blip reads and trades on Phoenix only. */
const scope = (coin?: string) => ({ venue: 'phoenix' as const, ...(coin ? { coin } : {}) })

export const api = {
  /** Every market Phoenix lists. */
  markets: () => req<{ rows: Market[] }>('/markets/phoenix?limit=200').then((r) => r.rows),
  /** CoinGecko's rank and week for those markets, by market key. A market CoinGecko doesn't list is left out. */
  coinBriefs: () => req<{ coins?: Record<string, CoinBrief> }>('/markets/phoenix/coingecko').then((r) => r.coins ?? {}),

  coinAlerts: () => req<CoinAlerts>('/me/coin-alerts'),
  setCoinAlert: (coin: string, on: boolean) =>
    req<{ coins: string[] }>('/me/coin-alerts', { method: 'PUT', json: { coin, on } }),

  /** This phone's notifications: on for the signed-in account, off when signing out. */
  addPhone: (token: string) => req<{ ok: true }>('/me/phone', { method: 'PUT', json: { token } }),
  removePhone: (token: string) => req<{ ok: true }>('/me/phone', { method: 'DELETE', json: { token } }),

  /**
   * Stories on these coins, each coin marked with its Phoenix market (the news names some differently),
   * and the coins' price jolts among them (jolts=1): moves CoinGecko's prices show to be far out of the ordinary.
   */
  news: (coins: string[]) =>
    req<{ items: NewsItem[] }>(`/news?withCoin=1&limit=120&venue=phoenix&jolts=1&coins=${id(coins.join(','))}`).then(
      (r) => r.items,
    ),

  /** The latest stories and price jolts on anything Phoenix lists, whatever they are rated. */
  bigNews: () => req<{ items: NewsItem[] }>(`/news?withCoin=1&limit=80&venue=phoenix&jolts=1`).then((r) => r.items),

  /** The AI reads the story for this coin. A few seconds the first time; kept for half an hour after. */
  readStory: (itemId: string, coin?: string) =>
    req<{ idea: NewsIdea; item?: StoryHead }>(`/news/${id(itemId)}/idea`, {
      method: 'POST',
      json: scope(coin),
      timeoutMs: 70_000,
    }),
  /** That read's strategy as rules, on the coin's Phoenix market. 410 when the story has been read again since. */
  buildStory: (itemId: string, coin: string | undefined, readAt: number) =>
    req<Built>(`/news/${id(itemId)}/idea/build`, {
      method: 'POST',
      json: { ...scope(coin), readAt },
      timeoutMs: 120_000,
    }),

  practice: () => req<Practice>('/practice'),
  solana: () => req<SolanaStatus>('/live/solana'),
  linkSolana: (address: string) => req<SolanaStatus>('/live/solana/link', { method: 'POST', json: { address } }),
  phoenix: () => req<PhoenixStatus>('/live/phoenix'),

  /** Start a run. Real money moves the budget from your wallet into Phoenix as it starts. */
  start: (strategy: Strategy, amountUsd: number, real: boolean) =>
    req<Run>('/deployments', {
      method: 'POST',
      json: {
        strategy,
        allocationUsd: amountUsd,
        ...(real
          ? { mode: 'live', confirm: 'GO LIVE', fundPhoenix: true, swapSolForPhoenix: true }
          : { mode: 'paper' }),
      },
      timeoutMs: 90_000,
    }),
  runs: () => req<{ deployments: Snapshot[] }>('/deployments?traders=0&curve=0').then((r) => r.deployments),
  run: (runId: string) => req<Snapshot>(`/deployments/${id(runId)}`),
  /** CoinGecko's market check of what a run trades. Empty when CoinGecko doesn't list the coin. */
  runMarkets: (runId: string) =>
    req<{ markets: RunMarket[] }>(`/deployments/${id(runId)}/market-check`).then((r) => r.markets ?? []),
  runEvents: (runId: string) => req<{ events: RunEvent[] }>(`/deployments/${id(runId)}/events`).then((r) => r.events),
  /** A market's price history: the close of each of the last `bars` bars, oldest first. */
  closes: (instrument: Position['instrument'], interval: '15m' | '1h', bars: number) =>
    req<{ candles?: [number, number, number, number, number, number | null][] }>('/chart', {
      method: 'POST',
      json: { instrument, interval, bars },
    }).then((r) => (r.candles ?? []).map((k) => k[4])),
  /** What "Start now" would open on a waiting run. Nothing changes. Refused with the reason when it can't. */
  startNowPreview: (runId: string) =>
    req<{ trade: StartTrade }>(`/deployments/${id(runId)}/start-now`, { method: 'POST', json: { preview: true } }).then(
      (r) => r.trade,
    ),
  /** Opens a waiting run's trade at the market price now. `opened` is false when the order didn't go through. */
  startNow: (runId: string) =>
    req<{ opened: boolean; why?: string; snapshot: Snapshot }>(`/deployments/${id(runId)}/start-now`, {
      method: 'POST',
      json: {},
      timeoutMs: 60_000,
    }),
  /** Sells everything the run holds at market, then stops it. */
  stopRun: (runId: string) => req<Snapshot>(`/deployments/${id(runId)}/kill`, { method: 'POST', timeoutMs: 60_000 }),
}
