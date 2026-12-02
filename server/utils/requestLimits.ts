import type { H3Event } from 'h3'

const WINDOW_MS = 60_000
const MAX_CLIENTS = 10_000
let windowStarted = 0
const counts = new Map<string, number>()

export function getClientIp(event: H3Event) {
  return getRequestIP(event, { xForwardedFor: process.env.ETV_TRUST_PROXY === 'true' }) || 'unknown'
}

export function enforceRateLimit(event: H3Event, route: string, limit: number) {
  const now = Date.now()
  if (now - windowStarted >= WINDOW_MS) {
    counts.clear()
    windowStarted = now
  }

  const key = route + ':' + getClientIp(event)
  const count = counts.get(key) ?? 0
  if (count >= limit) {
    setResponseHeader(event, 'Retry-After', Math.ceil((windowStarted + WINDOW_MS - now) / 1000))
    throw createError({ statusCode: 429, message: 'Demasiadas solicitudes. Inténtalo más tarde.' })
  }
  if (count === 0 && counts.size >= MAX_CLIENTS) {
    const oldestKey = counts.keys().next().value
    if (oldestKey !== undefined) counts.delete(oldestKey)
  }
  counts.set(key, count + 1)
}
