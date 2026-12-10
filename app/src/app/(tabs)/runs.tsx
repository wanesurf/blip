import { router } from 'expo-router'
import { useMemo } from 'react'
import { View } from 'react-native'

import { useAuth } from '@/lib/auth'
import { usd } from '@/lib/format'
import { useRuns } from '@/lib/queries'
import { Gain, gainSoft, isOpen, isReal, RunRow } from '@/ui/blip'
import { Button, Empty, Figure, H1, H2, Loading, Muted, Problem, Screen } from '@/ui/kit'

/** Runs: the strategies you started, what each is worth now, and the ones that finished. */
export default function RunsScreen() {
  const auth = useAuth()
  const runs = useRuns()
  const all = useMemo(
    () => [...(runs.data ?? [])].sort((a, b) => b.deployment.createdAt - a.deployment.createdAt),
    [runs.data],
  )
  const open = all.filter(isOpen)
  const done = all.filter((s) => !isOpen(s)).slice(0, 20)

  // One number per kind of money: real and pretend dollars are never added together.
  const real = open.filter(isReal)
  const shown = real.length ? real : open
  const value = shown.reduce((n, s) => n + s.equityUsd, 0)
  const put = shown.reduce((n, s) => n + s.deployment.allocationUsd, 0)
  const pnl = value - put

  if (!auth.signedIn)
    return (
      <Screen top>
        <H1>Runs</H1>
        <Empty
          action={
            <>
              <Button title="Find a story to run" onPress={() => router.push('/')} />
              <Button
                kind="quiet"
                title="I have an account. Sign in"
                onPress={() => router.push({ pathname: '/sign-in', params: { why: 'account' } })}
              />
            </>
          }
        >
          A run is a strategy trading by its rules. Open a story, see the strategy the AI draws from it, and start it
          with practice money. It shows up here.
        </Empty>
      </Screen>
    )

  return (
    <Screen top refreshing={runs.isRefetching} onRefresh={() => void runs.refetch()}>
      <H1>Runs</H1>
      {runs.isLoading ? (
        <Loading />
      ) : runs.error ? (
        <Problem error={runs.error} onRetry={() => void runs.refetch()} />
      ) : all.length === 0 ? (
        <Empty action={<Button title="Find a story to run" onPress={() => router.push('/')} />}>
          Nothing running yet. Open a story, see the strategy the AI draws from it, and start it with practice money.
        </Empty>
      ) : (
        <>
          {open.length ? (
            <View style={{ backgroundColor: gainSoft(pnl), borderRadius: 26, padding: 20, gap: 4 }}>
              <Muted>{real.length ? 'Real money in runs' : 'Practice money in runs'}</Muted>
              <Figure size={44}>{usd(value)}</Figure>
              <Gain usd={pnl} percent={put > 0 ? (pnl / put) * 100 : 0} size={16} />
            </View>
          ) : null}
          {open.length ? (
            <View>
              <H2>Running</H2>
              {open.map((s, i) => (
                <RunRow key={s.deployment.id} snap={s} first={i === 0} />
              ))}
            </View>
          ) : null}
          {done.length ? (
            <View>
              <H2>Finished</H2>
              {done.map((s, i) => (
                <RunRow key={s.deployment.id} snap={s} first={i === 0} />
              ))}
            </View>
          ) : null}
        </>
      )}
    </Screen>
  )
}
