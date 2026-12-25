import { motion } from 'motion/react'
import { create } from 'zustand'
import { haptic } from '../lib/feedback'
import { useT } from '../lib/i18n'
import { go } from '../lib/router'
import { Icon, type IconName } from './Icon'

/** Главный экран сообщает, что солнце ушло вверх: тогда боковое меню становится нижней панелью */
export const useHero = create<{ away: boolean }>()(() => ({ away: false }))

// «settings» как имя хеша занято внутри claude.ai, поэтому маршрут называется prefs
const TABS = [['home', 'home', 'home'], ['quran', 'quran', 'quran'], ['qibla', 'qibla', 'qibla'], ['zikr', 'zikr', 'zikr'], ['favorites', 'favorites', 'heart'], ['prefs', 'settings', 'settings']] as const
const spring = { type: 'spring', stiffness: 330, damping: 34 } as const

export function Nav({ route }: { route: string }) {
  const t = useT()
  const away = useHero((s) => s.away)
  const side = route === 'home' && !away
  const active = route === 'times' ? 'home' : route
  return (
    <motion.nav layout transition={spring} className={side ? 'nav side' : 'nav bottom'} aria-label="Меню" style={{ borderRadius: 30 }}>
      {TABS.filter(([to]) => !(side && to === 'prefs')).map(([to, key, icon]) => (
        <motion.button layout="position" transition={spring} key={to} aria-label={t(key)} aria-current={active === to ? 'page' : undefined}
          onClick={() => { haptic(); if (to === route) document.querySelector('.screen')?.scrollTo({ top: 0, behavior: 'smooth' }); else go(to) }}>
          {active === to && <motion.i layoutId="nav-active" transition={spring} style={{ borderRadius: 22 }} />}
          <Icon name={icon as IconName} size={23} fill={active === to && icon === 'heart'} />
          {!side && <span>{t(key)}</span>}
        </motion.button>
      ))}
    </motion.nav>
  )
}
