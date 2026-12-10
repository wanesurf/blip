import * as Device from 'expo-device'
import * as Notifications from 'expo-notifications'
import { AndroidImportance } from 'expo-notifications'
import { router } from 'expo-router'
import { useEffect } from 'react'
import { Platform } from 'react-native'

import { api } from './api'
import { BLUE } from '@/ui/theme'
import { EAS_PROJECT_ID } from './config'
import { tokenWatch } from './push-token'
import { queryClient } from './query-client'

/**
 * Notifications, sent by Afterhours through Expo's push service: a highly rated story on a coin you
 * follow (tap: the AI reads it and drafts a strategy), and what your runs do (bought, sold, stopped).
 */

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
})

/** Notifications are for the phone; a web build skips them. */
const NATIVE = Platform.OS !== 'web'

export async function setupNotifications() {
  if (!NATIVE || Platform.OS !== 'android') return
  // The channel Afterhours sends on.
  await Notifications.setNotificationChannelAsync('alerts', {
    name: 'News and runs',
    importance: AndroidImportance.HIGH,
    lightColor: BLUE,
  })
}

export type PushResult = { ok: true } | { ok: false; reason: string }

async function phoneToken(): Promise<string> {
  if (!EAS_PROJECT_ID) throw new Error("This build has no Expo project id, so it can't get notifications.")
  return (await Notifications.getExpoPushTokenAsync({ projectId: EAS_PROJECT_ID })).data
}

// One send at a time: a second ask while one is on its way gets the same answer.
let sending: Promise<PushResult> | null = null

/** Gives this phone's push token to the signed-in account. Needs permission already. */
function sendToken(): Promise<PushResult> {
  sending ??= giveToken().finally(() => {
    sending = null
  })
  return sending
}

async function giveToken(): Promise<PushResult> {
  try {
    await api.addPhone(await phoneToken())
    void queryClient.invalidateQueries({ queryKey: ['coin-alerts'] })
    return { ok: true }
  } catch (e) {
    const message = e instanceof Error ? e.message : ''
    if (/google-services|FirebaseApp|FCM|fcm/i.test(message))
      return { ok: false, reason: `Android couldn't get a push token from Firebase. ${message.slice(0, 200)}` }
    return { ok: false, reason: message || 'Could not turn on notifications.' }
  }
}

// Reading the token makes Android announce it again: only a different one is sent.
const tokenChanged = tokenWatch()

/** Asks for permission, then gives this phone's push token to the account. */
export async function registerForPush(): Promise<PushResult> {
  if (!NATIVE || !Device.isDevice) return { ok: false, reason: 'Notifications need a real phone.' }
  const current = await Notifications.getPermissionsAsync()
  const perm = current.granted ? current : await Notifications.requestPermissionsAsync()
  if (!perm.granted) return { ok: false, reason: 'Notifications are off for Blip in your phone settings.' }
  return sendToken()
}

/** Signing out: this phone stops getting the account's notifications. Call while still signed in. */
export async function forgetPhone() {
  if (!NATIVE || !Device.isDevice) return
  const perm = await Notifications.getPermissionsAsync()
  if (perm.granted) await api.removePhone(await phoneToken())
}

/** Whether this phone may show notifications at all. */
export async function notificationsAllowed(): Promise<boolean> {
  if (!NATIVE) return false
  return (await Notifications.getPermissionsAsync().catch(() => null))?.granted ?? false
}

/**
 * While signed in, keeps the account's copy of the token fresh without asking: if notifications are
 * already allowed, sends the current token (it changes after a reinstall), and again when it rotates.
 */
export function usePushTokenSync(signedIn: boolean) {
  useEffect(() => {
    if (!NATIVE || !Device.isDevice || !signedIn) return
    void Notifications.getPermissionsAsync()
      .then((p) => (p.granted ? sendToken() : undefined))
      .catch(() => undefined)
    const sub = Notifications.addPushTokenListener(({ data }) => {
      if (!tokenChanged(data)) return
      // Behind a send already on its way: that one carries the old token.
      void (sending ?? Promise.resolve()).then(sendToken)
    })
    return () => sub.remove()
  }, [signedIn])
}

/** Where a notification leads: a story's read, or a run. */
export function routeFor(
  data: Record<string, unknown> | undefined,
  shown?: { title?: string | null; body?: string | null },
):
  | { pathname: '/story/[id]'; params: Record<string, string> }
  | { pathname: '/run/[id]'; params: { id: string } }
  | null {
  if (!data) return null
  if (data.type === 'news' && typeof data.itemId === 'string') {
    return {
      pathname: '/story/[id]',
      params: {
        id: data.itemId,
        ...(typeof data.coin === 'string' ? { coin: data.coin } : {}),
        // The headline is the notification's body: shown at once, while the AI reads.
        ...(shown?.body ? { headline: shown.body } : {}),
      },
    }
  }
  if (data.type === 'run' && typeof data.runId === 'string')
    return { pathname: '/run/[id]', params: { id: data.runId } }
  return null
}

function open(response: Notifications.NotificationResponse) {
  const { data, title, body } = response.notification.request.content
  const to = routeFor(data as Record<string, unknown> | undefined, { title, body })
  if (to) router.push(to)
}

/** Opens what a tapped notification is about (also when it launched the app). Mount once signed in. */
export function useNotificationRouting() {
  useEffect(() => {
    if (!NATIVE) return
    void Notifications.getLastNotificationResponseAsync()
      .then((r) => {
        if (!r) return
        open(r)
        // Handled: opening the app again later must not replay it.
        void Notifications.clearLastNotificationResponseAsync().catch(() => undefined)
      })
      .catch(() => undefined)
    const sub = Notifications.addNotificationResponseReceivedListener(open)
    const fresh = Notifications.addNotificationReceivedListener(() => void queryClient.invalidateQueries())
    return () => {
      sub.remove()
      fresh.remove()
    }
  }, [])
}
