import { Text, View } from 'react-native'
import Svg, { Circle, Line, Path } from 'react-native-svg'

import { price } from '@/lib/format'
import type { LineName, TradeChart } from '@/lib/trade'

import {
  BLUE,
  GLASS,
  GLASS_2,
  GREEN,
  GREEN_SOFT,
  INK,
  LIGHT,
  MUTED,
  ON_GLASS,
  ON_GLASS_MUTED,
  RED,
  RED_SOFT,
  SURFACE,
  SURFACE_2,
} from './theme'

/** The colours a chart is drawn in: on a card in the app, or on the dark picture that gets shared. */
export interface ChartLook {
  /** What the chart sits on, for the ring around the newest price. */
  ground: string
  line: string
  entryLine: string
  /** Each label: its text, and the pill behind it. */
  labels: Record<LineName, { ink: string; soft: string }>
}

/** On a card: the stop in red, the target in green, the entry in ink. */
export const LOOK_CARD: ChartLook = {
  ground: SURFACE,
  line: BLUE,
  entryLine: MUTED,
  labels: {
    Stop: { ink: RED, soft: RED_SOFT },
    Target: { ink: GREEN, soft: GREEN_SOFT },
    Entry: { ink: INK, soft: SURFACE_2 },
    Now: { ink: '#FFFFFF', soft: BLUE },
  },
}

/** On glass, lit with the robots' lights. */
export const LOOK_GLASS: ChartLook = {
  ground: GLASS,
  line: LIGHT.blue,
  entryLine: ON_GLASS_MUTED,
  labels: {
    Stop: { ink: LIGHT.red, soft: '#3A2224' },
    Target: { ink: LIGHT.green, soft: '#1E3422' },
    Entry: { ink: ON_GLASS, soft: GLASS_2 },
    Now: { ink: GLASS, soft: LIGHT.blue },
  },
}

/** The room kept at the right of a chart for the prices of its lines. */
export const CHART_GUTTER = 112
export const CHART_LABEL_HEIGHT = 22

/** A trade's chart, drawn: the price as a line, its stop, entry and target across it, and their prices. */
export function TradeChartView({
  chart,
  width,
  height,
  look = LOOK_CARD,
}: {
  chart: TradeChart
  width: number
  height: number
  look?: ChartLook
}) {
  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height}>
        <Path d={chart.area} fill={look.line} opacity={0.08} />
        {chart.labels
          .filter((l) => l.name !== 'Now')
          .map((l) => (
            <Line
              key={l.name}
              x1={0}
              x2={chart.plotWidth}
              y1={l.y}
              y2={l.y}
              stroke={l.name === 'Entry' ? look.entryLine : look.labels[l.name].ink}
              strokeWidth={1.25}
              strokeDasharray={l.name === 'Entry' ? '3 4' : undefined}
            />
          ))}
        <Path d={chart.d} stroke={look.line} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" fill="none" />
        <Circle cx={chart.last.x} cy={chart.last.y} r={4.5} fill={look.line} stroke={look.ground} strokeWidth={2} />
      </Svg>
      {chart.labels.map((l) => (
        <View
          key={l.name}
          pointerEvents="none"
          style={{
            position: 'absolute',
            right: 0,
            top: l.labelY - CHART_LABEL_HEIGHT / 2 + 1.5,
            width: CHART_GUTTER - 6,
            height: CHART_LABEL_HEIGHT - 3,
            borderRadius: 6,
            backgroundColor: look.labels[l.name].soft,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: l.name === 'Now' ? 'center' : 'space-between',
            paddingHorizontal: 6,
            gap: 4,
          }}
        >
          {l.name === 'Now' ? null : (
            <Text style={{ color: look.labels[l.name].ink, fontSize: 11, fontWeight: '500' }}>{l.name}</Text>
          )}
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
            style={{ color: look.labels[l.name].ink, fontSize: 11.5, fontWeight: '700', flexShrink: 1 }}
          >
            {price(l.price)}
          </Text>
        </View>
      ))}
    </View>
  )
}
