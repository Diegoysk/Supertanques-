import { useMemo, type CSSProperties } from 'react'
import { fmt } from '../lib/util'

// Tanque vertical de 115 cm de diametro x 203 cm de alto (proporcion 0,57)
const BD = 'M72,440C72,452 78,456 92,456H268C282,456 288,452 288,440V166C288,140 252,128 231,127V106H129V127C108,128 72,140 72,166Z'
const W = (y: number) => `M0,${y}Q25,${y - 8} 50,${y}T100,${y}T150,${y}T200,${y}T250,${y}T300,${y}T350,${y}T400,${y}V400H0Z`
const WL = (y: number) => `M0,${y}Q25,${y + 7} 50,${y}T100,${y}T150,${y}T200,${y}T250,${y}T300,${y}T350,${y}T400,${y}`
const RIBS = [163, 177, 215, 243, 300, 340, 380, 414, 443]
const PITCH = 300
const FONT = 'Inter, system-ui, sans-serif'

export type ColoresAgua = [string, string, string]

function Burbujas() {
  const b = useMemo(() => Array.from({ length: 26 }, () => ({
    x: 80 + Math.random() * 200, r: 1.2 + Math.random() * 3.2, d: 5 + Math.random() * 8, dl: Math.random() * 12,
  })), [])
  return <>{b.map((q, i) => (
    <circle key={i} className="bb" cx={q.x} cy={450} r={q.r} fill="#fff" fillOpacity=".12" stroke="#fff" strokeOpacity=".34" strokeWidth=".8"
      style={{ animationDuration: `${q.d}s`, animationDelay: `-${q.dl}s` }} />
  ))}</>
}

function Tanque({ i, y, cap, sensor }: { i: number; y: number; cap: number; sensor: boolean }) {
  const id = 'cp' + i
  const h = Math.max(20, 450 - y - 6)
  return (
    <g transform={`translate(${i * PITCH},0)`}>
      {/* base de concreto */}
      <ellipse cx="180" cy="462" rx="124" ry="12" fill="#000" opacity=".28" />
      <path d="M52,452Q52,442 74,442H286Q308,442 308,452L314,464Q314,473 296,474H64Q46,473 46,464Z" fill="#9d998f" />
      <path d="M52,452Q52,442 74,442H286Q308,442 308,452L312,459H48Z" fill="#d3cec2" />
      {/* cuerpo */}
      <path d={BD} fill="url(#bl)" />
      <clipPath id={id}><path d={BD} /></clipPath>
      <g clipPath={`url(#${id})`}>
        <g className="agua" style={{ transform: `translateY(${y - 9}px)` }}>
          <path className="w3" d={W(8)} fill="url(#wg)" opacity=".4" />
          <path className="w2" d={W(10)} fill="url(#wg)" opacity=".6" />
          <path className="w1" d={W(9)} fill="url(#wg)" opacity=".85" />
          <rect x="0" y="9" width="400" height="30" fill="url(#wh)" />
          <path className="w1" d={WL(9)} fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="1.8" />
          <path className="w2" d={WL(15)} fill="none" stroke="#fff" strokeOpacity=".2" strokeWidth="1.2" />
          <polygon className="ray" points="110,14 150,14 110,320 50,320" fill="#fff" opacity=".05" />
          <polygon className="ray" style={{ animationDelay: '-3s' }} points="200,14 230,14 260,320 200,320" fill="#fff" opacity=".05" />
        </g>
        <g style={{ '--h': `${h}px` } as CSSProperties}><Burbujas /></g>
        <rect x="60" y="428" width="240" height="30" fill="url(#fondo)" />
      </g>
      {/* nervaduras */}
      <g fill="none" stroke="#021552" strokeOpacity=".5" strokeWidth="3.6">{RIBS.map((r) => <path key={r} d={`M72,${r + 3}Q180,${r + 11} 288,${r + 3}`} />)}</g>
      <g fill="none" stroke="#9db8f0" strokeOpacity=".2" strokeWidth="1.6">{RIBS.map((r) => <path key={r} d={`M72,${r}Q180,${r + 8} 288,${r}`} />)}</g>
      {/* rotulo */}
      <text x="180" y="205" textAnchor="middle" fontSize="19.5" fontWeight="700" fill="#fff" fontFamily={FONT} textLength="118" lengthAdjust="spacingAndGlyphs">SUPERTANQUES</text>
      <text x="180" y="236" textAnchor="middle" fontSize="15" fontWeight="700" fill="#fff" fontFamily={FONT} textLength={String(Math.round(8 * fmt(cap).length))} lengthAdjust="spacingAndGlyphs">{fmt(cap).replace('.', ' ')} L</text>
      <path d={BD} fill="url(#sh)" />
      <path d={BD} fill="none" stroke="#06265f" strokeWidth="2.4" />
      {/* orejas laterales y bloque frontal */}
      <polygon points="70,117 126,112 126,140 72,168" fill="#1d4fd0" stroke="#06265f" strokeWidth="2" strokeLinejoin="round" />
      <polygon points="290,117 234,112 234,140 288,168" fill="#173fb0" stroke="#06265f" strokeWidth="2" strokeLinejoin="round" />
      <path d="M73,119L124,114" stroke="#cfe3ff" strokeOpacity=".27" strokeWidth="2" /><path d="M287,119L236,114" stroke="#9cc3ff" strokeOpacity=".16" strokeWidth="2" />
      <rect x="157" y="122" width="46" height="42" rx="3" fill="#1f55d6" stroke="#06265f" strokeWidth="2" />
      <rect x="157" y="122" width="46" height="5" rx="2" fill="#cfe3ff" fillOpacity=".22" />
      <rect x="157" y="127" width="8" height="37" fill="#06265f" fillOpacity=".18" /><rect x="195" y="127" width="8" height="37" fill="#06265f" fillOpacity=".25" />
      <rect x="129" y="106" width="102" height="21" fill="url(#sh)" />
      <path d="M80,154C88,140 106,132 126,130L126,136C108,140 94,148 88,160Z" fill="#fff" opacity=".09" />
      <path d="M280,154C272,140 254,132 234,130L234,136C252,140 266,148 272,160Z" fill="#fff" opacity=".036" />
      {/* tapa */}
      <rect x="126" y="96" width="108" height="11" rx="4" fill="#1b49c4" stroke="#06265f" strokeWidth="2" />
      <rect x="142" y="88" width="76" height="9" rx="3" fill="#1f52d2" stroke="#06265f" strokeWidth="2" />
      {Array.from({ length: 7 }, (_, k) => <rect key={k} x={146 + k * 10.5} y="83" width="8" height="6" rx="1.5" fill="#2559de" stroke="#06265f" strokeWidth="1.5" />)}
      {/* sensor ultrasonico (un solo punto de medicion) */}
      {sensor && <>
        <rect x="165" y="85" width="30" height="4" rx="2" fill="#20242b" />
        <rect x="171" y="70" width="18" height="16" rx="2" fill="url(#sen)" />
        <rect x="164" y="57" width="32" height="14" rx="6" fill="url(#sen)" stroke="#0b0d10" />
        <rect x="168" y="59" width="24" height="3" rx="1.5" fill="#9aa1ab" opacity=".8" /><rect x="171" y="64" width="18" height="2" rx="1" fill="#6c737d" opacity=".7" />
        <g fill="none" stroke="#5be7ff" strokeWidth="2.4" strokeLinecap="round">
          <path className="sig" d="M169,96Q180,103 191,96" /><path className="sig" style={{ animationDelay: '.25s' }} d="M162,101Q180,113 198,101" /><path className="sig" style={{ animationDelay: '.5s' }} d="M155,106Q180,123 205,106" />
        </g>
      </>}
    </g>
  )
}

function Cota({ x, y, t, vertical }: { x: number; y: number; t: string; vertical?: boolean }) {
  return (
    <g transform={`translate(${x},${y})${vertical ? ' rotate(-90)' : ''}`} textAnchor="middle" fontSize="17" fontWeight="700" fontFamily={FONT}>
      <text fill="none" stroke="#0a2a55" strokeWidth="5" strokeLinejoin="round">{t}</text><text fill="#fff">{t}</text>
    </g>
  )
}

interface Props { pct: number; n: number; capacidad: number; cols: ColoresAgua; desactualizado: boolean; litrosTotal: number }

export default function TankView({ pct, n, capacidad, cols, desactualizado, litrosTotal }: Props) {
  const cnt = Math.min(Math.max(n, 1), 3)
  const y = 456 - Math.min(100, Math.max(0, pct)) * 2.95
  const w = 360 + (cnt - 1) * PITCH
  const mx = 288 + (cnt - 1) * PITCH
  return (
    <svg viewBox={`0 0 ${w} 508`} className="h-auto w-full" role="img" aria-label={`Nivel del agua: ${fmt(pct)} por ciento`}
      style={{ filter: desactualizado ? 'grayscale(.7) opacity(.75)' : undefined }}>
      <defs>
        <linearGradient id="bl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#06196a" /><stop offset=".08" stopColor="#0d3aa8" /><stop offset=".32" stopColor="#1849cc" /><stop offset=".6" stopColor="#1442bd" /><stop offset=".9" stopColor="#0b34a0" /><stop offset="1" stopColor="#06196a" /></linearGradient>
        <linearGradient id="wg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={cols[0]} /><stop offset=".25" stopColor={cols[1]} /><stop offset="1" stopColor={cols[2]} /></linearGradient>
        <linearGradient id="wh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".30" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <linearGradient id="fondo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#031a52" stopOpacity="0" /><stop offset="1" stopColor="#031a52" stopOpacity=".4" /></linearGradient>
        <linearGradient id="sh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#000" stopOpacity=".32" /><stop offset=".06" stopColor="#fff" stopOpacity=".054" /><stop offset=".16" stopColor="#fff" stopOpacity="0" /><stop offset=".3" stopColor="#fff" stopOpacity=".081" /><stop offset=".42" stopColor="#fff" stopOpacity="0" /><stop offset=".82" stopColor="#fff" stopOpacity="0" /><stop offset=".93" stopColor="#fff" stopOpacity=".045" /><stop offset="1" stopColor="#000" stopOpacity=".4" /></linearGradient>
        <linearGradient id="sen" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#0b0d10" /><stop offset=".4" stopColor="#3b414a" /><stop offset="1" stopColor="#0b0d10" /></linearGradient>
        <marker id="ar" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M1,1L9,5L1,9z" fill="#fff" /></marker>
      </defs>
      {Array.from({ length: cnt }, (_, i) => <Tanque key={i} i={i} y={y} cap={capacidad} sensor={i === 0} />)}
      {Array.from({ length: cnt - 1 }, (_, i) => {
        const x0 = 288 + i * PITCH
        return <g key={i}>
          <rect x={x0 - 6} y="430" width="96" height="14" rx="4" fill="#9aa8b6" stroke="#3b4a5a" strokeWidth="1.5" />
          <text x={x0 + 42} y="424" textAnchor="middle" fontSize="11" fill="#AFC7E8" fontFamily={FONT}>vasos comunicantes</text>
        </g>
      })}
      <line x1="44" y1="101" x2="44" y2="448" stroke="#fff" strokeWidth="2.4" markerStart="url(#ar)" markerEnd="url(#ar)" />
      <Cota x={40} y={262} t="203 cm" vertical />
      <line x1="76" y1="490" x2="284" y2="490" stroke="#fff" strokeWidth="2.4" markerStart="url(#ar)" markerEnd="url(#ar)" />
      <Cota x={180} y={487} t="115 cm" />
      <g className="agua" style={{ transform: `translateY(${y}px)` }}>
        <path d={`M${mx + 5},0l10,-6v12z`} fill="#008CFF" />
        <rect x={mx + 15} y="-11" width="56" height="22" rx="11" fill="#008CFF" />
        <text x={mx + 43} y="4" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff" fontFamily={FONT}>{fmt(litrosTotal)} L</text>
      </g>
    </svg>
  )
}
