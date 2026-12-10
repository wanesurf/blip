import Ionicons from '@expo/vector-icons/Ionicons'
import { router } from 'expo-router'
import { useEffect, useMemo, useState } from 'react'
import { Alert, Pressable, Text, TextInput, View } from 'react-native'

import { useAuth } from '@/lib/auth'
import { coinKey, followedMarkets, MAX_COINS } from '@/lib/follow'
import { errorText, pct, price } from '@/lib/format'
import { notificationsAllowed } from '@/lib/push'
import { useCoinBriefs, useFollowed, useMarkets } from '@/lib/queries'
import type { CoinBrief, Market } from '@/lib/types'
import { CoinLogo } from '@/ui/blip'
import { Button, Empty, H1, Loading, Muted, Problem, Screen } from '@/ui/kit'
import { CoinGeckoCredit, WeekLine } from '@/ui/market-check'
import { BLUE, FONT, GREEN, INK, LINE, MUTED, RED, SURFACE, SURFACE_2 } from '@/ui/theme'

/**
 * Coins: what you follow. Every market Phoenix lists is here, because that is where Blip trades. Anyone
 * can pick; the picks stay on the phone until you sign in, and it's signing in that turns them into
 * notifications. Phoenix gives the price and the day's move; CoinGecko gives the rank and the week's line.
 */
function CoinRow({
  m,
  brief,
  week,
  on,
  full,
  first,
  onChange,
}: {
  m: Market
  /** CoinGecko's view of the coin, when it lists it. */
  brief?: CoinBrief
  /** Whether the list shows the week's line, so a row without one still keeps its place. */
  week: boolean
  on: boolean
  full: boolean
  first: boolean
  onChange: (on: boolean) => void
}) {
  const move = m.change24hPct
  const off = !on && full
  const name = m.name?.replace(/ perpetual$/i, '')
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: on, disabled: off }}
      accessibilityLabel={`Follow ${m.instrument.symbol}`}
      accessibilityHint={
        brief?.change7dPct != null
          ? `${brief.change7dPct >= 0 ? 'Up' : 'Down'} ${Math.abs(brief.change7dPct).toFixed(1)}% over the last 7 days`
          : undefined
      }
      disabled={off}
      onPress={() => onChange(!on)}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: 64,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: LINE,
        opacity: off ? 0.45 : 1,
      }}
    >
      <CoinLogo uri={m.meta?.icon} letter={m.instrument.symbol} />
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
          <Text style={{ color: INK, fontSize: 16, fontFamily: FONT.bold }}>{m.instrument.symbol}</Text>
          {brief?.rank != null ? <Text style={{ color: MUTED, fontSize: 13 }}>#{brief.rank}</Text> : null}
        </View>
        {name ? <Muted lines={1}>{name}</Muted> : null}
      </View>
      {week ? <WeekLine points={brief?.spark7d} change={brief?.change7dPct} /> : null}
      <View style={{ alignItems: 'flex-end', gap: 2, minWidth: week ? 84 : undefined }}>
        <Text style={{ color: INK, fontSize: 15, fontWeight: '600' }}>{price(m.price)}</Text>
        {move != null ? (
          <Text style={{ color: move >= 0 ? GREEN : RED, fontSize: 13, fontWeight: '600' }}>{pct(move)}</Text>
        ) : null}
      </View>
      <View
        style={{
          width: 34,
          height: 34,
          borderRadius: 17,
          backgroundColor: on ? BLUE : SURFACE_2,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons name={on ? 'checkmark' : 'add'} size={20} color={on ? '#FFFFFF' : INK} />
      </View>
    </Pressable>
  )
}

export default function CoinsScreen() {
  const auth = useAuth()
  const markets = useMarkets()
  const follows = useFollowed()
  const briefs = useCoinBriefs()
  const week = Object.keys(briefs.data ?? {}).length > 0
  const [query, setQuery] = useState('')

  // By the name the list keeps (in capitals): Phoenix writes kSHIB, the list holds KSHIB.
  const followed = useMemo(() => new Set(follows.coins.map(coinKey)), [follows.coins])
  const isOn = (m: Market) => followed.has(coinKey(m.instrument.symbol))
  const count = useMemo(() => followedMarkets(follows.coins, markets.data ?? []).length, [follows.coins, markets.data])
  // The limit counts every coin the account follows, also ones followed on the web that Phoenix doesn't list.
  const full = followed.size >= MAX_COINS

  const [allowed, setAllowed] = useState<boolean | null>(null)
  useEffect(() => {
    if (auth.signedIn) void notificationsAllowed().then(setAllowed)
  }, [auth.signedIn, follows.notified])

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    const all = (markets.data ?? []).filter(
      (m) => !q || m.instrument.symbol.toLowerCase().includes(q) || (m.name ?? '').toLowerCase().includes(q),
    )
    // What you follow first, each group in Phoenix's own order.
    const on = (m: Market) => followed.has(coinKey(m.instrument.symbol))
    return [...all.filter(on), ...all.filter((m) => !on(m))]
  }, [markets.data, query, followed])

  const toggle = (coin: string, on: boolean) =>
    void follows.toggle(coin, on).catch((e: unknown) => Alert.alert("Couldn't change that", errorText(e)))

  // The one next step, once there is something to be told about.
  const dock =
    count === 0 ? null : !auth.signedIn ? (
      <>
        <Button
          title="Sign in to get notifications"
          onPress={() => router.push({ pathname: '/sign-in', params: { why: 'alerts' } })}
        />
        <Muted className="text-center">Your picks are saved on this phone until then.</Muted>
      </>
    ) : allowed === false ? (
      <Button title="Turn on notifications" onPress={() => router.push('/notify')} />
    ) : null

  return (
    <Screen
      top
      dock={dock}
      refreshing={markets.isRefetching}
      onRefresh={() => {
        void markets.refetch()
        void follows.refetch()
        void briefs.refetch()
      }}
    >
      <View style={{ gap: 6 }}>
        <H1>Coins</H1>
        <Muted>
          {count === 0
            ? 'Tap the coins you want news on. You can trade every one of them on Phoenix.'
            : `You follow ${count} ${count === 1 ? 'coin' : 'coins'}.${
                auth.signedIn ? ' A big story on one of them reaches your phone.' : ''
              }`}
          {full ? ` ${MAX_COINS} is the most; drop one to add another.` : ''}
        </Muted>
      </View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          minHeight: 52,
          borderRadius: 16,
          backgroundColor: SURFACE,
          paddingHorizontal: 14,
        }}
      >
        <Ionicons name="search" size={19} color={MUTED} />
        <TextInput
          accessibilityLabel="Search coins"
          autoCapitalize="none"
          autoCorrect={false}
          onChangeText={setQuery}
          placeholder="Search coins"
          placeholderTextColor={MUTED}
          style={{ flex: 1, minHeight: 52, fontSize: 16, color: INK }}
          value={query}
        />
      </View>

      {markets.isLoading || follows.isLoading ? (
        <Loading />
      ) : markets.error || follows.error ? (
        <Problem
          error={markets.error ?? follows.error}
          onRetry={() => {
            void markets.refetch()
            void follows.refetch()
          }}
        />
      ) : rows.length === 0 ? (
        <Empty>No coin matches “{query.trim()}”.</Empty>
      ) : (
        <View>
          {rows.map((m, i) => (
            <CoinRow
              key={m.instrumentKey}
              m={m}
              brief={briefs.data?.[m.instrumentKey]}
              week={week}
              first={i === 0}
              on={isOn(m)}
              full={full}
              onChange={(on) => toggle(m.instrument.symbol, on)}
            />
          ))}
        </View>
      )}
      {week ? (
        <View style={{ gap: 6 }}>
          <Muted className="text-center">
            The price and the move over 24 hours are from Phoenix. The rank and the line of the last 7 days are from
            CoinGecko.
          </Muted>
          <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
            <CoinGeckoCredit />
          </View>
        </View>
      ) : (
        <Muted className="text-center">Prices from Phoenix, with the move over the last 24 hours.</Muted>
      )}
    </Screen>
  )
}
