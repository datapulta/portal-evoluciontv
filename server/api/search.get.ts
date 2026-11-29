import type { Article } from '~~/app/composables/useNews'
import { getGhostConfig } from '../utils/ghostAdmin'
import { enforceRateLimit } from '../utils/requestLimits'

const INDEX_LIFETIME_MS = 60_000
const PAGE_SIZE = 100
const MAX_PAGES = 10

type SearchEntry = { article: Article; normalized: string }
let searchIndex: SearchEntry[] = []
let refreshAfter = 0
let refreshPromise: Promise<void> | undefined

function normalizeText(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
}

async function refreshIndex(apiUrl: string, contentKey: string) {
  const nextIndex: SearchEntry[] = []
  const url = new URL(apiUrl + '/ghost/api/content/posts/')
  url.searchParams.set('key', contentKey)
  url.searchParams.set('include', 'tags,authors')
  url.searchParams.set('limit', String(PAGE_SIZE))
  url.searchParams.set('order', 'published_at desc,id desc')
  url.searchParams.set('fields', 'id,uuid,title,slug,excerpt,feature_image,featured,published_at,reading_time')

  let next: number | null = 1
  let pages = 0
  while (next !== null && pages < MAX_PAGES) {
    pages += 1
    url.searchParams.set('page', String(next))
    const response: { posts: Article[]; meta?: { pagination?: { next?: number | null } } } =
      await $fetch(url.toString(), { timeout: 5000, retry: 0 })
    for (const article of response.posts) {
      const normalized = normalizeText([
        article.title, article.excerpt, article.primary_tag?.name, article.primary_author?.name,
      ].join(' '))
      nextIndex.push({ article, normalized })
    }
    const page: number | null | undefined = response.meta?.pagination?.next
    next = typeof page === 'number' && page > next ? page : null
  }

  searchIndex = nextIndex
}

export default defineEventHandler(async (event) => {
  enforceRateLimit(event, 'search', 180)
  const raw = getQuery(event).q
  const query = typeof raw === 'string' ? raw.trim() : ''
  if (query.length > 160) {
    throw createError({ statusCode: 400, message: 'La búsqueda debe tener como máximo 160 caracteres.' })
  }

  const normalizedQuery = normalizeText(query)
  const { apiUrl, contentKey } = getGhostConfig()
  if (!normalizedQuery || !contentKey) return { query, articles: [] }

  if (Date.now() >= refreshAfter && !refreshPromise) {
    refreshPromise = refreshIndex(apiUrl, contentKey)
      .then(() => {
        refreshAfter = Date.now() + INDEX_LIFETIME_MS
      })
      .catch(() => {
        console.warn('[search] No se pudo actualizar el índice editorial.')
        if (searchIndex.length > 0) {
          refreshAfter = Date.now() + INDEX_LIFETIME_MS
        }
      })
      .finally(() => {
        refreshPromise = undefined
      })
  }
  if (searchIndex.length === 0) await refreshPromise

  const tokens = normalizedQuery.split(/\s+/)
  const articles = searchIndex.filter(entry => tokens.every(token => entry.normalized.includes(token)))
    .map(entry => entry.article)
  return { query, articles }
})
