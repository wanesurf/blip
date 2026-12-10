import { existsSync } from 'node:fs'
import { join } from 'node:path'

import type { ConfigContext, ExpoConfig } from 'expo/config'

/**
 * app.json, plus what depends on the Expo account and Firebase:
 * - The Expo project id (push tokens are issued for it): EAS_PROJECT_ID, else app.json's extra.eas.projectId.
 * - The Expo account that owns the project: EXPO_OWNER, else app.json's owner.
 * - Firebase's google-services.json (FCM, which Android push goes through): GOOGLE_SERVICES_JSON (an EAS file
 *   variable on EAS builds), else ./google-services.json when it's there. The file is not in git: each build
 *   brings its own. Without it the app still builds, but Android can't get a push token, so this says so.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const extra = config.extra ?? {}
  const projectId: string | undefined = process.env.EAS_PROJECT_ID || extra.eas?.projectId || undefined
  const owner = process.env.EXPO_OWNER || config.owner
  const local = join(__dirname, 'google-services.json')
  const googleServicesFile =
    process.env.GOOGLE_SERVICES_JSON || (existsSync(local) ? './google-services.json' : undefined)
  if (!googleServicesFile)
    console.warn('Blip: no google-services.json in app/, so this build will not get push notifications.')

  return {
    ...config,
    name: config.name ?? 'Blip',
    slug: config.slug ?? 'blip',
    ...(owner ? { owner } : {}),
    android: { ...config.android, ...(googleServicesFile ? { googleServicesFile } : {}) },
    extra: { ...extra, eas: { ...extra.eas, ...(projectId ? { projectId } : {}) } },
  }
}
