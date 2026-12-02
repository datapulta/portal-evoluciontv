import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

let _db: ReturnType<typeof drizzle<typeof schema>> | null = null

export function useDb() {
  if (!_db) {
    const config = useRuntimeConfig()
    const connectionString = config.databaseUrl || process.env.NUXT_DATABASE_URL || process.env.DATABASE_URL
    if (!connectionString) throw new Error('Configura DATABASE_URL o NUXT_DATABASE_URL.')

    const client = postgres(connectionString, {
      max: 10,
      idle_timeout: 20,
      connect_timeout: 10,
    })

    _db = drizzle(client, { schema })
  }
  return _db
}
