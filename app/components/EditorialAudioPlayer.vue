<script setup lang="ts">
import { ref, computed, onUnmounted } from 'vue'
import { useRadio } from '~/composables/useRadio'

const props = defineProps<{
  src: string
  title?: string
  artist?: string
  cover?: string
}>()

const { isPlaying: radioPlaying, togglePlay: toggleRadioPlay } = useRadio()

const isPlaying = ref(false)
const isLoading = ref(false)
const isMuted = ref(false)
const currentTime = ref(0)
const duration = ref(0)
const errorMessage = ref('')

let audioEl: HTMLAudioElement | null = null
let cachedStreamUrl: string | null = null

const displayTitle = computed(() => {
  if (props.title?.trim()) return props.title.trim()
  try {
    const pathname = new URL(props.src).pathname
    const base = pathname.split('/').pop() || 'Pista de audio'
    return decodeURIComponent(base).replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ')
  } catch {
    return 'Pista de audio'
  }
})

const displayArtist = computed(() => props.artist?.trim() || 'Evolución TV · Exclusiva')

const progressPercent = computed(() => {
  if (!duration.value || duration.value <= 0) return 0
  return Math.min(100, Math.max(0, (currentTime.value / duration.value) * 100))
})

const formatTime = (sec: number) => {
  if (!Number.isFinite(sec) || sec < 0) return '0:00'
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${m}:${s < 10 ? '0' : ''}${s}`
}

const ensureAudio = async () => {
  if (audioEl) return audioEl
  isLoading.value = true
  errorMessage.value = ''
  try {
    if (!cachedStreamUrl) {
      const res = await $fetch<{ streamUrl: string }>('/api/media/audio-token', {
        method: 'POST',
        body: { src: props.src },
      })
      cachedStreamUrl = res.streamUrl
    }
    const audio = new Audio(cachedStreamUrl)
    audio.preload = 'metadata'
    audio.muted = isMuted.value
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

    audioEl = audio
    return audio
  } catch {
    errorMessage.value = 'Audio no disponible temporalmente.'
    return null
  } finally {
    isLoading.value = false
  }
}

const togglePlay = async () => {
  if (isLoading.value) return
  const audio = await ensureAudio()
  if (!audio) return

  if (isPlaying.value) {
    audio.pause()
  } else {
    if (radioPlaying.value) {
      toggleRadioPlay()
    }
    try {
      await audio.play()
    } catch {
      errorMessage.value = 'No se pudo iniciar la reproducción.'
    }
  }
}

const onSeek = (event: Event) => {
  if (!audioEl || !duration.value) return
  const input = event.target as HTMLInputElement
  const nextPct = Number(input.value)
  if (!Number.isFinite(nextPct)) return
  const targetTime = (nextPct / 100) * duration.value
  audioEl.currentTime = targetTime
  currentTime.value = targetTime
}

const toggleMute = () => {
  isMuted.value = !isMuted.value
  if (audioEl) {
    audioEl.muted = isMuted.value
  }
}

onUnmounted(() => {
  if (audioEl) {
    audioEl.pause()
    audioEl.src = ''
    audioEl = null
  }
})
</script>

<template>
  <div
    class="not-prose my-7 select-none rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-900 text-white p-4 sm:p-5 shadow-xl"
    @contextmenu.prevent
    @dragstart.prevent
  >
    <div class="flex items-center gap-4">
      <!-- Portada / Ícono -->
      <div class="relative w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden shrink-0 bg-gradient-to-br from-etv-orange-500/25 to-etv-blue-500/25 border border-white/10 flex items-center justify-center">
        <img
          v-if="cover"
          :src="cover"
          :alt="displayTitle"
          class="w-full h-full object-cover pointer-events-none"
          draggable="false"
        />
        <svg v-else class="w-7 h-7 text-etv-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
        </svg>
      </div>

      <!-- Info y Controles -->
      <div class="flex-1 min-w-0">
        <div class="flex items-center justify-between gap-2">
          <div class="min-w-0">
            <span class="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-etv-orange-400">
              <span class="w-1.5 h-1.5 rounded-full bg-etv-orange-400"></span>
              REPRODUCTOR PROTEGIDO · ETV
            </span>
            <h4 class="text-sm sm:text-base font-bold text-white truncate mt-0.5">
              {{ displayTitle }}
            </h4>
            <p class="text-xs text-neutral-400 truncate">
              {{ displayArtist }}
            </p>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            <button
              type="button"
              class="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-neutral-200 flex items-center justify-center transition-colors"
              :aria-label="isMuted ? 'Activar sonido' : 'Silenciar'"
              @click="toggleMute"
            >
              <svg v-if="isMuted" class="w-4 h-4 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
              </svg>
              <svg v-else class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
              </svg>
            </button>

            <button
              type="button"
              class="w-11 h-11 rounded-full bg-etv-orange-500 hover:bg-etv-orange-400 text-neutral-950 flex items-center justify-center shadow-lg transition-transform active:scale-95"
              :aria-label="isPlaying ? 'Pausar' : 'Reproducir'"
              @click="togglePlay"
            >
              <svg v-if="isLoading" class="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
              </svg>
              <svg v-else-if="isPlaying" class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
              </svg>
              <svg v-else class="w-5 h-5 translate-x-0.5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            </button>
          </div>
        </div>

        <!-- Barra de progreso -->
        <div class="mt-3 flex items-center gap-2.5">
          <span class="text-[11px] font-mono text-neutral-400 w-9 shrink-0">{{ formatTime(currentTime) }}</span>
          <input
            type="range"
            min="0"
            max="100"
            step="0.5"
            :value="progressPercent"
            :disabled="!duration"
            class="w-full h-1.5 rounded-full accent-etv-orange-500 bg-white/15 cursor-pointer disabled:opacity-50"
            aria-label="Progreso de reproducción"
            @input="onSeek"
          />
          <span class="text-[11px] font-mono text-neutral-400 w-9 text-right shrink-0">{{ formatTime(duration) }}</span>
        </div>

        <p v-if="errorMessage" class="mt-1.5 text-xs text-red-400">
          {{ errorMessage }}
        </p>
      </div>
    </div>
  </div>
</template>
