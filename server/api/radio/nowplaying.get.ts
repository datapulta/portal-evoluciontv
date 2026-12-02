import { enforceRateLimit } from '../../utils/requestLimits'
import { getRadioIntroSettings } from '../../utils/portalSettings'

export interface RadioNowPlaying {
  stationName: string
  songText: string
  artist: string
  title: string
  album: string
  art: string | null
  listeners: number
  isLive: boolean
  introEnabled: boolean
  introUrl: string | null
}

const AZURACAST_NOWPLAYING_URL = 'https://r3.webia.studio/api/nowplaying/evolucion_radio'
const CACHE_TTL_MS = 15_000

const DEFAULT_RESPONSE: RadioNowPlaying = {
  stationName: 'Evolución Radio',
  songText: 'Señal Digital 24/7',
  artist: '',
  title: 'Señal Digital 24/7',
  album: '',
  art: null,
  listeners: 0,
  isLive: false,
  introEnabled: true,
  introUrl: 'https://cms-etv.webia.studio/content/media/2026/12/evolucion-radio-intro.mp3',
}

let cachedData: RadioNowPlaying | null = null
let cachedAt = 0

export default defineEventHandler(async (event) => {
  enforceRateLimit(event, 'radio-nowplaying', 180)
  setHeader(event, 'Cache-Control', 'public, max-age=10')

  const now = Date.now()
  if (cachedData && now - cachedAt < CACHE_TTL_MS) {
    return cachedData
  }

  const intro = await getRadioIntroSettings()

  try {
    const res = await $fetch<any>(AZURACAST_NOWPLAYING_URL, { timeout: 5000 })
    const song = res?.now_playing?.song || {}
    const payload: RadioNowPlaying = {
      stationName: 'Evolución Radio',
      songText: String(song.text || 'Señal Digital 24/7').trim(),
      artist: String(song.artist || '').trim(),
      title: String(song.title || song.text || 'Señal Digital 24/7').trim(),
      album: String(song.album || '').trim(),
      art: typeof song.art === 'string' && song.art.startsWith('http') ? song.art : null,
      listeners: Number(res?.listeners?.current ?? res?.listeners?.total ?? 0) || 0,
      isLive: Boolean(res?.live?.is_live),
      introEnabled: intro.enabled,
      introUrl: intro.url,
    }

    cachedData = payload
    cachedAt = now
    return payload
  } catch {
    return cachedData ? { ...cachedData, introEnabled: intro.enabled, introUrl: intro.url } : { ...DEFAULT_RESPONSE, introEnabled: intro.enabled, introUrl: intro.url }
  }
})
