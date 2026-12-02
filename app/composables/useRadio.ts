import { ref, onMounted } from 'vue'
import type { RadioNowPlaying } from '~~/server/api/radio/nowplaying.get'
import { useEditorialAudio } from './useEditorialAudio'

// URL de streaming configurable para Evolución Radio (Icecast / Shoutcast / MP3 / AAC)
export const DEFAULT_RADIO_STREAM_URL = 'https://r3.webia.studio/listen/evolucion_radio/radio.mp3'

const isPlaying = ref(false)
const isMuted = ref(false)
const volume = ref(80)
const isMinimized = ref(false)
const isLoading = ref(false)
const currentTrack = ref('Señal Digital 24/7')
const currentArtist = ref('')
const currentTitle = ref('Señal Digital 24/7')
const currentArt = ref<string | null>(null)
const listenersCount = ref(0)
const isLiveBroadcast = ref(false)
const streamUrl = ref(DEFAULT_RADIO_STREAM_URL)
const introEnabled = ref(true)
const introUrl = ref<string | null>('https://cms-etv.webia.studio/content/media/2026/12/evolucion-radio-intro.mp3')

const GLOBAL_AUDIO_KEY = '__EVOLUCION_RADIO_AUDIO__'
let reconnectTimer: ReturnType<typeof setTimeout> | null = null
let nowPlayingInterval: ReturnType<typeof setInterval> | null = null
let lastNowPlayingFetch = 0
let userPaused = true
let playingIntro = false

const getGlobalAudio = (): HTMLAudioElement | null => {
  if (typeof window === 'undefined') return null
  const win = window as unknown as Record<string, HTMLAudioElement | undefined>
  return win[GLOBAL_AUDIO_KEY] || null
}

const setGlobalAudio = (audio: HTMLAudioElement) => {
  if (typeof window === 'undefined') return
  const win = window as unknown as Record<string, HTMLAudioElement | undefined>
  win[GLOBAL_AUDIO_KEY] = audio
}

export const useRadio = () => {
  const setupMediaSession = () => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return
    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentTitle.value || currentTrack.value,
      artist: currentArtist.value || 'Evolución Radio',
      album: 'Evolución TV — Medio Digital Independiente',
      artwork: currentArt.value
        ? [{ src: currentArt.value, sizes: '512x512', type: 'image/jpeg' }]
        : undefined
    })
    navigator.mediaSession.setActionHandler('play', () => {
      if (!isPlaying.value) togglePlay()
    })
    navigator.mediaSession.setActionHandler('pause', () => {
      if (isPlaying.value) togglePlay()
    })
  }

  const fetchNowPlaying = async (force = false) => {
    if (typeof window === 'undefined') return
    const now = Date.now()
    if (!force && now - lastNowPlayingFetch < 12_000) return
    lastNowPlayingFetch = now

    try {
      const data = await $fetch<RadioNowPlaying>('/api/radio/nowplaying')
      if (data.songText) currentTrack.value = data.songText
      currentArtist.value = data.artist || ''
      currentTitle.value = data.title || data.songText || 'Señal Digital 24/7'
      currentArt.value = data.art || null
      listenersCount.value = data.listeners || 0
      isLiveBroadcast.value = Boolean(data.isLive)
      introEnabled.value = data.introEnabled ?? true
      introUrl.value = data.introUrl ?? null

      if (isPlaying.value) {
        setupMediaSession()
      }
    } catch {
      // Silenciar fallo transitorio manteniendo último metadato válido
    }
  }

  const startLiveStream = async (audio: HTMLAudioElement) => {
    playingIntro = false
    const separator = streamUrl.value.includes('?') ? '&' : '?'
    audio.src = `${streamUrl.value}${separator}t=${Date.now()}`
    await audio.play()
  }

  const scheduleReconnect = () => {
    if (userPaused || !streamUrl.value || reconnectTimer) return
    if (playingIntro) {
      playingIntro = false
      const audio = getAudio()
      if (audio && !userPaused) {
        startLiveStream(audio).catch(() => { isLoading.value = false })
      }
      return
    }
    reconnectTimer = setTimeout(async () => {
      reconnectTimer = null
      const audio = getAudio()
      if (!audio || userPaused) return
      try {
        isLoading.value = true
        await startLiveStream(audio)
        isPlaying.value = true
      } catch {
        isLoading.value = false
      }
    }, 3000)
  }

  const getAudio = () => {
    if (typeof window === 'undefined') return null
    let audio = getGlobalAudio()
    if (!audio) {
      audio = new Audio()
      audio.preload = 'none'
      audio.volume = isMuted.value ? 0 : volume.value / 100

      audio.addEventListener('waiting', () => {
        isLoading.value = true
      })
      audio.addEventListener('playing', () => {
        isLoading.value = false
        isPlaying.value = true
        setupMediaSession()
      })
      audio.addEventListener('pause', () => {
        isLoading.value = false
        if (userPaused) {
          isPlaying.value = false
        }
      })
      audio.addEventListener('ended', () => {
        if (playingIntro && !userPaused) {
          const current = getAudio()
          if (current) {
            isLoading.value = true
            startLiveStream(current).catch(() => {
              isLoading.value = false
              isPlaying.value = false
            })
          }
        }
      })
      audio.addEventListener('stalled', scheduleReconnect)
      audio.addEventListener('error', scheduleReconnect)

      setGlobalAudio(audio)
    }
    return audio
  }

  const togglePlay = async () => {
    const audio = getAudio()
    if (!audio) return

    if (isPlaying.value) {
      userPaused = true
      playingIntro = false
      if (reconnectTimer) {
        clearTimeout(reconnectTimer)
        reconnectTimer = null
      }
      audio.pause()
      isPlaying.value = false
      if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
        navigator.mediaSession.playbackState = 'paused'
      }
      return
    }

    userPaused = false
    const { stopTrack } = useEditorialAudio()
    stopTrack()
    if (streamUrl.value) {
      try {
        isLoading.value = true
        await fetchNowPlaying(true)
        if (introEnabled.value && introUrl.value) {
          playingIntro = true
          audio.src = introUrl.value
          await audio.play()
        } else {
          await startLiveStream(audio)
        }
        isPlaying.value = true
        setupMediaSession()
        if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
          navigator.mediaSession.playbackState = 'playing'
        }
      } catch {
        isLoading.value = false
        isPlaying.value = false
      }
    } else {
      isPlaying.value = true
      setupMediaSession()
    }
  }

  const setVolume = (val: number) => {
    volume.value = Math.max(0, Math.min(100, val))
    if (volume.value > 0 && isMuted.value) {
      isMuted.value = false
    }
    if (typeof window !== 'undefined') {
      localStorage.setItem('etv-radio-volume', String(volume.value))
      localStorage.setItem('etv-radio-muted', String(isMuted.value))
    }
    const audio = getAudio()
    if (audio) {
      audio.volume = isMuted.value ? 0 : volume.value / 100
    }
  }

  const toggleMute = () => {
    isMuted.value = !isMuted.value
    if (typeof window !== 'undefined') {
      localStorage.setItem('etv-radio-muted', String(isMuted.value))
    }
    const audio = getAudio()
    if (audio) {
      audio.volume = isMuted.value ? 0 : volume.value / 100
    }
  }

  const toggleMinimize = () => {
    isMinimized.value = !isMinimized.value
    if (typeof window !== 'undefined') {
      localStorage.setItem('etv-radio-minimized', String(isMinimized.value))
    }
  }

  onMounted(() => {
    if (typeof window === 'undefined') return
    const savedVol = localStorage.getItem('etv-radio-volume')
    const savedMute = localStorage.getItem('etv-radio-muted')
    const savedMin = localStorage.getItem('etv-radio-minimized')

    if (savedVol !== null && !Number.isNaN(Number(savedVol))) {
      volume.value = Math.max(0, Math.min(100, Number(savedVol)))
    }
    if (savedMute !== null) {
      isMuted.value = savedMute === 'true'
    }
    if (savedMin !== null) {
      isMinimized.value = savedMin === 'true'
    } else if (window.innerWidth < 640) {
      isMinimized.value = true
    }

    const existing = getGlobalAudio()
    if (existing) {
      existing.volume = isMuted.value ? 0 : volume.value / 100
      isPlaying.value = !existing.paused
    }

    fetchNowPlaying()
    if (!nowPlayingInterval) {
      nowPlayingInterval = setInterval(() => {
        fetchNowPlaying(true)
      }, 20_000)
    }
  })

  return {
    isPlaying,
    isMuted,
    volume,
    isMinimized,
    isLoading,
    currentTrack,
    currentArtist,
    currentTitle,
    currentArt,
    listenersCount,
    isLiveBroadcast,
    streamUrl,
    fetchNowPlaying,
    togglePlay,
    setVolume,
    toggleMute,
    toggleMinimize
  }
}
