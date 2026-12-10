import { useEffect, useMemo, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Text, View } from 'react-native'
import Svg, { Circle, Path } from 'react-native-svg'

import { isTrade, layoutDiagram, MAX_STEPS, wording, type Placed } from '@/lib/diagram'
import type { Diagram, DiagramNode } from '@/lib/types'

import { FONT, GLASS, GLASS_2, GLASS_LINE, LIGHT, ON_GLASS, ON_GLASS_MUTED } from './theme'

/**
 * The strategy as a picture, drawn on glass: what opens the trade, then what closes it early, each as
 * what the rules watch, the rules, and what they do, joined the way they fire. It assembles top to
 * bottom once, when the rules arrive. Sits inside a `Glass`.
 */

/** Each kind of thing watched has the light of the robot that reads it. */
const lightOf = (kind: string) =>
  kind === 'news' || kind === 'social' || kind === 'post_match'
    ? LIGHT.amber
    : kind === 'price' || kind === 'forecast'
      ? LIGHT.blue
      : kind === 'indicator' || kind === 'funding'
        ? LIGHT.violet
        : ON_GLASS_MUTED

const sideLight = (n: DiagramNode) => (n.kind === 'action' && n.side === 'short' ? LIGHT.red : LIGHT.green)

function detailLight(line: string) {
  if (/^(stop|trailing)/i.test(line)) return LIGHT.red
  if (/^take profit/i.test(line)) return LIGHT.green
  return ON_GLASS_MUTED
}

function Box({ p }: { p: Placed }) {
  const n = p.node
  const say = wording(n)
  const at = { position: 'absolute' as const, left: p.box.x, top: p.box.y, width: p.box.w, height: p.box.h }

  if (n.kind === 'signal')
    return (
      <View
        style={{
          ...at,
          backgroundColor: GLASS_2,
          borderRadius: 14,
          paddingHorizontal: 10,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: lightOf(n.signalKind) }} />
        <Text style={{ flex: 1, color: ON_GLASS, fontSize: 12.5, lineHeight: 16, fontWeight: '600' }} numberOfLines={2}>
          {say.title}
        </Text>
      </View>
    )

  if (n.kind === 'trigger')
    return (
      <View
        style={{
          ...at,
          backgroundColor: GLASS,
          borderRadius: 14,
          borderWidth: 1.5,
          borderColor: p.lead ? ON_GLASS_MUTED : GLASS_LINE,
          paddingHorizontal: 12,
          justifyContent: 'center',
        }}
      >
        <Text
          style={{
            color: ON_GLASS,
            fontSize: p.lead ? 14.5 : 13,
            lineHeight: p.lead ? 19 : 18,
            fontWeight: p.lead ? '700' : '500',
          }}
          numberOfLines={p.lead ? 2 : 3}
        >
          {say.title}
        </Text>
      </View>
    )

  if (isTrade(n)) {
    const light = sideLight(n)
    const short = n.kind === 'action' && n.side === 'short'
    return (
      <View
        style={{
          ...at,
          backgroundColor: short ? '#351A1C' : '#152E1D',
          borderRadius: 16,
          borderWidth: 1.5,
          borderColor: short ? '#8A3A3E' : '#2F7A42',
          paddingHorizontal: 14,
          justifyContent: 'center',
          gap: 6,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text
            style={{ flex: 1, color: ON_GLASS, fontSize: 18, lineHeight: 22, fontFamily: FONT.bold }}
            numberOfLines={1}
          >
            {say.title}
          </Text>
          {say.note ? (
            <Text style={{ color: light, fontSize: 15, fontFamily: FONT.bold }}>{say.note} leverage</Text>
          ) : null}
        </View>
        {(n.kind === 'action' ? (n.details ?? []) : []).map((line) => (
          <View key={line} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 14 }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: detailLight(line) }} />
            <Text style={{ color: ON_GLASS, fontSize: 13, lineHeight: 14 }} numberOfLines={1}>
              {line}
            </Text>
          </View>
        ))}
      </View>
    )
  }

  return (
    <View
      style={{ ...at, backgroundColor: GLASS_2, borderRadius: 14, paddingHorizontal: 12, justifyContent: 'center' }}
    >
      <Text style={{ color: ON_GLASS, fontSize: 13.5, lineHeight: 17, fontWeight: '600' }} numberOfLines={2}>
        {say.title}
      </Text>
    </View>
  )
}

const STEPS = Array.from({ length: MAX_STEPS }, (_, i) => i)

export function StrategyDiagram({ diagram }: { diagram: Diagram }) {
  const [width, setWidth] = useState(0)
  const layout = useMemo(() => (width > 0 ? layoutDiagram(diagram, width) : null), [diagram, width])
  // One value per step of the assembly. Made once and never replaced: state, not a ref, because the
  // styles read them while rendering.
  const [shown] = useState(() => STEPS.map(() => new Animated.Value(0)))
  const started = useRef(false)
  const steps = layout?.steps ?? 0

  useEffect(() => {
    if (!steps || started.current) return
    started.current = true
    let alive = true
    void AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((still) => {
        if (!alive) return
        if (still) return shown.forEach((v) => v.setValue(1))
        Animated.stagger(
          190,
          shown.slice(0, steps).map((v) =>
            Animated.timing(v, {
              toValue: 1,
              duration: 360,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: Platform.OS !== 'web',
            }),
          ),
        ).start()
      })
    return () => {
      alive = false
    }
  }, [steps, shown])

  const tradeLight = useMemo(() => {
    const t = diagram.nodes.find(isTrade)
    return t ? sideLight(t) : LIGHT.green
  }, [diagram])

  if (!layout)
    return <View onLayout={(e) => setWidth(Math.floor(e.nativeEvent.layout.width))} style={{ height: 320 }} />

  const fill = { position: 'absolute' as const, left: 0, top: 0, right: 0 }
  return (
    <View
      accessible
      accessibilityLabel="The strategy as a diagram: what it watches, its rules, and what they do."
      onLayout={(e) => setWidth(Math.floor(e.nativeEvent.layout.width))}
      style={{ height: layout.height }}
    >
      {STEPS.slice(0, layout.steps).map((step) => {
        const value = shown[step]!
        const lines = layout.lines.filter((l) => l.step === step)
        const boxes = layout.placed.filter((p) => p.step === step)
        const titles = layout.groups.filter((g) => g.step === step)
        if (lines.length)
          return (
            <Animated.View key={step} pointerEvents="none" style={[fill, { opacity: value }]}>
              <Svg width={layout.width} height={layout.height}>
                {lines.map((l) => (
                  <Path
                    key={l.key}
                    d={l.d}
                    stroke={l.lit ? tradeLight : ON_GLASS_MUTED}
                    strokeOpacity={l.lit ? 1 : 0.55}
                    strokeWidth={l.lit ? 2 : 1.5}
                    fill="none"
                    strokeLinecap="round"
                  />
                ))}
                {lines.map((l) => (
                  <Circle
                    key={`${l.key}:end`}
                    cx={l.end.x}
                    cy={l.end.y}
                    r={3}
                    fill={l.lit ? tradeLight : ON_GLASS_MUTED}
                  />
                ))}
              </Svg>
            </Animated.View>
          )
        return (
          <Animated.View
            key={step}
            style={[
              fill,
              {
                opacity: value,
                transform: [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }],
              },
            ]}
          >
            {titles.map((g) => (
              <Text
                key={g.title}
                style={{
                  position: 'absolute',
                  left: 0,
                  top: g.y,
                  color: ON_GLASS_MUTED,
                  fontSize: 13,
                  fontWeight: '600',
                }}
              >
                {g.title}
              </Text>
            ))}
            {boxes.map((p) => (
              <Box key={p.key} p={p} />
            ))}
          </Animated.View>
        )
      })}
    </View>
  )
}
