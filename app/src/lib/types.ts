/** What Blip reads from the Afterhours API: only the fields Blip uses. */

export type Signal = 'bullish' | 'bearish' | 'neutral'

export interface NewsCoin {
  symbol: string
  marketKey?: string
  signal?: Signal
  score?: number
  grade?: string
}

export interface NewsItem {
  id: string
  kind: 'news' | 'x'
  headline: string
  summary?: string
  source: string
  url?: string
  at: number
  coins: NewsCoin[]
  /** Set on a price jolt: a coin moving far more in an hour than it usually does. Not a story. */
  jolt?: PriceJolt
}

/** A price jolt, from CoinGecko's prices. */
export interface PriceJolt {
  /** The move over the last hour, in %, signed. */
  changePct: number
  /** The coin's usual hourly move over the last week, in %. */
  usualPct: number
  /** The move as a multiple of the usual one. */
  times: number
  windowMin: number
}

/** CoinGecko's view of a coin's spot market: as the AI saw it when it read a story, or now, for a run. */
export interface MarketCheck {
  source: 'coingecko'
  coinId: string
  name: string
  rank: number | null
  marketCapUsd: number | null
  volume24hUsd: number | null
  /** A day's trading as a share of the market cap, in %. */
  turnoverPct: number | null
  change1hPct: number | null
  change24hPct: number | null
  change7dPct: number | null
  athChangePct: number | null
  /** The week's low and high, and where the price sits between them (0 low, 100 high). */
  range7d: { low: number; high: number; positionPct: number } | null
  usualHourlyPct: number | null
  /** A week of prices, oldest first. */
  spark7d: number[]
  updatedAt: number
  /** The coin's page on CoinGecko. */
  url: string
  credit: string
}

/** The AI's read of one story for one coin, on Phoenix. */
export interface NewsIdea {
  itemId: string
  createdAt: number
  read: Signal
  side?: 'long' | 'short'
  coin: string | null
  marketKey: string | null
  analysis: string
  /** One strategy in words. Null when the read found no trade. */
  strategy: string | null
  /** With no trade: what would make one. */
  waitFor: string | null
  confidence: number | null
  markets: {
    coin: string
    marketKey: string
    label: string
    price: number | null
    change24hPct: number | null
    moveSinceNewsPct: number | null
  }[]
  /** Missing when CoinGecko doesn't list the coin, or from an Afterhours without the market check. */
  check?: MarketCheck
}

/** One Phoenix market a run trades, with CoinGecko's view of it now. */
/** CoinGecko's short view of a coin, for its row in the coin list: its rank and the last 7 days. */
export interface CoinBrief {
  rank: number | null
  change7dPct: number | null
  /** The week's prices, oldest first, thinned to a couple of dozen points. */
  spark7d: number[]
}

export interface RunMarket {
  marketKey: string
  symbol: string
  check: MarketCheck
}

export interface StoryHead {
  headline: string
  source: string
  at: number
  summary?: string
  url?: string
  jolt?: PriceJolt
}

/** A market Phoenix lists: what you can follow and trade. */
export interface Market {
  instrumentKey: string
  instrument: { kind: 'perp'; venue: 'phoenix'; symbol: string; assetClass: string }
  label: string
  name?: string
  price: number | null
  change24hPct: number | null
  maxLeverage?: number | null
  meta?: { icon?: string }
}

/** Rules the AI built. Blip never edits them; it hands them back to start a run. */
export interface Strategy {
  name: string
  [k: string]: unknown
}

/** One box of the strategy's diagram: something it watches, a rule, or what a rule does. */
export type DiagramNode =
  | { id: string; kind: 'signal'; signalKind: string; title: string; subtitle: string }
  | { id: string; kind: 'trigger'; title?: string; logic: 'AND' | 'OR' | 'IF'; lines: string[] }
  | {
      id: string
      kind: 'action'
      side: 'long' | 'short' | 'notify'
      title: string
      subtitle: string
      /** The trade's stop, take profit and time limit, one short line each. */
      details?: string[]
    }
  | { id: string; kind: 'exit'; title: string; subtitle: string }

/** The built rules as a picture: what feeds which rule, and which rule does what. */
export interface Diagram {
  nodes: DiagramNode[]
  edges: [from: string, to: string][]
}

export interface Built {
  strategy: Strategy
  /** Missing from an Afterhours that doesn't draw diagrams yet. */
  diagram?: Diagram
  rationale: string
  market: { marketKey: string; label: string; price: number | null; maxLeverage: number | null }
}

export type RunStatus = 'running' | 'paused' | 'stopped' | 'killed'

export interface Run {
  id: string
  strategy: Strategy
  mode: 'paper' | 'live'
  allocationUsd: number
  status: RunStatus
  createdAt: number
  /** The run is closing what it holds and will stop once nothing is left. */
  closing?: { since: number }
}

/** A stop or a target as a strategy writes it: a price, a move of the price, or a gain or loss on the money in. */
export interface Level {
  price?: number
  pct?: number
  positionPct?: number
}

export interface Position {
  id: string
  instrumentKey: string
  /** The market, as Afterhours names it. Sent back whole to ask for its price history. */
  instrument: { symbol?: string; [key: string]: unknown }
  side: 'long' | 'short'
  qty: number
  entryPrice: number
  sizeUsd: number
  leverage: number
  markPrice: number
  unrealizedPnlUsd: number
  unrealizedPnlPct: number
  openedAt?: number
  /** When the price above was read. */
  markedAt?: number
  exits?: { stopLoss?: Level; takeProfit?: Level }
}

export interface Snapshot {
  deployment: Run
  equityUsd: number
  realizedPnlUsd: number
  unrealizedPnlUsd: number
  returnPct: number
  positions: Position[]
  lastTickAt: number | null
  /** How each of the strategy's rules stood at the last check. */
  triggers?: { id: string; met?: boolean; fires?: number }[]
}

/** The trade "Start now" would open on a waiting run, as Afterhours describes it. */
export interface StartTrade {
  side: 'long' | 'short'
  symbol: string
  leverage: number | null
  price: number | null
  /** The stop, the take profit and the time limit, a short line each. */
  exits: string[]
}

/** The story or post a line of a run's history is about, and how the AI's check of it came out. */
export interface EventStory {
  kind?: 'news' | 'post_match'
  title: string
  url?: string
  source?: string
  author?: string
  at?: number
  /** The feed's 0 to 100 rating of the story, and which way it reads. */
  score?: number
  signal?: Signal
  /** How sure the check was (0 to 1), and how sure the rule needs it to be. */
  prob: number | null
  need: number
  verdict: 'yes' | 'no' | 'unsure'
}

export interface RunEvent {
  id?: string
  ts: number
  type: string
  message: string
  data?: { story?: EventStory; source?: { url?: string }; by?: string }
}

export interface Practice {
  enabled: boolean
  budgetUsd: number
  usedUsd: number
  leftUsd: number
  running: number
  maxRuns: number
}

/** The Solana trading wallet: yours (made by Privy), with Afterhours allowed to trade from it. */
export interface SolanaStatus {
  enabled: boolean
  signerId: string | null
  policyId: string | null
  wallet: { address: string; delegated: boolean } | null
  balances: { sol: number | null; usdc: number | null; usd: number | null } | null
  ready: boolean
  blockers: string[]
}

/** The Phoenix account real-money runs trade on. Money moves in from the Solana wallet when a run starts. */
export interface PhoenixStatus {
  enabled: boolean
  wallet: string | null
  registered: boolean
  equityUsd: number | null
  ready: boolean
  blockers: string[]
  walletUsdc: number | null
  walletSol: number | null
  /** Account value your other real-money runs don't already count on. */
  freeUsd: number | null
  /** USDC the wallet's SOL could be swapped into, after keeping some back for fees. */
  swappableUsd: number | null
}

export interface CoinAlerts {
  coins: string[]
  available: boolean
  phone: boolean
}
