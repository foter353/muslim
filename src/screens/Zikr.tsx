import { AnimatePresence, motion, useAnimationControls } from 'motion/react'
import { useState } from 'react'
import { chime, haptic, tick } from '../lib/feedback'
import { formatDate, useT } from '../lib/i18n'
import { dayKey, get, resetZikr, set, tapZikr, useStore, type Zikr as Z } from '../lib/store'
import { toast } from '../lib/toast'
import { DEFAULT_GOAL, ZIKRS, zikrName, zikrStats } from '../lib/zikr'
import { Icon } from '../ui/Icon'
import { Header, IconButton, Segments, Sheet } from '../ui/kit'

const BEADS = 33

export function Zikr() {
  const t = useT()
  const [tab, setTab] = useState<'counter' | 'stats'>('counter')
  return (
    <div className="page zikr">
      <Header title={t('zikr')} />
      <Segments label={t('zikr')} value={tab} options={[['counter', t('counter')], ['stats', t('stats')]]} onChange={setTab} />
      {tab === 'counter' ? <Counter /> : <Stats />}
    </div>
  )
}

function Counter() {
  const t = useT()
  const s = useStore()
  const all = [...ZIKRS, ...s.myZikr]
  const z = all.find((x) => x.id === s.zikr) ?? ZIKRS[0]
  const name = zikrName(z, s.lang)
  const goal = s.goals[z.id] ?? DEFAULT_GOAL
  const count = s.counts[z.id] ?? 0
  const [sheet, setSheet] = useState<'goal' | 'new' | null>(null)
  const press = useAnimationControls()
  const filled = Math.floor((Math.min(count, goal) / goal) * BEADS)

  function tap() {
    void press.start({ scale: [1, 0.95, 1], transition: { duration: 0.22 } })
    if (tapZikr(z.id, name, goal)) { haptic('done'); chime(); toast(t('goalDone', { n: goal })) }
    else { haptic(); tick() }
  }
  function undoTap() {
    const x = get()
    const day = dayKey()
    const today = x.daily[day]?.[z.id] ?? 0
    // Завершённый круг уже записан в историю, вместе с нажатием убираем и запись
    set({
      counts: { ...x.counts, [z.id]: count - 1 },
      daily: { ...x.daily, [day]: { ...x.daily[day], [z.id]: Math.max(0, today - 1) } },
      ...(count === goal && x.sessions[0]?.id === z.id ? { sessions: x.sessions.slice(1) } : null),
    })
  }
  function reset() {
    const { counts, sessions } = get()
    resetZikr(z.id, name, goal)
    toast(t('wasReset'), { label: t('undo'), run: () => set({ counts, sessions }) })
  }

  return (
    <>
      <div className="chips" role="radiogroup" aria-label={t('zikr')}>
        {all.map((x) => <button key={x.id} role="radio" aria-checked={x.id === z.id} onClick={(e) => { haptic(); set({ zikr: x.id }); e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }) }}>{zikrName(x, s.lang)}</button>)}
        <button className="add" aria-label={t('newZikr')} onClick={() => setSheet('new')}><Icon name="plus" size={18} />{t('newZikr')}</button>
      </div>
      <div className="phrase">
        {z.ar && <p className="ar" lang="ar" dir="rtl">{z.ar}</p>}
        {s.lang === 'ru' && <p>{z.tr && <b>{z.tr}</b>}{z.meaning && <span>{z.meaning}</span>}</p>}
      </div>
      <motion.button className="tasbih" animate={press} onClick={tap} aria-label={`${t('tap')}. ${name}: ${count} ${t('of', { n: goal })}`}>
        <i className="ring r1" />
        <motion.svg viewBox="0 0 320 320" aria-hidden="true" animate={{ rotate: (filled * 360) / BEADS }} transition={{ type: 'spring', stiffness: 260, damping: 26 }}>
          {Array.from({ length: BEADS }, (_, i) => {
            // Бусины идут навстречу повороту, поэтому заполненные всегда собираются сверху
            const a = ((-i * 360) / BEADS - 90) * (Math.PI / 180)
            return <circle key={i} cx={160 + 146 * Math.cos(a)} cy={160 + 146 * Math.sin(a)} r="9.5" className={i < filled ? 'full' : ''} />
          })}
        </motion.svg>
        <span className="sun" />
        <AnimatePresence initial={false}>{count > 0 && <motion.i key={count} className="wave" initial={{ scale: 0.75, opacity: 0.55 }} animate={{ scale: 1.25, opacity: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }} />}</AnimatePresence>
        <span className="number"><b>{count}</b><small>{t('of', { n: goal })}</small></span>
      </motion.button>
      <div className="tools">
        <IconButton icon="reset" label={t('reset')} onClick={reset} className="round" />
        <IconButton icon="undo" label={t('undoTap')} onClick={() => { if (count) undoTap() }} className="round" />
        <IconButton icon={s.sound ? 'sound' : 'mute'} active={s.sound} label={t('soundToggle')} onClick={() => set({ sound: !s.sound })} className="round" />
        <IconButton icon="vibrate" active={s.haptics} label={t('hapticToggle')} onClick={() => { set({ haptics: !s.haptics }); haptic() }} className="round" />
        {s.myZikr.some((x) => x.id === z.id) && <IconButton icon="trash" label={t('delete')} onClick={() => {
          const { myZikr } = get()
          set({ myZikr: myZikr.filter((x) => x.id !== z.id), zikr: ZIKRS[0].id })
          toast(t('deleted'), { label: t('undo'), run: () => set({ myZikr, zikr: z.id }) })
        }} className="round" />}
      </div>
      <Segments label={t('goal')} value={[33, 100, 500].includes(goal) ? String(goal) : 'own'}
        options={[['33', '33'], ['100', '100'], ['500', '500'], ['own', [33, 100, 500].includes(goal) ? t('ownGoal') : String(goal)]]}
        onChange={(v) => (v === 'own' ? setSheet('goal') : setGoal(z.id, +v))} />
      <GoalSheet open={sheet === 'goal'} goal={goal} onClose={() => setSheet(null)} onSave={(n) => setGoal(z.id, n)} />
      <NewZikr open={sheet === 'new'} onClose={() => setSheet(null)} />
    </>
  )
}

// Если счёт уже больше новой цели, круг начинается заново
const setGoal = (id: string, n: number) => set((s) => ({ goals: { ...s.goals, [id]: n }, counts: { ...s.counts, [id]: (s.counts[id] ?? 0) >= n ? 0 : (s.counts[id] ?? 0) } }))

function GoalSheet({ open, goal, onClose, onSave }: { open: boolean; goal: number; onClose: () => void; onSave: (n: number) => void }) {
  const t = useT()
  return (
    <Sheet title={t('goal')} open={open} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); onSave(+new FormData(e.currentTarget).get('n')!); onClose() }}>
        <label className="field labeled"><span>{t('goalInput')}</span><input id="goal" name="n" type="number" inputMode="numeric" min={1} max={100000} step={1} required defaultValue={goal} /></label>
        <button className="btn gold wide">{t('save')}</button>
      </form>
    </Sheet>
  )
}

function NewZikr({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT()
  function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const text = (k: string) => String(f.get(k)).trim()
    if (!text('name')) return toast(t('nameNeeded'))
    const z: Z = { id: `my-${Date.now()}`, name: text('name'), ar: text('ar'), tr: text('tr'), meaning: text('meaning') }
    set((s) => ({ myZikr: [...s.myZikr, z], zikr: z.id }))
    onClose()
  }
  return (
    <Sheet title={t('newZikr')} open={open} onClose={onClose}>
      <form onSubmit={save}>
        {([['name', 'zName', 60], ['ar', 'zAr', 300], ['tr', 'zTr', 300], ['meaning', 'zMeaning', 300]] as const).map(([k, label, max]) => (
          <label key={k} className="field labeled"><span>{t(label)}</span><input id={`zikr-${k}`} name={k} maxLength={max} required={k === 'name'} dir={k === 'ar' ? 'rtl' : 'auto'} lang={k === 'ar' ? 'ar' : undefined} autoComplete="off" /></label>
        ))}
        <button className="btn gold wide">{t('add')}</button>
      </form>
    </Sheet>
  )
}

function Stats() {
  const t = useT()
  const s = useStore()
  const x = zikrStats(s.daily)
  const max = Math.max(1, ...x.week.map((d) => d.n))
  const num = (n: number) => n.toLocaleString('ru')
  const all = [...ZIKRS, ...s.myZikr]
  const nameOf = (id: string) => { const z = all.find((y) => y.id === id); return z ? zikrName(z, s.lang) : t('deleted') }
  return (
    <>
      <div className="card totals">
        {([['today', x.today], ['week', x.weekTotal], ['total', x.total]] as const).map(([k, n]) => <p key={k}><b>{num(n)}</b><span>{t(k)}</span></p>)}
      </div>
      <div className="glass week" role="list" aria-label={t('week')}>
        {x.week.map(({ d, n }, i) => (
          <div key={+d} role="listitem" aria-label={`${formatDate(d, s.lang, { weekday: 'long' })}: ${n}`} className={i === 6 ? 'now' : ''}>
            <b>{n > 0 && num(n)}</b>
            <span><motion.i initial={{ height: 0 }} animate={{ height: `${(n / max) * 100}%` }} transition={{ delay: i * 0.04, type: 'spring', stiffness: 200, damping: 26 }} /></span>
            <small>{formatDate(d, s.lang, { weekday: 'short' })}</small>
          </div>
        ))}
      </div>
      {x.by.length > 0 && <><h2 className="section">{t('byZikr')}</h2><div className="group">{x.by.filter(([, n]) => n > 0).map(([id, n]) => <div className="row" key={id}><span className="row-main">{nameOf(id)}</span><span className="row-value">{num(n)}</span></div>)}</div></>}
      <h2 className="section">{t('history')}</h2>
      {!s.sessions.length && <p className="note">{t('noHistory')}</p>}
      {s.sessions.length > 0 && <div className="group">{s.sessions.slice(0, 100).map((y) => (
        <div className="row" key={y.at}>
          <span className="row-main">{y.name}<small>{formatDate(new Date(y.at), s.lang, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</small></span>
          <span className="row-value">{num(y.count)} {t('of', { n: num(y.goal) })}</span>
        </div>
      ))}</div>}
    </>
  )
}
