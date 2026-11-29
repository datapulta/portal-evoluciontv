import type { H3Event } from 'h3'
import { getPortalSessionSecret } from './auth'

export const MOBILE_CALLBACK = 'evoluciontv://auth/callback'
export const MOBILE_PROOF_PATTERN = /^[A-Za-z0-9_-]{43}$/

export function googleRedirectUri(event: H3Event) {
  const defaultOrigin = process.env.NODE_ENV === 'production'
    ? 'https://etv.webia.studio'
    : getRequestURL(event).origin
  return process.env.GOOGLE_REDIRECT_URI || new URL('/api/auth/google/callback', defaultOrigin).href
}

export function useGoogleOAuthState(event: H3Event) {
  return useSession<{ state?: string; redirect?: string; challenge?: string; linkUserId?: string }>(event, {
    name: 'etv_google_oauth_state',
    password: getPortalSessionSecret(event),
    sessionHeader: false,
    maxAge: 600,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 600,
      path: '/',
    },
  })
}

export function safeGoogleRedirect(value: unknown) {
  if (value === MOBILE_CALLBACK) return value
  if (typeof value !== 'string' || !value.startsWith('/')) return '/'
  const base = 'https://portal.invalid'
  try {
    const url = new URL(value, base)
    const path = url.pathname + url.search + url.hash
    return url.origin === base && !path.startsWith('//') ? path : '/'
  } catch {
    return '/'
  }
}
