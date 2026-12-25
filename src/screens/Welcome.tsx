import { motion } from 'motion/react'
import { useState } from 'react'
import { useT } from '../lib/i18n'
import { set, useStore } from '../lib/store'
import { Icon } from '../ui/Icon'
import { Segments } from '../ui/kit'
import { PlacePicker, useLocate } from '../ui/PlacePicker'
import { Sky } from '../ui/Sky'

export function Welcome() {
  const t = useT()
  const lang = useStore((s) => s.lang)
  const [picking, setPicking] = useState(false)
  const finish = () => set({ onboarded: true })
  const gps = useLocate(finish)
  return (
    <motion.section className="welcome" exit={{ opacity: 0, scale: 1.04 }} transition={{ duration: 0.45 }}>
      <Segments label={t('language')} value={lang} options={[['ru', 'Русский'], ['ar', 'العربية']]} onChange={(l) => set({ lang: l })} />
      <Sky><p className="logo">{t('app')}</p></Sky>
      <h1>{t('welcome')}</h1>
      <p>{t('welcomeText')}</p>
      <button className="btn gold wide" disabled={gps.busy} onClick={() => void gps.run()}><Icon name="locate" size={20} />{t(gps.busy ? 'detecting' : 'detect')}</button>
      <button className="btn wide" onClick={() => setPicking(true)}>{t('chooseCity')}</button>
      <button className="link" onClick={finish}>{t('keepIstanbul')}</button>
      <PlacePicker open={picking} onClose={() => { setPicking(false); if (useStore.getState().place.src !== 'default') finish() }} />
    </motion.section>
  )
}
