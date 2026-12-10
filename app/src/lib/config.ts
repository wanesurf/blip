import Constants from 'expo-constants'

const extra = (Constants.expoConfig?.extra ?? {}) as {
  apiUrl?: string
  privyAppId?: string
  privyClientId?: string
  eas?: { projectId?: string }
}

/** The Afterhours API. Blip has no server of its own. */
export const API_URL: string = (
  process.env.EXPO_PUBLIC_API_URL ??
  extra.apiUrl ??
  'https://afterhours-api-production-a669.up.railway.app'
).replace(/\/+$/, '')

/** Afterhours on the web, for the few things Blip leaves to it (taking money out, the full run page). */
export const SITE_URL: string = (process.env.EXPO_PUBLIC_SITE_URL ?? 'https://afterhouragent.xyz').replace(/\/+$/, '')

/**
 * The same Privy app as afterhouragent.xyz, so an account made on either is the same account. The client
 * id is this app's own entry under that Privy app (Privy dashboard > Clients).
 */
export const PRIVY_APP_ID: string = process.env.EXPO_PUBLIC_PRIVY_APP_ID ?? extra.privyAppId ?? ''
export const PRIVY_CLIENT_ID: string | undefined =
  process.env.EXPO_PUBLIC_PRIVY_CLIENT_ID || extra.privyClientId || undefined

export const EAS_PROJECT_ID: string | undefined = extra.eas?.projectId ?? Constants.easConfig?.projectId

/** Colors live in the theme; these names stay here for the screens that import them. */
export { AMBER, GREEN, LINE, MUTED, RED } from '@/ui/theme'
