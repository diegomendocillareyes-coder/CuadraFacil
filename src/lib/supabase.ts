import { createClient } from '@supabase/supabase-js'

/**
 * supabase-js necesita la URL BASE del proyecto (https://xxxx.supabase.co).
 * Si en el .env se pegó la URL del REST (…/rest/v1/), la limpiamos aquí.
 */
function normalizarUrl(raw: string | undefined): string {
  if (!raw) return ''
  return raw
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/(rest|auth)\/v1$/, '')
    .replace(/\/+$/, '')
}

const url = normalizarUrl(import.meta.env.VITE_SUPABASE_URL as string | undefined)
const key = ((import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? '').trim()

export const supabaseConfigurado = Boolean(url && key)

export const supabase = createClient(url || 'http://localhost', key || 'missing-key', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
    storageKey: 'cuadrafacil-auth',
  },
})
