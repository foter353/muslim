import { animate, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { turn, useCompass, wrap } from '../lib/compass'
import { haptic } from '../lib/feedback'
import { placeName, useT } from '../lib/i18n'
import { distanceKm, qiblaBearing } from '../lib/prayer'
import { useStore } from '../lib/store'
import { Icon } from '../ui/Icon'
import { Header, Row, Sheet } from '../ui/kit'
import { PlacePicker } from '../ui/PlacePicker'

const C = 170 // центр круга в координатах SVG
const at = (deg: number, r: number) => { const a = ((deg - 90) * Math.PI) / 180; return [C + r * Math.cos(a), C + r * Math.sin(a)] as const }

export function Qibla() {
  const t = useT()
  const { place, lang } = useStore()
  const qibla = qiblaBearing(place)
  const [heading, setHeading] = useState(0)
  const [picking, setPicking] = useState(false)
  const [help, setHelp] = useState(false)
  const dial = useRef<SVGGElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const angle = useRef(0) // накопленный угол: круг не делает лишний оборот на переходе 359° → 0°

  function rotate(h: number) {
    if (!dial.current) return // датчик успел прислать данные, когда экран уже закрылся
    angle.current += turn(wrap(-angle.current), h) * -1
    dial.current.style.transform = `rotate(${angle.current}deg)`
    // Буквы сторон света остаются вертикальными
    box.current!.style.setProperty('--up', `${-angle.current}deg`)
    setHeading(Math.round(h * 10) / 10)
  }
  const { status, accuracy, decl, start } = useCompass(place.lat, place.lng, rotate)
  const live = status === 'on'
  const diff = turn(heading, qibla)
  const aligned = Math.abs(diff) < 3

  // Пока датчик молчит, круг один раз плавно поворачивается стрелкой на Киблу вверх и показывает, как это выглядит
  useEffect(() => {
    const a = animate(0, turn(0, qibla) / 3, { duration: 1.4, ease: [0.2, 0.8, 0.2, 1], onUpdate: rotate, onComplete: () => animate(turn(0, qibla) / 3, 0, { duration: 1.2, onUpdate: (v) => rotate(wrap(v)) }) })
    return () => a.stop()
  }, [qibla])
  useEffect(() => { if (live && aligned) haptic('done') }, [live, aligned])

  function drag(e: React.PointerEvent) {
    if (live) return
    const r = box.current!.getBoundingClientRect()
    const dir = (x: PointerEvent | React.PointerEvent) => (Math.atan2(x.clientY - r.top - r.height / 2, x.clientX - r.left - r.width / 2) * 180) / Math.PI
    let from = dir(e)
    const move = (x: PointerEvent) => { const now = dir(x); rotate(wrap(-angle.current - turn(from, now))); from = now }
    const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up) }
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up)
  }

  const deg = qibla.toFixed(1)
  return (
    <div className="page qibla">
      <Header title={t('qibla')} />
      <button className="place" onClick={() => setPicking(true)}><Icon name="pin" size={18} /><span>{placeName(place, lang)} ({place.cc})</span></button>
      <div className={`compass ${aligned ? 'aligned' : ''}`} ref={box} onPointerDown={drag}>
        <i className="ring r2" /><i className="ring r1" />
        <div className="sun" />
        <svg viewBox={`0 0 ${C * 2} ${C * 2}`} role="img" aria-label={`${t('qiblaDir')}: ${deg}°`}>
          <g ref={dial} className="dial">
            {Array.from({ length: 72 }, (_, i) => {
              const [x1, y1] = at(i * 5, 158), [x2, y2] = at(i * 5, i % 18 === 0 ? 144 : i % 6 === 0 ? 148 : 153)
              return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} className={i % 6 === 0 ? 'major' : ''} />
            })}
            {(['N', 'E', 'S', 'W'] as const).map((k, i) => { const [x, y] = at(i * 90, 130); return <text key={k} x={x} y={y} className={k === 'N' ? 'north' : ''} style={{ transformOrigin: `${x}px ${y}px` }}>{t(k)}</text> })}
            <g transform={`rotate(${qibla} ${C} ${C})`} className="arrow">
              <path d={`M${C} 16l15 32-15-8-15 8z`} /><path d={`M${C} 46v62`} className="stem" />
            </g>
          </g>
          <Kaaba />
          <path className="lubber" d={`M${C - 7} 0h14l-7 11z`} />
        </svg>
      </div>
      <p className="bearing"><b>{deg}°</b><span>{t('qiblaDir')}<small>{t('fromNorth')}</small></span></p>
      <p className={`hint ${aligned && live ? 'ok' : ''}`} aria-live="polite">
        {live ? (aligned ? t('aligned') : t(diff > 0 ? 'turnRight' : 'turnLeft', { n: Math.round(Math.abs(diff)) })) : status === 'denied' ? t('compassDenied') : status === 'none' ? t('compassNone') : t('dragHint')}
      </p>
      {!live && <motion.button whileTap={{ scale: 0.97 }} className="btn gold wide" disabled={status === 'waiting'} onClick={() => { haptic(); void start() }}><Icon name="qibla" size={20} />{t('compassOn')}</motion.button>}
      <div className="group">
        <Row label={t('toKaaba')} value={`${Math.round(distanceKm(place)).toLocaleString(lang === 'ar' ? 'en' : 'ru')} ${t('km')}`} />
        {live && accuracy !== null && <Row label={accuracy > 20 ? t('lowAccuracy') : t('accuracy', { n: accuracy })} onClick={() => setHelp(true)} />}
        <Row label={t('calibrate')} onClick={() => setHelp(true)} />
      </div>
      <Sheet title={t('calibrate')} open={help} onClose={() => setHelp(false)}>
        <svg className="eight" viewBox="0 0 200 100" aria-hidden="true">
          <path id="eight" d="M100 50C120 10 180 10 180 50S120 90 100 50 20 10 20 50s60 40 80 0z" />
          <rect x="-9" y="-16" width="18" height="32" rx="4"><animateMotion dur="4s" repeatCount="indefinite"><mpath href="#eight" /></animateMotion></rect>
        </svg>
        <ol className="steps">{(['cal1', 'cal2', 'cal3', 'cal4'] as const).map((k) => <li key={k}>{t(k)}</li>)}</ol>
        <p className="note">{t('north', { n: `${decl > 0 ? '+' : ''}${decl.toFixed(1)}` })}</p>
      </Sheet>
      <PlacePicker open={picking} onClose={() => setPicking(false)} />
    </div>
  )
}

/** Кааба: две грани в чёрной кисве, золотой пояс и дверь */
function Kaaba() {
  return (
    <g className="kaaba" transform={`translate(${C} ${C + 2})`}>
      <ellipse cx="0" cy="45" rx="54" ry="13" fill="#5a2c00" opacity=".28" />
      <path d="M0-41 41-27 0-12-41-27z" fill="#3a3432" />
      <path d="M-41-27 0-12V47L-41 29z" fill="#17120f" /><path d="M41-27 0-12V47L41 29z" fill="#26201c" />
      <path d="M-41-14 0 2v7L-41-7z" fill="#f2c14b" /><path d="M41-14 0 2v7L41-7z" fill="#d79a22" />
      <path d="M12 17l13-5v24l-13 6z" fill="#e9b23a" /><path d="M18.5 14.6v24.6" stroke="#8a5a0c" strokeWidth="1" />
    </g>
  )
}
