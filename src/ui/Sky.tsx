import { memo } from 'react'

const W = 800
/** Силуэт облаков: сглаженный максимум из кругов. Период равен W, поэтому слой бесшовно едет по кругу. */
function clouds(bumps: [x: number, r: number][], base: number, soft: number) {
  let d = `M0 300`
  for (let x = 0; x <= W * 2; x += 8) {
    let sum = 0
    for (const [cx, r] of bumps) for (const k of [-1, 0, 1, 2]) {
      const dx = Math.abs(x - cx - k * W)
      if (dx < r) sum += Math.exp(Math.sqrt(r * r - dx * dx) / soft) - 1
    }
    d += `L${x} ${(base - soft * Math.log(1 + sum)).toFixed(1)}`
  }
  return d + `L${W * 2} 300Z`
}
const LAYERS = [
  clouds([[40, 60], [120, 95], [215, 70], [330, 50], [430, 88], [520, 110], [620, 72], [720, 58]], 190, 9),
  clouds([[0, 74], [95, 60], [190, 86], [300, 64], [395, 52], [480, 76], [590, 96], [700, 66]], 222, 10),
  clouds([[60, 90], [180, 62], [290, 84], [410, 104], [540, 66], [650, 90], [760, 58]], 262, 14),
]

const Clouds = memo(() => (
  <>
    {LAYERS.map((d, i) => (
      <svg key={i} className={`cloud c${i}`} viewBox={`0 0 ${W * 2} 300`} preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id={`cloud${i}`} x1="0" y1="0" x2="0" y2="1"><stop offset=".2" className="from" /><stop offset=".72" className="to" /><stop offset="1" className="to end" /></linearGradient></defs>
        <path d={d} fill={`url(#cloud${i})`} />
      </svg>
    ))}
  </>
))

const minaret = (x: number, h: number) => `M${x} 120V${120 - h}h1v-3h-1.5l3-13 3 13h-1.5v3h1V120zM${x - 2} ${120 - h * 0.62}h9v3h-9z`
const dome = (x: number, y: number, r: number) => `M${x - r} 120V${y}a${r} ${r * 0.92} 0 0 1 ${r * 2} 0V120zM${x - 0.7} ${y - r * 0.92 - 9}h1.4v11h-1.4z`
/** Мечеть на горизонте: купола и четыре минарета */
const Mosque = memo(() => (
  <svg className="mosque" viewBox="0 0 200 120" aria-hidden="true">
    <path d={[minaret(22, 78), minaret(52, 92), minaret(143, 92), minaret(173, 78), dome(100, 74, 27), dome(70, 92, 15), dome(130, 92, 15), dome(48, 104, 9), dome(152, 104, 9), 'M26 108h148v12H26z'].join('')} />
  </svg>
))

/** Солнце с кругами, облаками и мечетью. progress — доля пути от прошлого намаза к следующему. */
export function Sky({ progress, children }: { progress?: number; children?: React.ReactNode }) {
  return (
    <div className="scene">
      <div className="sun-box">
        <i className="ring r4" /><i className="ring r3" /><i className="ring r2" /><i className="ring r1" />
        <div className="sun" />
        {progress !== undefined && (
          <svg className="orbit" viewBox="0 0 200 200" aria-hidden="true">
            <circle cx="100" cy="100" r="97" />
            <circle className="done" cx="100" cy="100" r="97" pathLength="1" strokeDasharray={`${progress} 1`} />
            <circle className="dot" cx="100" cy="3" r="3.2" transform={`rotate(${progress * 360} 100 100)`} />
          </svg>
        )}
      </div>
      <Mosque />
      <Clouds />
      {children}
    </div>
  )
}
