import crypto from 'node:crypto'
import type { H3Event } from 'h3'
import { getPortalSessionSecret } from './auth'

const ALLOWED_AUDIO_HOSTS = new Set([
  'cms-etv.webia.studio',
  'sso-cms.evoluciontv.mx',
  'etv.webia.studio',
  'r3.webia.studio',
])

export interface AudioTokenPayload {
  src: string
  exp: number
}

function getSigningSecret(event: H3Event): string {
  try {
    return getPortalSessionSecret(event)
  } catch (err) {
    if (process.env.NODE_ENV === 'production') throw err
    return 'dev-only-editorial-audio-signing-secret-32chars'
  }
}

export function isAllowedAudioUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed) return null
  try {
    const url = new URL(trimmed)
    if (url.protocol !== 'https:') return null
    if (!ALLOWED_AUDIO_HOSTS.has(url.hostname.toLowerCase())) return null
    return url.toString()
  } catch {
    return null
  }
}

export function createAudioToken(event: H3Event, src: string, ttlMs = 30 * 60_000): string {
  const payload: AudioTokenPayload = {
    src,
    exp: Date.now() + ttlMs,
  }
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const sig = crypto
    .createHmac('sha256', getSigningSecret(event))
    .update(encoded)
    .digest('base64url')
  return `${encoded}.${sig}`
}

export function verifyAudioToken(event: H3Event, token: string): AudioTokenPayload | null {
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const [encoded, sig] = parts
  if (!encoded || !sig) return null

  const expected = crypto
    .createHmac('sha256', getSigningSecret(event))
    .update(encoded)
    .digest('base64url')

  const sigBuf = Buffer.from(sig)
  const expectedBuf = Buffer.from(expected)
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as AudioTokenPayload
    if (!parsed?.src || typeof parsed.exp !== 'number' || parsed.exp <= Date.now()) {
      return null
    }
    if (!isAllowedAudioUrl(parsed.src)) return null
    return parsed
  } catch {
    return null
  }
}
