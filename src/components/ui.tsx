import type { ElementType, ReactNode } from 'react'

export const Panel = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <section className={`panel p-4 sm:p-5 ${className}`}>{children}</section>
)

export const Titulo = ({ icon: I, children, color = '#00D9FF' }: { icon: ElementType; children: ReactNode; color?: string }) => (
  <h3 className="mb-3 flex items-center gap-2 text-base font-bold sm:text-lg"><I size={20} color={color} aria-hidden />{children}</h3>
)

export const Etiq = ({ children }: { children: ReactNode }) => <div className="text-xs text-sec sm:text-sm">{children}</div>

export const Chip = ({ color, children }: { color: string; children: ReactNode }) => (
  <span className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-bold whitespace-nowrap"
    style={{ color, borderColor: color, background: color + '22' }}>{children}</span>
)

export const SEV_COL = { ok: '#00E64D', warn: '#FFD000', crit: '#FF3333' } as const

export function Campo({ label, children, nota }: { label: string; children: ReactNode; nota?: string }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block text-sec">{label}</span>
      {children}
      {nota && <span className="mt-1 block text-xs text-sec/70">{nota}</span>}
    </label>
  )
}

export const inputCls = 'w-full rounded-xl border border-azul/40 bg-fondo/60 px-3 py-2.5 text-base text-white placeholder:text-sec/50'
export const btnCls = 'rounded-xl bg-gradient-to-br from-azul to-[#1463e0] px-5 py-3 font-bold text-white active:scale-[.98]'

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={`relative h-7 w-12 flex-none rounded-full transition ${on ? 'bg-azul' : 'bg-white/20'}`}>
      <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${on ? 'left-6' : 'left-1'}`} />
    </button>
  )
}
