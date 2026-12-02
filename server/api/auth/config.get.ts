import { getGoogleConfig } from '../../utils/googleConfig'
import { isEmailAuthEnabled } from '../../utils/portalSettings'
import { enforceRateLimit } from '../../utils/requestLimits'

const CACHE_TTL_MS = 30_000
let cachedEmailAuth: boolean | null = null
let cachedAt = 0

export default defineEventHandler(async (event) => {
  enforceRateLimit(event, 'auth-config', 120)

  const config = getGoogleConfig(event)
  const now = Date.now()
  if (cachedEmailAuth === null || now - cachedAt >= CACHE_TTL_MS) {
    cachedEmailAuth = await isEmailAuthEnabled()
    cachedAt = now
  }

  return {
    emailAuthEnabled: cachedEmailAuth,
    googleAuthEnabled: Boolean(config.googleClientId && config.googleClientSecret),
  }
})
