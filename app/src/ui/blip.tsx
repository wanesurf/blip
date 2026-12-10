import { router } from 'expo-router'
import { useState } from 'react'
import { Image, Linking, Pressable, Text, View } from 'react-native'
import { SvgUri } from 'react-native-svg'

import { SITE_URL } from '@/lib/config'
import { ago, pct, usd } from '@/lib/format'
import { COINGECKO_CREDIT, joltWords } from '@/lib/market-check'
import type { Market, NewsCoin, NewsItem, Signal, Snapshot } from '@/lib/types'

import { Button, Muted, Row, Tag, type Tone } from './kit'
import {
  BLUE,
  FONT,
  GREEN,
  GREEN_SOFT,
  INK,
  LIGHT,
  LINE,
  MUTED,
  ON_BLUE_MUTED,
  ON_GLASS_MUTED,
  RED,
  RED_SOFT,
  SURFACE,
  TINTS,
  YELLOW,
} from './theme'

/** The pieces Blip's screens share: a coin's logo, a story, a run. */

/** "Powered by Afterhours", where Afterhours did the work on screen: the read, the rules, the account. */
export function AfterhoursCredit({ center = false }: { center?: boolean }) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityHint="Opens Afterhours in your browser"
      hitSlop={10}
      onPress={() => void Linking.openURL(SITE_URL).catch(() => undefined)}
      style={({ pressed }) => ({ alignSelf: center ? 'center' : 'flex-start', opacity: pressed ? 0.6 : 1 })}
    >
      <Text style={{ color: MUTED, fontSize: 13, textDecorationLine: 'underline' }}>Powered by Afterhours</Text>
    </Pressable>
  )
}

export function CoinLogo({ uri, letter, size = 40 }: { uri?: string | null; letter: string; size?: number }) {
  const [failed, setFailed] = useState(false)
  const round = { width: size, height: size, borderRadius: size / 2, overflow: 'hidden' as const }
  if (uri && !failed) {
    // Phoenix's logos are SVG files, which a plain image can't draw.
    if (/\.svg(\?|$)/i.test(uri))
      return (
        <View style={round}>
          <SvgUri uri={uri} width={size} height={size} onError={() => setFailed(true)} />
        </View>
      )
    return <Image source={{ uri }} onError={() => setFailed(true)} style={round} />
  }
  // No logo: a letter on a tint that is always the same for the same coin.
  const tint = TINTS[[...letter].reduce((n, ch) => n + ch.charCodeAt(0), 0) % TINTS.length]!
  return (
    <View style={{ ...round, backgroundColor: tint.soft, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: tint.ink, fontWeight: '700', fontSize: size * 0.42 }}>{letter.slice(0, 1)}</Text>
    </View>
  )
}

export const signalTone = (s: Signal | undefined): Tone =>
  s === 'bullish' ? 'good' : s === 'bearish' ? 'bad' : 'plain'
export const signalWord = (s: Signal | undefined) =>
  s === 'bullish' ? 'Bullish' : s === 'bearish' ? 'Bearish' : 'Neutral'
/** The same signal as a light on glass. */
export const signalLight = (s: Signal | undefined) =>
  s === 'bullish' ? LIGHT.green : s === 'bearish' ? LIGHT.red : ON_GLASS_MUTED

/** A coin's rating on a story: "Bullish 72". */
export function Rating({ coin }: { coin: Pick<NewsCoin, 'signal' | 'score'> }) {
  return (
    <Tag tone={signalTone(coin.signal)}>
      {signalWord(coin.signal)}
      {coin.score != null ? ` ${coin.score}` : ''}
    </Tag>
  )
}

export interface Story {
  item: NewsItem
  coin: NewsCoin
  market: Market
}

const open = ({ item, market }: Story) =>
  router.push({
    pathname: '/story/[id]',
    params: {
      id: item.id,
      coin: market.instrument.symbol,
      headline: item.headline,
      // So the story's screen can link to the source at once, before the read comes back.
      source: item.source,
      ...(item.url ? { url: item.url } : {}),
    },
  })

/** The story at the top of News, on blue, with the button that has the AI read it. */
export function LeadStory({ story }: { story: Story }) {
  const { item, coin, market } = story
  const name = market.instrument.symbol
  return (
    <View style={{ backgroundColor: BLUE, borderRadius: 26, padding: 18, gap: 14 }}>
      <Row gap={10}>
        <CoinLogo uri={market.meta?.icon} letter={name} size={30} />
        <Text style={{ color: '#FFFFFF', fontSize: 16, fontFamily: FONT.bold }}>{name}</Text>
        <View style={{ flex: 1 }} />
        <Text style={{ color: ON_BLUE_MUTED, fontSize: 13 }}>{ago(item.at)}</Text>
      </Row>
      <Text style={{ color: '#FFFFFF', fontSize: 23, lineHeight: 28, fontFamily: FONT.bold }} numberOfLines={4}>
        {item.headline}
      </Text>
      {item.jolt ? (
        // A price jolt: the move is the news. The light says which way; CoinGecko's prices are credited.
        <Row gap={8}>
          <View
            style={{
              width: 9,
              height: 9,
              borderRadius: 5,
              backgroundColor: joltWords(item.jolt).up ? LIGHT.green : LIGHT.red,
            }}
          />
          <Text style={{ color: YELLOW, fontSize: 14, fontWeight: '700', flex: 1 }} numberOfLines={1}>
            A price move, not a story
          </Text>
          <Text style={{ color: ON_BLUE_MUTED, fontSize: 13 }}>{COINGECKO_CREDIT}</Text>
        </Row>
      ) : (
        <Row gap={8}>
          <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: signalLight(coin.signal) }} />
          <Text style={{ color: YELLOW, fontSize: 14, fontWeight: '700', flex: 1 }} numberOfLines={1}>
            {signalWord(coin.signal)} for {name}
            {coin.score != null ? `, rated ${coin.score} of 100` : ''}
          </Text>
        </Row>
      )}
      <Button
        kind="light"
        title={item.jolt ? 'Read the move with AI' : 'Read it with AI'}
        onPress={() => open(story)}
      />
    </View>
  )
}

/** A story in the list, under the name Phoenix lists the coin by. Tap: the AI reads it. */
export function StoryRow({ story, first = false }: { story: Story; first?: boolean }) {
  const { item, coin, market } = story
  const name = market.instrument.symbol
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={
        item.jolt ? 'The AI reads the price move and drafts a strategy' : 'The AI reads the story and drafts a strategy'
      }
      onPress={() => open(story)}
      style={({ pressed }) => ({
        flexDirection: 'row',
        gap: 12,
        paddingVertical: 14,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: LINE,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <CoinLogo uri={market.meta?.icon} letter={name} size={36} />
      <View style={{ flex: 1, gap: 6 }}>
        <Row gap={8}>
          <Text style={{ color: INK, fontSize: 15, fontFamily: FONT.bold }}>{name}</Text>
          {item.jolt ? <Tag tone={joltWords(item.jolt).up ? 'good' : 'bad'}>Price move</Tag> : <Rating coin={coin} />}
          <View style={{ flex: 1 }} />
          <Muted>{ago(item.at)}</Muted>
        </Row>
        <Text style={{ color: INK, fontSize: 16, lineHeight: 22 }} numberOfLines={3}>
          {item.headline}
        </Text>
        <Muted lines={1}>{item.jolt ? COINGECKO_CREDIT : item.source}</Muted>
      </View>
    </Pressable>
  )
}

export const isReal = (s: Snapshot) => s.deployment.mode === 'live'
export const isOpen = (s: Snapshot) => s.deployment.status === 'running' || s.deployment.status === 'paused'

export function runState(s: Snapshot): { word: string; tone: Tone } {
  const d = s.deployment
  if (d.closing) return { word: 'Selling', tone: 'warn' }
  if (d.status === 'running') return { word: s.positions.length ? 'In a trade' : 'Waiting', tone: 'info' }
  if (d.status === 'paused') return { word: 'Paused', tone: 'warn' }
  return { word: 'Stopped', tone: 'plain' }
}

/** The tint behind a result: green when it is up, red when it is down, plain when it is level. */
export const gainSoft = (amount: number) => (amount >= 0.005 ? GREEN_SOFT : amount <= -0.005 ? RED_SOFT : SURFACE)

/** A gain or a loss in dollars and percent, green or red. */
export function Gain({ usd: amount, percent, size = 15 }: { usd: number; percent: number; size?: number }) {
  return (
    <Text style={{ color: amount >= 0 ? GREEN : RED, fontSize: size, fontFamily: FONT.semi }}>
      {amount >= 0 ? '+' : '−'}${Math.abs(amount).toFixed(2)} ({pct(percent)})
    </Text>
  )
}

/** A run, as a row: what it is, what it's worth, how it's doing. */
export function RunRow({ snap, first = false }: { snap: Snapshot; first?: boolean }) {
  const d = snap.deployment
  const state = runState(snap)
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/run/[id]', params: { id: d.id } })}
      style={({ pressed }) => ({
        paddingVertical: 14,
        gap: 8,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: LINE,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Row gap={12} style={{ alignItems: 'flex-start' }}>
        <Text style={{ flex: 1, color: INK, fontSize: 16, lineHeight: 22, fontWeight: '600' }} numberOfLines={2}>
          {d.strategy.name}
        </Text>
        <Text style={{ color: INK, fontSize: 17, lineHeight: 22, fontFamily: FONT.bold }}>{usd(snap.equityUsd)}</Text>
      </Row>
      <Row gap={8}>
        <Tag tone={isReal(snap) ? 'warn' : 'blip'}>{isReal(snap) ? 'Real money' : 'Practice'}</Tag>
        <Tag tone={state.tone}>{state.word}</Tag>
        <View style={{ flex: 1 }} />
        <Gain usd={snap.equityUsd - d.allocationUsd} percent={snap.returnPct} size={14} />
      </Row>
    </Pressable>
  )
}
