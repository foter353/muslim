import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { ayahCount, useT } from '../lib/i18n'
import { parseRef, searchAyahs, searchSurahs, SURAHS, surahName, useText } from '../lib/quran'
import { go } from '../lib/router'
import { useStore } from '../lib/store'
import { refTitle } from '../ui/Ayah'
import { Icon } from '../ui/Icon'
import { Header } from '../ui/kit'

// Запрос остаётся, когда возвращаешься из найденной суры к списку
let lastQuery = ''

export function Quran() {
  const t = useT()
  const { lang, last, translation } = useStore()
  const [q, setQ] = useState(lastQuery)
  const [hits, setHits] = useState<string[] | null | 'error'>([])
  const [limit, setLimit] = useState(30)
  useEffect(() => {
    lastQuery = q
    setLimit(30)
    if (!q.trim()) return setHits([])
    let live = true
    setHits(null)
    const id = setTimeout(() => searchAyahs(q, translation).then((r) => live && setHits(r), () => live && setHits('error')), 250)
    return () => { live = false; clearTimeout(id) }
  }, [q, translation])
  const list = q.trim() ? searchSurahs(q.trim()) : SURAHS

  return (
    <div className="page">
      <Header title={t('quran')} />
      <label className="field"><Icon name="search" size={20} /><input id="quran-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('searchQuran')} aria-label={t('searchQuran')} autoComplete="off" enterKeyHint="search" /></label>
      {last && !q && (
        <motion.button className="card resume" onClick={() => go(`quran-${last.replace(':', '-')}`)} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
          <span><small>{t('continue')}</small><b>{surahName(SURAHS[parseRef(last)[0] - 1], lang)}</b>{t('ayahNo', { n: parseRef(last)[1] })}</span>
          <span className="ar-name" lang="ar">{SURAHS[parseRef(last)[0] - 1].ar}</span>
        </motion.button>
      )}
      {list.length > 0 && (
        <div className="group surahs">
          {list.map((s) => (
            <button key={s.n} className="row" onClick={() => go(`quran-${s.n}`)}>
              <span className="star"><i /><b>{s.n}</b></span>
              <span className="row-main">{lang === 'ar' ? s.ar : s.name}<small>{lang === 'ru' && s.meaning !== s.name && `${s.meaning} · `}{ayahCount(s.count, lang)}{lang === 'ar' && ` · ${t(s.makkan ? 'makkan' : 'madinan')}`}</small></span>
              {lang === 'ru' && <span className="ar-name" lang="ar">{s.ar}</span>}
            </button>
          ))}
        </div>
      )}
      {q.trim() && (
        <>
          {hits === null && <p className="note">{t('loading')}</p>}
          {hits === 'error' && <p className="note">{t('loadFail')}</p>}
          {Array.isArray(hits) && hits.length > 0 && (
            <>
              <h2 className="section">{t('found')}: {hits.length}</h2>
              <Hits refs={hits.slice(0, limit)} q={q} />
              {hits.length > limit && <button className="btn" onClick={() => setLimit(limit + 50)}>{t('showAll')}</button>}
            </>
          )}
          {Array.isArray(hits) && !hits.length && !list.length && <p className="note">{t('nothing')}</p>}
        </>
      )}
    </div>
  )
}

function Hits({ refs, q }: { refs: string[]; q: string }) {
  const { lang, translation } = useStore()
  const ar = useText('ar')
  const tr = useText(translation)
  // В переводе показываем место вокруг найденного слова
  const cut = (text: string) => {
    const at = text.toLowerCase().indexOf(q.trim().toLowerCase())
    if (at < 0) return text.length > 160 ? `${text.slice(0, 160)}…` : text
    const from = Math.max(0, at - 60)
    return <>{from > 0 && '…'}{text.slice(from, at)}<mark>{text.slice(at, at + q.trim().length)}</mark>{text.slice(at + q.trim().length, at + 110)}{text.length > at + 110 && '…'}</>
  }
  return (
    <div className="group">
      {refs.map((ref) => {
        const [s, a] = parseRef(ref)
        return (
          <button key={ref} className="row hit" onClick={() => go(`quran-${s}-${a}`)}>
            <span className="row-main"><small>{refTitle(ref, lang)}</small>{ar && <span className="ar" lang="ar" dir="rtl">{ar[s - 1][a - 1]}</span>}{tr && <span>{cut(tr[s - 1][a - 1])}</span>}</span>
          </button>
        )
      })}
    </div>
  )
}
