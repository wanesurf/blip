/**
 * Android announces the phone's push token every time it is read, not only when it changes. Sending the
 * token reads it, so answering every announcement would send for ever. This tells a real change apart.
 */
export function tokenWatch() {
  let announced: string | null = null
  /** A "new token" announcement: true when the token is not the one announced before. */
  return (token: unknown): boolean => {
    const before = announced
    announced = typeof token === 'string' ? token : null
    // The first announcement after launch is the echo of the app's own first read.
    return before != null && announced != null && announced !== before
  }
}
