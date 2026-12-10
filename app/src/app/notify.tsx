import Ionicons from '@expo/vector-icons/Ionicons'
import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { Alert, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg'

import { markAskedForNotifications } from '@/lib/asked'
import { useAuth } from '@/lib/auth'
import { registerForPush } from '@/lib/push'
import { Button, IconButton } from '@/ui/kit'
import { Mascot } from '@/ui/mascot'
import { BG, FONT, INK, MUTED } from '@/ui/theme'

/**
 * The notification ask, full screen, once after you sign in (and from the bell on News): a story
 * breaking on one of your coins is the whole point of Blip, so it's worth asking well.
 */
export default function NotifyScreen() {
  const insets = useSafeAreaInsets()
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    void markAskedForNotifications()
  }, [])

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'))

  const { signedIn } = useAuth()

  async function turnOn() {
    // Notifications go to an account's phones, so that comes first.
    if (!signedIn) return router.replace({ pathname: '/sign-in', params: { why: 'alerts' } })
    setBusy(true)
    try {
      const r = await registerForPush()
      if (r.ok) close()
      else Alert.alert("Notifications aren't on", r.reason)
    } finally {
      setBusy(false)
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: BG, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 16 }}>
      <View style={{ alignItems: 'flex-end', paddingHorizontal: 20 }}>
        <IconButton label="Close" onPress={close}>
          <Ionicons name="close" size={22} color={INK} />
        </IconButton>
      </View>

      <View style={{ paddingHorizontal: 24, marginTop: 20, gap: 12 }}>
        <Text style={{ color: INK, fontSize: 32, lineHeight: 36, fontFamily: FONT.heavy }}>
          Hear it the moment news breaks on your coins
        </Text>
        <Text style={{ color: MUTED, fontSize: 16, lineHeight: 23 }}>
          Only big stories, only on the coins you follow. Tap one and the AI has read it by the time the app opens.
        </Text>
      </View>

      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 260, height: 240 }}>
          <Svg width={200} height={200} style={{ position: 'absolute', left: 10, top: 30 }}>
            <Defs>
              <RadialGradient id="moon" cx="40%" cy="35%" r="70%">
                <Stop offset="0" stopColor="#3B4AA8" />
                <Stop offset="1" stopColor="#0E1240" />
              </RadialGradient>
            </Defs>
            <Circle cx={100} cy={100} r={100} fill="url(#moon)" />
          </Svg>
          <View style={{ position: 'absolute', left: 30, top: 42 }}>
            <Mascot bot="news" state="for" size={156} />
          </View>
          <Svg width={96} height={104} viewBox="0 0 96 104" style={{ position: 'absolute', right: 0, top: 0 }}>
            <Path d="M48 8c-18 0-30 14-30 34v20l-10 14h80l-10-14V42C78 22 66 8 48 8z" fill="#FFD54A" />
            <Path d="M8 76h80l-4 8H12z" fill="#E8A21C" />
            <Circle cx={48} cy={92} r={10} fill="#E8A21C" />
            <Path d="M80 10l8-6M86 24l10-2M16 10l-8-6" stroke="#FF8A3D" strokeWidth={4} strokeLinecap="round" />
          </Svg>
        </View>
      </View>

      <View style={{ paddingHorizontal: 20, gap: 4 }}>
        <Button
          title={busy ? 'Turning on…' : signedIn ? 'Turn on notifications' : 'Sign in to turn them on'}
          busy={busy}
          onPress={turnOn}
        />
        <Button kind="quiet" title="Not now" onPress={close} />
      </View>
    </View>
  )
}
