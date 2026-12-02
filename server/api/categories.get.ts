import { getGhostConfig } from '~~/server/utils/ghostAdmin'
import { enforceRateLimit } from '~~/server/utils/requestLimits'

export interface NavCategory {
  id: string
  name: string
  slug: string
  color?: string
  description?: string
}

const CACHE_TTL_MS = 5 * 60_000

const FALLBACK_CATEGORIES: NavCategory[] = [
  { id: 'cat-1', name: 'Coberturas ETV', slug: 'coberturas-etv', color: '#ea580c', description: 'Coberturas especiales y despachos periodísticos.' },
  { id: 'cat-2', name: 'Más bandas', slug: 'mas-bandas', color: '#8b5cf6', description: 'Música y cultura alternativa.' },
  { id: 'cat-3', name: 'EvolucioNotas', slug: 'evolucionotas', color: '#01abe8', description: 'Columna crítica y apuntes de redacción.' },
  { id: 'cat-4', name: 'Quiénes somos', slug: 'quienes-somos', color: '#fe9903', description: 'Manifiesto y equipo de Evolución TV.' }
]

let cachedCategories: NavCategory[] | null = null
let cachedAt = 0

export default defineEventHandler(async (event) => {
  enforceRateLimit(event, 'categories', 120)

  const now = Date.now()
  if (cachedCategories && now - cachedAt < CACHE_TTL_MS) {
    return cachedCategories
  }

  const { apiUrl, contentKey } = getGhostConfig()

  if (!contentKey) {
    return FALLBACK_CATEGORIES
  }

  try {
    const url = new URL(`${apiUrl}/ghost/api/content/tags/`)
    url.searchParams.set('key', contentKey)
    url.searchParams.set('limit', 'all')

    const response = await $fetch<{ tags: any[] }>(url.toString(), { timeout: 5000, retry: 0 })

    if (!response.tags || response.tags.length === 0) {
      return cachedCategories || FALLBACK_CATEGORIES
    }

    // Filtrar etiquetas internas que inician con # (utilizadas para configuración interna de Ghost)
    const publicTags = response.tags.filter((t: any) => typeof t?.name === 'string' && !t.name.startsWith('#'))

    const mapped = publicTags.map((t: any): NavCategory => ({
      id: t.id,
      name: t.name,
      slug: t.slug,
      color: t.accent_color || '#01abe8',
      description: t.description || ''
    }))

    cachedCategories = mapped
    cachedAt = now
    return mapped
  } catch (error) {
    console.warn('[server/api/categories] Error al consultar Ghost Content API, usando categorías de respaldo:', error)
    return cachedCategories || FALLBACK_CATEGORIES
  }
})
