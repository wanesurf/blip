import Ionicons from '@expo/vector-icons/Ionicons'
import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react'
import { Alert, Linking, Pressable, Text, View, type ScrollView } from 'react-native'

import { api, ApiError } from '@/lib/api'
import { useAuth, useTradingWallet } from '@/lib/auth'
import { ago, errorText, pct, price } from '@/lib/format'
import { COINGECKO_CREDIT, isJoltId } from '@/lib/market-check'
import { followedMarkets } from '@/lib/follow'
import {
  refreshMoney,
  useCoinBriefs,
  useMarkets,
  usePhoenix,
  usePractice,
  useSolana,
  useStoryRead,
} from '@/lib/queries'
import { amountChoices, moneyFor, walletStep, type Money } from '@/lib/setup'
import { phoenixName } from '@/lib/stories'
import type { Built, NewsIdea, StoryHead } from '@/lib/types'
import { AfterhoursCredit, signalLight, signalWord } from '@/ui/blip'
import { StrategyDiagram } from '@/ui/diagram'
import { Button, Choice, Glass, H2, Muted, Notice, Problem, Screen, Segmented, T } from '@/ui/kit'
import { COINGECKO_MARK, CoinGeckoLogo, MarketCheckCard } from '@/ui/market-check'
import { Mascot } from '@/ui/mascot'
import { BLUE, FONT, GLASS_2, INK, ON_GLASS, ON_GLASS_MUTED, SURFACE } from '@/ui/theme'

/**
 * A story, taken from headline to running strategy in three moves, each with one button at the bottom of
 * the screen: the AI reads the story (as the screen opens), draws the strategy as rules you can see, and
 * you start it. None of it needs an account until the last press. Nothing trades until then.
 *
 * A price jolt (a coin moving far more in an hour than it usually does, from CoinGecko's prices) is read
 * the same way. Under every read sits the market check: CoinGecko's figures the AI was given with it.
 *
 * The story itself is at the top in full, with a link to where it was published.
 */

/** Only a web address opens: the link comes from a news feed. */
const webLink = (url?: string) => (url && /^https?:\/\//i.test(url) ? url : null)

/** Opens the story where it was published, or a price move's coin on CoinGecko, in the browser. */
function SourceLink({ url, source, move }: { url: string; source?: string; move: boolean }) {
  const title = move ? 'See the coin on CoinGecko' : source ? `Read the story at ${source}` : 'Read the story'
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityHint="Opens in your browser"
      hitSlop={10}
      onPress={() =>
        void Linking.openURL(url).catch(() => Alert.alert("Couldn't open the link", 'No app on this phone opened it.'))
      }
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: 6,
        minHeight: 32,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Text style={{ color: BLUE, fontSize: 15, fontWeight: '600', flexShrink: 1 }} numberOfLines={1}>
        {title}
      </Text>
      <Ionicons name="open-outline" size={16} color={BLUE} />
    </Pressable>
  )
}

/**
 * The story: its whole headline, what the source wrote under it, and the way to the source. The list hands
 * over the source and link, so they are here while the AI reads; the read brings the rest.
 */
function Headline({
  headline,
  head,
  from,
  move,
}: {
  headline: string | null
  head?: StoryHead
  /** What the list knew of the story before the read came back. */
  from: { source?: string; url?: string }
  move: boolean
}) {
  if (!headline) return null
  const source = head?.source ?? from.source
  const url = webLink(head?.url ?? from.url)
  const credit = move ? COINGECKO_CREDIT : source
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ color: INK, fontSize: 22, lineHeight: 28, fontFamily: FONT.bold }}>{headline}</Text>
      {credit ? (
        <Muted>
          {credit}
          {head ? `, ${ago(head.at)}` : ''}
        </Muted>
      ) : null}
      {head?.summary ? <T style={{ fontSize: 15.5, lineHeight: 23 }}>{head.summary}</T> : null}
      {url ? <SourceLink url={url} source={source} move={move} /> : null}
    </View>
  )
}

/**
 * The glass while the AI works: the robot thinking, and what it's doing. With `coingecko`, CoinGecko's
 * figures are part of what it reads: its mark crosses the robot's glass, and its logo sits under the words.
 */
function Working({ title, detail, coingecko = false }: { title: string; detail: string; coingecko?: boolean }) {
  return (
    <Glass style={{ alignItems: 'center', paddingVertical: 28 }}>
      <Mascot bot="news" state="thinking" size={92} carry={coingecko ? COINGECKO_MARK : undefined} />
      <Text style={{ color: ON_GLASS, fontSize: 18, fontFamily: FONT.bold, textAlign: 'center' }}>{title}</Text>
      <Text style={{ color: ON_GLASS_MUTED, fontSize: 14, lineHeight: 20, textAlign: 'center' }}>{detail}</Text>
      {coingecko ? <CoinGeckoLogo /> : null}
    </Glass>
  )
}

/** What the AI made of the story, on glass. */
function Read({ idea, name, move = false }: { idea: NewsIdea; name?: string | null; move?: boolean }) {
  const market = idea.markets.find((m) => m.marketKey === idea.marketKey) ?? idea.markets[0]
  const light = signalLight(idea.read)
  const sure = idea.confidence
  return (
    <Glass>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Mascot
          bot={idea.read === 'bullish' ? 'bull' : idea.read === 'bearish' ? 'bear' : 'news'}
          state={idea.read === 'neutral' ? 'neutral' : 'for'}
          size={52}
        />
        <View style={{ flex: 1 }}>
          <Text style={{ color: light, fontSize: 26, lineHeight: 30, fontFamily: FONT.heavy }}>
            {signalWord(idea.read)}
            {name ? <Text style={{ color: ON_GLASS }}> for {name}</Text> : null}
          </Text>
          {market ? (
            <Text style={{ color: ON_GLASS_MUTED, fontSize: 13.5, lineHeight: 19 }}>
              {price(market.price)}
              {market.moveSinceNewsPct != null
                ? `, ${pct(market.moveSinceNewsPct)} since ${move ? 'the move was seen' : 'the story'}`
                : ''}
            </Text>
          ) : null}
        </View>
      </View>
      <Text style={{ color: ON_GLASS, fontSize: 15.5, lineHeight: 23 }}>{idea.analysis}</Text>
      {sure != null ? (
        <View style={{ gap: 6 }} accessible accessibilityLabel={`The AI's confidence: ${sure} of 100`}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ color: ON_GLASS_MUTED, fontSize: 13 }}>How sure the AI is</Text>
            <Text style={{ color: ON_GLASS, fontSize: 13, fontWeight: '600' }}>{sure} of 100</Text>
          </View>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: GLASS_2, overflow: 'hidden' }}>
            <View
              style={{
                width: `${Math.max(0, Math.min(100, sure))}%`,
                height: 6,
                borderRadius: 3,
                backgroundColor: light,
              }}
            />
          </View>
        </View>
      ) : null}
    </Glass>
  )
}

/** Everything after the read: the strategy in words, its rules as a diagram, and starting it. */
function Plan({
  itemId,
  coin,
  idea,
  name,
  move,
  above,
  refreshing,
  onRefresh,
  onStale,
}: {
  itemId: string
  coin?: string
  idea: NewsIdea
  name?: string | null
  /** A price jolt, not a story. */
  move: boolean
  /** The headline and the read, shown above. */
  above: ReactNode
  refreshing: boolean
  onRefresh: () => void
  /** Reads the story again and shows that read. */
  onStale: () => Promise<unknown>
}) {
  const auth = useAuth()
  const wallet = useTradingWallet()
  const practice = usePractice()
  const solana = useSolana()
  const phoenix = usePhoenix()
  const step = walletStep(wallet.address, solana.data, phoenix.data)
  const money = useMemo(() => moneyFor(practice.data, step, phoenix.data), [practice.data, step, phoenix.data])

  const [built, setBuilt] = useState<Built | null>(null)
  const [kind, setKind] = useState<Money>('practice')
  const [amount, setAmount] = useState<number | null>(null)
  const [busy, setBusy] = useState<'build' | 'start' | null>(null)
  const [error, setError] = useState<string | null>(null)

  const scroller = useRef<ComponentRef<typeof ScrollView>>(null)
  const rulesAt = useRef(0)
  const toRules = () => setTimeout(() => scroller.current?.scrollTo({ y: rulesAt.current - 8, animated: true }), 60)

  const signIn = () => router.push({ pathname: '/sign-in', params: { why: 'start' } })

  const max = money[kind].maxUsd
  const choices = amountChoices(max)
  const chosen =
    amount != null && choices.includes(amount)
      ? amount
      : (choices.find((c) => c >= 50) ?? choices[choices.length - 1] ?? null)
  const blocked = money[kind].why

  async function build() {
    setError(null)
    setBusy('build')
    toRules()
    try {
      // Asked with the same coin as the read, which is how Afterhours finds it.
      setBuilt(await api.buildStory(itemId, coin, idea.createdAt))
      toRules()
    } catch (e) {
      if (e instanceof ApiError && e.status === 410) {
        // Afterhours no longer has the read that's on screen (it was read again, or the server
        // restarted). Show the current one: what gets built must be what the person read.
        await onStale()
        return
      }
      // An Afterhours that still wants an account for this step.
      if (e instanceof ApiError && e.status === 401 && !auth.signedIn) return signIn()
      setError(errorText(e))
    } finally {
      setBusy(null)
    }
  }

  async function start(usd: number) {
    if (!built) return
    setError(null)
    setBusy('start')
    try {
      const run = await api.start(built.strategy, usd, kind === 'real')
      void refreshMoney()
      router.replace({ pathname: '/run/[id]', params: { id: run.id } })
    } catch (e) {
      setError(errorText(e))
      void refreshMoney()
    } finally {
      setBusy(null)
    }
  }

  function pressStart() {
    if (chosen == null) return
    if (kind === 'practice') return void start(chosen)
    Alert.alert(
      `Start with $${chosen} of real money?`,
      `Afterhours moves $${chosen} from your wallet into Phoenix and trades ${name ?? 'it'} by these rules. You can lose money. You can stop the run at any time.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: `Start with $${chosen}`, onPress: () => void start(chosen) },
      ],
    )
  }

  // The one next step, and one line about it.
  const dock = !built ? (
    <>
      <Button
        title={busy === 'build' ? 'Drawing the rules…' : 'Draw the rules'}
        busy={busy === 'build'}
        onPress={build}
      />
      <Muted className="text-center">
        {busy === 'build'
          ? 'Up to a minute. Stay on this screen.'
          : 'The AI turns the strategy into exact rules you can run. Nothing trades yet.'}
      </Muted>
    </>
  ) : !auth.signedIn ? (
    <>
      <Button title="Sign in to start it" onPress={signIn} />
      <Muted className="text-center">Free, and it starts with practice money. Nothing is at risk.</Muted>
    </>
  ) : (
    <>
      <Button
        title={
          busy === 'start'
            ? 'Starting…'
            : chosen != null && !blocked
              ? `Start with $${chosen}${kind === 'practice' ? ' practice money' : ' real money'}`
              : 'Start'
        }
        busy={busy === 'start'}
        disabled={chosen == null || blocked != null}
        onPress={pressStart}
      />
      <Muted className="text-center">
        {kind === 'practice'
          ? 'Pretend dollars at real prices. You can stop it at any time.'
          : 'Real money on Phoenix. You can lose it. You can stop the run at any time.'}
      </Muted>
    </>
  )

  return (
    <Screen dock={dock} scroller={scroller} refreshing={refreshing} onRefresh={built || busy ? undefined : onRefresh}>
      {above}

      <View style={{ gap: 8 }}>
        <H2>The strategy</H2>
        <T style={{ fontSize: 16, lineHeight: 24 }}>{idea.strategy}</T>
        <Muted>Drafted by AI from this {move ? 'price move' : 'story'}. It can be wrong.</Muted>
        <AfterhoursCredit />
      </View>

      <View onLayout={(e) => (rulesAt.current = e.nativeEvent.layout.y)} style={{ gap: 16 }}>
        {busy === 'build' ? (
          <Working title="Drawing the rules" detail={`Entry, stop and exits for ${name ?? 'the trade'} on Phoenix.`} />
        ) : built ? (
          <>
            <Glass>
              <Text style={{ color: ON_GLASS, fontSize: 20, lineHeight: 25, fontFamily: FONT.bold }}>
                {built.strategy.name}
              </Text>
              {built.diagram ? (
                <StrategyDiagram diagram={built.diagram} />
              ) : (
                <Text style={{ color: ON_GLASS, fontSize: 15, lineHeight: 22 }}>{built.rationale}</Text>
              )}
            </Glass>

            {auth.signedIn ? (
              <View style={{ gap: 12 }}>
                <H2>Run it with</H2>
                <Segmented<Money>
                  options={[
                    { label: 'Practice money', value: 'practice' },
                    { label: 'Real money', value: 'real' },
                  ]}
                  value={kind}
                  onChange={(k) => {
                    setKind(k)
                    setAmount(null)
                    setError(null)
                  }}
                />
                {blocked ? (
                  <Notice tone="info">
                    <T>{blocked}</T>
                    {kind === 'real' ? (
                      <Button small kind="secondary" title="Open Wallet" onPress={() => router.push('/wallet')} />
                    ) : null}
                  </Notice>
                ) : choices.length === 0 ? (
                  <Muted>You need at least $10 to start a run.</Muted>
                ) : (
                  <View style={{ backgroundColor: SURFACE, borderRadius: 22, padding: 10 }}>
                    <Choice<number>
                      options={choices.map((c) => ({ label: `$${c}`, value: c }))}
                      value={chosen ?? choices[0]!}
                      onChange={setAmount}
                    />
                  </View>
                )}
                {kind === 'real' && !blocked ? (
                  <Muted>You have ${max.toLocaleString('en-US')} to use, in your wallet and on Phoenix.</Muted>
                ) : null}
              </View>
            ) : null}
          </>
        ) : null}
        {error ? (
          <Notice>
            <T>{error}</T>
          </Notice>
        ) : null}
      </View>
    </Screen>
  )
}

export default function StoryScreen() {
  const params = useLocalSearchParams<{ id: string; coin?: string; headline?: string; source?: string; url?: string }>()
  const itemId = String(params.id)
  const coin = params.coin ? String(params.coin).toUpperCase() : undefined
  const read = useStoryRead(itemId, coin)
  const idea = read.data?.idea
  const head = read.data?.item
  const headline = head?.headline ?? (params.headline ? String(params.headline) : null)
  // The coin by the name Phoenix lists it (the news can call it something else: crude is CL there).
  const name = phoenixName(idea?.marketKey) ?? idea?.coin ?? coin
  const move = isJoltId(itemId)
  // Whether CoinGecko's figures go into this read, known before it comes back: a price move is found in
  // them, and a story's coin has them when CoinGecko lists it (it has none for oil, gold or currencies).
  const markets = useMarkets()
  const briefs = useCoinBriefs()
  const market = coin ? followedMarkets([coin], markets.data ?? [])[0] : undefined
  const coingecko = move || Boolean(market && briefs.data?.[market.instrumentKey])

  // The read can be older than the screen; "x ago" keeps up.
  const [, tick] = useState(0)
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 30_000)
    return () => clearInterval(t)
  }, [])

  const top = (
    <Headline
      headline={headline}
      head={head}
      from={{
        source: params.source ? String(params.source) : undefined,
        url: params.url ? String(params.url) : undefined,
      }}
      move={move}
    />
  )

  if (idea?.strategy)
    return (
      // A new read is a new strategy: nothing built for the old one carries over.
      <Plan
        key={idea.createdAt}
        itemId={itemId}
        coin={coin}
        idea={idea}
        name={name}
        move={move}
        refreshing={read.isRefetching}
        onRefresh={() => void read.refetch()}
        onStale={() => read.refetch()}
        above={
          <>
            {top}
            <Read idea={idea} name={name} move={move} />
            {idea.check ? <MarketCheckCard check={idea.check} /> : null}
          </>
        }
      />
    )

  return (
    <Screen
      dock={idea ? <Button kind="secondary" title="Back to the news" onPress={() => router.back()} /> : undefined}
    >
      {top}
      {read.isLoading ? (
        <Working
          title={`Reading the ${move ? 'move' : 'story'}${coin ? ` for ${coin}` : ''}`}
          detail={
            move
              ? "The AI checks it against the coin's week and the forecast. A few seconds."
              : 'The AI checks it against the price, the market and the forecast. A few seconds.'
          }
          coingecko={coingecko}
        />
      ) : read.error ? (
        <Problem error={read.error} onRetry={() => void read.refetch()} />
      ) : idea ? (
        <>
          <Read idea={idea} name={name} move={move} />
          <Notice tone="warn">
            <T style={{ fontFamily: FONT.bold, fontSize: 17 }}>No trade on this one</T>
            <T>{idea.waitFor ?? `The read found nothing worth trading in this ${move ? 'price move' : 'story'}.`}</T>
          </Notice>
          <AfterhoursCredit />
          {idea.check ? <MarketCheckCard check={idea.check} /> : null}
        </>
      ) : null}
    </Screen>
  )
}
