import { getGoogleConfig } from '../../../utils/googleConfig'
import { and, eq, isNull } from 'drizzle-orm'
import { portalUsers, portalLoginLogs } from '../../../database/schema'
import { useDb } from '../../../database'
import { usePortalSession } from '../../../utils/auth'
import { googleRedirectUri, MOBILE_CALLBACK, safeGoogleRedirect, useGoogleOAuthState } from '../../../utils/googleOAuth'
import { issueMobileLoginCode } from '../../../utils/mobileLogin'
import { enforceRateLimit, getClientIp } from '../../../utils/requestLimits'

interface GoogleTokenResponse {
  access_token?: string
  id_token?: string
  error?: string
}

interface GoogleUserInfo {
  sub: string
  email: string
  email_verified?: boolean
  name?: string
  picture?: string
}

export default defineEventHandler(async (event) => {
  enforceRateLimit(event, 'oauth-callback', 30)
  const config = getGoogleConfig(event)
  const query = getQuery(event)
  const code = typeof query.code === 'string' ? query.code : ''
  const returnedState = typeof query.state === 'string' ? query.state : ''

  const stateSession = await useGoogleOAuthState(event)
  const oauthState = { ...stateSession.data }
  await stateSession.clear()
  setResponseHeader(event, 'Cache-Control', 'no-store')
  if (!code || !returnedState || oauthState.state !== returnedState || !config.googleClientId || !config.googleClientSecret) {
    return sendRedirect(event, '/login?error=google_auth_failed', 302)
  }

  const safeRedirect = safeGoogleRedirect(oauthState.redirect)
  const mobile = safeRedirect === MOBILE_CALLBACK
  if (mobile && !oauthState.challenge && process.env.ALLOW_LEGACY_MOBILE_OAUTH !== 'true') {
    return sendRedirect(event, '/login?error=app_update_required', 302)
  }
  const session = await usePortalSession(event)
  if (oauthState.linkUserId && session.data.id !== oauthState.linkUserId) {
    return sendRedirect(event, '/login?error=google_auth_failed', 302)
  }

  let googleUser: GoogleUserInfo
  try {
    const tokenRes = await $fetch<GoogleTokenResponse>('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: config.googleClientId,
        client_secret: config.googleClientSecret,
        redirect_uri: googleRedirectUri(event),
        grant_type: 'authorization_code',
      }).toString(),
    })

    if (!tokenRes.access_token) {
      return sendRedirect(event, '/login?error=google_auth_failed', 302)
    }

    googleUser = await $fetch<GoogleUserInfo>('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: {
        Authorization: `Bearer ${tokenRes.access_token}`,
      },
    })
  } catch {
    return sendRedirect(event, '/login?error=google_auth_failed', 302)
  }

  if (!googleUser?.sub || !googleUser?.email || googleUser.email_verified !== true) {
    return sendRedirect(event, '/login?error=google_auth_failed', 302)
  }

  const cleanEmail = googleUser.email.trim().toLowerCase()
  const displayName = (googleUser.name || cleanEmail.split('@')[0] || 'Usuario').trim().slice(0, 150)
  const avatarUrl = googleUser.picture || null
  const db = useDb()
  const now = new Date()
  const ip = getClientIp(event)
  const userAgent = getRequestHeader(event, 'user-agent') || 'unknown'

  let [user] = await db
    .select()
    .from(portalUsers)
    .where(eq(portalUsers.googleId, googleUser.sub))
    .limit(1)

  if (oauthState.linkUserId && user && user.id !== oauthState.linkUserId) {
    return sendRedirect(event, '/perfil?google=conflict', 302)
  }
  if (!user) {
    const [existing] = await db.select().from(portalUsers)
      .where(eq(portalUsers.email, cleanEmail)).limit(1)
    if (existing) {
      if (existing.googleId || oauthState.linkUserId !== existing.id) {
        return sendRedirect(event, oauthState.linkUserId ? '/perfil?google=conflict' : '/login?error=google_link_required', 302)
      }
      user = existing
    } else if (oauthState.linkUserId) {
      return sendRedirect(event, '/perfil?google=conflict', 302)
    }
  }

  if (user) {
    if (!user.isActive) {
      await db.insert(portalLoginLogs).values({
        userId: user.id,
        email: cleanEmail,
        status: 'failed',
        ipAddress: ip,
        userAgent,
      })
      return sendRedirect(event, '/login?error=account_disabled', 302)
    }

    const [updated] = await db
      .update(portalUsers)
      .set({
        googleId: user.googleId || googleUser.sub,
        avatarUrl: avatarUrl || user.avatarUrl,
        name: user.name || displayName,
        lastLoginAt: now,
        updatedAt: now,
      })
      .where(and(
        eq(portalUsers.id, user.id),
        eq(portalUsers.isActive, true),
        user.googleId ? eq(portalUsers.googleId, googleUser.sub) : isNull(portalUsers.googleId),
      ))
      .returning()

    if (!updated) return sendRedirect(event, '/login?error=google_auth_failed', 302)
    user = updated
  } else {
    const [created] = await db
      .insert(portalUsers)
      .values({
        name: displayName,
        email: cleanEmail,
        googleId: googleUser.sub,
        avatarUrl,
        authProvider: 'google',
        isActive: true,
        lastLoginAt: now,
      })
      .onConflictDoNothing()
      .returning()

    if (!created) {
      return sendRedirect(event, '/login?error=google_auth_failed', 302)
    }
    user = created
  }

  await db.insert(portalLoginLogs).values({
    userId: user.id,
    email: cleanEmail,
    status: 'success',
    ipAddress: ip,
    userAgent,
  })

  if (mobile && oauthState.challenge) {
    const mobileUri = new URL(MOBILE_CALLBACK)
    mobileUri.searchParams.set('code', await issueMobileLoginCode(user.id, oauthState.challenge))
    return sendRedirect(event, mobileUri.toString(), 302)
  }

  await session.update({
    id: user.id,
    email: user.email,
    name: user.name,
  })

  if (mobile) {
    const mobileUri = new URL(MOBILE_CALLBACK)
    mobileUri.searchParams.set('id', String(user.id))
    mobileUri.searchParams.set('name', user.name)
    mobileUri.searchParams.set('email', user.email)
    if (user.avatarUrl) {
      mobileUri.searchParams.set('avatarUrl', user.avatarUrl)
    }
    return sendRedirect(event, mobileUri.toString(), 302)
  }

  return sendRedirect(event, oauthState.linkUserId ? '/perfil?google=linked' : safeRedirect, 302)
})
