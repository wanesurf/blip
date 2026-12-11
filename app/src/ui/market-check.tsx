import { useState } from 'react'
import { Image, Linking, Pressable, Text, View } from 'react-native'
import Svg, { Circle, Path } from 'react-native-svg'

import { compactUsd, pct, price } from '@/lib/format'
import { COINGECKO_CREDIT, COINGECKO_URL, rangeWords, rankWords, sparkPath } from '@/lib/market-check'
import type { MarketCheck } from '@/lib/types'

import { H2, Muted } from './kit'
import { FONT, GREEN, INK, LINE, MUTED, ON_GLASS_MUTED, R, RED, SURFACE } from './theme'

/** CoinGecko's mark on its own (the gecko in its circle), and its logo as written on a dark ground. */
export const COINGECKO_MARK = require('../../assets/logos/coingecko-mark.png')
const COINGECKO_LOGO = require('../../assets/logos/coingecko-api.png')

/**
 * CoinGecko's part of a read, and of a run: the coin's week as a line, how far it has moved, and how much
 * of it trades. Under a read these are the figures the AI was given with the story; on a run they are the
 * market now. CoinGecko is credited under them, with a link.
 */

const moveColor = (x: number | null) => (x == null || x === 0 ? INK : x > 0 ? GREEN : RED)

/** "Data by CoinGecko", linking to the coin's page there (or to CoinGecko). */
export function CoinGeckoCredit({ url = COINGECKO_URL, text = COINGECKO_CREDIT }: { url?: string; text?: string }) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityHint="Opens CoinGecko in your browser"
      hitSlop={10}
      onPress={() => void Linking.openURL(url).catch(() => undefined)}
      style={({ pressed }) => ({ alignSelf: 'flex-start', opacity: pressed ? 0.6 : 1 })}
    >
      <Text style={{ color: MUTED, fontSize: 13, textDecorationLine: 'underline' }}>{text}</Text>
    </Pressable>
  )
}

/** The same credit with CoinGecko's logo, for the dark glass. It opens CoinGecko too. */
export function CoinGeckoLogo() {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={COINGECKO_CREDIT}
      accessibilityHint="Opens CoinGecko in your browser"
      hitSlop={10}
      onPress={() => void Linking.openURL(COINGECKO_URL).catch(() => undefined)}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, opacity: pressed ? 0.6 : 1 })}
    >
      <Text style={{ color: ON_GLASS_MUTED, fontSize: 13 }}>Data by</Text>
      {/* The file is 554 by 96. */}
      <Image source={COINGECKO_LOGO} style={{ width: 115, height: 20 }} resizeMode="contain" />
    </Pressable>
  )
}

/**
 * A coin's last 7 days as a small line for a list row, coloured by the week's move. It holds its place
 * when there is nothing to draw, so the rows' prices stay in a column.
 */
export function WeekLine({
  points,
  change,
  width = 52,
  height = 28,
}: {
  points?: number[]
  change?: number | null
  width?: number
  height?: number
}) {
  const path = points ? sparkPath(points, width, height, 3) : null
  const color = change == null || change === 0 ? MUTED : change > 0 ? GREEN : RED
  return (
    <View style={{ width, height }}>
      {path ? (
        <Svg width={width} height={height}>
          <Path d={path.d} stroke={color} strokeWidth={1.75} strokeLinejoin="round" strokeLinecap="round" fill="none" />
        </Svg>
      ) : null}
    </View>
  )
}

function Week({ check }: { check: MarketCheck }) {
  const [width, setWidth] = useState(0)
  const height = 68
  const path = width ? sparkPath(check.spark7d, width, height, 5) : null
  const color = moveColor(check.change7dPct)
  return (
    <View
      style={{ gap: 6 }}
      accessible
      accessibilityLabel={`The last 7 days: ${pct(check.change7dPct)}${
        check.range7d ? `, between ${price(check.range7d.low)} and ${price(check.range7d.high)}` : ''
      }`}
    >
      <View style={{ height }} onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}>
        {path ? (
          <Svg width={width} height={height}>
            <Path d={path.d} stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" fill="none" />
            <Circle cx={path.last.x} cy={path.last.y} r={4} fill={color} />
          </Svg>
        ) : null}
      </View>
      {check.range7d ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
          <Muted>Week&apos;s low {price(check.range7d.low)}</Muted>
          <Muted>High {price(check.range7d.high)}</Muted>
        </View>
      ) : null}
    </View>
  )
}

function Move({ label, value }: { label: string; value: number | null }) {
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <Muted>{label}</Muted>
      <Text style={{ color: moveColor(value), fontSize: 17, fontFamily: FONT.bold }}>{pct(value)}</Text>
    </View>
  )
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12 }}>
      <Text style={{ flex: 1, color: MUTED, fontSize: 14.5, lineHeight: 20 }}>{label}</Text>
      <Text style={{ color: INK, fontSize: 15, lineHeight: 20, fontWeight: '600', textAlign: 'right' }}>{value}</Text>
    </View>
  )
}

export function MarketCheckCard({
  check,
  title = 'Market check',
  note = 'The spot market the AI checked this against.',
}: {
  check: MarketCheck
  title?: string
  note?: string
}) {
  const rank = rankWords(check.rank)
  const rule = { height: 1, backgroundColor: LINE }
  return (
    <View style={{ gap: 10 }}>
      <H2>{title}</H2>
      <View style={{ backgroundColor: SURFACE, borderRadius: R.card, padding: 16, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12 }}>
          <Text style={{ flex: 1, color: INK, fontSize: 17, fontFamily: FONT.bold }} numberOfLines={1}>
            {check.name}
          </Text>
          {rank ? <Muted>{rank}</Muted> : null}
        </View>

        {check.spark7d.length > 1 ? <Week check={check} /> : null}
        {check.range7d ? (
          <Text style={{ color: INK, fontSize: 14.5, lineHeight: 20 }}>{rangeWords(check.range7d.positionPct)}.</Text>
        ) : null}

        <View style={rule} />
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Move label="1 hour" value={check.change1hPct} />
          <Move label="24 hours" value={check.change24hPct} />
          <Move label="7 days" value={check.change7dPct} />
        </View>

        <View style={rule} />
        <View style={{ gap: 10 }}>
          {check.marketCapUsd != null ? <Fact label="Market cap" value={compactUsd(check.marketCapUsd)} /> : null}
          {check.volume24hUsd != null ? (
            <Fact label="Traded in 24 hours" value={compactUsd(check.volume24hUsd)} />
          ) : null}
          {check.turnoverPct != null ? (
            <Fact label="Share of its market cap traded" value={`${check.turnoverPct.toFixed(1)}%`} />
          ) : null}
          {check.usualHourlyPct != null ? (
            <Fact label="Usual move in an hour" value={`${check.usualHourlyPct.toFixed(2)}%`} />
          ) : null}
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <CoinGeckoCredit url={check.url} text={check.credit || COINGECKO_CREDIT} />
        <Muted>{note}</Muted>
      </View>
    </View>
  )
}
