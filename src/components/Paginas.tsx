import { useEffect, useMemo, useState } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Cpu, History, LineChart as LineIcon, LogOut, Save } from 'lucide-react'
import { useApp, useHistoria } from '../state'
import { supabase } from '../lib/supabase'
import { alertas, capTotal, estad, fdh, fechaHora, fmt, hace, litros, edadS, aPunto, demoHistoria } from '../lib/util'
import { btnCls, Campo, Chip, Etiq, inputCls, Panel, SEV_COL, Switch, Titulo } from './ui'
import type { Config, Lectura, Punto } from '../types'

const num = (v: string) => (v === '' ? 0 : Number(v))

/* ---------------- GRAFICAS ---------------- */
const METRICAS: Record<string, { n: string; k: keyof Punto; u: string; d: number }> = {
  pct: { n: 'Nivel', k: 'pct', u: '%', d: 1 },
  lit: { n: 'Volumen', k: 'lit', u: 'L', d: 0 },
  cm: { n: 'Altura', k: 'cm', u: 'cm', d: 1 },
  temp: { n: 'Temperatura', k: 'temp', u: '°C', d: 1 },
  bomba: { n: 'Bomba', k: 'bomba', u: '', d: 0 },
}

export function Graficas() {
  const { cfg } = useApp()
  const [rango, setRango] = useState<number | 'custom'>(24)
  const [m, setM] = useState('pct')
  const ahora = new Date()
  const loc = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
  const [d1, setD1] = useState(loc(new Date(ahora.getTime() - 3 * 86400e3)))
  const [d2, setD2] = useState(loc(ahora))
  const { pts, cargando, error } = useHistoria(rango === 'custom' ? null : rango, new Date(d1).getTime(), new Date(d2).getTime())
  const met = METRICAS[m]
  const vals = pts.map((p) => p[met.k] as number | null).filter((v): v is number => v != null)
  const st = estad(vals)
  const span = pts.length > 1 ? pts[pts.length - 1].t - pts[0].t : 0
  const tick = (v: number) => span <= 36 * 3600e3 ? fechaHora(v, cfg.zona, { hour: 'numeric', hour12: true }) : fechaHora(v, cfg.zona, { day: '2-digit', month: 'short' })

  return (
    <div className="space-y-3 sm:space-y-4">
      <Panel>
        <Titulo icon={LineIcon}>Gráficas</Titulo>
        <div className="mb-3 flex flex-wrap gap-2">
          {Object.entries(METRICAS).map(([k, v]) => <button key={k} onClick={() => setM(k)} className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${m === k ? 'bg-azul' : 'bg-white/10 text-sec'}`}>{v.n}</button>)}
        </div>
        <div className="mb-3 flex flex-wrap gap-2">
          {([[24, '24 horas'], [168, '7 días'], [720, '30 días'], ['custom', 'Personalizado']] as const).map(([h, t]) =>
            <button key={h} onClick={() => setRango(h)} className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${rango === h ? 'bg-cian text-fondo' : 'bg-white/10 text-sec'}`}>{t}</button>)}
        </div>
        {rango === 'custom' && (
          <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Campo label="Desde"><input type="datetime-local" className={inputCls} value={d1} onChange={(e) => setD1(e.target.value)} /></Campo>
            <Campo label="Hasta"><input type="datetime-local" className={inputCls} value={d2} onChange={(e) => setD2(e.target.value)} /></Campo>
          </div>
        )}
        <div className="h-72">
          {error ? <div className="grid h-full place-items-center text-center text-sm text-crit">No se pudo cargar el historial: {error}</div> :
            pts.length === 0 || vals.length === 0 ? <div className="grid h-full place-items-center text-sm text-sec">{cargando ? 'Cargando…' : 'No hay datos en este período'}</div> :
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={pts} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
                  <defs><linearGradient id="gg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#00D9FF" stopOpacity=".5" /><stop offset="1" stopColor="#008CFF" stopOpacity=".03" /></linearGradient></defs>
                  <CartesianGrid stroke="#ffffff14" />
                  <XAxis dataKey="t" type="number" scale="time" domain={['dataMin', 'dataMax']} stroke="#AFC7E8" fontSize={11} tickFormatter={tick} />
                  <YAxis stroke="#AFC7E8" fontSize={11} domain={m === 'pct' ? [0, 100] : m === 'bomba' ? [0, 1] : ['auto', 'auto']} ticks={m === 'bomba' ? [0, 1] : undefined}
                    tickFormatter={(v: number) => m === 'bomba' ? (v ? 'On' : 'Off') : fmt(v, m === 'temp' ? 1 : 0)} />
                  <Tooltip content={(tp: any) => tp.active && tp.payload?.length ? (
                    <div className="rounded-lg border border-azul/50 bg-fondo/95 px-3 py-2 text-xs"><div className="text-sec">{fdh(tp.payload[0].payload.t, cfg.zona)}</div>
                      <div className="text-base font-bold">{tp.payload[0].value == null ? '—' : m === 'bomba' ? (tp.payload[0].value >= 0.5 ? 'Encendida' : 'Apagada') : `${fmt(tp.payload[0].value, met.d)} ${met.u}`}</div></div>) : null} />
                  <Area dataKey={met.k} type={m === 'bomba' ? 'stepAfter' : 'monotone'} stroke="#00D9FF" strokeWidth={2} fill="url(#gg)" isAnimationActive={false} connectNulls />
                </AreaChart>
              </ResponsiveContainer>}
        </div>
      </Panel>
      {m !== 'bomba' && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {([['Máximo', st?.max], ['Mínimo', st?.min], ['Promedio', st?.avg], ['Última lectura', st?.last]] as const).map(([t, v]) => (
            <Panel key={t}><Etiq>{t}</Etiq><div className="text-2xl font-extrabold tabular-nums text-cian">{v == null ? '—' : fmt(v, met.d)} <span className="text-base text-sec">{met.u}</span></div></Panel>
          ))}
        </div>
      )}
    </div>
  )
}

/* ---------------- HISTORIAL (tabla de lecturas) ---------------- */
export function Historial() {
  const { cfg, modo, sesion, rec } = useApp()
  const [filas, setFilas] = useState<Lectura[]>([])
  useEffect(() => {
    if (modo === 'demo') { setFilas([...demoHistoria(Date.now() - 6 * 3600e3, Date.now(), 100)].reverse()); return }
    if (!supabase || !sesion) return
    supabase.from('lecturas').select('*').eq('tanque_id', cfg.tanqueId).order('created_at', { ascending: false }).limit(100)
      .then(({ data }) => setFilas((data ?? []) as Lectura[]))
  }, [modo, sesion, cfg.tanqueId, rec.length])
  const pts = useMemo(() => filas.map((r) => aPunto(r, cfg)), [filas, cfg])

  return (
    <Panel>
      <Titulo icon={History}>Historial de lecturas</Titulo>
      <Etiq>Últimas {pts.length} lecturas recibidas</Etiq>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="text-sec"><tr>{['Fecha y hora', 'Nivel', 'Volumen', 'Altura', 'Temp.', 'Wi-Fi', 'Estado'].map((h) => <th key={h} className="border-b border-azul/30 py-2 pr-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody>{filas.map((r, i) => (
            <tr key={i} className="border-b border-white/5 tabular-nums">
              <td className="py-2 pr-3">{fdh(r.created_at, cfg.zona)}</td><td className="pr-3">{r.nivel_pct == null ? '—' : fmt(r.nivel_pct, 1) + ' %'}</td>
              <td className="pr-3">{pts[i].lit == null ? '—' : fmt(pts[i].lit!) + ' L'}</td><td className="pr-3">{r.nivel_cm == null ? '—' : fmt(r.nivel_cm, 1) + ' cm'}</td>
              <td className="pr-3">{r.temperatura_c == null ? '—' : fmt(r.temperatura_c, 1) + ' °C'}</td><td className="pr-3">{r.rssi == null ? '—' : r.rssi + ' dBm'}</td><td>{r.estado ?? '—'}</td>
            </tr>))}</tbody>
        </table>
        {filas.length === 0 && <div className="py-8 text-center text-sm text-sec">Todavía no hay lecturas.</div>}
      </div>
    </Panel>
  )
}

/* ---------------- ALERTAS ---------------- */
export function Alertas() {
  const { cfg, last, rec, now, guardar } = useApp()
  const lista = alertas(last, rec, cfg, now)
  const [msg, setMsg] = useState('')
  const NOT: Record<string, string> = { nivel: 'Nivel bajo o crítico', lleno: 'Tanque lleno', fuga: 'Posible fuga', comunicacion: 'Pérdida de comunicación', sensor: 'Sensor sin respuesta', temperatura: 'Temperatura anormal', bomba: 'Actividad de la bomba' }
  return (
    <div className="space-y-3 sm:space-y-4">
      <Panel>
        <Titulo icon={Cpu} color="#FFD000">Estado de las alertas</Titulo>
        <ul className="divide-y divide-white/10">
          {lista.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
              <Chip color={SEV_COL[a.sev]}>{a.sev === 'ok' ? 'Normal' : a.sev === 'warn' ? 'Advertencia' : 'Crítica'}</Chip>
              <div className="min-w-0 flex-1"><div className="font-bold">{a.nombre} <span className="text-xs font-normal text-sec">· prioridad {a.prioridad.toLowerCase()}</span></div><div className="text-sm text-sec">{a.desc}</div></div>
              <div className="text-xs text-sec">{a.ts ? fdh(a.ts, cfg.zona) : '—'}</div>
            </li>))}
        </ul>
      </Panel>
      <Panel>
        <Titulo icon={Save}>Notificaciones</Titulo>
        <Etiq>Elige de qué quieres recibir avisos. El envío por WhatsApp lo hará el servidor en una fase posterior; hoy solo se guarda tu preferencia.</Etiq>
        <div className="mt-3 divide-y divide-white/10">
          {Object.entries(NOT).map(([k, t]) => (
            <div key={k} className="flex items-center justify-between py-3"><span>{t}</span>
              <Switch label={t} on={!!cfg.notif[k]} onChange={async (v) => setMsg(await guardar({ ...cfg, notif: { ...cfg.notif, [k]: v } }))} /></div>))}
        </div>
        {msg && <div className="mt-2 text-sm text-cian" role="status">{msg}</div>}
      </Panel>
    </div>
  )
}

/* ---------------- CONFIGURACION ---------------- */
export function Configuracion() {
  const { cfg, guardar, modo, salir } = useApp()
  const [f, setF] = useState<Config>(cfg)
  const [msg, setMsg] = useState('')
  const set = <K extends keyof Config>(k: K, v: Config[K]) => setF((x) => ({ ...x, [k]: v }))
  const N = (k: keyof Config, label: string, nota?: string, step = '1') => (
    <Campo label={label} nota={nota}><input type="number" inputMode="decimal" step={step} className={inputCls} value={String(f[k] ?? '')} onChange={(e) => set(k, num(e.target.value) as never)} /></Campo>
  )
  const err = f.critico >= f.bajo ? 'El nivel crítico debe ser menor que el nivel bajo.' : f.bajo >= f.alto ? 'El nivel bajo debe ser menor que el nivel alto.' : f.tanques < 1 || f.tanques > 3 ? 'La cantidad de tanques debe estar entre 1 y 3.' : f.capacidadTanque <= 0 ? 'La capacidad debe ser mayor que cero.' : ''
  return (
    <div className="space-y-3 sm:space-y-4">
      <Panel>
        <Titulo icon={Save}>Instalación y tanques</Titulo>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo label="Nombre de la instalación"><input className={inputCls} value={f.instalacion} onChange={(e) => set('instalacion', e.target.value)} /></Campo>
          <Campo label="Identificador del tanque" nota="Debe ser igual al tanque_id del firmware."><input className={inputCls} value={f.tanqueId} onChange={(e) => set('tanqueId', e.target.value.trim())} /></Campo>
          {N('tanques', 'Cantidad de tanques', 'Instalación actual: 1 tanque. Si agregas más, se asumen iguales y conectados por la base.')}
          {N('capacidadTanque', 'Capacidad de cada tanque (L)')}
          <Campo label="Capacidad total (L)"><div className={inputCls + ' opacity-70'}>{fmt(f.tanques * f.capacidadTanque)}</div></Campo>
          {N('alturaUtilCm', 'Altura útil del agua (cm)')}
          {N('diametroCm', 'Diámetro (cm)')}
          {N('sensorDistCm', 'Distancia del sensor al fondo (cm)', 'Punto de instalación del sensor.')}
          <Campo label="Geometría" nota="El volumen se calcula en proporción a la altura (sección constante)."><select className={inputCls} value={f.geometria} onChange={(e) => set('geometria', e.target.value)}><option value="constante">Sección constante</option></select></Campo>
          <Campo label="Zona horaria"><select className={inputCls} value={f.zona} onChange={(e) => set('zona', e.target.value)}><option value="America/Bogota">Colombia (America/Bogota)</option><option value="America/Mexico_City">México</option><option value="America/Lima">Perú</option></select></Campo>
        </div>
      </Panel>
      <Panel>
        <Titulo icon={Save} color="#FFD000">Niveles y alertas (en % de la capacidad)</Titulo>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {N('critico', 'Nivel crítico (%)', `≈ ${fmt(litros(f.critico, f))} L`)}{N('bajo', 'Nivel bajo (%)', `≈ ${fmt(litros(f.bajo, f))} L`)}
          {N('alto', 'Nivel alto (%)', `≈ ${fmt(litros(f.alto, f))} L`)}{N('lleno', 'Tanque lleno (%)', `≈ ${fmt(litros(f.lleno, f))} L`)}
          {N('fugaPctHora', 'Posible fuga: caída por hora (%)')}{N('tempMin', 'Temperatura mínima (°C)')}{N('tempMax', 'Temperatura máxima (°C)')}{N('intervaloS', 'Intervalo de actualización (s)', 'Define cuándo se considera que el equipo dejó de reportar.')}
          <Campo label="WhatsApp del responsable"><input type="tel" className={inputCls} placeholder="+57 300 000 0000" value={f.telefono} onChange={(e) => set('telefono', e.target.value)} /></Campo>
        </div>
      </Panel>
      <Panel>
        <Titulo icon={Cpu}>Parámetros del firmware</Titulo>
        <Etiq>Estos valores los usa el ESP32-S3 y no se modifican desde la app. Se cambian en el panel local del equipo (red SUPERTANQUES-SETUP, dirección 192.168.4.1): distancia con tanque vacío y lleno, capacidad total ({fmt(capTotal(f))} L) y umbrales de la lámpara y la sirena.</Etiq>
      </Panel>
      {err && <div className="rounded-xl border border-crit/60 bg-crit/10 px-4 py-3 text-sm text-crit" role="alert">{err}</div>}
      <div className="flex flex-wrap items-center gap-3">
        <button className={btnCls + ' disabled:opacity-50'} disabled={!!err} onClick={async () => setMsg(await guardar(f))}>Guardar configuración</button>
        {modo === 'vivo' && <button className="flex items-center gap-2 rounded-xl bg-white/10 px-4 py-3 font-semibold" onClick={salir}><LogOut size={18} />Cerrar sesión</button>}
        {msg && <span className="text-sm text-cian" role="status">{msg}</span>}
      </div>
    </div>
  )
}

/* ---------------- ACERCA DE / DISPOSITIVO ---------------- */
export function Acerca() {
  const { cfg, last, now, link, guardar } = useApp()
  const falla = !!last && (last.estado === 'falla_sensor' || last.distancia_cm == null)
  const sin = link === 'sin_comunicacion' || link === 'desconectado'
  const ESTADO = { ok: ['Funcionando', '#00E64D'], com: ['Sin comunicación', '#FFD000'], err: ['Error', '#FF3333'], no: ['No instalado', '#AFC7E8'] } as const
  const extra = (k: string): keyof typeof ESTADO => (cfg.sensores[k] ? 'com' : 'no')
  const filas: [string, string, string | null, keyof typeof ESTADO][] = [
    ['A02YYUW', 'Medición ultrasónica de nivel', null, sin || !last ? 'com' : falla ? 'err' : 'ok'],
    ['DS18B20', 'Temperatura del agua', null, sin || !last ? 'com' : last.temperatura_c == null ? 'err' : 'ok'],
    ['Flotador de nivel mínimo', 'Respaldo de nivel bajo', 'flotMin', extra('flotMin')],
    ['Flotador de nivel máximo', 'Respaldo de tanque lleno', 'flotMax', extra('flotMax')],
    ['Detector de fugas', 'Humedad en el piso', 'fuga', extra('fuga')],
    ['Sensor de corriente', 'Actividad de la bomba', 'corriente', extra('corriente')],
  ]
  return (
    <div className="space-y-3 sm:space-y-4">
      <Panel>
        <Titulo icon={Cpu}>Dispositivo</Titulo>
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          {[['Controlador', 'ESP32-S3 N16R8'], ['Firmware', last?.firmware_version ?? '—'], ['Identificador', cfg.tanqueId], ['Última comunicación', last ? `hace ${hace(edadS(last, now))}` : 'sin datos'],
            ['Instalación', `${cfg.instalacion} · ${cfg.tanques > 1 ? `${cfg.tanques} × ${fmt(cfg.capacidadTanque)} L = ` : ''}${fmt(capTotal(cfg))} L`], ['Aplicación', 'VerifiQ – SuperTanques 1.0']].map(([a, b]) => (
            <div key={a}><dt className="text-xs text-sec">{a}</dt><dd className="font-semibold">{b}</dd></div>))}
        </dl>
      </Panel>
      <Panel>
        <Titulo icon={Cpu}>Sensores</Titulo>
        <Etiq>Los sensores adicionales se habilitan cuando se instalen físicamente. Mientras no envíen datos aparecen como "Sin comunicación".</Etiq>
        <ul className="mt-2 divide-y divide-white/10">
          {filas.map(([n, d, k, e]) => (
            <li key={n} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-0 flex-1"><div className="font-bold">{n}</div><div className="text-sm text-sec">{d}</div></div>
              <Chip color={ESTADO[e][1]}>{ESTADO[e][0]}</Chip>
              {k && <Switch label={`Habilitar ${n}`} on={!!cfg.sensores[k]} onChange={(v) => guardar({ ...cfg, sensores: { ...cfg.sensores, [k]: v } })} />}
            </li>))}
        </ul>
      </Panel>
      <Panel><div className="text-lg font-bold">VERIFIQ — SUPERTANQUES</div><Etiq>Tecnología IoT para un uso eficiente del agua. Plataforma de supervisión y monitoreo remoto: no controla bombas ni otros equipos.</Etiq></Panel>
    </div>
  )
}
