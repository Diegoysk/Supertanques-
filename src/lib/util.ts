import type { Alerta, Config, Enlace, Lectura, Nivel, Punto } from '../types'

export const DEF: Config = {
  instalacion: 'SuperTanques',
  tanqueId: 'tanque_1',
  tanques: 1,
  capacidadTanque: 2000,
  alturaUtilCm: 192,
  diametroCm: 115,
  sensorDistCm: 198,
  geometria: 'constante',
  critico: 15,
  bajo: 30,
  alto: 90,
  lleno: 98,
  fugaPctHora: 8,
  tempMin: 5,
  tempMax: 35,
  intervaloS: 30,
  zona: 'America/Bogota',
  telefono: '',
  notif: { nivel: true, lleno: false, fuga: true, comunicacion: true, sensor: true, temperatura: false, bomba: false },
  sensores: { flotMin: false, flotMax: false, fuga: false, corriente: false },
}

// Numeros en formato colombiano: 1.440 y 24,5
export const fmt = (n: number, d = 0) => {
  const [i, x] = Math.abs(n).toFixed(d).split('.')
  return (n < 0 ? '−' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (x ? ',' + x : '')
}

export const litros = (p: number, c: Config) => (p / 100) * c.tanques * c.capacidadTanque
export const capTotal = (c: Config) => c.tanques * c.capacidadTanque

export const nivelDe = (p: number, c: Config): Nivel =>
  p <= c.critico ? 'critico' : p <= c.bajo ? 'bajo' : p >= c.lleno ? 'lleno' : p >= c.alto ? 'alto' : 'normal'

export const NIVEL_TXT: Record<Nivel, string> = {
  critico: 'Nivel crítico', bajo: 'Nivel bajo', normal: 'Estado normal', alto: 'Nivel alto', lleno: 'Tanque lleno',
}
export const NIVEL_COL: Record<Nivel, string> = {
  critico: '#FF3333', bajo: '#FFD000', normal: '#00E64D', alto: '#00D9FF', lleno: '#00D9FF',
}

export const edadS = (r: Lectura | null, now: number) => (r ? (now - new Date(r.created_at).getTime()) / 1000 : Infinity)

export function enlaceDe(r: Lectura | null, now: number, c: Config): Enlace {
  if (!r) return 'desconectado'
  const e = edadS(r, now)
  return e < Math.max(c.intervaloS * 2.5, 75) ? 'conectado' : e < 300 ? 'reconectando' : 'sin_comunicacion'
}

export function hace(s: number) {
  if (!isFinite(s)) return 'sin datos'
  s = Math.max(0, Math.round(s))
  return s < 60 ? `${s} s` : s < 3600 ? `${Math.floor(s / 60)} min` : s < 86400 ? `${Math.floor(s / 3600)} h` : `${Math.floor(s / 86400)} d`
}

export const fechaHora = (t: number | string, zona: string, o: Intl.DateTimeFormatOptions = {}) =>
  new Intl.DateTimeFormat('es-CO', { timeZone: zona, ...o }).format(new Date(t))

export const fdh = (t: number | string, zona: string) =>
  fechaHora(t, zona, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })

// Alertas calculadas a partir de las condiciones reales
export function alertas(r: Lectura | null, rec: Lectura[], c: Config, now: number): Alerta[] {
  const ts = r?.created_at ?? null
  const p = r?.nivel_pct ?? null
  const e = edadS(r, now)
  const lim = Math.max(c.intervaloS * 2.5, 75)
  const out: Alerta[] = []

  out.push({
    id: 'min', nombre: 'Nivel mínimo', prioridad: 'Alta', ts,
    sev: p == null ? 'ok' : p <= c.critico ? 'crit' : p <= c.bajo ? 'warn' : 'ok',
    desc: p == null ? 'Sin lectura de nivel' : p <= c.bajo ? `Nivel en ${fmt(p)} % (${fmt(litros(p, c))} L)` : 'Nivel por encima del mínimo',
  })
  out.push({
    id: 'max', nombre: 'Nivel máximo', prioridad: 'Media', ts,
    sev: p != null && p >= c.alto ? 'warn' : 'ok',
    desc: p != null && p >= c.lleno ? 'Tanque lleno' : p != null && p >= c.alto ? `Nivel alto: ${fmt(p)} %` : 'Nivel por debajo del máximo',
  })

  // Posible fuga: caida de nivel en la ultima hora mayor al umbral
  let caida = 0
  if (r && p != null && rec.length > 1) {
    const ref = [...rec].reverse().find((x) => now - new Date(x.created_at).getTime() >= 50 * 60 * 1000)
    if (ref?.nivel_pct != null) caida = ref.nivel_pct - p
  }
  out.push({
    id: 'fuga', nombre: 'Posible fuga', prioridad: 'Alta', ts,
    sev: caida >= c.fugaPctHora ? 'warn' : 'ok',
    desc: caida >= c.fugaPctHora ? `El nivel bajó ${fmt(caida, 1)} % en la última hora` : 'Sin caídas anormales de nivel (estimación)',
  })
  out.push({
    id: 'com', nombre: 'Comunicación', prioridad: 'Alta', ts,
    sev: !r || e >= 300 ? 'crit' : e >= lim ? 'warn' : 'ok',
    desc: !r ? 'No se han recibido lecturas' : e >= lim ? `Última lectura hace ${hace(e)}` : 'Recibiendo datos del equipo',
  })
  const falla = !!r && (r.estado === 'falla_sensor' || r.distancia_cm == null)
  out.push({
    id: 'sensor', nombre: 'Sensor de nivel', prioridad: 'Alta', ts,
    sev: falla ? 'crit' : 'ok', desc: falla ? 'El sensor no responde' : 'Sensor respondiendo',
  })
  const t = r?.temperatura_c ?? null
  out.push({
    id: 'temp', nombre: 'Temperatura', prioridad: 'Baja', ts,
    sev: t != null && (t < c.tempMin || t > c.tempMax) ? 'warn' : 'ok',
    desc: t == null ? 'Sin lectura de temperatura' : t < c.tempMin || t > c.tempMax ? `Temperatura fuera de rango: ${fmt(t, 1)} °C` : 'Temperatura normal',
  })
  out.push({
    id: 'bomba', nombre: 'Bomba de agua', prioridad: 'Baja', ts, sev: 'ok',
    desc: r?.bomba === 'on' ? 'Bomba en funcionamiento' : r?.bomba === 'off' ? 'Bomba apagada' : 'Sin sensor de corriente instalado',
  })
  return out
}

export function estad(v: number[]) {
  if (!v.length) return null
  let mx = -Infinity, mn = Infinity, s = 0
  for (const x of v) { if (x > mx) mx = x; if (x < mn) mn = x; s += x }
  return { max: mx, min: mn, avg: s / v.length, last: v[v.length - 1] }
}

export function aPunto(r: Lectura, c: Config): Punto {
  const p = r.nivel_pct
  return {
    t: new Date(r.created_at).getTime(), pct: p, cm: r.nivel_cm, lit: p == null ? null : litros(p, c),
    temp: r.temperatura_c, rssi: r.rssi, bomba: r.bomba == null ? null : r.bomba === 'on' ? 1 : 0,
  }
}

// ---------- MODO DEMOSTRACION (datos ficticios, siempre rotulados DEMO) ----------
const pctDemo = (t: number) => Math.min(98, Math.max(6, 62 + 24 * Math.sin(t / 4e7) + 6 * Math.sin(t / 3e6) + 0.8 * Math.sin(t / 2e4)))

export function demoLectura(t: number): Lectura {
  const p = pctDemo(t)
  return {
    tanque_id: 'demo', distancia_cm: 198 - (p / 100) * 192, nivel_cm: (p / 100) * 192, nivel_pct: p,
    temperatura_c: 24.5 + 1.5 * Math.sin(t / 9e6), rssi: -52 + Math.round(3 * Math.sin(t / 1e5)),
    firmware_version: 'DEMO', estado: 'ok', bomba: 'off', created_at: new Date(t).toISOString(),
  }
}

export function demoHistoria(desde: number, hasta: number, n = 240): Lectura[] {
  const out: Lectura[] = []
  for (let i = 0; i < n; i++) {
    const t = desde + ((hasta - desde) * i) / (n - 1)
    const l = demoLectura(t)
    l.bomba = Math.sin(t / 3e6) > 0.92 ? 'on' : 'off'
    out.push(l)
  }
  return out
}
