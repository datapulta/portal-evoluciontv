const INSECURE_PLACEHOLDER_SECRET = 'reemplazar-por-clave-secreta-minimo-32-caracteres'

export default defineNitroPlugin(() => {
  if (process.env.NODE_ENV !== 'production') return

  const config = useRuntimeConfig()
  const dbUrl = String(config.databaseUrl || process.env.NUXT_DATABASE_URL || process.env.DATABASE_URL || '').trim()
  if (!dbUrl) {
    throw new Error('[startup-check] Falta DATABASE_URL o NUXT_DATABASE_URL en producción.')
  }

  const secret = String(config.sessionSecret || process.env.NITRO_SESSION_SECRET || '').trim()
  if (secret.length < 32 || secret === INSECURE_PLACEHOLDER_SECRET) {
    throw new Error('[startup-check] NUXT_SESSION_SECRET / NITRO_SESSION_SECRET inválido o inseguro (mínimo 32 caracteres).')
  }
})
