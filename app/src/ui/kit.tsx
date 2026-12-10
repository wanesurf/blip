import * as Haptics from 'expo-haptics'
import { useRef, type ComponentRef, type ReactNode, type RefObject } from 'react'
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View, type ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import {
  AMBER,
  AMBER_SOFT,
  BG,
  BLUE,
  BLUE_SOFT,
  FONT,
  GLASS,
  GREEN,
  GREEN_SOFT,
  INK,
  LIME,
  LIME_INK,
  LINE,
  MUTED,
  R,
  RED,
  RED_SOFT,
  SURFACE,
  SURFACE_2,
} from './theme'

/**
 * Blip's few building blocks: white screens, soft gray cards with round corners, pill buttons (blue
 * for the one next step, gray for the rest), small rounded tags, and a bar pinned to the bottom of a
 * screen for its main button. Plain words, no decoration.
 */

export { SURFACE }

export function Screen({
  children,
  top = false,
  refreshing = false,
  onRefresh,
  follow = false,
  dock,
  scroller,
}: {
  children: ReactNode
  /** Pad for the status bar (screens without a header). */
  top?: boolean
  /** Scroll to the bottom whenever the content grows (step-by-step screens). */
  follow?: boolean
  refreshing?: boolean
  onRefresh?: () => void
  /** The screen's one next step, pinned under the content where a thumb reaches it. */
  dock?: ReactNode
  /** For a screen that scrolls itself to something it just added. */
  scroller?: RefObject<ComponentRef<typeof ScrollView> | null>
}) {
  const insets = useSafeAreaInsets()
  const own = useRef<ComponentRef<typeof ScrollView>>(null)
  const ref = scroller ?? own
  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      <ScrollView
        ref={ref}
        onContentSizeChange={follow ? () => ref.current?.scrollToEnd({ animated: true }) : undefined}
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: top ? insets.top + 12 : 12,
          paddingBottom: dock ? 24 : insets.bottom + 32,
          paddingHorizontal: 20,
          gap: 16,
        }}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={BLUE}
              colors={[BLUE]}
              progressBackgroundColor={BG}
            />
          ) : undefined
        }
      >
        {children}
      </ScrollView>
      {dock ? <Dock>{dock}</Dock> : null}
    </View>
  )
}

/** The bar pinned to the bottom of a screen: its main button, and one line about it. */
export function Dock({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets()
  return (
    <View
      style={{
        backgroundColor: BG,
        borderTopWidth: 1,
        borderTopColor: LINE,
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: Math.max(insets.bottom, 8) + 8,
        gap: 8,
      }}
    >
      {children}
    </View>
  )
}

export function T({
  children,
  className = '',
  style,
  lines,
}: {
  children: ReactNode
  className?: string
  style?: object
  lines?: number
}) {
  return (
    <Text className={`text-[15px] leading-[21px] ${className}`} style={[{ color: INK }, style]} numberOfLines={lines}>
      {children}
    </Text>
  )
}

export function Muted({
  children,
  className = '',
  lines,
}: {
  children: ReactNode
  className?: string
  lines?: number
}) {
  return (
    <Text className={`text-[13px] leading-[18px] ${className}`} style={{ color: MUTED }} numberOfLines={lines}>
      {children}
    </Text>
  )
}

export function H1({ children }: { children: ReactNode }) {
  return <Text style={{ color: INK, fontSize: 32, lineHeight: 36, fontFamily: FONT.heavy }}>{children}</Text>
}

export function H2({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <View className="mt-2 flex-row items-center justify-between">
      <Text style={{ color: INK, fontSize: 19, lineHeight: 24, fontFamily: FONT.bold }}>{children}</Text>
      {right}
    </View>
  )
}

/** A big figure: money, mostly. */
export function Figure({ children, color = INK, size = 40 }: { children: ReactNode; color?: string; size?: number }) {
  return (
    <Text style={{ color, fontSize: size, lineHeight: size * 1.1, fontFamily: FONT.heavy }} numberOfLines={1}>
      {children}
    </Text>
  )
}

export function Card({
  children,
  onPress,
  style,
  accent,
}: {
  children: ReactNode
  onPress?: () => void
  style?: ViewStyle
  accent?: string
}) {
  const box: ViewStyle = {
    backgroundColor: accent ?? SURFACE,
    borderRadius: R.card,
    padding: 16,
    gap: 10,
    ...style,
  }
  if (!onPress) return <View style={box}>{children}</View>
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ ...box, opacity: pressed ? 0.75 : 1 })}>
      {children}
    </Pressable>
  )
}

/** The robot's screen: the dark panel that holds what the AI made (its read, its diagram). */
export function Glass({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={{ backgroundColor: GLASS, borderRadius: 26, padding: 18, gap: 12, ...style }}>{children}</View>
}

export function Row({ children, style, gap = 8 }: { children: ReactNode; style?: ViewStyle; gap?: number }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap, ...style }}>{children}</View>
}

type Kind = 'primary' | 'secondary' | 'danger' | 'quiet' | 'light'

/** A full-width button. One `primary` per screen: it is the next step. */
export function Button({
  title,
  onPress,
  kind = 'primary',
  busy = false,
  disabled = false,
  small = false,
  icon,
}: {
  title: string
  onPress: () => void | Promise<unknown>
  /** A small mark before the title, such as a sign-in provider's logo. */
  icon?: ReactNode
  /** `light` is the main button on glass (white, dark text). */
  kind?: Kind
  busy?: boolean
  disabled?: boolean
  small?: boolean
}) {
  const bg =
    kind === 'primary'
      ? BLUE
      : kind === 'light'
        ? '#FFFFFF'
        : kind === 'secondary'
          ? SURFACE_2
          : kind === 'danger'
            ? RED_SOFT
            : 'transparent'
  const fg = kind === 'primary' ? '#FFFFFF' : kind === 'danger' ? RED : kind === 'quiet' ? MUTED : INK
  const off = disabled || busy
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: off, busy }}
      disabled={off}
      onPress={() => {
        void Haptics.selectionAsync().catch(() => undefined)
        void onPress()
      }}
      style={({ pressed }) => ({
        minHeight: small ? 44 : 56,
        paddingHorizontal: small ? 18 : 22,
        backgroundColor: bg,
        borderRadius: R.pill,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
        gap: 8,
        opacity: off ? 0.45 : pressed ? 0.8 : 1,
      })}
    >
      {busy ? <ActivityIndicator size="small" color={fg} /> : (icon ?? null)}
      <Text style={{ color: fg, fontSize: small ? 15 : 17, fontFamily: FONT.semi }} numberOfLines={1}>
        {title}
      </Text>
    </Pressable>
  )
}

/** A round button with only an icon in it. Always has a spoken label. */
export function IconButton({ label, onPress, children }: { label: string; onPress: () => void; children: ReactNode }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 46,
        height: 46,
        borderRadius: 23,
        backgroundColor: SURFACE,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.7 : 1,
      })}
    >
      {children}
    </Pressable>
  )
}

/** A message on a tinted card: something went wrong, or needs a decision. */
export function Notice({ children, tone = 'bad' }: { children: ReactNode; tone?: 'bad' | 'warn' | 'info' }) {
  return (
    <View
      style={{
        backgroundColor: tone === 'bad' ? RED_SOFT : tone === 'warn' ? AMBER_SOFT : BLUE_SOFT,
        borderRadius: 16,
        padding: 14,
        gap: 10,
      }}
    >
      {children}
    </View>
  )
}

/** `blip` is the robot's green: practice money, and what is Blip's own. */
export type Tone = 'good' | 'warn' | 'bad' | 'info' | 'blip' | 'plain'
export const toneColor = (t: Tone) =>
  t === 'good'
    ? GREEN
    : t === 'warn'
      ? AMBER
      : t === 'bad'
        ? RED
        : t === 'info'
          ? BLUE
          : t === 'blip'
            ? LIME_INK
            : MUTED
const toneSoft = (t: Tone) =>
  t === 'good'
    ? GREEN_SOFT
    : t === 'warn'
      ? AMBER_SOFT
      : t === 'bad'
        ? RED_SOFT
        : t === 'info'
          ? BLUE_SOFT
          : t === 'blip'
            ? LIME
            : SURFACE_2

export function Tag({ children, tone = 'plain' }: { children: ReactNode; tone?: Tone }) {
  const c = toneColor(tone)
  return (
    <View
      style={{
        backgroundColor: toneSoft(tone),
        borderRadius: R.pill,
        paddingHorizontal: 9,
        paddingVertical: 3,
        alignSelf: 'flex-start',
      }}
    >
      <Text style={{ color: c, fontSize: 12, fontWeight: '600' }}>{children}</Text>
    </View>
  )
}

/** A row of choices; one is on. Sits on a card. */
export function Choice<V extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { label: string; value: V; disabled?: boolean }[]
  value: V
  onChange: (v: V) => void
}) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map((o) => {
        const on = o.value === value
        return (
          <Pressable
            key={String(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected: on, disabled: o.disabled }}
            disabled={o.disabled}
            onPress={() => onChange(o.value)}
            style={{
              minHeight: 46,
              minWidth: 64,
              paddingHorizontal: 18,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: R.pill,
              backgroundColor: on ? INK : BG,
              opacity: o.disabled ? 0.4 : 1,
            }}
          >
            <Text style={{ color: on ? '#FFFFFF' : INK, fontSize: 15, fontFamily: FONT.semi }}>{o.label}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

/** Two or three views of one screen, side by side across its width. */
export function Segmented<V extends string>({
  options,
  value,
  onChange,
}: {
  options: { label: string; value: V }[]
  value: V
  onChange: (v: V) => void
}) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: SURFACE, borderRadius: R.pill, padding: 4 }}>
      {options.map((o) => {
        const on = o.value === value
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            style={{
              flex: 1,
              minHeight: 44,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: R.pill,
              backgroundColor: on ? BG : 'transparent',
            }}
          >
            <Text style={{ color: on ? INK : MUTED, fontSize: 15, fontFamily: FONT.semi }}>{o.label}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <Row style={{ paddingVertical: 24, justifyContent: 'center' }}>
      <ActivityIndicator color={BLUE} />
      <Muted>{label}</Muted>
    </Row>
  )
}

export function Problem({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const text = error instanceof Error ? error.message : 'Something went wrong.'
  return (
    <Card accent={RED_SOFT}>
      <T>{text}</T>
      {onRetry ? <Button small kind="secondary" title="Try again" onPress={onRetry} /> : null}
    </Card>
  )
}

/** Nothing here yet: what would put something here, and the button that does it. */
export function Empty({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <View style={{ backgroundColor: SURFACE, borderRadius: R.card, padding: 18, gap: 14 }}>
      <Text style={{ color: MUTED, fontSize: 15, lineHeight: 22 }}>{children}</Text>
      {action}
    </View>
  )
}
