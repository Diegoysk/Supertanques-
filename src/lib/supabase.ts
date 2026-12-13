import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

// Solo se usa la clave anon (publica). La seguridad real la dan las politicas RLS.
export const supabase = url && key && !url.includes('TU-PROYECTO') ? createClient(url, key) : null
export const hayBackend = supabase !== null
