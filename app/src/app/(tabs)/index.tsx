import Ionicons from '@expo/vector-icons/Ionicons'
import { router } from 'expo-router'
import { useEffect, useMemo, useState } from 'react'
import { View } from 'react-native'

import { askedForNotifications } from '@/lib/asked'
import { useAuth } from '@/lib/auth'
import { followedMarkets } from '@/lib/follow'
import { notificationsAllowed } from '@/lib/push'
import { useBigNews, useFollowed, useMarkets, useNews } from '@/lib/queries'
import { leadCoin, QUIET_BELOW, splitByNoise } from '@/lib/stories'
import { LeadStory, StoryRow, type Story } from '@/ui/blip'
import { Button, Empty, H1, IconButton, Loading, Notice, Problem, Row, Screen, Segmented, T } from '@/ui/kit'
import { INK } from '@/ui/theme'

/**
 * News: the first screen, for everyone. Two views: the latest stories on anything Phoenix lists, whatever
 * they are rated, and the stories on the coins you follow. The newest one sits on top with the button that
 * has the AI read it.
 */

type View_ = 'big' | 'mine'

export default function NewsScreen() {
  const auth = useAuth()
  const followed = useFollowed()
  const markets = useMarkets()
  const all = useMemo(() => markets.data ?? [], [markets.data])
  // Only what Blip can trade: a coin followed on the web that Phoenix doesn't list stays out.
  const mine = useMemo(() => followedMarkets(followed.coins, all), [followed.coins, all])
  // Under the names Phoenix writes them by (kSHIB, which the list keeps as KSHIB).
  const coins = useMemo(
    () => (markets.data ? mine.map((m) => m.instrument.symbol) : followed.coins),
    [markets.data, mine, followed.coins],
  )

  // Someone who follows coins lands on their coins; everyone else on the big stories.
  const [picked, setPicked] = useState<View_ | null>(null)
  const view: View_ = picked ?? (coins.length ? 'mine' : 'big')
  const [quiet, setQuiet] = useState(false)

  const big = useBigNews(view === 'big')
  const own = useNews(coins, view === 'mine')
  const news = view === 'big' ? big : own

  // Once, for someone signed in whose notifications are off: the ask, full screen.
  const [allowed, setAllowed] = useState<boolean | null>(null)
  useEffect(() => {
    if (!auth.signedIn) return
    void (async () => {
      const on = await notificationsAllowed()
      setAllowed(on)
      if (!on && !(await askedForNotifications())) router.push('/notify')
    })()
  }, [auth.signedIn, followed.notified])

  const stories = useMemo(() => {
    const among = view === 'big' ? all : mine
    return (news.data ?? []).flatMap((item): Story[] => {
      const lead = leadCoin(item, among)
      return lead ? [{ item, ...lead }] : []
    })
  }, [news.data, view, all, mine])
  const { loud, hushed } = useMemo(() => splitByNoise(stories), [stories])
  const shown = view === 'mine' && !quiet ? loud : stories
  const [top, ...rest] = shown

  const bell = auth.signedIn && allowed ? 'notifications' : 'notifications-outline'

  return (
    <Screen
      top
      refreshing={news.isRefetching}
      onRefresh={() => {
        void followed.refetch()
        void news.refetch()
      }}
    >
      <Row>
        <View style={{ flex: 1 }}>
          <H1>News</H1>
        </View>
        <IconButton label="Notifications" onPress={() => router.push('/notify')}>
          <Ionicons name={bell} size={21} color={INK} />
        </IconButton>
      </Row>

      <Segmented<View_>
        options={[
          { label: 'Big stories', value: 'big' },
          { label: 'Your coins', value: 'mine' },
        ]}
        value={view}
        onChange={(v) => {
          setPicked(v)
          setQuiet(false)
        }}
      />

      {auth.signedIn && allowed === false ? (
        <Notice tone="warn">
          <T>Notifications are off, so big stories won&apos;t reach you.</T>
          <Button small kind="secondary" title="Turn on notifications" onPress={() => router.push('/notify')} />
        </Notice>
      ) : null}

      {view === 'mine' && followed.isLoading ? (
        <Loading />
      ) : view === 'mine' && followed.error ? (
        <Problem error={followed.error} onRetry={() => void followed.refetch()} />
      ) : view === 'mine' && coins.length === 0 ? (
        <Empty action={<Button title="Pick coins" onPress={() => router.push('/coins')} />}>
          Pick the coins you care about and their stories show up here, big or small.
        </Empty>
      ) : news.isLoading || markets.isLoading ? (
        <Loading label="Getting the news…" />
      ) : news.error ? (
        <Problem error={news.error} onRetry={() => void news.refetch()} />
      ) : !top ? (
        <Empty
          action={
            view === 'mine' && hushed.length ? (
              <Button
                kind="secondary"
                title={`Show ${hushed.length} quieter ${hushed.length === 1 ? 'story' : 'stories'}`}
                onPress={() => setQuiet(true)}
              />
            ) : view === 'mine' ? (
              <Button kind="secondary" title="See the big stories" onPress={() => setPicked('big')} />
            ) : undefined
          }
        >
          {view === 'big'
            ? 'No stories right now. One shows up here the moment it breaks.'
            : `Nothing rated ${QUIET_BELOW} or higher on ${coins.slice(0, 3).join(', ')}${coins.length > 3 ? ' and the rest' : ''} right now.`}
        </Empty>
      ) : (
        <>
          <LeadStory story={top} />
          <View>
            {rest.map((s, i) => (
              <StoryRow key={s.item.id} story={s} first={i === 0} />
            ))}
          </View>
          {view === 'mine' && !quiet && hushed.length ? (
            <Button
              kind="secondary"
              title={`Show ${hushed.length} quieter ${hushed.length === 1 ? 'story' : 'stories'}`}
              onPress={() => setQuiet(true)}
            />
          ) : null}
        </>
      )}
    </Screen>
  )
}
