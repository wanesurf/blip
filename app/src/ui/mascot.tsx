import { useEffect, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Image, Platform, View, type ImageSourcePropType } from 'react-native'
import Svg, { Circle, G, Line, Path, Polygon, Rect } from 'react-native-svg'

/**
 * The desk: the same robots as Blip's icon. Bodies are rendered art (assets/bots); faces are drawn
 * here on the screen so they blink and react.
 * - Blip, the lead: two green eyes;
 * - Chart: a blue crosshair; News: an amber ticker; Crowd: two violet eyes;
 * - Bull and Bear: green ▲ and red ▼ eyes.
 * States: idle, thinking (busy), for (happy), against (narrow eyes), neutral.
 */

export type BotId = 'lead' | 'chart' | 'news' | 'crowd' | 'bull' | 'bear'
export type BotState = 'idle' | 'thinking' | 'for' | 'against' | 'neutral'

export const BOTS: Record<BotId, { name: string; line: string; light: string }> = {
  lead: { name: 'Blip', line: 'Leads the desk. Decides.', light: '#55D94C' },
  chart: { name: 'Chart', line: 'Reads the price.', light: '#3D8BFF' },
  news: { name: 'News', line: 'Reads the story.', light: '#FFBE3D' },
  crowd: { name: 'Crowd', line: 'Reads the trading.', light: '#B07CFF' },
  bull: { name: 'Bull', line: 'Makes the case for.', light: '#55D94C' },
  bear: { name: 'Bear', line: 'Makes the case against.', light: '#FF5A52' },
}

const LEAD = require('../../assets/bots/lead-320.webp')
const LEAD_BIG = require('../../assets/bots/lead-640.webp')
const TEAM = require('../../assets/bots/team-320.webp')

/** The body art is 1304 × 1454; the glass is centred at (651, 606). */
const ART = { w: 1304, h: 1454 }
const C = { x: 651, y: 606 }
/** The glass inside its rim, in the art's units: what a rider is clipped to. */
const GLASS = { x: 262, y: 318, w: 778, h: 576, r: 236 }
/** How wide a rider is on the glass, and how long one crossing takes. */
const RIDER = 320
const CROSSING_MS = 2000

export function Mascot({
  bot = 'lead',
  state = 'idle',
  size = 64,
  carry,
}: {
  bot?: BotId
  state?: BotState
  size?: number
  /** A round picture that crosses the glass from left to right, over and over: whose data the robot is reading. */
  carry?: ImageSourcePropType
}) {
  const L = BOTS[bot].light
  const [blink, setBlink] = useState(false)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let alive = true
    let t: ReturnType<typeof setTimeout>
    const loop = () => {
      t = setTimeout(
        () => {
          if (!alive) return
          setBlink(true)
          setTimeout(() => alive && setBlink(false), 140)
          loop()
        },
        2800 + Math.random() * 2600,
      )
    }
    loop()
    return () => {
      alive = false
      clearTimeout(t)
    }
  }, [])

  useEffect(() => {
    if (state !== 'thinking') return
    const i = setInterval(() => setTick((n) => n + 1), 380)
    return () => clearInterval(i)
  }, [state])

  const height = (size * ART.h) / ART.w
  const body = bot === 'lead' ? (size > 140 ? LEAD_BIG : LEAD) : TEAM
  return (
    <View style={{ width: size, height }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Image source={body} style={{ position: 'absolute', width: size, height }} resizeMode="contain" />
      <Svg width={size} height={height} viewBox={`0 0 ${ART.w} ${ART.h}`} style={{ position: 'absolute' }}>
        <Face bot={bot} L={L} state={state} blink={blink} tick={tick} />
      </Svg>
      {carry ? <Rider source={carry} k={size / ART.w} /> : null}
    </View>
  )
}

/**
 * The picture crossing the glass. It is clipped to the glass, so it comes out from behind the rim on the
 * left and goes in behind it on the right. It stays in the middle when the phone asks for less motion.
 */
function Rider({ source, k }: { source: ImageSourcePropType; k: number }) {
  // Made once and never replaced: state, not a ref, because the style reads it while rendering.
  const [along] = useState(() => new Animated.Value(0.5))
  useEffect(() => {
    let alive = true
    let loop: Animated.CompositeAnimation | undefined
    void AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((still) => {
        if (!alive || still) return
        along.setValue(0)
        loop = Animated.loop(
          Animated.timing(along, {
            toValue: 1,
            duration: CROSSING_MS,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: Platform.OS !== 'web',
          }),
        )
        loop.start()
      })
    return () => {
      alive = false
      loop?.stop()
    }
  }, [along])

  const width = GLASS.w * k
  const height = GLASS.h * k
  const d = RIDER * k
  return (
    <View
      style={{
        position: 'absolute',
        left: GLASS.x * k,
        top: GLASS.y * k,
        width,
        height,
        borderRadius: GLASS.r * k,
        overflow: 'hidden',
      }}
    >
      <Animated.Image
        source={source}
        style={{
          position: 'absolute',
          top: (height - d) / 2,
          width: d,
          height: d,
          transform: [{ translateX: along.interpolate({ inputRange: [0, 1], outputRange: [-d, width] }) }],
        }}
      />
    </View>
  )
}

function Face({
  bot,
  L,
  state,
  blink,
  tick,
}: {
  bot: BotId
  L: string
  state: BotState
  blink: boolean
  tick: number
}) {
  if (bot === 'chart') {
    const dx = state === 'thinking' ? [-120, 60, 140, -40][tick % 4]! : 0
    const dy = state === 'thinking' ? [40, -60, 30, -20][tick % 4]! : 0
    return (
      <G>
        <Line x1={C.x - 380} y1={C.y + dy} x2={C.x + 380} y2={C.y + dy} stroke={L} strokeWidth={16} opacity={0.85} />
        <Line x1={C.x + dx} y1={C.y - 270} x2={C.x + dx} y2={C.y + 270} stroke={L} strokeWidth={16} opacity={0.85} />
        <Circle cx={C.x + dx} cy={C.y + dy} r={56} fill="none" stroke={L} strokeWidth={12} />
        <Circle cx={C.x + dx} cy={C.y + dy} r={24} fill="#DBE9FF" />
      </G>
    )
  }
  if (bot === 'news') {
    const off = state === 'thinking' ? (tick * 46) % 200 : 0
    return (
      <Line
        x1={C.x - 300}
        y1={C.y}
        x2={C.x + 300}
        y2={C.y}
        stroke={L}
        strokeWidth={26}
        strokeLinecap="round"
        strokeDasharray="90 44 22 44"
        strokeDashoffset={off}
      />
    )
  }
  if (bot === 'bull' || bot === 'bear') {
    const up = bot === 'bull'
    const tri = (x: number) => (
      <Polygon
        key={x}
        points={
          up
            ? `${x},${C.y - 68} ${x + 78},${C.y + 62} ${x - 78},${C.y + 62}`
            : `${x - 78},${C.y - 62} ${x + 78},${C.y - 62} ${x},${C.y + 68}`
        }
        fill={L}
        stroke={L}
        strokeWidth={30}
        strokeLinejoin="round"
      />
    )
    return <G>{[tri(C.x - 178), tri(C.x + 178)]}</G>
  }
  // Pill eyes: the lead and Crowd.
  if (state === 'for') {
    const arc = (x: number) => (
      <Path
        key={x}
        d={`M${x - 70} ${C.y + 30} Q ${x} ${C.y - 100} ${x + 70} ${C.y + 30}`}
        stroke={L}
        strokeWidth={44}
        strokeLinecap="round"
        fill="none"
      />
    )
    return <G>{[arc(C.x - 178), arc(C.x + 178)]}</G>
  }
  const h = blink ? 24 : state === 'against' ? 90 : 216
  const look =
    state === 'thinking'
      ? (
          [
            [-40, -40],
            [40, -40],
            [0, -60],
            [-30, 0],
          ] as const
        )[tick % 4]!
      : bot === 'crowd'
        ? (
            [
              [-50, 0],
              [50, 0],
            ] as const
          )[Math.floor(tick / 3) % 2]!
        : ([0, 0] as const)
  const pill = (x: number) => (
    <Rect
      key={x}
      x={x - 68 + look[0]}
      y={C.y - h / 2 + look[1]}
      width={136}
      height={h}
      rx={Math.min(68, h / 2)}
      fill={L}
    />
  )
  return (
    <G>
      <G opacity={0.25}>
        <Rect
          x={C.x - 178 - 84 + look[0]}
          y={C.y - h / 2 - 16 + look[1]}
          width={168}
          height={h + 32}
          rx={84}
          fill={L}
        />
        <Rect
          x={C.x + 178 - 84 + look[0]}
          y={C.y - h / 2 - 16 + look[1]}
          width={168}
          height={h + 32}
          rx={84}
          fill={L}
        />
      </G>
      {[pill(C.x - 178), pill(C.x + 178)]}
      {!blink && state !== 'against' ? (
        <G>
          <Circle cx={C.x - 200 + look[0]} cy={C.y - 52 + look[1]} r={24} fill="#FFFFFF" opacity={0.9} />
          <Circle cx={C.x + 156 + look[0]} cy={C.y - 52 + look[1]} r={24} fill="#FFFFFF" opacity={0.9} />
        </G>
      ) : null}
    </G>
  )
}

/** The analyst for a desk note. */
export const botFor = (who: 'chart' | 'news' | 'crowd'): BotId => who
