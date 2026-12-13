import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { supabase, hayBackend } from './lib/supabase'
import { DEF, aPunto, demoHistoria, demoLectura, enlaceDe, litros } from './lib/util'
import type { Config, Enlace, Lectura, Modo, Punto } from './types'

type Canal = 'ok' | 'conectando' | 'error' | 'demo'

interface Ctx {
  cfg: Config
  guardar: (c: Config) => Promise<string>
  modo: Modo
  setModo: (m: Modo) => void
  sesion: boolean | null
  last: Lectura | null
  rec: Lectura[]
  canal: Canal
  now: number
  link: Enlace
  salir: () => void
}

const App = createContext<Ctx | null>(null)
export const useApp = () => {
  const c = useContext(App)
  if (!c) throw new Error('AppProvider ausente')
  return c
}

const mezclar = (d: Partial<Config> | null): Config => ({
  ...DEF, ...(d ?? {}), notif: { ...DEF.notif, ...(d?.notif ?? {}) }, sensores: { ...DEF.sensores, ...(d?.sensores ?? {}) },
})

const cargarLocal = (): Config => {
  try { return mezclar(JSON.parse(localStorage.getItem('vq_cfg') ?? 'null')) } catch { return DEF }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [cfg, setCfg] = useState<Config>(cargarLocal)
  const [modo, setModo] = useState<Modo>(hayBackend ? 'vivo' : 'demo')
  const [sesion, setSesion] = useState<boolean | null>(hayBackend ? null : true)
  const [last, setLast] = useState<Lectura | null>(null)
  const [rec, setRec] = useState<Lectura[]>([])
  const [canal, setCanal] = useState<Canal>(hayBackend ? 'conectando' : 'demo')
  const [now, setNow] = useState(Date.now())

  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i) }, [])

  // Sesion de Supabase
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSesion(!!data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSesion(!!s))
    return () => data.subscription.unsubscribe()
  }, [])

  // Configuracion guardada en Supabase
  useEffect(() => {
    if (modo !== 'vivo' || !supabase || !sesion) return
    supabase.from('configuracion').select('datos').eq('id', 'principal').maybeSingle()
      .then(({ data }) => { if (data?.datos) setCfg(mezclar(data.datos as Partial<Config>)) })
  }, [modo, sesion])

  // MODO DEMO
  useEffect(() => {
    if (modo !== 'demo') return
    setCanal('demo')
    const tick = () => { const t = Date.now(); setLast(demoLectura(t)); setRec(demoHistoria(t - 2 * 3600e3, t, 40)) }
    tick()
    const i = setInterval(tick, 5000)
    return () => clearInterval(i)
  }, [modo])

  // MODO CONECTADO: lecturas reales + tiempo real
  useEffect(() => {
    if (modo !== 'vivo' || !supabase || !sesion) return
    const sb = supabase
    setLast(null); setRec([])
    const cargar = async () => {
      const desde = new Date(Date.now() - 2 * 3600e3).toISOString()
      const { data } = await sb.from('lecturas').select('*').eq('tanque_id', cfg.tanqueId)
        .gte('created_at', desde).order('created_at', { ascending: true }).limit(500)
      if (data && data.length) { setRec(data as Lectura[]); setLast(data[data.length - 1] as Lectura); return }
      const u = await sb.from('lecturas').select('*').eq('tanque_id', cfg.tanqueId).order('created_at', { ascending: false }).limit(1)
      if (u.data && u.data.length) setLast(u.data[0] as Lectura)
    }
    cargar()
    const ch = sb.channel('lec-' + cfg.tanqueId)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'lecturas', filter: `tanque_id=eq.${cfg.tanqueId}` },
        (p) => { const r = p.new as Lectura; setLast(r); setRec((a) => [...a.slice(-499), r]) })
      .subscribe((s) => setCanal(s === 'SUBSCRIBED' ? 'ok' : 'error'))
    const poll = setInterval(cargar, Math.max(cfg.intervaloS, 15) * 1000) // respaldo si falla el tiempo real
    return () => { clearInterval(poll); sb.removeChannel(ch) }
  }, [modo, sesion, cfg.tanqueId, cfg.intervaloS])

  const guardar = useCallback(async (c: Config) => {
    setCfg(c)
    localStorage.setItem('vq_cfg', JSON.stringify(c))
    if (modo === 'vivo' && supabase && sesion) {
      const { error } = await supabase.from('configuracion').upsert({ id: 'principal', datos: c, updated_at: new Date().toISOString() })
      return error ? 'No se pudo guardar en Supabase: ' + error.message : 'Configuración guardada en Supabase.'
    }
    return 'Configuración guardada en este dispositivo (modo demostración).'
  }, [modo, sesion])

  const salir = useCallback(() => { supabase?.auth.signOut(); setLast(null); setRec([]) }, [])
  const link = useMemo(() => enlaceDe(last, now, cfg), [last, now, cfg])

  return <App.Provider value={{ cfg, guardar, modo, setModo, sesion, last, rec, canal, now, link, salir }}>{children}</App.Provider>
}

// Historial: en modo conectado usa la funcion SQL "historial" (promedios por intervalo)
export function useHistoria(horas: number | null, d?: number, h?: number) {
  const { cfg, modo, sesion } = useApp()
  const [pts, setPts] = useState<Punto[]>([])
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const [bump, setBump] = useState(0)

  useEffect(() => { const i = setInterval(() => setBump((b) => b + 1), 60000); return () => clearInterval(i) }, [])

  useEffect(() => {
    const hasta = horas ? Date.now() : (h ?? Date.now())
    const desde = horas ? hasta - horas * 3600e3 : (d ?? hasta - 86400e3)
    if (hasta <= desde) { setPts([]); return }
    if (modo === 'demo') { setPts(demoHistoria(desde, hasta, 300).map((r) => aPunto(r, cfg))); return }
    if (!supabase || !sesion) return
    let vivo = true
    setCargando(true); setError('')
    const minutos = Math.max(1, Math.ceil((hasta - desde) / 60000 / 300))
    supabase.rpc('historial', {
      p_tanque: cfg.tanqueId, p_desde: new Date(desde).toISOString(), p_hasta: new Date(hasta).toISOString(), p_min: minutos,
    }).then(({ data, error: e }) => {
      if (!vivo) return
      setCargando(false)
      if (e) { setError(e.message); setPts([]); return }
      setPts((data ?? []).map((x: Record<string, string | number | null>) => {
        const num = (v: string | number | null) => (v == null ? null : Number(v))
        const pct = num(x.pct)
        return { t: new Date(String(x.t)).getTime(), pct, cm: num(x.cm), lit: pct == null ? null : litros(pct, cfg), temp: num(x.temp), rssi: num(x.rssi), bomba: num(x.bomba) }
      }))
    })
    return () => { vivo = false }
  }, [horas, d, h, bump, modo, sesion, cfg])

  return { pts, cargando, error }
}
