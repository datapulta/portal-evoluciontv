import { getGoogleConfig } from '../../utils/googleConfig'
import { isEmailAuthEnabled } from '../../utils/portalSettings'

export default defineEventHandler(async (event) => {
  const config = getGoogleConfig(event)
  const emailAuthEnabled = await isEmailAuthEnabled()

  return {
    emailAuthEnabled,
    googleAuthEnabled: Boolean(config.googleClientId && config.googleClientSecret),
  }
})
