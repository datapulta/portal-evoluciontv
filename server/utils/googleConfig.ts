import type { H3Event } from 'h3'

export function getGoogleConfig(event: H3Event) {
  const config = useRuntimeConfig(event)
  return {
    googleClientId: config.googleClientId || process.env.GOOGLE_CLIENT_ID || '',
    googleClientSecret: config.googleClientSecret || process.env.GOOGLE_CLIENT_SECRET || '',
  }
}
