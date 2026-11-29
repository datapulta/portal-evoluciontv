import { getGoogleConfig } from '../../utils/googleConfig'
import { randomBytes } from 'node:crypto'
import { requirePortalAuth } from '../../utils/auth'
import { googleRedirectUri, MOBILE_CALLBACK, MOBILE_PROOF_PATTERN, safeGoogleRedirect, useGoogleOAuthState } from '../../utils/googleOAuth'
import { enforceRateLimit } from '../../utils/requestLimits'

export default defineEventHandler(async (event) => {
  enforceRateLimit(event, 'oauth-google', 30)
  const config = getGoogleConfig(event)

  if (!config.googleClientId || !config.googleClientSecret) {
    throw createError({
      statusCode: 503,
      statusMessage: 'El inicio de sesión con Google no está configurado en el servidor.',
    })
  }

  const query = getQuery(event)
  const link = query.link === '1'
  const redirect = link ? '/perfil' : safeGoogleRedirect(query.redirect)
  const mobile = redirect === MOBILE_CALLBACK
  const challenge = typeof query.challenge === 'string' ? query.challenge : undefined
  if (mobile && (challenge ? !MOBILE_PROOF_PATTERN.test(challenge) : process.env.ALLOW_LEGACY_MOBILE_OAUTH !== 'true')) {
    return sendRedirect(event, '/login?error=app_update_required', 302)
  }
  const linkUserId = link ? (await requirePortalAuth(event)).id : undefined

  const state = randomBytes(24).toString('hex')
  const stateSession = await useGoogleOAuthState(event)
  await stateSession.update({ state, redirect, challenge: mobile ? challenge : undefined, linkUserId })
  setResponseHeader(event, 'Cache-Control', 'no-store')

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  authUrl.searchParams.set('client_id', config.googleClientId)
  authUrl.searchParams.set('redirect_uri', googleRedirectUri(event))
  authUrl.searchParams.set('response_type', 'code')
  authUrl.searchParams.set('scope', 'openid email profile')
  authUrl.searchParams.set('state', state)
  authUrl.searchParams.set('prompt', 'select_account')

  return sendRedirect(event, authUrl.toString(), 302)
})
