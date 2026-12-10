import * as Clipboard from 'expo-clipboard'
import { router } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { useState, type ReactNode } from 'react'
import { Alert, Text, View } from 'react-native'

import { useAuth, useTradingWallet } from '@/lib/auth'
import { SITE_URL } from '@/lib/config'
import { errorText, isCancel, short, usd } from '@/lib/format'
import { refreshMoney, usePhoenix, usePractice, useSolana } from '@/lib/queries'
import { fundingNeeds, realMoneyUsd, walletStep, type WalletStep } from '@/lib/setup'
import { Button, Card, Empty, Figure, H1, H2, Loading, Muted, Notice, Problem, Row, Screen, T, Tag } from '@/ui/kit'
import { AfterhoursCredit } from '@/ui/blip'
import { AMBER_SOFT, BLUE, FONT, GREEN, INK, LIME_SOFT, SURFACE_2 } from '@/ui/theme'

/**
 * Wallet: your practice money, and the three steps to real money. The wallet is your own (Privy makes it
 * when you sign in, the same one as on afterhouragent.xyz). Afterhours is only allowed to trade from it.
 */

const ORDER: WalletStep[] = ['create', 'allow', 'fund', 'ready']

function Step({
  n,
  title,
  at,
  step,
  children,
}: {
  n: number
  title: string
  at: WalletStep
  step: WalletStep
  children: ReactNode
}) {
  const done = ORDER.indexOf(step) > ORDER.indexOf(at)
  const active = step === at
  return (
    <Card style={{ opacity: done || active ? 1 : 0.5 }}>
      <Row gap={12}>
        <View
          style={{
            width: 28,
            height: 28,
            borderRadius: 14,
            backgroundColor: done ? GREEN : active ? BLUE : SURFACE_2,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ color: done || active ? '#FFFFFF' : INK, fontFamily: FONT.bold, fontSize: 13 }}>
            {done ? '✓' : n}
          </Text>
        </View>
        <T style={{ fontWeight: '700' }}>{title}</T>
      </Row>
      {active ? children : null}
    </Card>
  )
}

function Address({ address }: { address: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <Row gap={10}>
      <View style={{ flex: 1 }}>
        <Muted>Your wallet on Solana</Muted>
        <T style={{ fontWeight: '700' }}>{short(address)}</T>
      </View>
      <Button
        small
        kind="secondary"
        title={copied ? 'Copied' : 'Copy address'}
        onPress={async () => {
          await Clipboard.setStringAsync(address)
          setCopied(true)
          setTimeout(() => setCopied(false), 2_000)
        }}
      />
    </Row>
  )
}

export default function WalletScreen() {
  const auth = useAuth()
  const wallet = useTradingWallet()
  const practice = usePractice()
  const solana = useSolana()
  const phoenix = usePhoenix()
  const [busy, setBusy] = useState<'create' | 'allow' | 'out' | null>(null)
  const [error, setError] = useState<string | null>(null)

  const step = walletStep(wallet.address, solana.data, phoenix.data)
  // 501: this Afterhours doesn't have real-money trading switched on.
  const closed = (solana.error as { status?: number } | null)?.status === 501
  const needs = fundingNeeds(solana.data, phoenix.data)

  const run = async (what: NonNullable<typeof busy>, fn: () => Promise<unknown>) => {
    setBusy(what)
    setError(null)
    try {
      await fn()
    } catch (e) {
      if (!isCancel(e)) setError(errorText(e))
    } finally {
      setBusy(null)
      void refreshMoney()
    }
  }

  const signOut = () =>
    Alert.alert('Sign out?', 'This phone stops getting your notifications. Your runs keep going.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => void run('out', auth.signOut) },
    ])

  if (!auth.signedIn)
    return (
      <Screen top>
        <H1>Wallet</H1>
        <Empty
          action={
            <Button title="Sign in" onPress={() => router.push({ pathname: '/sign-in', params: { why: 'account' } })} />
          }
        >
          Your practice money and your trading wallet live on your Afterhours account. Signing in is free, and a new
          account starts with practice money to run strategies at real prices.
        </Empty>
      </Screen>
    )

  const p = practice.data
  return (
    <Screen top refreshing={solana.isRefetching || phoenix.isRefetching} onRefresh={() => void refreshMoney()}>
      <H1>Wallet</H1>

      <H2>Practice money</H2>
      <Card accent={LIME_SOFT}>
        {practice.isLoading ? (
          <Loading />
        ) : practice.error && !p ? (
          <Problem error={practice.error} onRetry={() => void practice.refetch()} />
        ) : p?.enabled ? (
          <>
            <Figure size={36}>{usd(p.leftUsd, 0)}</Figure>
            <Muted>
              Pretend dollars at real prices, free to use. {usd(p.usedUsd, 0)} of {usd(p.budgetUsd, 0)} is in{' '}
              {p.running} {p.running === 1 ? 'run' : 'runs'}.
            </Muted>
          </>
        ) : (
          <Muted>Practice money is off right now.</Muted>
        )}
      </Card>

      <H2 right={step === 'ready' ? <Tag tone="good">Ready</Tag> : undefined}>Real money</H2>
      {error ? (
        <Notice>
          <T>{error}</T>
        </Notice>
      ) : null}
      {closed ? (
        <Card>
          <Muted>Real-money trading isn&apos;t open yet. Practice works today.</Muted>
        </Card>
      ) : solana.isLoading ? (
        <Loading />
      ) : solana.error ? (
        <Problem error={solana.error} onRetry={() => void refreshMoney()} />
      ) : step === 'ready' ? (
        <Card accent={AMBER_SOFT}>
          <Figure size={36}>{usd(realMoneyUsd(phoenix.data), 0)}</Figure>
          <Muted>
            Ready for your next run: {usd(phoenix.data?.freeUsd ?? 0)} in Phoenix, {usd(phoenix.data?.walletUsdc ?? 0)}{' '}
            USDC and {(solana.data?.balances?.sol ?? 0).toFixed(3)} SOL in your wallet. Afterhours trades on Phoenix and
            can only trade: it can&apos;t send your money anywhere else.
          </Muted>
          {wallet.address ? <Address address={wallet.address} /> : null}
          <Muted>To add more, send USDC on Solana to that address.</Muted>
        </Card>
      ) : (
        <>
          <Step n={1} title="Your trading wallet" at="create" step={step}>
            <Muted>
              A Solana wallet that belongs to you, made by Privy. It is the same one you have on Afterhours.
            </Muted>
            <Button
              title="Make my wallet"
              busy={busy === 'create' || wallet.creating}
              onPress={() => run('create', wallet.create)}
            />
          </Step>
          <Step n={2} title="Let Afterhours trade for you" at="allow" step={step}>
            <Muted>
              Afterhours is added to your wallet with one permission: trading. It can&apos;t send your money anywhere
              else, and you can remove it on afterhouragent.xyz.
            </Muted>
            <Button title="Allow trading" busy={busy === 'allow'} onPress={() => run('allow', wallet.allow)} />
          </Step>
          <Step n={3} title="Add money" at="fund" step={step}>
            {wallet.address ? <Address address={wallet.address} /> : null}
            <Muted>Send to that address on Solana, from an exchange or another wallet. Still needed:</Muted>
            {needs.map((n) => (
              <T key={n}>• {n}</T>
            ))}
            <Muted>
              In it now: {usd(phoenix.data?.walletUsdc ?? solana.data?.balances?.usdc ?? 0)} USDC and{' '}
              {(solana.data?.balances?.sol ?? 0).toFixed(3)} SOL. This screen updates by itself when the money arrives.
            </Muted>
          </Step>
        </>
      )}
      <Button
        kind="quiet"
        title="Take money out on Afterhours"
        onPress={() => WebBrowser.openBrowserAsync(`${SITE_URL}/wallets`)}
      />

      <H2>Account</H2>
      <Card>
        <Row>
          <View style={{ flex: 1 }}>
            <Muted>Signed in to Afterhours as</Muted>
            <T style={{ fontWeight: '700' }}>{auth.label ?? '—'}</T>
          </View>
          <Button small kind="secondary" title="Sign out" busy={busy === 'out'} onPress={signOut} />
        </Row>
      </Card>
      <AfterhoursCredit center />
    </Screen>
  )
}
