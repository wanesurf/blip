import { useMutation, useQuery } from '@tanstack/react-query'
import { useCallback, useEffect, useRef } from 'react'

import { api } from './api'
import { useAuth } from './auth'
import { coinKey, coinsToCarryOver, nextCoins, parseCoins } from './follow'
import { queryClient } from './query-client'
import { keep, readKept } from './storage'
import type { CoinAlerts, Position } from './types'

/** What the screens read from Afterhours, kept fresh while they are open. */

export { queryClient }

export const useMarkets = () =>
  useQuery({ queryKey: ['markets'], queryFn: api.markets, staleTime: 60_000, refetchInterval: 60_000 })
/** A week's line changes slowly. An Afterhours without the route just leaves the list as it was. */
export const useCoinBriefs = () =>
  useQuery({ queryKey: ['coin-briefs'], queryFn: api.coinBriefs, staleTime: 5 * 60_000, retry: false })

/* ---- The coins you follow: on the account when signed in, on this phone before that. ---- */

const LOCAL = ['local-coins'] as const
const LOCAL_KEY = 'blip.coins'
const readLocal = async () => parseCoins(await readKept(LOCAL_KEY))
async function writeLocal(coins: string[]) {
  queryClient.setQueryData(LOCAL, coins)
  await keep(LOCAL_KEY, JSON.stringify(coins))
}

const useCoinAlerts = (on: boolean) => useQuery({ queryKey: ['coin-alerts'], queryFn: api.coinAlerts, enabled: on })

/** Follow or unfollow a coin on the account. The switch moves at once and goes back if Afterhours refuses. */
function useSetCoinAlert() {
  return useMutation({
    mutationFn: ({ coin, on }: { coin: string; on: boolean }) => api.setCoinAlert(coin, on),
    onMutate: async ({ coin, on }) => {
      await queryClient.cancelQueries({ queryKey: ['coin-alerts'] })
      const before = queryClient.getQueryData<CoinAlerts>(['coin-alerts'])
      // Kept the way Afterhours keeps it (in capitals), so the switch doesn't flicker when the answer lands.
      const key = coinKey(coin)
      const rest = before?.coins.filter((c) => coinKey(c) !== key) ?? []
      if (before) queryClient.setQueryData(['coin-alerts'], { ...before, coins: on ? [...rest, key] : rest })
      return { before }
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.before) queryClient.setQueryData(['coin-alerts'], ctx.before)
    },
    onSuccess: (r) => {
      const now = queryClient.getQueryData<CoinAlerts>(['coin-alerts'])
      if (now) queryClient.setQueryData(['coin-alerts'], { ...now, coins: r.coins })
      void queryClient.invalidateQueries({ queryKey: ['news'] })
    },
  })
}

/**
 * The coins you follow, and the switch for each. Works signed out too: the picks stay on this phone
 * (no notifications yet, those need an account) and move to the account when you sign in.
 */
export function useFollowed() {
  const { signedIn } = useAuth()
  const account = useCoinAlerts(signedIn)
  const phone = useQuery({ queryKey: LOCAL, queryFn: readLocal, staleTime: Infinity })
  const setOnAccount = useSetCoinAlert()

  const local = phone.data
  const toggle = useCallback(
    async (coin: string, on: boolean) => {
      if (signedIn) return void (await setOnAccount.mutateAsync({ coin, on }))
      await writeLocal(nextCoins(local ?? [], coin, on))
    },
    [signedIn, setOnAccount, local],
  )

  return {
    coins: (signedIn ? account.data?.coins : local) ?? [],
    /** A phone is registered for this account's notifications. */
    notified: signedIn ? (account.data?.phone ?? false) : false,
    isLoading: signedIn ? account.isLoading : phone.isLoading,
    error: signedIn ? account.error : null,
    refetch: () => (signedIn ? account.refetch() : phone.refetch()),
    toggle,
  }
}

/** At sign-in, the coins picked on this phone join the account's list. Mount once. */
export function useCarryOverCoins() {
  const { signedIn } = useAuth()
  const account = useCoinAlerts(signedIn)
  const moving = useRef(false)
  const onAccount = account.data?.coins
  useEffect(() => {
    if (!signedIn || !onAccount || moving.current) return
    moving.current = true
    void (async () => {
      try {
        const picked = await readLocal()
        if (!picked.length) return
        for (const coin of coinsToCarryOver(picked, onAccount)) await api.setCoinAlert(coin, true)
        await writeLocal([])
        await queryClient.invalidateQueries({ queryKey: ['coin-alerts'] })
        void queryClient.invalidateQueries({ queryKey: ['news'] })
      } catch {
        // Kept on the phone; tried again at the next start.
      } finally {
        moving.current = false
      }
    })()
  }, [signedIn, onAccount])
}

/* ---- News ---- */

/** Stories on the coins you follow. */
export const useNews = (coins: string[], on = true) =>
  useQuery({
    queryKey: ['news', [...coins].sort().join(',')],
    queryFn: () => api.news(coins),
    enabled: on && coins.length > 0,
    refetchInterval: 60_000,
  })

/** The latest stories on anything Phoenix lists, whoever follows what. */
export const useBigNews = (on = true) =>
  useQuery({ queryKey: ['news', '*big'], queryFn: api.bigNews, enabled: on, refetchInterval: 60_000 })

/** The AI's read of a story. Asked once per screen; Afterhours keeps it for half an hour. */
export const useStoryRead = (itemId: string, coin?: string) =>
  useQuery({
    queryKey: ['story', itemId, coin ?? ''],
    queryFn: () => api.readStory(itemId, coin),
    staleTime: 20 * 60_000,
    retry: false,
  })

/* ---- The account's money and runs: asked only when someone is signed in. ---- */

export const usePractice = () => {
  const { signedIn } = useAuth()
  return useQuery({ queryKey: ['practice'], queryFn: api.practice, refetchInterval: 30_000, enabled: signedIn })
}
export const useSolana = () => {
  const { signedIn } = useAuth()
  return useQuery({ queryKey: ['solana'], queryFn: api.solana, refetchInterval: 15_000, enabled: signedIn })
}
export const usePhoenix = () => {
  const { signedIn } = useAuth()
  return useQuery({ queryKey: ['phoenix'], queryFn: api.phoenix, refetchInterval: 15_000, enabled: signedIn })
}
export const useRuns = () => {
  const { signedIn } = useAuth()
  return useQuery({ queryKey: ['runs'], queryFn: api.runs, refetchInterval: 20_000, enabled: signedIn })
}
export const useRun = (id: string) =>
  useQuery({ queryKey: ['run', id], queryFn: () => api.run(id), refetchInterval: 10_000 })
/** CoinGecko refreshes these about once a minute. An Afterhours without the route just shows no card. */
export const useRunMarkets = (id: string) =>
  useQuery({ queryKey: ['run-markets', id], queryFn: () => api.runMarkets(id), refetchInterval: 60_000, retry: false })
export const useRunEvents = (id: string) =>
  useQuery({ queryKey: ['run-events', id], queryFn: () => api.runEvents(id), refetchInterval: 15_000 })
/**
 * The price history behind an open trade's chart: a day in 15-minute steps for a trade opened today, a
 * week in hours for an older one. A market Afterhours has no history for just shows no chart.
 */
export const useTradeCloses = (p: Pick<Position, 'instrumentKey' | 'instrument' | 'openedAt' | 'markedAt'>) => {
  const day = p.openedAt == null || p.markedAt == null || p.markedAt - p.openedAt < 20 * 3_600_000
  return useQuery({
    queryKey: ['trade-closes', p.instrumentKey, day],
    queryFn: () => api.closes(p.instrument, day ? '15m' : '1h', day ? 96 : 168),
    refetchInterval: 60_000,
    retry: false,
    select: (closes) => ({ closes, span: day ? ('day' as const) : ('week' as const) }),
  })
}

export const refreshMoney = () =>
  Promise.all(['practice', 'solana', 'phoenix', 'runs'].map((k) => queryClient.invalidateQueries({ queryKey: [k] })))
