import { useState } from 'react'
import { Text, View } from 'react-native'
import Svg, { Circle, Line, Path } from 'react-native-svg'

import { pct, price, qty, signedUsd } from '@/lib/format'
import { useTradeCloses } from '@/lib/queries'
import { awayPct, between, progressWords, tradeChart, tradeLevels, type LineName, type TradeLevels } from '@/lib/trade'
import type { Position } from '@/lib/types'

import { Card, Muted } from './kit'
import { BLUE, FONT, GREEN, GREEN_SOFT, INK, MUTED, RED, RED_SOFT, SURFACE, SURFACE_2 } from './theme'

/** How each line of the chart is drawn: the stop in red, the target in green, the entry in ink. */
const LOOK: Record<LineName, { ink: string; soft: string }> = {
  Stop: { ink: RED, soft: RED_SOFT },
  Target: { ink: GREEN, soft: GREEN_SOFT },
  Entry: { ink: INK, soft: SURFACE_2 },
  Now: { ink: '#FFFFFF', soft: BLUE },
}

const CHART_HEIGHT = 176
const GUTTER = 112
const LABEL_HEIGHT = 22

/** The price since the trade opened (or the week), with its stop, entry and target drawn across it. */
function Chart({ p, levels }: { p: Position; levels: TradeLevels }) {
  const [width, setWidth] = useState(0)
  const history = useTradeCloses(p)
  const chart =
    width && history.data
      ? tradeChart(history.data.closes, levels, p.markPrice, width, CHART_HEIGHT, {
          gutter: GUTTER,
          labelHeight: LABEL_HEIGHT,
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
        {chart ? (
          <>
            <Svg width={width} height={CHART_HEIGHT}>
              <Path d={chart.area} fill={BLUE} opacity={0.07} />
              {chart.labels
                .filter((l) => l.name !== 'Now')
                .map((l) => (
                  <Line
                    key={l.name}
                    x1={0}
                    x2={chart.plotWidth}
                    y1={l.y}
                    y2={l.y}
                    stroke={l.name === 'Entry' ? MUTED : LOOK[l.name].ink}
                    strokeWidth={1.25}
                    strokeDasharray={l.name === 'Entry' ? '3 4' : undefined}
                  />
                ))}
              <Path
                d={chart.d}
                stroke={BLUE}
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
                fill="none"
              />
              <Circle cx={chart.last.x} cy={chart.last.y} r={4.5} fill={BLUE} stroke={SURFACE} strokeWidth={2} />
            </Svg>
            {chart.labels.map((l) => (
              <View
                key={l.name}
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: l.labelY - LABEL_HEIGHT / 2,
                  height: LABEL_HEIGHT,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                }}
              >
                <View
                  style={{
                    width: GUTTER - 6,
                    height: LABEL_HEIGHT - 3,
                    borderRadius: 6,
                    backgroundColor: LOOK[l.name].soft,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: l.name === 'Now' ? 'center' : 'space-between',
                    paddingHorizontal: 6,
                    gap: 4,
                  }}
                >
                  {l.name === 'Now' ? null : (
                    <Text style={{ color: LOOK[l.name].ink, fontSize: 11, fontWeight: '500' }}>{l.name}</Text>
                  )}
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.75}
                    style={{ color: LOOK[l.name].ink, fontSize: 11.5, fontWeight: '700', flexShrink: 1 }}
                  >
                    {price(l.price)}
                  </Text>
                </View>
              </View>
            ))}
          </>
        ) : null}
      </View>
      <Muted>{history.data?.span === 'week' ? 'The last 7 days' : 'The last 24 hours'}</Muted>
    </View>
  )
}

/** One end of the trade: "Stop $466.00", and how far the price is from it. */
function End({ name, level, now, right }: { name: 'Stop' | 'Target'; level: number; now: number; right?: boolean }) {
  return (
    <View style={{ flex: 1, gap: 1, alignItems: right ? 'flex-end' : 'flex-start' }}>
      <Text style={{ color: LOOK[name].ink, fontSize: 14.5, fontFamily: FONT.bold }}>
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
 * the target drawn across it, and how far the price has gone between the stop and the target.
 */
export function TradeCard({ p }: { p: Position }) {
  const levels = tradeLevels(p)
  const at = between(levels, p.markPrice)
  const words = progressWords(levels, p.markPrice)
  const up = p.unrealizedPnlUsd >= 0
  return (
    <Card style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ color: INK, fontSize: 17, fontFamily: FONT.bold }}>
            {p.side === 'long' ? 'Long' : 'Short'} {p.instrument.symbol ?? p.instrumentKey}
            {p.leverage > 1 ? ` ${p.leverage}×` : ''}
          </Text>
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
    </Card>
  )
}
