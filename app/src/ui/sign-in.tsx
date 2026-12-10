import Ionicons from '@expo/vector-icons/Ionicons'
import { useLoginWithEmail, useLoginWithOAuth } from '@privy-io/expo'
import { useState } from 'react'
import { Image, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { SIGN_IN_CONFIGURED } from '@/lib/auth'
import { errorText, isCancel } from '@/lib/format'
import { useSeekerWalletSignIn } from '@/lib/seeker-wallet'

import { Button, IconButton, Muted, Notice, T } from './kit'
import { Mascot } from './mascot'
import { BG, FONT, INK, LINE, MUTED } from './theme'

/**
 * Signing in to Afterhours, on a sheet over whatever you were doing: asked for when you start a run or
 * turn on notifications, never before. Same account as afterhouragent.xyz, so use what you used there.
 * A new email makes a new account, with its trading wallet and practice money.
 */

/** A Seeker names itself; any other Android phone signs in with whatever wallet app it has. */
const ON_SEEKER = Platform.OS === 'android' && Platform.constants.Model === 'Seeker'
/** Solana Mobile's mark, shown on the button that signs in with the Seeker's own wallet. */
const SEEKER_MARK = require('../../assets/logos/solana-mobile-mark.png')

const input = {
  minHeight: 56,
  borderRadius: 16,
  borderWidth: 1.5,
  borderColor: LINE,
  paddingHorizontal: 16,
  fontSize: 17,
  color: INK,
  backgroundColor: BG,
} as const

/** Why you're being asked, in the words of what you were about to do. */
const WHY = {
  start: {
    title: 'Sign in to start this run',
    body: 'It’s free. You get practice money to run the strategy at real prices, with nothing at risk.',
  },
  alerts: {
    title: 'Sign in to get notifications',
    body: 'It’s free. When a big story breaks on a coin you follow, your phone tells you.',
  },
  account: {
    title: 'Sign in to Afterhours',
    body: 'It’s free. You get practice money to run strategies, and notifications on the coins you follow.',
  },
} as const
export type SignInWhy = keyof typeof WHY

function Frame({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  const insets = useSafeAreaInsets()
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: BG }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: insets.top + 12,
          paddingBottom: insets.bottom + 24,
          paddingHorizontal: 20,
          gap: 24,
        }}
      >
        <View style={{ alignItems: 'flex-end' }}>
          <IconButton label="Close" onPress={onClose}>
            <Ionicons name="close" size={22} color={INK} />
          </IconButton>
        </View>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

function Methods() {
  const email = useLoginWithEmail()
  const oauth = useLoginWithOAuth()
  const walletSignIn = useSeekerWalletSignIn()
  const [address, setAddress] = useState('')
  const [code, setCode] = useState('')
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [busy, setBusy] = useState<'email' | 'code' | 'x' | 'wallet' | null>(null)
  const [error, setError] = useState<string | null>(null)

  const run = async (what: NonNullable<typeof busy>, fn: () => Promise<unknown>) => {
    setBusy(what)
    setError(null)
    try {
      await fn()
    } catch (e) {
      if (!isCancel(e)) setError(errorText(e))
    } finally {
      setBusy(null)
    }
  }

  const clean = address.trim().toLowerCase()
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)

  const sendCode = () =>
    run('email', async () => {
      await email.sendCode({ email: clean })
      setSentTo(clean)
      setCode('')
    })
  const submitCode = () => run('code', () => email.loginWithCode({ code: code.trim(), email: sentTo ?? clean }))

  return (
    <View style={{ gap: 12 }}>
      {error ? (
        <Notice>
          <T>{error}</T>
        </Notice>
      ) : null}

      {sentTo ? (
        <>
          <Muted>We emailed a 6-digit code to {sentTo}.</Muted>
          <TextInput
            accessibilityLabel="Code from the email"
            autoFocus
            keyboardType="number-pad"
            maxLength={6}
            onChangeText={setCode}
            onSubmitEditing={submitCode}
            placeholder="6-digit code"
            placeholderTextColor={MUTED}
            style={{ ...input, letterSpacing: 4 }}
            textContentType="oneTimeCode"
            value={code}
          />
          <Button
            title="Sign in"
            busy={busy === 'code'}
            disabled={code.trim().length < 6 || busy != null}
            onPress={submitCode}
          />
          <Button kind="quiet" title="Use a different email" disabled={busy != null} onPress={() => setSentTo(null)} />
        </>
      ) : (
        <>
          <TextInput
            accessibilityLabel="Email"
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            keyboardType="email-address"
            onChangeText={setAddress}
            onSubmitEditing={() => (validEmail ? sendCode() : undefined)}
            placeholder="Email"
            placeholderTextColor={MUTED}
            style={input}
            value={address}
          />
          <Button
            title="Email me a code"
            busy={busy === 'email'}
            disabled={!validEmail || busy != null}
            onPress={sendCode}
          />
          <Button
            kind="secondary"
            title="Continue with X"
            busy={busy === 'x'}
            disabled={busy != null}
            onPress={() => run('x', () => oauth.login({ provider: 'twitter' }))}
          />
          {Platform.OS === 'android' ? (
            <Button
              kind="secondary"
              title={ON_SEEKER ? 'Connect with Seeker' : 'Connect a wallet'}
              icon={
                ON_SEEKER ? (
                  <Image
                    accessible={false}
                    source={SEEKER_MARK}
                    resizeMode="contain"
                    style={{ width: 22, height: 18 }}
                  />
                ) : (
                  <Ionicons name="wallet-outline" size={20} color={INK} />
                )
              }
              busy={busy === 'wallet'}
              disabled={busy != null}
              onPress={() => run('wallet', walletSignIn)}
            />
          ) : null}
          <Muted className="text-center">
            Already on afterhouragent.xyz? Sign in the same way you do there and you get the same account.
          </Muted>
        </>
      )}
    </View>
  )
}

export function SignIn({ why = 'account', onClose }: { why?: SignInWhy; onClose: () => void }) {
  const say = WHY[why]
  return (
    <Frame onClose={onClose}>
      <View style={{ gap: 10 }}>
        <Mascot bot="news" state="for" size={72} />
        <Text style={{ color: INK, fontSize: 30, lineHeight: 34, fontFamily: FONT.heavy }}>{say.title}</Text>
        <Text style={{ color: MUTED, fontSize: 16, lineHeight: 23 }}>{say.body}</Text>
      </View>
      {SIGN_IN_CONFIGURED ? (
        <Methods />
      ) : (
        <Notice>
          <T>This build has no Privy app id, so nobody can sign in. Set EXPO_PUBLIC_PRIVY_APP_ID and rebuild.</T>
        </Notice>
      )}
    </Frame>
  )
}
