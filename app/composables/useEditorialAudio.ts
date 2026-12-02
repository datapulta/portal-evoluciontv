import { ref } from 'vue'
import { useRadio } from './useRadio'

export interface EditorialTrack {
  src: string
  title: string
  artist: string
  cover?: string
}

const activeTrack = ref<EditorialTrack | null>(null)
const isPlaying = ref(false)
const isLoading = ref(false)
const isMuted = ref(false)
const currentTime = ref(0)
const duration = ref(0)
const errorMessage = ref('')

const GLOBAL_KEY = '__EVOLUCION_EDITORIAL_AUDIO__'
const tokenCache = new Map<string, { url: string; exp: number }>()

const getGlobalAudio = (): HTMLAudioElement | null => {
  if (typeof window === 'undefined') return null
  const win = window as unknown as Record<string, HTMLAudioElement | undefined>
  if (!win[GLOBAL_KEY]) {
    const audio = new Audio()
    audio.preload = 'metadata'
    audio.setAttribute('controlsList', 'nodownload')
    audio.addEventListener('loadedmetadata', () => {
      duration.value = audio.duration || 0
    })
    audio.addEventListener('timeupdate', () => {
      currentTime.value = audio.currentTime || 0
    })
    audio.addEventListener('ended', () => {
      isPlaying.value = false
      currentTime.value = 0
    })
    audio.addEventListener('pause', () => {
      isPlaying.value = false
    })
    audio.addEventListener('play', () => {
      isPlaying.value = true
    })
    audio.addEventListener('error', () => {
      errorMessage.value = 'No se pudo cargar la pista.'
      isPlaying.value = false
      isLoading.value = false
    })
    win[GLOBAL_KEY] = audio
  }
  return win[GLOBAL_KEY] || null
}

export const useEditorialAudio = () => {
  const resolveStreamUrl = async (src: string) => {
    const cached = tokenCache.get(src)
    if (cached && cached.exp > Date.now()) {
      return cached.url
    }
    const res = await $fetch<{ streamUrl: string }>('/api/media/audio-token', {
      method: 'POST',
      body: { src },
    })
    tokenCache.set(src, { url: res.streamUrl, exp: Date.now() + 20 * 60_000 })
    return res.streamUrl
  }

  const playTrack = async (track: EditorialTrack) => {
    const audio = getGlobalAudio()
    if (!audio) return

    const { isPlaying: radioPlaying, togglePlay: toggleRadioPlay } = useRadio()
    if (radioPlaying.value) {
      toggleRadioPlay()
    }

    errorMessage.value = ''
    const isSame = activeTrack.value?.src === track.src
    if (!isSame || !audio.src) {
      isLoading.value = true
      currentTime.value = 0
      duration.value = 0
      activeTrack.value = track
      try {
        const streamUrl = await resolveStreamUrl(track.src)
        audio.src = streamUrl
        audio.muted = isMuted.value
      } catch {
        errorMessage.value = 'Audio no disponible temporalmente.'
        isLoading.value = false
        return
      } finally {
        isLoading.value = false
      }
    }

    try {
      await audio.play()
    } catch {
      errorMessage.value = 'No se pudo iniciar la reproducción.'
    }
  }

  const toggleTrack = async (track?: EditorialTrack) => {
    const audio = getGlobalAudio()
    if (!audio) return

    if (track && activeTrack.value?.src !== track.src) {
      await playTrack(track)
      return
    }

    if (isPlaying.value) {
      audio.pause()
    } else if (activeTrack.value) {
      await playTrack(activeTrack.value)
    }
  }

  const seek = (percent: number) => {
    const audio = getGlobalAudio()
    if (!audio || !duration.value || !Number.isFinite(percent)) return
    const targetTime = (Math.min(100, Math.max(0, percent)) / 100) * duration.value
    audio.currentTime = targetTime
    currentTime.value = targetTime
  }

  const toggleMute = () => {
    isMuted.value = !isMuted.value
    const audio = getGlobalAudio()
    if (audio) audio.muted = isMuted.value
  }

  const stopTrack = () => {
    const audio = getGlobalAudio()
    if (audio) {
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
    }
    isPlaying.value = false
    isLoading.value = false
    currentTime.value = 0
    duration.value = 0
    activeTrack.value = null
  }

  return {
    activeTrack,
    isPlaying,
    isLoading,
    isMuted,
    currentTime,
    duration,
    errorMessage,
    toggleTrack,
    seek,
    toggleMute,
    stopTrack,
  }
}
