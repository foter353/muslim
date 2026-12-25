import { motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { clock, formatDate, hijri, placeName, useT } from '../lib/i18n'
import { askNotifications, saveCalendar } from '../lib/notify'
import { NATIVE } from '../lib/platform'
import { autoMethod, dayIn, PRAYERS, split, timesFor, upcoming, type PrayerId } from '../lib/prayer'
import { go } from '../lib/router'
import { set, useStore } from '../lib/store'
import { toast } from '../lib/toast'
import { Header, IconButton, Row, Segments, useNow } from '../ui/kit'

export async function enableReminders(t: ReturnType<typeof useT>) {
  set({ notify: true })
  const p = await askNotifications()
  if (p !== 'granted') toast(t(p === 'denied' ? 'notifyDenied' : 'notifyNone'), undefined, 7000)
}
export const exportCalendar = (t: ReturnType<typeof useT>) =>
  saveCalendar().then((ok) => { if (ok) toast(t('calendarSaved')) }, () => toast(t('saveFail')))

export function Times() {
  const t = useT()
  const s = useStore()
  const now = useNow()
  const [mode, setMode] = useState<'day' | 'month'>('day')
  const [shift, setShift] = useState(0)
  const today = dayIn(now, s.place.tz)
  const { next, prev } = upcoming(now, s)
  const method = s.method === 'auto' ? t('autoFor', { x: t(`m_${autoMethod(s.place.cc)}`) }) : t(`m_${s.method}`)
  const change = (by: number) => setShift(shift + by)

  const date = mode === 'day' ? new Date(today.y, today.m - 1, today.d + shift) : new Date(today.y, today.m - 1 + shift, 1)
  const times = timesFor({ y: date.getFullYear(), m: date.getMonth() + 1, d: date.getDate() }, s)
  const left = split(+next.at - +now)

  function bell(id: Exclude<PrayerId, 'sunrise'>) {
    const on = s.notify && s.notifyFor[id]
    // При первом включении напоминаем только о выбранном намазе
    set({ notifyFor: { ...(s.notify ? s.notifyFor : { fajr: false, dhuhr: false, asr: false, maghrib: false, isha: false }), [id]: !on } })
    if (!s.notify) void enableReminders(t)
  }

  return (
    <div className="page">
      <Header title={t('times')} parent="home" />
      <Segments label={t('times')} value={mode} options={[['day', t('day')], ['month', t('month')]]} onChange={(m) => { setMode(m); setShift(0) }} />
      <div className="date-nav">
        <IconButton icon="left" label={t(mode === 'day' ? 'prevDay' : 'prevMonth')} onClick={() => change(-1)} />
        <button onClick={() => setShift(0)} aria-label={t('today')}>
          <b>{formatDate(date, s.lang, mode === 'day' ? { weekday: 'long', day: 'numeric', month: 'long' } : { month: 'long', year: 'numeric' })}</b>
          <small>{mode === 'day' ? hijri(date, s.lang).full : placeName(s.place, s.lang)}</small>
        </button>
        <IconButton icon="right" label={t(mode === 'day' ? 'nextDay' : 'nextMonth')} onClick={() => change(1)} />
      </div>
      {mode === 'day' ? (
        <motion.div key={shift} className="card list" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
          {PRAYERS.map((id) => {
            const isNext = +times[id] === +next.at
            const isNow = +times[id] === +prev.at
            return (
              <div key={id} className={`time ${isNext ? 'next' : ''} ${id === 'sunrise' ? 'minor' : ''}`}>
                <span>{t(id)}{isNext && <small>{t('in')} {[left.h, left.m, left.s].map((n) => String(n).padStart(2, '0')).join(':')}</small>}{isNow && <small>{t('now')}</small>}</span>
                <b>{clock(times[id], s.place.tz)}</b>
                {id === 'sunrise' ? <i /> : <IconButton icon={s.notify && s.notifyFor[id] ? 'bell' : 'belloff'} active={s.notify && s.notifyFor[id]} label={`${t('notifyOn')}: ${t(id)}`} onClick={() => bell(id)} />}
              </div>
            )
          })}
        </motion.div>
      ) : <Month key={shift} date={date} today={today} />}
      <div className="group">
        <Row icon="pin" label={placeName(s.place, s.lang)} value={s.place.cc} onClick={() => go('prefs')} />
        <Row icon="settings" label={t('method')} hint={method} onClick={() => go('prefs')} />
        {!NATIVE && <Row icon="calendar" label={t('toCalendar')} onClick={() => void exportCalendar(t)} />}
      </div>
      <p className="note">{t('timesNote')}</p>
    </div>
  )
}

function Month({ date, today }: { date: Date; today: { y: number; m: number; d: number } }) {
  const t = useT()
  const s = useStore()
  const [y, m] = [date.getFullYear(), date.getMonth() + 1]
  const current = useRef<HTMLTableRowElement>(null)
  useEffect(() => { current.current?.scrollIntoView({ block: 'center' }) }, [])
  return (
    <motion.div className="card month" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
      <table>
        <thead><tr><th>{t('date')}</th>{PRAYERS.map((p) => <th key={p}>{t(p)}</th>)}</tr></thead>
        <tbody>
          {Array.from({ length: new Date(y, m, 0).getDate() }, (_, i) => i + 1).map((d) => {
            const x = timesFor({ y, m, d }, s)
            const isToday = today.y === y && today.m === m && today.d === d
            return (
              <tr key={d} ref={isToday ? current : undefined} aria-current={isToday ? 'date' : undefined} className={new Date(y, m - 1, d).getDay() === 5 ? 'friday' : ''}>
                <th scope="row">{d}<small>{hijri(new Date(y, m - 1, d, 12), s.lang).day}</small></th>
                {PRAYERS.map((p) => <td key={p}>{clock(x[p], s.place.tz)}</td>)}
              </tr>
            )
          })}
        </tbody>
      </table>
    </motion.div>
  )
}
