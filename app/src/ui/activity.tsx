import Ionicons from '@expo/vector-icons/Ionicons'
import * as WebBrowser from 'expo-web-browser'
import type { ComponentProps } from 'react'
import { Pressable, Text, View } from 'react-native'

import { checkWords, storyLabel, type ActivityKind, type ActivityRow } from '@/lib/activity'
import { when } from '@/lib/format'
import type { EventStory } from '@/lib/types'

import { Rating } from './blip'
import { Muted } from './kit'
import {
  AMBER,
  AMBER_SOFT,
  BLUE,
  BLUE_SOFT,
  FONT,
  GREEN,
  GREEN_SOFT,
  INK,
  LIME_INK,
  LIME_SOFT,
  LINE,
  MUTED,
  RED,
  RED_SOFT,
  SURFACE,
  SURFACE_2,
} from './theme'

type Icon = ComponentProps<typeof Ionicons>['name']

/** Each kind of row has its own mark, so the list reads at a glance: a trade, a story, you, a note, a problem. */
const MARK: Record<Exclude<ActivityKind, 'story'>, { icon: Icon; ink: string; soft: string }> = {
  trade: { icon: 'swap-horizontal', ink: BLUE, soft: BLUE_SOFT },
  you: { icon: 'person', ink: LIME_INK, soft: LIME_SOFT },
  note: { icon: 'options-outline', ink: MUTED, soft: SURFACE },
  problem: { icon: 'alert', ink: RED, soft: RED_SOFT },
}

/** A story's mark follows the check: green when it set the rule off, amber when unsure, gray for a no. */
const storyMark = (s: EventStory): { icon: Icon; ink: string; soft: string } =>
  s.verdict === 'yes'
    ? { icon: 'newspaper', ink: GREEN, soft: GREEN_SOFT }
    : s.verdict === 'unsure'
      ? { icon: 'newspaper-outline', ink: AMBER, soft: AMBER_SOFT }
      : { icon: 'newspaper-outline', ink: MUTED, soft: SURFACE }

/** How sure the check was, as a bar, with a tick where the rule's bar is. */
function Sure({ story, ink }: { story: EventStory; ink: string }) {
  if (story.prob == null) return null
  const sure = Math.max(0, Math.min(1, story.prob))
  const need = Math.max(0, Math.min(1, story.need))
  return (
    <View
      style={{ height: 10, justifyContent: 'center' }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={{ height: 4, borderRadius: 2, backgroundColor: SURFACE_2, overflow: 'hidden' }}>
        <View style={{ width: `${sure * 100}%`, height: 4, borderRadius: 2, backgroundColor: ink }} />
      </View>
      <View
        style={{
          position: 'absolute',
          left: `${need * 100}%`,
          width: 2,
          height: 10,
          marginLeft: -1,
          borderRadius: 1,
          backgroundColor: INK,
        }}
      />
    </View>
  )
}

function Story({ row, story }: { row: ActivityRow; story: EventStory }) {
  const from = story.kind === 'post_match' && story.author ? `@${story.author.replace(/^@/, '')}` : story.source
  const ink = storyMark(story).ink
  return (
    <View style={{ flex: 1, gap: 6 }}>
      <Muted>
        {storyLabel(story)}
        {from ? `, ${from}` : ''}
      </Muted>
      <Text style={{ color: INK, fontSize: 15.5, lineHeight: 21, fontFamily: FONT.semi }} numberOfLines={3}>
        {story.title}
      </Text>
      <Sure story={story} ink={ink} />
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <Text style={{ color: ink === MUTED ? INK : ink, fontSize: 13.5, fontWeight: '600', flexShrink: 1 }}>
          {checkWords(story)}
        </Text>
        {story.score != null ? <Rating coin={{ signal: story.signal, score: story.score }} /> : null}
      </View>
      <Muted>
        {when(row.ts)}
        {row.times > 1 ? `, checked ${row.times} times` : ''}
      </Muted>
    </View>
  )
}

function Plain({ row }: { row: ActivityRow }) {
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <Text style={{ color: INK, fontSize: 15.5, lineHeight: 21, fontWeight: row.kind === 'trade' ? '600' : '400' }}>
        {row.text}
      </Text>
      <Muted>
        {when(row.ts)}
        {row.times > 1 ? `, ${row.times} times` : ''}
      </Muted>
    </View>
  )
}

/** What a run did, newest first. A row with a link opens it: the story it checked, or what set it off. */
export function Activity({ rows }: { rows: ActivityRow[] }) {
  return (
    <View>
      {rows.map((row, i) => {
        const mark = row.story ? storyMark(row.story) : MARK[row.kind === 'story' ? 'note' : row.kind]
        const body = (
          <>
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: mark.soft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name={mark.icon} size={18} color={mark.ink} />
            </View>
            {row.story ? <Story row={row} story={row.story} /> : <Plain row={row} />}
            {row.url ? <Ionicons name="open-outline" size={17} color={MUTED} style={{ marginTop: 9 }} /> : null}
          </>
        )
        const box = {
          flexDirection: 'row' as const,
          alignItems: 'flex-start' as const,
          gap: 12,
          paddingVertical: 14,
          borderTopWidth: i > 0 ? 1 : 0,
          borderTopColor: LINE,
        }
        const url = row.url
        return url ? (
          <Pressable
            key={row.key}
            accessibilityRole="link"
            accessibilityHint={row.story ? 'Opens the story in your browser' : 'Opens in your browser'}
            onPress={() => void WebBrowser.openBrowserAsync(url).catch(() => undefined)}
            style={({ pressed }) => ({ ...box, opacity: pressed ? 0.6 : 1 })}
          >
            {body}
          </Pressable>
        ) : (
          <View key={row.key} style={box}>
            {body}
          </View>
        )
      })}
    </View>
  )
}
