import { AnimatePresence, motion } from 'motion/react'
import { reciterName, step, stop, toggle, usePlayer } from '../lib/audio'
import { useT } from '../lib/i18n'
import { SURAHS, surahName } from '../lib/quran'
import { go } from '../lib/router'
import { useStore } from '../lib/store'
import { IconButton } from './kit'

export function Player() {
  const t = useT()
  const lang = useStore((s) => s.lang)
  const { s, a, open, playing } = usePlayer()
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="player" initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 36 }}>
          <button className="player-title" onClick={() => go(`quran-${s}-${a || 1}`)}>
            <b>{surahName(SURAHS[s - 1], lang)}, {s}:{a || 1}</b><small>{reciterName()}</small>
          </button>
          <IconButton icon="prev" label={t('prevAyah')} onClick={() => step(-1)} />
          <IconButton icon={playing ? 'pause' : 'play'} label={t(playing ? 'pause' : 'play')} onClick={toggle} className="main" />
          <IconButton icon="next" label={t('nextAyah')} onClick={() => step(1)} />
          <IconButton icon="close" label={t('stop')} onClick={stop} />
        </motion.div>
      )}
    </AnimatePresence>
  )
}
