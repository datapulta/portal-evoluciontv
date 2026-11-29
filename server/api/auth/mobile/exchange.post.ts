import { MOBILE_PROOF_PATTERN } from '../../../utils/googleOAuth'
import { exchangeMobileLoginCode } from '../../../utils/mobileLogin'
import { enforceRateLimit } from '../../../utils/requestLimits'

export default defineEventHandler(async (event) => {
  enforceRateLimit(event, 'mobile-exchange', 60)
  setResponseHeader(event, 'Cache-Control', 'no-store')
  const body = await readBody<{ code?: string; verifier?: string }>(event)
  if (typeof body?.code !== 'string' || !MOBILE_PROOF_PATTERN.test(body.code) ||
      typeof body.verifier !== 'string' || !MOBILE_PROOF_PATTERN.test(body.verifier)) {
    throw createError({ statusCode: 400, statusMessage: 'Canje inválido.' })
  }

  const user = await exchangeMobileLoginCode(body.code, body.verifier)
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Canje inválido o vencido.' })
  return { user }
})
