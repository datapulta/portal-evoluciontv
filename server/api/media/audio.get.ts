import { Readable } from 'node:stream'
import { verifyAudioToken } from '../../utils/audioToken'
import { enforceRateLimit } from '../../utils/requestLimits'

export default defineEventHandler(async (event) => {
  enforceRateLimit(event, 'audio-stream', 120)

  // Bloquear apertura directa en pestaña nueva o navegación directa
  const fetchDest = (getRequestHeader(event, 'sec-fetch-dest') || '').toLowerCase()
  const fetchMode = (getRequestHeader(event, 'sec-fetch-mode') || '').toLowerCase()
  if (fetchDest === 'document' || fetchMode === 'navigate') {
    throw createError({ statusCode: 403, statusMessage: 'Acceso directo no permitido.' })
  }

  if (process.env.NODE_ENV === 'production') {
    const referer = getRequestHeader(event, 'referer') || ''
    const host = getRequestHeader(event, 'host') || ''
    if (referer) {
      try {
        const refHost = new URL(referer).host.toLowerCase()
        if (refHost !== host.toLowerCase() && refHost !== 'etv.webia.studio') {
          throw createError({ statusCode: 403, statusMessage: 'Origen no autorizado.' })
        }
      } catch (err: any) {
        if (err?.statusCode === 403) throw err
        throw createError({ statusCode: 403, statusMessage: 'Origen no autorizado.' })
      }
    }
  }

  const query = getQuery(event)
  const token = typeof query.token === 'string' ? query.token : ''
  const payload = verifyAudioToken(event, token)
  if (!payload) {
    throw createError({ statusCode: 403, statusMessage: 'Token de audio inválido o expirado.' })
  }

  const upstreamHeaders: Record<string, string> = {}
  const range = getRequestHeader(event, 'range')
  if (range) {
    upstreamHeaders.Range = range
  }

  const upstream = await fetch(payload.src, { headers: upstreamHeaders })
  if (!upstream.ok && upstream.status !== 206) {
    throw createError({ statusCode: 502, statusMessage: 'No se pudo obtener la pista de audio.' })
  }

  setResponseStatus(event, upstream.status)
  const contentType = upstream.headers.get('content-type') || 'audio/mpeg'
  setResponseHeader(event, 'Content-Type', contentType)
  setResponseHeader(event, 'Content-Disposition', 'inline')
  setResponseHeader(event, 'Cache-Control', 'no-store')
  setResponseHeader(event, 'X-Content-Type-Options', 'nosniff')

  const acceptRanges = upstream.headers.get('accept-ranges')
  if (acceptRanges) setResponseHeader(event, 'Accept-Ranges', acceptRanges)
  const contentRange = upstream.headers.get('content-range')
  if (contentRange) setResponseHeader(event, 'Content-Range', contentRange)
  const contentLength = upstream.headers.get('content-length')
  if (contentLength) setResponseHeader(event, 'Content-Length', contentLength)

  if (!upstream.body) {
    return null
  }
  return sendStream(event, Readable.fromWeb(upstream.body as any))
})
