import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'

/** Small things Blip keeps on this phone. A browser build (screenshots) uses the browser's storage. */
export async function readKept(key: string): Promise<string | null> {
  try {
    return Platform.OS === 'web' ? (globalThis.localStorage?.getItem(key) ?? null) : await SecureStore.getItemAsync(key)
  } catch {
    return null
  }
}

export async function keep(key: string, value: string): Promise<void> {
  try {
    if (Platform.OS === 'web') globalThis.localStorage?.setItem(key, value)
    else await SecureStore.setItemAsync(key, value)
  } catch {
    // Not saved: asked again next time. Harmless.
  }
}
