import { PrivyProvider, useEmbeddedSolanaWallet, usePrivy, useSigners } from '@privy-io/expo'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react'

import { api, setTokenSource } from './api'
import { PRIVY_APP_ID, PRIVY_CLIENT_ID } from './config'
import { short } from './format'
import { forgetPhone } from './push'
import { queryClient } from './query-client'

/**
 * Sign-in. Blip uses the same Privy app as afterhouragent.xyz, so the account, its trading wallet and its
 * runs are the same ones on the phone and on the web. Privy keeps the session on the phone; every request to
 * Afterhours carries its access token.
 */

export interface Auth {
  /** Privy has loaded and knows whether someone is signed in. */
  ready: boolean
  signedIn: boolean
  /** Short label for the account: email, X handle or wallet. */
  label: string | null
  /** The account's trading wallet (made by Privy at sign-in), once it exists. */
  wallet: string | null
  signOut: () => Promise<void>
}

const SIGNED_OUT: Auth = { ready: true, signedIn: false, label: null, wallet: null, signOut: async () => {} }
const AuthContext = createContext<Auth>(SIGNED_OUT)
export const useAuth = () => useContext(AuthContext)

/** True when this build knows which Privy app to sign in to. */
export const SIGN_IN_CONFIGURED = Boolean(PRIVY_APP_ID)

type Linked = {
  type?: string
  address?: string
  username?: string | null
  chain_type?: string
  wallet_client_type?: string
  connector_type?: string
}

function labelOf(accounts: Linked[]): string | null {
  const email = accounts.find((a) => a.type === 'email')?.address
  if (email) return email
  const x = accounts.find((a) => a.type === 'twitter_oauth')?.username
  if (x) return `@${x}`
  const wallet = accounts.find((a) => a.type === 'wallet' && a.wallet_client_type !== 'privy')?.address
  return wallet ? short(wallet) : null
}

/** The Privy-made Solana wallet among an account's linked accounts. */
function embeddedSolana(accounts: Linked[]): string | null {
  const w = accounts.find(
    (a) =>
      a.type === 'wallet' &&
      a.chain_type === 'solana' &&
      (a.wallet_client_type === 'privy' || a.connector_type === 'embedded'),
  )
  return w?.address ?? null
}

function Bridge({ children }: { children: ReactNode }) {
  const privy = usePrivy()
  const { user, isReady, getAccessToken, logout } = privy

  // Set while rendering, not in an effect: the first screen's requests go out in the same pass.
  setTokenSource(getAccessToken)

  const accounts = useMemo(
    () => ((user as { linked_accounts?: Linked[] } | null)?.linked_accounts ?? []) as Linked[],
    [user],
  )
  const wallet = useMemo(() => embeddedSolana(accounts), [accounts])
  const label = useMemo(() => labelOf(accounts), [accounts])
  const signedIn = Boolean(user)

  // Someone signed out, or someone else signed in: nothing the last person loaded stays on screen. A first
  // sign-in clears nothing: its screens are already asking for their data.
  const userId = (user as { id?: string } | null)?.id ?? null
  const last = useRef<string | null>(null)
  useEffect(() => {
    if (last.current && last.current !== userId) queryClient.clear()
    last.current = userId
  }, [userId])

  const signOut = useCallback(async () => {
    // While still signed in: this phone stops getting the account's notifications.
    await forgetPhone().catch(() => undefined)
    await logout()
  }, [logout])

  const value = useMemo<Auth>(
    () => ({ ready: isReady, signedIn, label: label ?? (signedIn ? 'Signed in' : null), wallet, signOut }),
    [isReady, signedIn, label, wallet, signOut],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function AuthProvider({ children }: { children: ReactNode }) {
  if (!SIGN_IN_CONFIGURED) return <AuthContext.Provider value={SIGNED_OUT}>{children}</AuthContext.Provider>
  return (
    <PrivyProvider
      appId={PRIVY_APP_ID}
      clientId={PRIVY_CLIENT_ID}
      // As on the web: a new account gets its Solana trading wallet at sign-in.
      config={{ embedded: { solana: { createOnLogin: 'users-without-wallets' } } }}
    >
      <Bridge>{children}</Bridge>
    </PrivyProvider>
  )
}

/**
 * The trading wallet's two setup actions, the same ones the web's Wallets page runs:
 * - make the wallet, for an account that somehow has none yet;
 * - allow Afterhours to trade from it: Afterhours is added as a signer under a policy that only lets it
 *   trade, then the wallet is linked to the account. The wallet stays the person's own.
 */
export function useTradingWallet() {
  const auth = useAuth()
  const solana = useEmbeddedSolanaWallet()
  const { addSigners } = useSigners()
  const address = auth.wallet ?? solana.wallets?.[0]?.address ?? null

  const create = useCallback(async () => {
    if (!solana.create) throw new Error("Your wallet isn't ready yet. Try again in a moment.")
    await solana.create()
  }, [solana])

  const allow = useCallback(async () => {
    if (!address) throw new Error('Make your trading wallet first.')
    const s = await api.solana()
    if (!s.signerId || !s.policyId) throw new Error("Real-money trading isn't open on Afterhours yet.")
    if (!s.wallet?.delegated)
      await addSigners({ address, signers: [{ signerId: s.signerId, policyIds: [s.policyId] }] })
    await api.linkSolana(address)
  }, [address, addSigners])

  return { address, creating: solana.status === 'creating', create, allow }
}
