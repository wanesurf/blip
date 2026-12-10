import { useLoginWithSiws } from '@privy-io/expo'
import { getBase64Decoder, getBase64Encoder } from '@solana/kit'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { useCallback } from 'react'

import { SITE_URL } from './config'

/**
 * Sign in with the phone's own wallet (Seed Vault on a Seeker), through Mobile Wallet Adapter: the wallet
 * signs Privy's sign-in message, nothing else. It is for people whose Afterhours account was made with a
 * wallet on the web: signing in here with the same wallet lands in the same account.
 */

const toBase64 = (u: Uint8Array) => getBase64Decoder().decode(u)

/**
 * Mobile Wallet Adapter answers in base64 (base64url from its fallback), and the kit can hand that text
 * back as its UTF-8 bytes instead of decoding it. This turns it back into the bytes the wallet produced.
 */
function walletBytes(u: Uint8Array): Uint8Array {
  const text = new TextDecoder().decode(u).trim()
  if (!/^[A-Za-z0-9+/_-]+={0,2}$/.test(text)) return u
  const std = text.replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '')
  return new Uint8Array(getBase64Encoder().encode(std + '='.repeat((4 - (std.length % 4)) % 4)))
}

/** The 64-byte signature out of whatever the wallet returned (the signature alone, or the message then it). */
export function signatureOf(returned: Uint8Array): Uint8Array {
  const bytes = returned.length === 64 ? returned : walletBytes(returned)
  return bytes.length > 64 ? bytes.slice(bytes.length - 64) : bytes
}

export function useSeekerWalletSignIn() {
  const wallet = useMobileWallet()
  const { generateMessage, login } = useLoginWithSiws()

  return useCallback(async () => {
    const account = wallet.account ?? (await wallet.connect())
    const address = account.address.toString()
    const site = new URL(SITE_URL)
    const { message } = await generateMessage({ wallet: { address }, from: { domain: site.host, uri: site.origin } })
    const signed = await wallet.signMessages(new TextEncoder().encode(message))
    await login({
      message,
      signature: toBase64(signatureOf(signed)),
      wallet: { walletClientType: 'mobile_wallet_adapter', connectorType: 'mobile_wallet_adapter' },
    })
  }, [wallet, generateMessage, login])
}
