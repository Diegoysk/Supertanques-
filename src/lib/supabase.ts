import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// Limpia espacios, comillas y rutas sobrantes que se cuelan al copiar y pegar.
const limpia = (v?: string) => (v ?? '').trim().replace(/^["']|["']$/g, '').trim()
const crudaUrl = limpia(import.meta.env.VITE_SUPABASE_URL as string | undefined)
let url = crudaUrl
const key = limpia(import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)
// Si hay texto de más alrededor, se queda solo con la dirección xxxx.supabase.co
const m = url.match(/([a-z0-9-]+)\.supabase\.co/i)
if (m) url = `https://${m[1].toLowerCase()}.supabase.co`
// Si pegaron solo el ID del proyecto (letras al azar), arma la dirección completa.
if (/^[a-z0-9]{15,30}$/i.test(url)) url = `https://${url.toLowerCase()}.supabase.co`
if (url && !/^https?:\/\//i.test(url)) url = 'https://' + url
url = url.replace(/\/(rest|auth)\/v1.*$/i, '').replace(/\/+$/, '')

// Solo se usa la clave anon/publicable (publica). La seguridad real la dan las politicas RLS.
let cliente: SupabaseClient | null = null
export let errorConfig = ''
try {
  if (url && key && !url.includes('TU-PROYECTO')) cliente = createClient(url, key)
} catch (e) {
  errorConfig = String(e)
  cliente = null
}
export const supabase = cliente
export const hayBackend = supabase !== null

export const diagConfig = hayBackend ? '' : `Variables detectadas → URL: ${url ? 'sí' : 'NO'} · llave: ${key ? 'sí' : 'NO'}${errorConfig ? ' · error: ' + errorConfig : ''}`

export const pistaUrl = hayBackend ? '' : ` · la URL guardada empieza con «${crudaUrl.slice(0, 8)}» y tiene ${crudaUrl.length} caracteres`
