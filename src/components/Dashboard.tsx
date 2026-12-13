import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Bell, Clock, Droplets, Power, Thermometer, Wifi, BarChart3, AlertTriangle, CheckCircle2 } from 'lucide-react'
import { useState } from 'react'
import { useApp, useHistoria } from '../state'
import { alertas, capTotal, edadS, fdh, fechaHora, fmt, hace, litros, nivelDe, NIVEL_COL, NIVEL_TXT } from '../lib/util'
import { Chip, Etiq, Panel, SEV_COL, Titulo } from './ui'
import TankView from './TankView'
import type { Pagina } from '../types'

const AGUA: Record<string, [string, string, string]> = {
  normal: ['#7fdcff', '#3fb0ff', '#1f7fe0'], bajo: ['#ffe28a', '#fbbf24', '#d97706'], critico: ['#ffb0b0', '#ff6b6b', '#dc2626'],
}

function barras(rssi: number | null) {
  return rssi == null ? 0 : rssi >= -55 ? 4 : rssi >= -65 ? 3 : rssi >= -75 ? 2 : rssi >= -85 ? 1 : 0
}

export default function Dashboard({ ir }: { ir: (p: Pagina) => void }) {
  const { cfg, last, rec, now, link, canal, modo } = useApp()
  const p = last?.nivel_pct ?? null
  const nivel = p == null ? null : nivelDe(p, cfg)
  const lit = p == null ? null : litros(p, cfg)
  const cm = last?.nivel_cm ?? null
  const col = nivel ? NIVEL_COL[nivel] : '#AFC7E8'
  const agua = AGUA[nivel === 'critico' ? 'critico' : nivel === 'bajo' ? 'bajo' : 'normal']
  const stale = modo === 'vivo' && link !== 'conectado'
  const al = alertas(last, rec, cfg, now)
  const edad = edadS(last, now)
  const sevMax = al.some((a) => a.sev === 'crit') ? 'crit' : al.some((a) => a.sev === 'warn') ? 'warn' : 'ok'
  const [horas, setHoras] = useState(24)
  const { pts, cargando } = useHistoria(horas)
  const temp = last?.temperatura_c ?? null
  const ultimaBomba = [...rec].reverse().find((r) => r.bomba === 'on')

  return (
    <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-4">
      {/* 1. Visualizacion del tanque */}
      <Panel className="escena flex items-center !px-2 lg:col-span-2 lg:col-start-1 lg:row-span-3 lg:row-start-1">
        <TankView pct={p ?? 0} n={cfg.tanques} capacidad={cfg.capacidadTanque} cols={agua}
          desactualizado={stale || p == null} litrosTotal={lit ?? 0} />
      </Panel>

      {/* 2. Nivel de agua */}
      <Panel className="lg:col-span-2 lg:col-start-3 lg:row-start-1">
        <Titulo icon={Droplets}>Nivel de agua</Titulo>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-6xl font-extrabold tabular-nums tracking-tight sm:text-7xl">{p == null ? '—' : fmt(p)}<span className="text-3xl sm:text-4xl">%</span></div>
          {nivel ? <Chip color={col}>{nivel === 'normal' ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}{NIVEL_TXT[nivel]}</Chip> : <Chip color="#AFC7E8">Sin lectura</Chip>}
        </div>
        <div className="my-4 h-3.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={p ?? 0} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-gradient-to-r from-azul to-cian transition-all duration-1000" style={{ width: `${p ?? 0}%` }} />
        </div>
        <div className="grid grid-cols-2 gap-3 border-t border-azul/30 pt-3">
          <div><Etiq>Agua disponible</Etiq><div className="text-2xl font-extrabold tabular-nums text-cian sm:text-3xl">{lit == null ? '—' : fmt(lit)} L</div><Etiq>de {fmt(capTotal(cfg))} L</Etiq></div>
          <div><Etiq>Altura del agua</Etiq><div className="text-2xl font-extrabold tabular-nums text-cian sm:text-3xl">{cm == null ? '—' : fmt(cm)} cm</div><Etiq>medida por el sensor</Etiq></div>
        </div>
      </Panel>

      {/* 3. Alertas */}
      <Panel className="lg:col-span-2 lg:col-start-3 lg:row-start-2">
        <Titulo icon={Bell} color="#FFD000">Alertas</Titulo>
        <div className="grid grid-cols-2 gap-x-3 gap-y-2.5">
          {al.slice(0, 6).map((a) => (
            <div key={a.id} className="flex items-center gap-2">
              <span className="grid h-6 w-6 flex-none place-items-center rounded-full text-sm font-extrabold text-fondo" style={{ background: SEV_COL[a.sev] }}>{a.sev === 'ok' ? '✓' : '!'}</span>
              <div className="min-w-0 text-sm"><div className="truncate text-sec">{a.nombre}</div><div className="truncate font-bold" style={{ color: SEV_COL[a.sev] }}>{a.sev === 'ok' ? 'Normal' : a.sev === 'warn' ? 'Advertencia' : 'Crítica'}</div></div>
            </div>
          ))}
        </div>
        <button onClick={() => ir('alertas')} className="mt-3 text-sm font-semibold text-cian underline-offset-4 hover:underline">
          {sevMax === 'ok' ? 'Ver detalle de alertas' : 'Hay alertas activas: ver detalle'}
        </button>
      </Panel>

      {/* 4. Temperatura */}
      <Panel className="lg:col-start-1 lg:row-start-4">
        <Titulo icon={Thermometer}>Temperatura del agua</Titulo>
        <div className="text-3xl font-extrabold tabular-nums">{temp == null ? '—' : fmt(temp, 1)} <span className="text-lg text-sec">°C</span></div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-cian to-warn" style={{ width: `${temp == null ? 0 : Math.min(100, Math.max(3, (temp / 40) * 100))}%` }} /></div>
        <div className="mt-2 h-10">
          <ResponsiveContainer width="100%" height="100%"><AreaChart data={rec.map((r) => ({ t: r.created_at, v: r.temperatura_c }))}><YAxis hide domain={['dataMin - 1', 'dataMax + 1']} /><Area dataKey="v" stroke="#00D9FF" fill="#00D9FF22" strokeWidth={1.5} isAnimationActive={false} /></AreaChart></ResponsiveContainer>
        </div>
        <Etiq>{last ? `Actualizada hace ${hace(edad)}` : 'Sin lectura'}</Etiq>
      </Panel>

      {/* 5. Conectividad */}
      <Panel className="lg:col-start-2 lg:row-start-4">
        <Titulo icon={Wifi}>Conectividad</Titulo>
        <div className="space-y-1.5 text-sm">
          <div className="flex items-center justify-between"><span className="text-sec">ESP32 → Wi-Fi</span>
            <span className="flex items-center gap-1.5 font-bold">{last?.rssi == null ? 'Sin dato' : `${fmt(last.rssi)} dBm`}
              <span className="flex items-end gap-0.5" aria-hidden>{[1, 2, 3, 4].map((b) => <i key={b} className="w-1 rounded-sm" style={{ height: 4 + b * 3, background: b <= barras(last?.rssi ?? null) ? '#00E64D' : '#ffffff30' }} />)}</span></span></div>
          <div className="flex items-center justify-between"><span className="text-sec">ESP32 → Servidor</span>
            <span className="font-bold" style={{ color: link === 'conectado' ? '#00E64D' : link === 'reconectando' ? '#FFD000' : '#FF3333' }}>{link === 'conectado' ? 'Comunicando' : link === 'reconectando' ? 'Con retraso' : 'Sin comunicación'}</span></div>
          <div className="flex items-center justify-between"><span className="text-sec">App ← datos</span>
            <span className="font-bold">{canal === 'ok' ? 'Tiempo real' : canal === 'demo' ? 'Demostración' : canal === 'conectando' ? 'Conectando…' : 'Consulta periódica'}</span></div>
        </div>
      </Panel>

      {/* 6. Historial */}
      <Panel className="lg:col-span-2 lg:col-start-3 lg:row-start-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-base font-bold sm:text-lg"><BarChart3 size={20} color="#00D9FF" />Historial de nivel</h3>
          <div className="flex gap-1">{[[24, '24 h'], [168, '7 días'], [720, '30 días']].map(([h, t]) => (
            <button key={h} onClick={() => setHoras(Number(h))} className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${horas === h ? 'bg-azul text-white' : 'bg-white/10 text-sec'}`}>{t}</button>))}</div>
        </div>
        <div className="h-44">
          {pts.length === 0 ? <div className="grid h-full place-items-center text-sm text-sec">{cargando ? 'Cargando…' : 'Aún no hay datos en este período'}</div> :
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={pts} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
                <defs><linearGradient id="gh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#008CFF" stopOpacity=".55" /><stop offset="1" stopColor="#008CFF" stopOpacity=".03" /></linearGradient></defs>
                <XAxis dataKey="t" type="number" scale="time" domain={['dataMin', 'dataMax']} stroke="#AFC7E8" fontSize={10} tickCount={5}
                  tickFormatter={(v: number) => horas <= 24 ? fechaHora(v, cfg.zona, { hour: 'numeric', hour12: true }) : fechaHora(v, cfg.zona, { day: '2-digit', month: 'short' })} />
                <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} stroke="#AFC7E8" fontSize={10} tickFormatter={(v: number) => v + '%'} />
                <Tooltip content={(tp: any) => tp.active && tp.payload?.length ? (
                  <div className="rounded-lg border border-azul/50 bg-fondo/95 px-3 py-2 text-xs"><div className="text-sec">{fdh(tp.payload[0].payload.t, cfg.zona)}</div><div className="text-base font-bold">{fmt(tp.payload[0].value ?? 0, 1)} %</div></div>) : null} />
                <Area dataKey="pct" stroke="#00D9FF" strokeWidth={2} fill="url(#gh)" isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>}
        </div>
        <button onClick={() => ir('graficas')} className="mt-2 text-sm font-semibold text-cian underline-offset-4 hover:underline">Ver todas las gráficas</button>
      </Panel>

      {/* 7. Bomba (solo monitoreo) */}
      <Panel className="lg:col-start-4 lg:row-start-4">
        <Titulo icon={Power}>Bomba de agua</Titulo>
        <Chip color={last?.bomba === 'on' ? '#00E64D' : last?.bomba === 'off' ? '#AFC7E8' : '#FFD000'}>{last?.bomba === 'on' ? 'Encendida' : last?.bomba === 'off' ? 'Apagada' : 'Estado desconocido'}</Chip>
        <div className="mt-2"><Etiq>{last?.bomba == null ? 'Sin sensor de corriente instalado' : ultimaBomba ? `Última actividad: ${fdh(ultimaBomba.created_at, cfg.zona)}` : 'Sin actividad en las últimas 2 h'}</Etiq></div>
        <div className="mt-1"><Etiq>Solo monitoreo, sin control.</Etiq></div>
      </Panel>

      {/* 8. Ultima lectura */}
      <Panel className="lg:col-start-3 lg:row-start-4">
        <Titulo icon={Clock}>Última lectura</Titulo>
        <div className="text-2xl font-extrabold tabular-nums">{last ? `Hace ${hace(edad)}` : '—'}</div>
        <Etiq>{last ? fechaHora(last.created_at, cfg.zona, { dateStyle: 'short', timeStyle: 'medium' }) : 'Esperando datos del equipo'}</Etiq>
      </Panel>
    </div>
  )
}

