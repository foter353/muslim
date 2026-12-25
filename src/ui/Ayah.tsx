import { memo } from 'react'
import { playAyah, stop, usePlayer } from '../lib/audio'
import { useT } from '../lib/i18n'
import { ayahMark, parseRef, SURAHS, surahName } from '../lib/quran'
import { toggleFav, toggleMark, useStore } from '../lib/store'
import { toast } from '../lib/toast'
import { IconButton } from './kit'

export const refTitle = (ref: string, lang: 'ru' | 'ar') => { const [s, a] = parseRef(ref); return `${surahName(SURAHS[s - 1], lang)}, ${s}:${a}` }

export const AyahText = memo(function AyahText({ refId, ar, tr }: { refId: string; ar: string; tr?: string }) {
  const lang = useStore((s) => s.translation.slice(0, 2))
  return (
    <>
      <p className="ar" lang="ar" dir="rtl">{ar} <span className="mark">{ayahMark(parseRef(refId)[1])}</span></p>
      {tr && <p className="tr" lang={lang} dir="ltr">{tr}</p>}
    </>
  )
})

export const AyahActions = memo(function AyahActions({ refId, ar, tr }: { refId: string; ar: string; tr?: string }) {
  const t = useT()
  const [s, a] = parseRef(refId)
  const fav = useStore((x) => x.favs.includes(refId))
  const mark = useStore((x) => x.marks.includes(refId))
  const lang = useStore((x) => x.lang)
  const playing = usePlayer((p) => p.open && p.playing && p.s === s && p.a === a)
  const copy = () => navigator.clipboard.writeText([ar, tr, refTitle(refId, lang)].filter(Boolean).join('\n\n')).then(() => toast(t('copied')), () => {})
  return (
    <div className="actions">
      <IconButton icon={playing ? 'pause' : 'play'} active={playing} label={playing ? t('pause') : t('playAyah', { n: a })} onClick={() => (playing ? stop() : playAyah(s, a))} />
      <IconButton icon="heart" active={fav} fill={fav} label={t(fav ? 'delFav' : 'addFav')} onClick={() => toggleFav(refId)} />
      <IconButton icon="mark" active={mark} fill={mark} label={t(mark ? 'delMark' : 'addMark')} onClick={() => toggleMark(refId)} />
      <IconButton icon="copy" label={t('copy')} onClick={copy} />
    </div>
  )
})
