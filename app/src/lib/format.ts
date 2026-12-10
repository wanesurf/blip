export const usd = (x: number | null | undefined, digits = 2) =>
  x == null
    ? '—'
    : `${x < 0 ? '−' : ''}$${Math.abs(x).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`

export const compactUsd = (x: number | null | undefined) =>
  x == null
    ? '—'
    : x >= 1e9
      ? `$${(x / 1e9).toFixed(1)}B`
      : x >= 1e6
        ? `$${(x / 1e6).toFixed(1)}M`
        : x >= 1e3
          ? `$${Math.round(x / 1e3)}K`
          : `$${Math.round(x)}`

export const price = (x: number | null | undefined) =>
  x == null ? '—' : `$${x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: x < 10 ? 3 : 2 })}`

export const pct = (x: number | null | undefined, digits = 2) =>
  x == null ? '—' : `${x > 0 ? '+' : x < 0 ? '−' : ''}${Math.abs(x).toFixed(digits)}%`

export const signedUsd = (x: number | null | undefined) =>
  x == null ? '—' : `${x >= 0 ? '+' : '−'}$${Math.abs(x).toFixed(2)}`

export const qty = (x: number) => (x >= 1 ? x.toFixed(3) : x.toPrecision(3))

export function ago(at: number, now = Date.now()) {
  const s = Math.max(0, Math.round((now - at) / 1000))
  if (s < 60) return 'just now'
  const m = Math.round(s / 60)
  if (m < 60) return `${m} min ago`
  const h = Math.round(m / 60)
  if (h < 48) return `${h} h ago`
  return `${Math.round(h / 24)} days ago`
}

export function duration(ms: number) {
  const m = Math.max(0, Math.round(ms / 60_000))
  const d = Math.floor(m / 1440)
  const h = Math.floor((m % 1440) / 60)
  const mm = m % 60
  if (d) return `${d}d ${h}h`
  if (h) return `${h}h ${mm.toString().padStart(2, '0')}m`
  return `${mm}m`
}

/** "Fri 4:13 PM", in the phone's time zone. */
export const when = (at: number) =>
  new Date(at).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })

export const short = (a: string) => (a.length > 10 ? `${a.slice(0, 4)}…${a.slice(-4)}` : a)

export function errorText(e: unknown) {
  if (e instanceof Error) return e.message
  if (e && typeof e === 'object' && 'message' in e) return String((e as { message: unknown }).message)
  return typeof e === 'string' ? e : 'Something went wrong.'
}

/** The wallet closed without answering. */
export function isCancel(e: unknown) {
  const code = e && typeof e === 'object' && 'code' in e ? String((e as { code: unknown }).code) : ''
  const msg = errorText(e)
  return code === 'ERROR_ASSOCIATION_CANCELLED' || /cancel|declined|rejected/i.test(msg)
}
