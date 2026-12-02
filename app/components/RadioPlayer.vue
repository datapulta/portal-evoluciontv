<script setup lang="ts">
import { computed } from 'vue'
import { useRadio } from '~/composables/useRadio'
import { useEditorialAudio } from '~/composables/useEditorialAudio'

const {
  isPlaying: radioPlaying,
  isMinimized,
  isLoading: radioLoading,
  currentTrack,
  currentArt,
  togglePlay: toggleRadioPlay,
  toggleMinimize,
} = useRadio()

const {
  activeTrack: editorialTrack,
  isPlaying: editorialPlaying,
  isLoading: editorialLoading,
  toggleTrack: toggleEditorialTrack,
} = useEditorialAudio()

const isEditorialMode = computed(() => Boolean(editorialTrack.value) && !radioPlaying.value)
const activePlaying = computed(() => (isEditorialMode.value ? editorialPlaying.value : radioPlaying.value))
const activeLoading = computed(() => (isEditorialMode.value ? editorialLoading.value : radioLoading.value))
const activeArt = computed(() => (isEditorialMode.value ? (editorialTrack.value?.cover || null) : currentArt.value))

const onMainTogglePlay = () => {
  if (isEditorialMode.value) {
    toggleEditorialTrack()
  } else {
    toggleRadioPlay()
  }
}

const switchToLiveRadio = () => {
  toggleRadioPlay()
}
</script>

<template>
  <aside
    aria-label="Reproductor Evolución Radio"
    class="fixed bottom-4 left-4 z-50 max-w-[calc(100vw-2rem)]"
  >
    <!-- Modo Mini-Dock compacto -->
    <div
      v-if="isMinimized"
      class="flex items-center gap-2.5 bg-white/95 dark:bg-neutral-950/95 backdrop-blur-md border-2 border-etv-blue-500/80 text-neutral-900 dark:text-white pl-2 pr-3 py-1.5 rounded-full shadow-2xl transition-all"
    >
      <button
        type="button"
        @click="onMainTogglePlay"
        :aria-label="activePlaying ? 'Pausar reproducción' : 'Reproducir'"
        class="w-8 h-8 rounded-full bg-gradient-to-br from-etv-blue-500 to-etv-orange-500 hover:brightness-110 text-white flex items-center justify-center shrink-0 shadow-sm cursor-pointer transition-transform active:scale-95"
      >
        <svg v-if="activeLoading" class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
        </svg>
        <svg v-else-if="activePlaying" class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
          <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
        </svg>
        <svg v-else class="w-4 h-4 ml-0.5" viewBox="0 0 24 24" fill="currentColor">
          <path d="M8 5v14l11-7z" />
        </svg>
      </button>

      <button
        type="button"
        @click="toggleMinimize"
        class="flex items-center gap-2 text-left cursor-pointer group max-w-[200px]"
        title="Expandir reproductor"
      >
        <span class="relative flex h-2 w-2 shrink-0" v-if="activePlaying">
          <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-etv-blue-400 opacity-75"></span>
          <span class="relative inline-flex rounded-full h-2 w-2 bg-etv-blue-500"></span>
        </span>
        <span class="text-xs font-black tracking-tight truncate group-hover:text-etv-orange-600 dark:group-hover:text-etv-orange-400 transition-colors">
          <template v-if="isEditorialMode">
            {{ editorialTrack?.title }}
          </template>
          <template v-else>
            EVOLUCIÓN <span class="text-etv-blue-600 dark:text-etv-blue-400 font-bold">Radio</span>
          </template>
        </span>
        <svg class="w-3.5 h-3.5 text-neutral-400 group-hover:text-etv-blue-500 transition-colors shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
        </svg>
      </button>
    </div>

    <!-- Vista expandida limpia (sin barra de volumen, con botón claro de minimizar) -->
    <div
      v-else
      class="w-[330px] sm:w-[360px] bg-white/95 dark:bg-neutral-950/95 backdrop-blur-md border-2 border-etv-blue-500/80 rounded-2xl p-3 shadow-2xl flex flex-col gap-2.5 transition-colors"
    >
      <div class="flex items-center gap-3">
        <!-- Botón circular Play / Pause -->
        <button
          type="button"
          @click="onMainTogglePlay"
          :aria-label="activePlaying ? 'Pausar reproducción' : 'Reproducir'"
          class="relative overflow-hidden w-12 h-12 rounded-full bg-gradient-to-br from-etv-blue-500 to-etv-orange-500 hover:brightness-110 text-white flex items-center justify-center shrink-0 shadow-lg shadow-etv-blue-900/25 hover:scale-105 active:scale-95 transition-all cursor-pointer ring-4 ring-etv-blue-500/20"
        >
          <img
            v-if="activeArt"
            :src="activeArt"
            alt=""
            class="absolute inset-0 w-full h-full object-cover opacity-35"
          />
          <svg v-if="activeLoading" class="relative z-10 w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
          </svg>
          <svg v-else-if="activePlaying" class="relative z-10 w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
            <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
          </svg>
          <svg v-else class="relative z-10 w-5 h-5 ml-0.5" viewBox="0 0 24 24" fill="currentColor">
            <path d="M8 5v14l11-7z" />
          </svg>
        </button>

        <!-- Título y estado -->
        <div class="flex-1 min-w-0">
          <template v-if="isEditorialMode">
            <p class="text-sm font-black tracking-tight text-etv-orange-600 dark:text-etv-orange-500 truncate">
              {{ editorialTrack?.title }}
            </p>
            <p class="text-[11px] font-medium text-neutral-600 dark:text-neutral-300 truncate">
              {{ editorialTrack?.artist }}
            </p>
          </template>
          <template v-else>
            <NuxtLink to="/radio" class="flex flex-col leading-none group w-fit" title="Ir a página de Evolución Radio">
              <span class="text-base font-black tracking-tight text-etv-orange-600 dark:text-etv-orange-500 group-hover:underline">
                EVOLUCIÓN
              </span>
              <span class="text-xs font-bold tracking-wide text-etv-blue-600 dark:text-etv-blue-400 -mt-0.5">
                Radio
              </span>
            </NuxtLink>
            <p
              class="text-[11px] font-medium text-neutral-600 dark:text-neutral-300 truncate flex items-center gap-1.5 mt-0.5"
              :title="currentTrack"
            >
              <span
                v-if="radioPlaying"
                class="w-1.5 h-1.5 rounded-full bg-etv-blue-500 animate-pulse shrink-0"
              ></span>
              <span class="truncate">{{ radioPlaying ? `En vivo · ${currentTrack}` : currentTrack }}</span>
            </p>
          </template>
        </div>

        <!-- Acciones: Cambiar a Radio / Ir a Radio + Botón visible de Minimizar -->
        <div class="flex flex-col items-end gap-1.5 shrink-0">
          <button
            type="button"
            @click="toggleMinimize"
            aria-label="Minimizar reproductor"
            title="Minimizar reproductor"
            class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 dark:bg-white/10 dark:hover:bg-white/20 text-neutral-700 dark:text-neutral-200 border border-neutral-300 dark:border-white/15 text-[10px] font-semibold transition-colors cursor-pointer"
          >
            <span>Minimizar</span>
            <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          <button
            v-if="isEditorialMode"
            type="button"
            @click="switchToLiveRadio"
            title="Detener canción y escuchar Evolución Radio al aire"
            class="inline-flex items-center gap-1 bg-etv-orange-500 hover:bg-etv-orange-400 text-neutral-950 px-2.5 py-0.5 rounded-lg text-[10px] font-black transition-colors cursor-pointer"
          >
            <span class="w-1.5 h-1.5 rounded-full bg-neutral-950 animate-pulse"></span>
            Radio en vivo
          </button>
          <NuxtLink
            v-else
            to="/radio"
            title="Abrir página dedicada de Evolución Radio"
            class="inline-flex items-center gap-1 bg-etv-blue-500/10 hover:bg-etv-blue-500/20 text-etv-blue-600 dark:text-etv-blue-400 border border-etv-blue-500/30 px-2 py-0.5 rounded-lg text-[10px] font-bold transition-colors"
          >
            Ir a Radio
            <svg class="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </NuxtLink>
        </div>
      </div>
    </div>
  </aside>
</template>
