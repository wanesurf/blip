import Ionicons from '@expo/vector-icons/Ionicons'
import { Tabs } from 'expo-router/js-tabs'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useRuns } from '@/lib/queries'
import { isOpen } from '@/ui/blip'
import { BG, BLUE, FONT, LINE, MUTED } from '@/ui/theme'

type IconName = React.ComponentProps<typeof Ionicons>['name']
type IconProps = { color: unknown; focused: boolean; size: number }

function TabIcon({ color, focused, on, off }: IconProps & { on: IconName; off: IconName }) {
  return <Ionicons color={color as string} name={focused ? on : off} size={24} />
}

export default function TabsLayout() {
  const going = useRuns().data?.filter(isOpen).length ?? 0
  const insets = useSafeAreaInsets()
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: BG },
        tabBarActiveTintColor: BLUE,
        tabBarInactiveTintColor: MUTED,
        // Tall enough for a thumb, and for the label under the icon on every phone.
        tabBarStyle: { backgroundColor: BG, borderTopColor: LINE, height: 64 + insets.bottom },
        tabBarItemStyle: { paddingVertical: 6 },
        tabBarLabelStyle: { fontFamily: FONT.semi, fontSize: 12, lineHeight: 16 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'News', tabBarIcon: (p: IconProps) => <TabIcon {...p} on="flash" off="flash-outline" /> }}
      />
      <Tabs.Screen
        name="coins"
        options={{
          title: 'Coins',
          tabBarIcon: (p: IconProps) => <TabIcon {...p} on="notifications" off="notifications-outline" />,
        }}
      />
      <Tabs.Screen
        name="runs"
        options={{
          title: 'Runs',
          tabBarBadge: going || undefined,
          tabBarBadgeStyle: { backgroundColor: BLUE, color: '#FFFFFF' },
          tabBarIcon: (p: IconProps) => <TabIcon {...p} on="pulse" off="pulse-outline" />,
        }}
      />
      <Tabs.Screen
        name="wallet"
        options={{ title: 'Wallet', tabBarIcon: (p: IconProps) => <TabIcon {...p} on="wallet" off="wallet-outline" /> }}
      />
    </Tabs>
  )
}
