import { createAudioToken, isAllowedAudioUrl } from '../../utils/audioToken'
import { enforceRateLimit } from '../../utils/requestLimits'

export default defineEventHandler(async (event) => {
  enforceRateLimit(event, 'audio-token', 60)

  const body = await readBody<{ src?: unknown }>(event)
  const safeSrc = isAllowedAudioUrl(body?.src)
  if (!safeSrc) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Origen de audio no permitido.',
    })
  }

  const token = createAudioToken(event, safeSrc)
  setResponseHeader(event, 'Cache-Control', 'no-store')
  return {
    streamUrl: `/api/media/audio?token=${encodeURIComponent(token)}`,
  }
})
