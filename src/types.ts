export interface Lectura {
  id?: number
  tanque_id: string
  distancia_cm: number | null
  nivel_cm: number | null
  nivel_pct: number | null
  temperatura_c: number | null
  rssi: number | null
  firmware_version?: string | null
  estado?: string | null
  bomba?: 'on' | 'off' | null
  created_at: string
}

export interface Config {
  instalacion: string
  tanqueId: string
  tanques: number
  capacidadTanque: number
  alturaUtilCm: number
  diametroCm: number
  sensorDistCm: number
  geometria: string
  critico: number
  bajo: number
  alto: number
  lleno: number
  fugaPctHora: number
  tempMin: number
  tempMax: number
  intervaloS: number
  zona: string
  telefono: string
  notif: Record<string, boolean>
  sensores: Record<string, boolean>
}

export type Modo = 'demo' | 'vivo'
export type Nivel = 'critico' | 'bajo' | 'normal' | 'alto' | 'lleno'
export type Sev = 'ok' | 'warn' | 'crit'
export type Enlace = 'conectado' | 'reconectando' | 'sin_comunicacion' | 'desconectado'
export type Pagina = 'inicio' | 'historial' | 'graficas' | 'configuracion' | 'alertas' | 'acerca'

export interface Alerta {
  id: string
  nombre: string
  sev: Sev
  desc: string
  prioridad: 'Alta' | 'Media' | 'Baja'
  ts: string | null
}

export interface Punto {
  t: number
  pct: number | null
  cm: number | null
  lit: number | null
  temp: number | null
  rssi: number | null
  bomba: number | null
}
