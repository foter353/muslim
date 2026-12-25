import { useEffect, useRef, useState } from 'react'
import { downloadSurah, playSurah, RECITERS, stop, toggle, usePlayer } from '../lib/audio'
import { ayahCount, useT } from '../lib/i18n'
import { NATIVE, PREVIEW } from '../lib/platform'
import { SURAHS, surahName, TRANSLATIONS, useText } from '../lib/quran'
import { go } from '../lib/router'
import { get, set, useStore } from '../lib/store'
import { toast } from '../lib/toast'
import { AyahActions, AyahText } from '../ui/Ayah'
import { Icon } from '../ui/Icon'
import { Header, IconButton, Pick, Row, Sheet, Slider } from '../ui/kit'

export const translationOptions = (none: string) => [...TRANSLATIONS.map(([value, label]) => ({ value, label })), { value: '', label: none }]
export const reciterOptions = (lang: 'ru' | 'ar') => RECITERS.map(([value, ru, ar]) => ({ value, label: lang === 'ar' ? ar : ru }))

export function Surah({ n, at }: { n: number; at?: number }) {
  const t = useT()
  const s = useStore()
  const surah = SURAHS[n - 1]
  const [attempt, setAttempt] = useState(0)
  const ar = useText('ar', attempt)?.[n - 1]
  const failed = useText('ar', attempt) === undefined
  const tr = useText(s.translation, attempt)?.[n - 1]
  const trReady = !s.translation || !!tr
  const [view, setView] = useState(false)
  const player = usePlayer()
  const here = player.open && player.s === n
  const list = useRef<HTMLDivElement>(null)

  // content-visibility оценивает высоту ещё не показанных аятов, поэтому прокручиваем повторно, когда она станет точной
  function reveal(a: number, block: ScrollLogicalPosition, behavior: ScrollBehavior = 'instant') {
    const el = list.current?.querySelector(`[data-a="${a}"]`)
    el?.scrollIntoView({ block, behavior })
    if (behavior === 'instant') requestAnimationFrame(() => requestAnimationFrame(() => el?.scrollIntoView({ block })))
  }
  useEffect(() => { if (ar && trReady && at && at > 1) reveal(at, 'start') }, [!!ar, trReady, n, at])
  useEffect(() => { if (here && player.playing && player.a) reveal(player.a, 'center', 'smooth') }, [here, player.playing, player.a])

  // Последнее место чтения: верхний аят на экране
  useEffect(() => {
    if (!ar) return
    if (get().last?.split(':')[0] !== String(n)) set({ last: `${n}:${at ?? 1}` })
    const box = list.current!.closest('.screen')!
    let timer: ReturnType<typeof setTimeout>
    const onScroll = () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        const line = box.getBoundingClientRect().top + 130
        const el = [...list.current!.children].find((x) => x.getBoundingClientRect().bottom > line) as HTMLElement | undefined
        if (el) set({ last: `${n}:${el.dataset.a}` })
      }, 300)
    }
    box.addEventListener('scroll', onScroll, { passive: true })
    return () => { clearTimeout(timer); box.removeEventListener('scroll', onScroll) }
  }, [!!ar, n])

  return (
    <div className="page reader" style={{ '--ar': `${s.arSize}px`, '--tr': `${s.trSize}px` } as React.CSSProperties}>
      <Header title={surahName(surah, s.lang)} parent="quran"><IconButton icon="text" label={t('view')} onClick={() => setView(true)} /></Header>
      <div className="surah-head">
        <p className="ar-name" lang="ar">{surah.ar}</p>
        <p>{s.lang === 'ru' && surah.meaning !== surah.name && `${surah.meaning} · `}{ayahCount(surah.count, s.lang)} · {t(surah.makkan ? 'makkan' : 'madinan')}</p>
        <button className="btn gold" onClick={() => (here && player.whole ? toggle() : playSurah(n))}><Icon name={here && player.whole && player.playing ? 'pause' : 'play'} size={18} />{t(here && player.whole && player.playing ? 'pause' : 'playSurah')}</button>
      </div>
      {n !== 1 && n !== 9 && <Basmala />}
      {failed && <div className="empty"><p>{t('loadFail')}</p><button className="btn" onClick={() => setAttempt(attempt + 1)}>{t('retry')}</button></div>}
      {!ar && !failed && <p className="note">{t('loading')}</p>}
      <div ref={list}>
        {ar?.map((text, i) => {
          const ref = `${n}:${i + 1}`
          return (
            <article key={ref} data-a={i + 1} className={`ayah ${here && player.a === i + 1 ? 'playing' : ''}`}>
              <AyahText refId={ref} ar={text} tr={tr?.[i]} />
              <AyahActions refId={ref} ar={text} tr={tr?.[i]} />
            </article>
          )
        })}
      </div>
      {ar && (
        <div className="surah-nav">
          {n > 1 && <button className="btn" onClick={() => go(`quran-${n - 1}`, true)}><Icon name="left" size={18} />{surahName(SURAHS[n - 2], s.lang)}</button>}
          {n < 114 && <button className="btn" onClick={() => go(`quran-${n + 1}`, true)}>{surahName(SURAHS[n], s.lang)}<Icon name="right" size={18} /></button>}
        </div>
      )}
      {s.translation && <p className="note">{t('source', { x: TRANSLATIONS.find((x) => x[0] === s.translation)![1] })}</p>}
      <Sheet title={t('view')} open={view} onClose={() => setView(false)}>
        <div className="group">
          <Slider label={t('arSize')} value={s.arSize} min={22} max={52} onChange={(arSize) => set({ arSize })} />
          <Slider label={t('trSize')} value={s.trSize} min={13} max={28} onChange={(trSize) => set({ trSize })} />
        </div>
        <div className="group">
          <Pick label={t('translation')} value={s.translation} options={translationOptions(t('noTranslation'))} onChange={(translation) => set({ translation })} />
          <Pick label={t('reciter')} value={s.reciter} options={reciterOptions(s.lang)} onChange={(reciter) => { stop(); set({ reciter }) }} />
          {(NATIVE || (!PREVIEW && 'serviceWorker' in navigator)) && <SaveAudio n={n} />}
        </div>
      </Sheet>
    </div>
  )
}

function Basmala() {
  const ar = useText('ar')
  return ar ? <p className="ar basmala" lang="ar" dir="rtl">{ar[0][0]}</p> : null
}

function SaveAudio({ n }: { n: number }) {
  const t = useT()
  const saved = useStore((s) => s.audio.includes(`${s.reciter}/${n}`))
  const [percent, setPercent] = useState<number | null>(null)
  if (saved) return <Row icon="check" label={t('savedAudio')} />
  if (percent !== null) return <Row icon="download" label={t('savingAudio', { n: percent })} />
  return <Row icon="download" label={t('saveAudio')} onClick={() => { setPercent(0); downloadSurah(n, setPercent).catch(() => toast(t('audioFail'))).finally(() => setPercent(null)) }} />
}
