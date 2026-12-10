import '../global.css'

import {
  BricolageGrotesque_600SemiBold,
  BricolageGrotesque_700Bold,
  BricolageGrotesque_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/bricolage-grotesque'
import { QueryClientProvider } from '@tanstack/react-query'
import { MobileWalletProvider, type AppIdentity } from '@wallet-ui/react-native-kit'
import { Stack } from 'expo-router/stack'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import * as SystemUI from 'expo-system-ui'
import { HeroUINativeProvider } from 'heroui-native/provider'
import { useEffect } from 'react'
import { View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { Uniwind } from 'uniwind'

import { AuthProvider, useAuth } from '@/lib/auth'
import { setupNotifications, useNotificationRouting, usePushTokenSync } from '@/lib/push'
import { queryClient, useCarryOverCoins } from '@/lib/queries'
import { BG, FONT, INK } from '@/ui/theme'

void SplashScreen.preventAutoHideAsync().catch(() => undefined)
Uniwind.setTheme('light')

/** How Blip introduces itself when it asks the phone's wallet to sign you in. */
const identity: AppIdentity = { name: 'Blip', uri: 'blip://blip' }
/** The wallet is only asked to sign a sign-in message, never a transaction. */
const cluster = { id: 'solana:mainnet' as const, label: 'Mainnet', url: 'https://api.mainnet-beta.solana.com' }

const header = {
  headerShadowVisible: false,
  headerStyle: { backgroundColor: BG },
  headerTintColor: INK,
  headerTitleStyle: { color: INK, fontFamily: FONT.bold },
  headerBackButtonDisplayMode: 'minimal',
  contentStyle: { backgroundColor: BG },
} as const

/**
 * The app. It opens on the news for everyone: reading a story and seeing its strategy need no
 * account. Signing in is asked for where it's needed (starting a run, getting notifications), on a
 * sheet over whatever you were doing.
 */
function App({ fontsReady }: { fontsReady: boolean }) {
  const auth = useAuth()
  useNotificationRouting()
  usePushTokenSync(auth.signedIn)
  useCarryOverCoins()

  const ready = auth.ready && fontsReady
  useEffect(() => {
    if (ready) void SplashScreen.hideAsync().catch(() => undefined)
  }, [ready])
  if (!ready) return null

  return (
    <Stack screenOptions={header}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="story/[id]" options={{ title: '' }} />
      <Stack.Screen name="run/[id]" options={{ title: 'Run' }} />
      <Stack.Screen name="notify" options={{ headerShown: false, presentation: 'modal' }} />
      <Stack.Screen name="sign-in" options={{ headerShown: false, presentation: 'modal' }} />
    </Stack>
  )
}

export default function Layout() {
  // A font that fails to load isn't worth a blank app: the phone's own face is used instead.
  const [loaded, failed] = useFonts({
    BricolageGrotesque_600SemiBold,
    BricolageGrotesque_700Bold,
    BricolageGrotesque_800ExtraBold,
  })

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(BG).catch(() => undefined)
    void setupNotifications().catch(() => undefined)
  }, [])

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: BG }}>
      <HeroUINativeProvider config={{ devInfo: { stylingPrinciples: false } }}>
        <QueryClientProvider client={queryClient}>
          <MobileWalletProvider cluster={cluster} identity={identity}>
            <AuthProvider>
              <View style={{ flex: 1, backgroundColor: BG }}>
                <App fontsReady={loaded || failed != null} />
              </View>
            </AuthProvider>
          </MobileWalletProvider>
        </QueryClientProvider>
      </HeroUINativeProvider>
      <StatusBar style="dark" />
    </GestureHandlerRootView>
  )
}
