<script setup lang="ts">
import { computed, ref } from 'vue'
import { rosterMembers, type RosterCategory } from '~/data/roster'

useHead({
  title: 'Locutores y Creadores de Contenido | Evolución TV',
  meta: [
    {
      name: 'description',
      content: 'Conoce al roster de locutores y creadores de contenido de Evolución Radio y Evolución TV.'
    },
    {
      property: 'og:title',
      content: 'Locutores y Creadores de Contenido | Evolución TV'
    },
    {
      property: 'og:description',
      content: 'Las voces, conductores y creadores detrás de la señal de Evolución TV.'
    }
  ]
})

type FilterOption = 'todos' | 'locutor' | 'creador'

const activeFilter = ref<FilterOption>('todos')

const filters: { id: FilterOption; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'locutor', label: 'Locutores' },
  { id: 'creador', label: 'Creadores de Contenido' }
]

const filteredMembers = computed(() => {
  if (activeFilter.value === 'todos') return rosterMembers
  return rosterMembers.filter(
    (member) => member.category === activeFilter.value || member.category === 'ambos'
  )
})

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

function getCategoryBadgeClass(category: RosterCategory): string {
  if (category === 'creador') {
    return 'bg-etv-orange-50 dark:bg-etv-orange-950/40 border-etv-orange-200 dark:border-etv-orange-900/60 text-etv-orange-700 dark:text-etv-orange-400'
  }
  return 'bg-etv-blue-500/10 border-etv-blue-500/30 text-etv-blue-600 dark:text-etv-blue-400'
}
</script>

<template>
  <div class="relative min-h-screen py-8 md:py-12 px-4 transition-colors duration-200 overflow-hidden">
    <!-- Resplandor ambiental dual -->
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,rgba(1,171,232,0.12),rgba(254,153,3,0.06)_50%,transparent_75%)]"
    ></div>

    <div class="relative max-w-5xl mx-auto space-y-8">
      <!-- Navegación superior -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <NuxtLink
          to="/radio"
          class="inline-flex items-center gap-2 text-xs md:text-sm font-bold text-neutral-600 dark:text-neutral-400 hover:text-etv-blue-600 dark:hover:text-etv-blue-400 transition-colors"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Volver a Evolución Radio
        </NuxtLink>

        <NuxtLink
          to="/"
          class="text-xs font-bold text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors"
        >
          Ir a Portada →
        </NuxtLink>
      </div>

      <!-- Encabezado del Roster -->
      <header class="bg-white/95 dark:bg-neutral-900/80 backdrop-blur-md border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 sm:p-8 shadow-lg space-y-5">
        <div class="space-y-2">
          <span class="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-etv-blue-600 dark:text-etv-blue-400">
            <span class="w-2 h-2 rounded-full bg-etv-orange-500"></span>
            Talento Evolución
          </span>
          <h1 class="text-3xl sm:text-4xl font-black tracking-tight text-neutral-900 dark:text-white">
            Locutores y <span class="text-etv-orange-500">Creadores</span>
          </h1>
          <p class="text-sm sm:text-base text-neutral-600 dark:text-neutral-300 max-w-2xl leading-relaxed">
            Conoce a las voces que acompañan la programación de Evolución Radio y a los creadores de contenido que dan vida a nuestras producciones digitales.
          </p>
        </div>

        <!-- Filtros por categoría -->
        <div class="flex flex-wrap items-center gap-2 pt-1">
          <button
            v-for="filter in filters"
            :key="filter.id"
            type="button"
            @click="activeFilter = filter.id"
            :class="[
              'px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer',
              activeFilter === filter.id
                ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 border-neutral-900 dark:border-white shadow-sm'
                : 'bg-neutral-50 dark:bg-neutral-950/60 text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-neutral-800 hover:border-etv-blue-400/60'
            ]"
          >
            {{ filter.label }}
          </button>
        </div>
      </header>

      <!-- Grid del Roster -->
      <section aria-label="Listado de locutores y creadores" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        <article
          v-for="member in filteredMembers"
          :key="member.id"
          class="bg-white/95 dark:bg-neutral-900/80 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-etv-blue-300 dark:hover:border-etv-blue-800 transition-all flex flex-col justify-between gap-4"
        >
          <div class="space-y-4">
            <div class="flex items-start gap-3.5">
              <div class="w-14 h-14 rounded-2xl overflow-hidden shrink-0 border border-neutral-200 dark:border-neutral-700 bg-gradient-to-br from-etv-blue-500 to-etv-orange-500 flex items-center justify-center text-white font-black text-lg">
                <img
                  v-if="member.avatar"
                  :src="member.avatar"
                  :alt="member.name"
                  class="w-full h-full object-cover"
                />
                <span v-else>{{ getInitials(member.name) }}</span>
              </div>

              <div class="min-w-0 space-y-1">
                <span
                  :class="[
                    'inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full border',
                    getCategoryBadgeClass(member.category)
                  ]"
                >
                  {{ member.roleLabel }}
                </span>
                <h2 class="text-lg font-extrabold text-neutral-900 dark:text-white leading-snug">
                  {{ member.name }}
                </h2>
                <p class="text-xs font-semibold text-etv-blue-600 dark:text-etv-blue-400">
                  {{ member.showOrTopic }}
                </p>
              </div>
            </div>

            <p class="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
              {{ member.bio }}
            </p>
          </div>

          <div
            v-if="member.schedule || (member.socials && member.socials.length)"
            class="pt-3 border-t border-neutral-200/80 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2 text-xs"
          >
            <span v-if="member.schedule" class="font-medium text-neutral-500 dark:text-neutral-400">
              {{ member.schedule }}
            </span>

            <div v-if="member.socials && member.socials.length" class="flex flex-wrap items-center gap-2">
              <a
                v-for="social in member.socials"
                :key="social.url"
                :href="social.url"
                target="_blank"
                rel="noopener noreferrer"
                class="font-bold text-etv-blue-600 dark:text-etv-blue-400 hover:underline"
              >
                {{ social.label }} ↗
              </a>
            </div>
          </div>
        </article>
      </section>
    </div>
  </div>
</template>
