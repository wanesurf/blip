import Ionicons from '@expo/vector-icons/Ionicons'
import { useState } from 'react'
import { Text, View } from 'react-native'

import { pct, price, qty, signedUsd } from '@/lib/format'
import { useTradeCloses } from '@/lib/queries'
import { tradeName } from '@/lib/share'
import { awayPct, between, progressWords, tradeChart, tradeLevels, type TradeLevels } from '@/lib/trade'
import type { Position } from '@/lib/types'

import { Button, Card, Muted } from './kit'
import { ShareTrade } from './share-trade'
import { BLUE, FONT, GREEN, GREEN_SOFT, INK, MUTED, RED, RED_SOFT, SURFACE } from './theme'
import { CHART_GUTTER, CHART_LABEL_HEIGHT, LOOK_CARD, TradeChartView } from './trade-chart'

const CHART_HEIGHT = 176

/** The price over the last day (or week), with the trade's stop, entry and target drawn across it. */
function Chart({ p, levels }: { p: Position; levels: TradeLevels }) {
  const [width, setWidth] = useState(0)
  const history = useTradeCloses(p)
  const chart =
    width && history.data
      ? tradeChart(history.data.closes, levels, p.markPrice, width, CHART_HEIGHT, {
          gutter: CHART_GUTTER,
          labelHeight: CHART_LABEL_HEIGHT,
        })
      : null
  // No history for this market: the card stands without its chart.
  if (history.isError || (history.data && history.data.closes.length < 2)) return null
  const said = [
    `Now ${price(p.markPrice)}`,
    `entry ${price(levels.entry)}`,
    levels.stop != null ? `stop ${price(levels.stop)}` : null,
    levels.target != null ? `target ${price(levels.target)}` : null,
  ]
    .filter(Boolean)
    .join(', ')
  return (
    <View style={{ gap: 6 }}>
      <View
        accessible
        accessibilityLabel={`The price with this trade's levels. ${said}.`}
        style={{ height: CHART_HEIGHT }}
        onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}
      >
        {chart ? <TradeChartView chart={chart} width={width} height={CHART_HEIGHT} /> : null}
      </View>
      <Muted>{history.data?.span === 'week' ? 'The last 7 days' : 'The last 24 hours'}</Muted>
    </View>
  )
}

/** One end of the trade: "Stop $466.00", and how far the price is from it. */
function End({ name, level, now, right }: { name: 'Stop' | 'Target'; level: number; now: number; right?: boolean }) {
  return (
    <View style={{ flex: 1, gap: 1, alignItems: right ? 'flex-end' : 'flex-start' }}>
      <Text style={{ color: LOOK_CARD.labels[name].ink, fontSize: 14.5, fontFamily: FONT.bold }}>
        {name} {price(level)}
      </Text>
      <Muted>{awayPct(level, now).toFixed(1)}% away</Muted>
    </View>
  )
}

/** Where the price is between the stop and the target: the entry as a tick, the price as a dot. */
function Track({ at }: { at: { now: number; entry: number } }) {
  const [width, setWidth] = useState(0)
  const dot = 14
  return (
    <View
      style={{ height: dot, justifyContent: 'center' }}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={{ height: 6, borderRadius: 3, flexDirection: 'row', overflow: 'hidden' }}>
        <View style={{ flex: at.entry, backgroundColor: RED_SOFT }} />
        <View style={{ flex: 1 - at.entry, backgroundColor: GREEN_SOFT }} />
      </View>
      {width ? (
        <>
          <View
            style={{
              position: 'absolute',
              left: at.entry * width - 1,
              width: 2,
              height: dot,
              backgroundColor: MUTED,
              borderRadius: 1,
            }}
          />
          <View
            style={{
              position: 'absolute',
              left: Math.max(0, Math.min(width - dot, at.now * width - dot / 2)),
              width: dot,
              height: dot,
              borderRadius: dot / 2,
              backgroundColor: BLUE,
              borderWidth: 2,
              borderColor: SURFACE,
            }}
          />
        </>
      ) : null}
    </View>
  )
}

/**
 * What a run holds, as a picture: the trade and what it has made, the price with the stop, the entry and
 * the target drawn across it, how far the price has gone between the stop and the target, and a way to
 * share it. `real` is whether the run trades real money: a shared practice trade says it is practice.
 */
export function TradeCard({ p, real }: { p: Position; real: boolean }) {
  const [sharing, setSharing] = useState(false)
  const levels = tradeLevels(p)
  const at = between(levels, p.markPrice)
  const words = progressWords(levels, p.markPrice)
  const up = p.unrealizedPnlUsd >= 0
  return (
    <Card style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ color: INK, fontSize: 17, fontFamily: FONT.bold }}>{tradeName(p)}</Text>
          <Muted>
            {qty(p.qty)} at {price(p.entryPrice)}, now {price(p.markPrice)}
          </Muted>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 2 }}>
          <Text style={{ color: up ? GREEN : RED, fontSize: 17, fontFamily: FONT.bold }}>
            {signedUsd(p.unrealizedPnlUsd)}
          </Text>
          <Text style={{ color: up ? GREEN : RED, fontSize: 13, fontWeight: '600' }}>{pct(p.unrealizedPnlPct)}</Text>
        </View>
      </View>

      <Chart p={p} levels={levels} />

      {levels.stop != null || levels.target != null ? (
        <View style={{ gap: 8 }}>
          {at ? <Track at={at} /> : null}
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {levels.stop != null ? (
              <End name="Stop" level={levels.stop} now={p.markPrice} />
            ) : (
              <View style={{ flex: 1 }} />
            )}
            {levels.target != null ? <End name="Target" level={levels.target} now={p.markPrice} right /> : null}
          </View>
          {words ? <Text style={{ color: INK, fontSize: 15, fontWeight: '600' }}>{words}</Text> : null}
        </View>
      ) : (
        <Muted>This trade has no stop and no take profit.</Muted>
      )}

      <Button
        small
        kind="secondary"
        title="Share on X"
        icon={<Ionicons name="logo-x" size={15} color={INK} />}
        onPress={() => setSharing(true)}
      />
      {sharing ? <ShareTrade p={p} real={real} onClose={() => setSharing(false)} /> : null}
    </Card>
  )
}
