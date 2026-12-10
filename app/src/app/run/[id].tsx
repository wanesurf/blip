import * as WebBrowser from 'expo-web-browser'
import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Alert, Text, View } from 'react-native'

import { api } from '@/lib/api'
import { SITE_URL } from '@/lib/config'
import { errorText, price, qty, usd, when } from '@/lib/format'
import { queryClient, refreshMoney, useMarkets, useRun, useRunEvents, useRunMarkets } from '@/lib/queries'
import type { Snapshot, StartTrade } from '@/lib/types'
import { entriesOf, startNowWords, tradeWords } from '@/lib/waiting'
import { Gain, gainSoft, isOpen, isReal, runState } from '@/ui/blip'
import { Button, Card, Figure, H2, Loading, Muted, Problem, Row, Screen, T, Tag } from '@/ui/kit'
import { MarketCheckCard } from '@/ui/market-check'
import { FONT, GREEN, INK, LINE, MUTED, RED, SURFACE } from '@/ui/theme'

/** What a person wants to read in a run's history: its trades and what stopped it, not every check. */
const WORTH_SHOWING = new Set(['fill', 'notify', 'status', 'rejected', 'error', 'warning'])

/**
 * A run that holds nothing: the rule that opens its trade, in the strategy's own words, the trade it then
 * makes, and where the price is now.
 */
function WaitingFor({ snap }: { snap: Snapshot }) {
  const markets = useMarkets()
  const entries = entriesOf(snap)
  const live = entries.filter((e) => !e.spent)
  const id = snap.deployment.id
  const real = isReal(snap)
  const [busy, setBusy] = useState(false)

  /** Opens the trade now. `trade` is what Afterhours said it would open, and the person agreed to. */
  async function open(trade: StartTrade) {
    setBusy(true)
    try {
      const r = await api.startNow(id)
      queryClient.setQueryData(['run', id], r.snapshot)
      void queryClient.invalidateQueries({ queryKey: ['run-events', id] })
      void refreshMoney()
      if (!r.opened)
        Alert.alert(
          `${tradeWords(trade)} didn't open`,
          r.why ?? 'The order did not go through. The run keeps waiting for its entry.',
        )
    } catch (e) {
      Alert.alert("Couldn't start it", errorText(e))
    } finally {
      setBusy(false)
    }
  }

  /** Asks Afterhours what would open and at what price, and has the person confirm it. */
  async function startNow() {
    setBusy(true)
    try {
      const trade = await api.startNowPreview(id)
      Alert.alert(`Open ${tradeWords(trade)} now?`, startNowWords(trade, real), [
        { text: 'Keep waiting', style: 'cancel' },
        { text: 'Start now', onPress: () => void open(trade) },
      ])
    } catch (e) {
      Alert.alert("Can't start it now", errorText(e))
    } finally {
      setBusy(false)
    }
  }
  if (entries.length === 0) return <Muted>Nothing yet. It is waiting for its entry.</Muted>
  if (live.length === 0)
    return (
      <Muted>
        Nothing. Its entry rule has already fired and fires no more, so it has no trade left to open. You can stop it.
      </Muted>
    )
  return (
    <>
      <Muted>Nothing yet. It opens a trade when this happens:</Muted>
      {live.map((e) => {
        const now = markets.data?.find((m) => m.instrument.symbol.toUpperCase() === e.symbol.toUpperCase())?.price
        return (
          <View
            key={`${e.side} ${e.symbol} ${e.rules.join('|')}`}
            style={{ backgroundColor: SURFACE, borderRadius: 22, padding: 16, gap: 12 }}
          >
            <View style={{ gap: 6 }}>
              {e.rules.map((rule, i) => (
                <View key={rule} style={{ gap: 6 }}>
                  {i > 0 ? <Muted>or</Muted> : null}
                  <Text style={{ color: INK, fontSize: 17, lineHeight: 24, fontFamily: FONT.bold }}>{rule}</Text>
                </View>
              ))}
            </View>
            <View style={{ height: 1, backgroundColor: LINE }} />
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12 }}>
              <Text style={{ flex: 1, color: MUTED, fontSize: 14.5, lineHeight: 20 }}>Then it opens</Text>
              <Text style={{ color: INK, fontSize: 15, lineHeight: 20, fontWeight: '600' }}>{tradeWords(e)}</Text>
            </View>
            {now != null ? (
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12 }}>
                <Text style={{ flex: 1, color: MUTED, fontSize: 14.5, lineHeight: 20 }}>{e.symbol} now</Text>
                <Text style={{ color: INK, fontSize: 15, lineHeight: 20, fontWeight: '600' }}>{price(now)}</Text>
              </View>
            ) : null}
            {entries.length === 1 ? (
              <>
                <Button
                  small
                  kind="secondary"
                  title={busy ? 'Starting…' : 'Start now'}
                  busy={busy}
                  onPress={() => void startNow()}
                />
                <Muted className="text-center">
                  Opens the trade at the market price instead of waiting, with the same stop and take profit.
                </Muted>
              </>
            ) : null}
          </View>
        )
      })}
    </>
  )
}

/** One run: what it's worth, what it holds, the market it trades, what it did, and the button that ends it. */
export default function RunScreen() {
  const id = String(useLocalSearchParams<{ id: string }>().id)
  const run = useRun(id)
  const events = useRunEvents(id)
  const markets = useRunMarkets(id)
  const [stopping, setStopping] = useState(false)
  const snap = run.data

  if (run.isLoading)
    return (
      <Screen>
        <Loading />
      </Screen>
    )
  if (run.error || !snap)
    return (
      <Screen>
        <Problem error={run.error ?? new Error("That run isn't there any more.")} onRetry={() => void run.refetch()} />
      </Screen>
    )

  const d = snap.deployment
  const pnl = snap.equityUsd - d.allocationUsd
  const state = runState(snap)
  const real = isReal(snap)
  const open = isOpen(snap)

  async function stop() {
    setStopping(true)
    try {
      queryClient.setQueryData(['run', id], await api.stopRun(id))
      void refreshMoney()
    } catch (e) {
      Alert.alert("Couldn't stop it", errorText(e))
    } finally {
      setStopping(false)
      void run.refetch()
    }
  }

  const confirmStop = () =>
    Alert.alert(
      'Stop this run?',
      snap.positions.length
        ? `It sells what it holds at the market price now, then stops.${real ? ' The money stays in your Phoenix account, ready for the next run.' : ''}`
        : 'It holds nothing right now, so it just stops.',
      [
        { text: 'Keep it running', style: 'cancel' },
        { text: 'Stop', style: 'destructive', onPress: () => void stop() },
      ],
    )

  const history = [...(events.data ?? [])]
    .filter((e) => WORTH_SHOWING.has(e.type))
    .sort((a, b) => b.ts - a.ts)
    .slice(0, 12)

  const dock = open ? (
    <>
      <Button
        kind="danger"
        title={d.closing ? 'Selling…' : 'Stop this run'}
        busy={stopping}
        disabled={Boolean(d.closing)}
        onPress={confirmStop}
      />
      <Muted className="text-center">
        {snap.positions.length ? 'Sells what it holds at the market price, then stops.' : 'It holds nothing right now.'}
      </Muted>
    </>
  ) : undefined

  return (
    <Screen dock={dock} refreshing={run.isRefetching} onRefresh={() => void run.refetch()}>
      <View style={{ gap: 10 }}>
        <Text style={{ color: INK, fontSize: 22, lineHeight: 28, fontFamily: FONT.bold }}>{d.strategy.name}</Text>
        <Row>
          <Tag tone={real ? 'warn' : 'blip'}>{real ? 'Real money' : 'Practice'}</Tag>
          <Tag tone={state.tone}>{state.word}</Tag>
          <Muted>Started {when(d.createdAt)}</Muted>
        </Row>
      </View>

      <View style={{ backgroundColor: gainSoft(pnl), borderRadius: 26, padding: 20, gap: 4 }}>
        <Muted>Worth now, from {usd(d.allocationUsd, 0)}</Muted>
        <Figure size={46}>{usd(snap.equityUsd)}</Figure>
        <Gain usd={pnl} percent={snap.returnPct} size={17} />
      </View>

      <View style={{ gap: 10 }}>
        <H2>Holding now</H2>
        {snap.positions.length === 0 ? (
          d.status === 'running' && !d.closing ? (
            <WaitingFor snap={snap} />
          ) : (
            <Muted>
              {d.closing
                ? 'Nothing. It is stopping.'
                : d.status === 'paused'
                  ? 'Nothing. The run is paused.'
                  : 'Nothing. The run has ended.'}
            </Muted>
          )
        ) : (
          snap.positions.map((p) => (
            <Card key={p.id}>
              <Row>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ color: INK, fontSize: 17, fontFamily: FONT.bold }}>
                    {p.side === 'long' ? 'Long' : 'Short'} {p.instrument.symbol ?? p.instrumentKey}
                    {p.leverage > 1 ? ` ${p.leverage}×` : ''}
                  </Text>
                  <Muted>
                    {qty(p.qty)} at {price(p.entryPrice)}, now {price(p.markPrice)}
                  </Muted>
                </View>
                <Text style={{ color: p.unrealizedPnlUsd >= 0 ? GREEN : RED, fontSize: 16, fontFamily: FONT.semi }}>
                  {p.unrealizedPnlUsd >= 0 ? '+' : '−'}${Math.abs(p.unrealizedPnlUsd).toFixed(2)}
                </Text>
              </Row>
            </Card>
          ))
        )}
      </View>

      {(markets.data ?? []).map((m, _i, all) => (
        <MarketCheckCard
          key={m.marketKey}
          check={m.check}
          title={all.length > 1 ? `${m.symbol} now` : 'The market now'}
          note={`The spot market for ${m.symbol}, which this run trades.`}
        />
      ))}

      {history.length ? (
        <View style={{ gap: 4 }}>
          <H2>What it did</H2>
          {history.map((e, i) => (
            <View
              key={e.id ?? `${e.ts}-${i}`}
              style={{ paddingVertical: 12, gap: 2, borderTopWidth: i > 0 ? 1 : 0, borderTopColor: LINE }}
            >
              <T>{e.message}</T>
              <Muted>{when(e.ts)}</Muted>
            </View>
          ))}
        </View>
      ) : null}

      <Button
        kind="quiet"
        title="See the rules on afterhouragent.xyz"
        onPress={() => WebBrowser.openBrowserAsync(`${SITE_URL}/run?id=${encodeURIComponent(id)}`)}
      />
    </Screen>
  )
}
