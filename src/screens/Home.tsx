import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { clock, placeName, useT } from '../lib/i18n'
import { split, upcoming } from '../lib/prayer'
import { dailyRef, parseRef, useText } from '../lib/quran'
import { go } from '../lib/router'
import { dayKey, useStore } from '../lib/store'
import { AyahActions, AyahText, refTitle } from '../ui/Ayah'
import { Icon } from '../ui/Icon'
import { IconButton, useNow } from '../ui/kit'
import { useHero } from '../ui/Nav'
import { PlacePicker } from '../ui/PlacePicker'
import { Sky } from '../ui/Sky'

const two = (n: number) => String(n).padStart(2, '0')

function Digits({ value, unit }: { value: string; unit: string }) {
  return (
    <div className="digits">
      {[...value].map((c, i) => (
        <span key={i} className="digit">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span key={c} initial={{ y: '45%', opacity: 0, scale: 0.8 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: '-45%', opacity: 0, scale: 0.8 }} transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}>{c}</motion.span>
          </AnimatePresence>
        </span>
      ))}
      <small>{unit}</small>
    </div>
  )
}

export function Home() {
  const t = useT()
  const s = useStore()
  const now = useNow()
  const [picking, setPicking] = useState(false)
  const { prev, next, list } = upcoming(now, s)
  const left = split(+next.at - +now)
  const progress = (+now - +prev.at) / (+next.at - +prev.at)

  const hero = useRef<HTMLElement>(null)
  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => useHero.setState({ away: e.intersectionRatio < 0.55 }), { threshold: 0.55 })
    seen.observe(hero.current!)
    return () => { seen.disconnect(); useHero.setState({ away: false }) }
  }, [])

  return (
    <>
      <section className="hero" ref={hero}>
        <div className="top">
          <button className="place" onClick={() => setPicking(true)}><Icon name="pin" size={20} /><span>{placeName(s.place, s.lang)} ({s.place.cc})</span></button>
          <IconButton icon="settings" label={t('settings')} onClick={() => go('prefs')} className="round" />
        </div>
        <Sky progress={progress}>
          <div className="count" role="timer" aria-label={`${t(next.id)} ${t('in')} ${left.h} ${t('h')} ${left.m} ${t('min')}`}>
            <p>{t(next.id)} {t('in')}</p>
            <Digits value={two(left.big[0])} unit={t(left.short ? 'min' : 'h')} />
            <Digits value={two(left.big[1])} unit={t(left.short ? 'sec' : 'min')} />
          </div>
        </Sky>
        <div className="cards">
          {list.map((x, i) => (
            <motion.button key={x.id + +x.at} className={i ? 'card small' : 'card big'} onClick={() => go('times')} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.05, type: 'spring', stiffness: 260, damping: 26 }}>
              <span>{t(x.id)}{i === 0 && <small>{t('in')} {left.h > 0 && `${left.h} ${t('h')} `}{left.m} {t('min')}</small>}</span>
              <b>{clock(x.at, s.place.tz)}</b>
            </motion.button>
          ))}
        </div>
        <button className="btn gold wide" onClick={() => go('times')}>{t('showAll')}</button>
      </section>
      <Daily key={dayKey(now)} />
      {s.last && (
        <button className="glass continue" onClick={() => go(`quran-${s.last!.replace(':', '-')}`)}>
          <Icon name="quran" size={26} /><span><small>{t('continue')}</small>{refTitle(s.last, s.lang)}</span><Icon name="right" size={20} />
        </button>
      )}
      <PlacePicker open={picking} onClose={() => setPicking(false)} />
    </>
  )
}

function Daily() {
  const t = useT()
  const { lang, translation } = useStore()
  const ref = dailyRef(new Date())
  const [s, a] = parseRef(ref)
  const [attempt, setAttempt] = useState(0)
  const ar = useText('ar', attempt)
  const tr = useText(translation, attempt)
  return (
    <section className="card daily">
      <h2>{t('daily')}</h2>
      {ar === undefined && <><p>{t('loadFail')}</p><button className="btn" onClick={() => setAttempt(attempt + 1)}>{t('retry')}</button></>}
      {ar && (
        <>
          <AyahText refId={ref} ar={ar[s - 1][a - 1]} tr={tr?.[s - 1][a - 1]} />
          <button className="daily-ref" onClick={() => go(`quran-${s}-${a}`)}>{refTitle(ref, lang)}<Icon name="right" size={16} /></button>
          <AyahActions refId={ref} ar={ar[s - 1][a - 1]} tr={tr?.[s - 1][a - 1]} />
        </>
      )}
    </section>
  )
}
