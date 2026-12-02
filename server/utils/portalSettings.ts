import { eq, inArray } from 'drizzle-orm'
import { portalSettings } from '../database/schema'
import { useDb } from '../database'

export const EMAIL_AUTH_KEY = 'email_auth_enabled'
export const RADIO_INTRO_ENABLED_KEY = 'radio_intro_enabled'
export const RADIO_INTRO_URL_KEY = 'radio_intro_url'
const DEFAULT_RADIO_INTRO_URL = 'https://cms-etv.webia.studio/content/media/2026/12/evolucion-radio-intro.mp3'

/**
 * Indica si el registro e inicio de sesión con correo y contraseña está habilitado.
 * Por defecto devuelve true si no existe registro en portal_settings.
 */
export async function isEmailAuthEnabled(): Promise<boolean> {
  try {
    const db = useDb()
    const [row] = await db
      .select({ value: portalSettings.value })
      .from(portalSettings)
      .where(eq(portalSettings.key, EMAIL_AUTH_KEY))
      .limit(1)

    if (!row) return true
    return row.value !== 'false'
  } catch {
    return true
  }
}

/**
 * Obtiene el estado y URL de la intro de Evolución Radio configurada en el Panel.
 */
export async function getRadioIntroSettings(): Promise<{ enabled: boolean; url: string | null }> {
  try {
    const db = useDb()
    const rows = await db
      .select({ key: portalSettings.key, value: portalSettings.value })
      .from(portalSettings)
      .where(inArray(portalSettings.key, [RADIO_INTRO_ENABLED_KEY, RADIO_INTRO_URL_KEY]))

    const map = new Map(rows.map(r => [r.key, r.value]))
    const enabled = map.has(RADIO_INTRO_ENABLED_KEY) ? map.get(RADIO_INTRO_ENABLED_KEY) !== 'false' : true
    const rawUrl = map.get(RADIO_INTRO_URL_KEY)
    const url = rawUrl !== undefined ? (rawUrl.trim() || null) : DEFAULT_RADIO_INTRO_URL
    return { enabled, url }
  } catch {
    return { enabled: true, url: DEFAULT_RADIO_INTRO_URL }
  }
}
