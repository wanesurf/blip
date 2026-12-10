import { keep, readKept } from './storage'

/** Whether Blip already asked to turn on notifications on this phone, so the full-screen ask shows once. */
const KEY = 'blip.asked-notifications'

export const askedForNotifications = async (): Promise<boolean> => (await readKept(KEY)) === '1'
export const markAskedForNotifications = () => keep(KEY, '1')
