import { useEffect, useState, type FormEvent } from 'react'
import { AlertTriangle, Bell, History, Home, Info, LineChart, Settings, Wifi, WifiOff, RefreshCw } from 'lucide-react'
import { AppProvider, useApp } from './state'
import { supabase, diagConfig, pistaUrl } from './lib/supabase'
import { capTotal, fechaHora, fmt, hace, edadS } from './lib/util'
import Dashboard from './components/Dashboard'
import { Acerca, Alertas, Configuracion, Graficas, Historial } from './components/Paginas'
import { btnCls, inputCls, Panel } from './components/ui'
import type { Pagina } from './types'

const MENU: [Pagina, string, typeof Home][] = [
  ['inicio', 'Inicio', Home], ['historial', 'Historial', History], ['graficas', 'Gráficas', LineChart],
  ['configuracion', 'Configuración', Settings], ['alertas', 'Alertas', Bell], ['acerca', 'Acerca de', Info],
]

function Logo() {
  const [ok, setOk] = useState(true)
  return ok
    ? <img src="/logo.png" alt="VerifiQ" className="h-9 w-auto" onError={() => setOk(false)} />
    : (
      <div className="flex items-center gap-2">
        <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden><defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#00D9FF" /><stop offset="1" stopColor="#008CFF" /></linearGradient></defs><path d="M12 2.5C8 8 5.5 11 5.5 14.5a6.5 6.5 0 0013 0C18.5 11 16 8 12 2.5z" fill="url(#lg)" /><path d="M9 15a3 3 0 003 3" stroke="#fff" strokeOpacity=".75" strokeWidth="1.6" fill="none" strokeLinecap="round" /></svg>
        <div className="leading-tight"><div className="text-xl font-extrabold">Verifi<span className="text-cian">Q</span></div><div className="hidden text-[10px] text-sec sm:block">Tecnología IoT para un uso eficiente del agua</div></div>
      </div>
    )
}

function Encabezado() {
  const { cfg, now, link, last, modo } = useApp()
  const E = {
    conectado: ['Conectado', '#00E64D', Wifi], reconectando: ['Reconectando', '#FFD000', RefreshCw],
    sin_comunicacion: ['Sin comunicación', '#FF3333', WifiOff], desconectado: ['Desconectado', '#AFC7E8', WifiOff],
  } as const
  const [txt, col, Ic] = modo === 'demo' ? E.conectado : E[link]
  return (
    <header className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 lg:grid-cols-[auto_1fr_auto]">
      <Logo />
      <div className="order-3 col-span-2 border-azul/30 lg:order-none lg:col-span-1 lg:border-l lg:pl-4">
        <h1 className="text-base font-bold sm:text-xl">Monitoreo Inteligente de Tanques</h1>
        <div className="text-xs text-sec sm:text-sm">{cfg.instalacion} · {fmt(capTotal(cfg))} litros{cfg.tanques > 1 ? ` (${cfg.tanques} × ${fmt(cfg.capacidadTanque)} L)` : ''}</div>
      </div>
      <div className="panel flex items-center gap-3 !rounded-2xl px-3 py-2 text-xs sm:text-sm">
        <div><div className="flex items-center gap-1.5 font-bold" style={{ color: col }}><Ic size={16} />{txt}</div><div className="text-sec">ESP32-S3{last?.rssi != null && modo === 'vivo' ? ` · ${last.rssi} dBm` : ''}</div></div>
        <div className="hidden border-l border-azul/30 pl-3 sm:block"><div>{fechaHora(now, cfg.zona, { day: '2-digit', month: '2-digit', year: 'numeric' })}</div><div className="text-sec">{fechaHora(now, cfg.zona, { hour: '2-digit', minute: '2-digit', hour12: true })}</div></div>
      </div>
    </header>
  )
}

function Avisos() {
  const { modo, link, last, now, cfg } = useApp()
  if (modo === 'demo')
    return <div className="rounded-xl border border-warn/60 bg-warn/10 px-4 py-2 text-sm font-semibold text-warn" role="status"><AlertTriangle className="mr-2 inline" size={16} />MODO DEMOSTRACIÓN: los datos son ficticios y no provienen del equipo.{diagConfig && <div className="mt-1 text-xs font-normal">{diagConfig}{pistaUrl}</div>}</div>
  if (link === 'desconectado')
    return <div className="rounded-xl border border-sec/50 bg-white/5 px-4 py-2 text-sm text-sec" role="status">Esperando la primera lectura del equipo…</div>
  if (link !== 'conectado')
    return <div className="rounded-xl border border-crit/60 bg-crit/10 px-4 py-2 text-sm font-semibold text-crit" role="alert"><AlertTriangle className="mr-2 inline" size={16} />Sin comunicación con el equipo. Última lectura hace {hace(edadS(last, now))} ({last ? fechaHora(last.created_at, cfg.zona, { dateStyle: 'short', timeStyle: 'short' }) : '—'}). Los datos pueden estar desactualizados.</div>
  return null
}

function Login() {
  const { setModo } = useApp()
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [err, setErr] = useState('')
  const [cargando, setCargando] = useState(false)
  const entrar = async (e: FormEvent) => {
    e.preventDefault(); setCargando(true); setErr('')
    const { error } = await supabase!.auth.signInWithPassword({ email, password: pass })
    setCargando(false)
    if (error) setErr('No se pudo iniciar sesión. Revisa el correo y la contraseña.')
  }
  return (
    <div className="mx-auto mt-16 max-w-sm"><Panel>
      <div className="mb-5 flex justify-center"><Logo /></div>
      <form onSubmit={entrar} className="space-y-4">
        <label className="block text-sm"><span className="mb-1 block text-sec">Correo</span><input type="email" required autoComplete="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="block text-sm"><span className="mb-1 block text-sec">Contraseña</span><input type="password" required autoComplete="current-password" className={inputCls} value={pass} onChange={(e) => setPass(e.target.value)} /></label>
        {err && <div className="text-sm text-crit" role="alert">{err}</div>}
        <button className={btnCls + ' w-full'} disabled={cargando}>{cargando ? 'Entrando…' : 'Iniciar sesión'}</button>
      </form>
      <button onClick={() => setModo('demo')} className="mt-4 w-full text-center text-sm text-cian underline-offset-4 hover:underline">Ver modo demostración</button>
    </Panel></div>
  )
}

function Contenido() {
  const { sesion, modo, setModo } = useApp()
  const leer = (): Pagina => (MENU.find((m) => m[0] === location.hash.slice(1))?.[0] ?? 'inicio')
  const [pag, setPag] = useState<Pagina>(leer)
  useEffect(() => { const f = () => setPag(leer()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const ir = (p: Pagina) => { location.hash = p === 'inicio' ? '' : p; setPag(p); scrollTo({ top: 0 }) }

  if (modo === 'vivo' && sesion === null) return <div className="mt-24 text-center text-sec">Cargando…</div>
  if (modo === 'vivo' && sesion === false && supabase) return <Login />

  return (
    <>
      <Encabezado />
      <nav className="mb-3 mt-3 hidden gap-1 overflow-x-auto rounded-2xl border border-azul/40 bg-panel/80 p-1.5 md:flex" aria-label="Secciones">
        {MENU.map(([k, t, I]) => (
          <button key={k} onClick={() => ir(k)} aria-current={pag === k ? 'page' : undefined}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold whitespace-nowrap ${pag === k ? 'bg-gradient-to-br from-azul to-[#1463e0] text-white shadow-[0_0_14px_#008CFF99]' : 'text-sec hover:bg-white/5'}`}><I size={18} />{t}</button>))}
      </nav>
      <div className="mt-3 space-y-3 md:mt-0"><Avisos />
        {pag === 'inicio' && <Dashboard ir={ir} />}
        {pag === 'historial' && <Historial />}
        {pag === 'graficas' && <Graficas />}
        {pag === 'configuracion' && <Configuracion />}
        {pag === 'alertas' && <Alertas />}
        {pag === 'acerca' && <Acerca />}
      </div>
      <footer className="mt-6 flex flex-wrap items-center justify-between gap-2 text-xs text-sec"><span>Tecnología IoT para un uso eficiente del agua</span>
        {modo === 'demo' && supabase && <button onClick={() => setModo('vivo')} className="text-cian underline-offset-4 hover:underline">Volver a datos reales</button>}
        <span className="font-bold text-cian">VERIFIQ — SUPERTANQUES</span></footer>
      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-6 border-t border-azul/40 bg-fondo/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden" aria-label="Secciones">
        {MENU.map(([k, t, I]) => (
          <button key={k} onClick={() => ir(k)} aria-current={pag === k ? 'page' : undefined} className={`flex flex-col items-center gap-0.5 py-2 text-[10px] font-semibold ${pag === k ? 'text-cian' : 'text-sec'}`}><I size={20} />{t === 'Configuración' ? 'Config.' : t}</button>))}
      </nav>
    </>
  )
}

export default function App() {
  return <AppProvider><div className="mx-auto max-w-[1100px] px-3 pb-24 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-4 md:pb-8"><Contenido /></div></AppProvider>
}
