import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { useT } from '../lib/i18n'
import { parseRef, useText } from '../lib/quran'
import { go } from '../lib/router'
import { useStore } from '../lib/store'
import { AyahActions, AyahText, refTitle } from '../ui/Ayah'
import { Icon } from '../ui/Icon'
import { Header, Segments } from '../ui/kit'

let lastTab: 'favs' | 'marks' = 'favs'

export function Favorites() {
  const t = useT()
  const s = useStore()
  const [tab, setTab] = useState(lastTab)
  const ar = useText('ar')
  const tr = useText(s.translation)
  const refs = s[tab]
  return (
    <div className="page" style={{ '--ar': `${Math.min(s.arSize, 32)}px`, '--tr': `${s.trSize}px` } as React.CSSProperties}>
      <Header title={t('favorites')} />
      <Segments label={t('favorites')} value={tab} options={[['favs', t('ayahs')], ['marks', t('marks')]]} onChange={(v) => { lastTab = v; setTab(v) }} />
      {!refs.length && (
        <div className="empty"><Icon name={tab === 'favs' ? 'heart' : 'mark'} size={44} /><p>{t(tab === 'favs' ? 'noFavs' : 'noMarks')}</p><button className="btn gold" onClick={() => go('quran')}>{t('toQuran')}</button></div>
      )}
      {ar === undefined && <p className="note">{t('loadFail')}</p>}
      <AnimatePresence key={tab} initial={false}>
        {ar && refs.map((ref) => {
          const [n, a] = parseRef(ref)
          return (
            <motion.article key={ref} layout className="glass fav" exit={{ opacity: 0, scale: 0.94 }}>
              <button className="daily-ref" onClick={() => go(`quran-${n}-${a}`)}>{refTitle(ref, s.lang)}<Icon name="right" size={16} /></button>
              <AyahText refId={ref} ar={ar[n - 1][a - 1]} tr={tr?.[n - 1][a - 1]} />
              <AyahActions refId={ref} ar={ar[n - 1][a - 1]} tr={tr?.[n - 1][a - 1]} />
            </motion.article>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
