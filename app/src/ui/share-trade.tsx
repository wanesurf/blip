import Ionicons from '@expo/vector-icons/Ionicons'
import * as Clipboard from 'expo-clipboard'
import * as Sharing from 'expo-sharing'
import { useRef, useState, type ComponentRef, type Ref } from 'react'
import { ActivityIndicator, Alert, Image, Modal, Pressable, ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { captureRef } from 'react-native-view-shot'

import { SITE_URL } from '@/lib/config'
import { errorText, pct, price } from '@/lib/format'
import { useTradeCloses } from '@/lib/queries'
import { shareCaption, tradeName } from '@/lib/share'
import { progressWords, tradeChart, tradeLevels, type TradeLevels } from '@/lib/trade'
import type { Position } from '@/lib/types'

import { Button, Muted } from './kit'
import {
  BG,
  FONT,
  GLASS,
  GLASS_2,
  GLASS_LINE,
  INK,
  LIGHT,
  LIME,
  LIME_INK,
  MUTED,
  ON_GLASS,
  ON_GLASS_MUTED,
  SURFACE,
} from './theme'
import { CHART_GUTTER, CHART_LABEL_HEIGHT, LOOK_GLASS, TradeChartView } from './trade-chart'

const ICON = require('../../assets/images/icon.png')

/** The picture is always this wide, whatever the phone, so it comes out the same for everyone. */
const CARD_WIDTH = 320
const CARD_PAD = 18
const CHART_WIDTH = CARD_WIDTH - CARD_PAD * 2
const CHART_HEIGHT = 148

/** Without a chart: the trade's levels, side by side. */
function Levels({ levels }: { levels: TradeLevels }) {
  const cells = [
    levels.stop != null ? { name: 'Stop', value: levels.stop, color: LIGHT.red } : null,
    { name: 'Entry', value: levels.entry, color: ON_GLASS },
    levels.target != null ? { name: 'Target', value: levels.target, color: LIGHT.green } : null,
  ].filter((c) => c != null)
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {cells.map((c) => (
        <View key={c.name} style={{ flex: 1, backgroundColor: GLASS_2, borderRadius: 12, padding: 10, gap: 2 }}>
          <Text style={{ color: ON_GLASS_MUTED, fontSize: 11.5 }}>{c.name}</Text>
          <Text style={{ color: c.color, fontSize: 14, fontWeight: '700' }} numberOfLines={1} adjustsFontSizeToFit>
            {price(c.value)}
          </Text>
        </View>
      ))}
    </View>
  )
}

/**
 * The picture that gets shared: the trade on the robot's dark screen. It shows prices and the percent
 * made, never the amount of money or the size of the trade, and it says when the money is practice money.
 */
export function ShareCard({
  p,
  real,
  closes,
  span,
  ref,
}: {
  p: Position
  real: boolean
  /** The price history for the chart, oldest first. Without it the card shows the levels as numbers. */
  closes?: number[]
  span?: 'day' | 'week'
  ref?: Ref<ComponentRef<typeof View>>
}) {
  const levels = tradeLevels(p)
  const chart = closes
    ? tradeChart(closes, levels, p.markPrice, CHART_WIDTH, CHART_HEIGHT, {
        gutter: CHART_GUTTER,
        labelHeight: CHART_LABEL_HEIGHT,
      })
    : null
  const words = progressWords(levels, p.markPrice)
  const up = p.unrealizedPnlPct >= 0
  return (
    // Not collapsable, so there is a real view on the phone to take the picture of.
    <View ref={ref} collapsable={false} style={{ width: CARD_WIDTH, backgroundColor: GLASS, padding: CARD_PAD }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Image source={ICON} style={{ width: 30, height: 30, borderRadius: 8 }} />
        <Text style={{ flex: 1, color: ON_GLASS, fontSize: 19, fontFamily: FONT.heavy }}>Blip</Text>
        <View
          style={{
            backgroundColor: real ? LIGHT.amber : LIME,
            borderRadius: 999,
            paddingHorizontal: 10,
            paddingVertical: 3,
          }}
        >
          <Text style={{ color: real ? GLASS : LIME_INK, fontSize: 12, fontWeight: '700' }}>
            {real ? 'Real money' : 'Practice money'}
          </Text>
        </View>
      </View>

      <View style={{ marginTop: 18 }}>
        <Text style={{ color: ON_GLASS, fontSize: 19, fontFamily: FONT.bold }}>{tradeName(p)}</Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{ color: up ? LIGHT.green : LIGHT.red, fontSize: 56, lineHeight: 62, fontFamily: FONT.heavy }}
        >
          {pct(p.unrealizedPnlPct)}
        </Text>
        <Text style={{ color: ON_GLASS_MUTED, fontSize: 14 }}>
          In at {price(p.entryPrice)}, now {price(p.markPrice)}
        </Text>
      </View>

      <View style={{ marginTop: 16, gap: 8 }}>
        {chart ? (
          <TradeChartView chart={chart} width={CHART_WIDTH} height={CHART_HEIGHT} look={LOOK_GLASS} />
        ) : (
          <Levels levels={levels} />
        )}
        {chart ? (
          <Text style={{ color: ON_GLASS_MUTED, fontSize: 12, marginTop: -2 }}>
            {span === 'week' ? 'The last 7 days' : 'The last 24 hours'}
          </Text>
        ) : null}
        {words ? <Text style={{ color: ON_GLASS, fontSize: 15, fontWeight: '600' }}>{words}</Text> : null}
      </View>

      <View
        style={{
          marginTop: 16,
          paddingTop: 12,
          borderTopWidth: 1,
          borderTopColor: GLASS_LINE,
          flexDirection: 'row',
          gap: 8,
        }}
      >
        <Text style={{ flex: 1, color: ON_GLASS_MUTED, fontSize: 12.5 }}>
          Powered by <Text style={{ color: ON_GLASS, fontWeight: '600' }}>Afterhours</Text>
        </Text>
        <Text style={{ color: ON_GLASS_MUTED, fontSize: 12.5 }}>{SITE_URL.replace(/^https?:\/\//, '')}</Text>
      </View>
    </View>
  )
}

/**
 * The sheet that shares a trade: the picture as it will go out, the words for the post, and the button.
 * The picture goes to the phone's share list, where X is chosen. A picture can't carry words there, so
 * the words are copied for the person to paste.
 */
export function ShareTrade({ p, real, onClose }: { p: Position; real: boolean; onClose: () => void }) {
  const insets = useSafeAreaInsets()
  const card = useRef<ComponentRef<typeof View>>(null)
  const history = useTradeCloses(p)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const caption = shareCaption(p, real)

  async function share() {
    setBusy(true)
    try {
      const shot = await captureRef(card, { format: 'png', quality: 1, result: 'tmpfile' })
      await Clipboard.setStringAsync(caption)
      setCopied(true)
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert("This phone can't share a picture", 'The words for the post are copied.')
        return
      }
      await Sharing.shareAsync(shot.startsWith('/') ? `file://${shot}` : shot, {
        mimeType: 'image/png',
        UTI: 'public.png',
        dialogTitle: 'Share on X',
      })
    } catch (e) {
      Alert.alert("Couldn't share it", errorText(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal visible transparent statusBarTranslucent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(20,22,27,0.55)' }}>
        <Pressable
          accessibilityLabel="Close"
          onPress={onClose}
          style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
        />
        <View style={{ backgroundColor: BG, borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: '94%' }}>
          <ScrollView
            contentContainerStyle={{
              paddingHorizontal: 20,
              paddingTop: 16,
              paddingBottom: Math.max(insets.bottom, 8) + 16,
              gap: 14,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{ flex: 1, color: INK, fontSize: 20, fontFamily: FONT.bold }}>Share this trade</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                onPress={onClose}
                hitSlop={8}
                style={({ pressed }) => ({
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: SURFACE,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: pressed ? 0.7 : 1,
                })}
              >
                <Ionicons name="close" size={20} color={INK} />
              </Pressable>
            </View>

            {/* The corners are rounded here, not on the picture: a shared picture has square corners. */}
            <View style={{ alignSelf: 'center', borderRadius: 22, overflow: 'hidden' }}>
              {history.isLoading ? (
                <View
                  style={{
                    width: CARD_WIDTH,
                    height: 380,
                    backgroundColor: GLASS,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <ActivityIndicator color={LIGHT.blue} />
                </View>
              ) : (
                <ShareCard ref={card} p={p} real={real} closes={history.data?.closes} span={history.data?.span} />
              )}
            </View>

            <View style={{ backgroundColor: SURFACE, borderRadius: 16, padding: 14, gap: 4 }}>
              <Text style={{ color: MUTED, fontSize: 13 }}>
                {copied ? 'Copied. Paste it in your post:' : 'The words for your post'}
              </Text>
              <Text style={{ color: INK, fontSize: 15, lineHeight: 21 }}>{caption}</Text>
            </View>

            <Button
              title="Share on X"
              icon={<Ionicons name="logo-x" size={17} color="#FFFFFF" />}
              busy={busy}
              disabled={history.isLoading}
              onPress={share}
            />
            <Muted className="text-center">
              Your phone&apos;s share list opens: choose X. The words are copied, ready to paste in the post.
            </Muted>
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}
