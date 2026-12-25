import { SystemBars, SystemBarsStyle } from '@capacitor/core'
import { AnimatePresence, motion, MotionConfig } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { usePlayer } from './lib/audio'
import { locate } from './lib/cities'
import { startNative } from './lib/native'
import { startReminders } from './lib/notify'
import { NATIVE } from './lib/platform'
import { SURAHS } from './lib/quran'
import { useRoute } from './lib/router'
import { get, set, useStore } from './lib/store'
import { Favorites } from './screens/Favorites'
import { Home } from './screens/Home'
import { Qibla } from './screens/Qibla'
import { Quran } from './screens/Quran'
import { Settings } from './screens/Settings'
import { Surah } from './screens/Surah'
import { Times } from './screens/Times'
import { Welcome } from './screens/Welcome'
import { Zikr } from './screens/Zikr'
import { Nav } from './ui/Nav'
import { Player } from './ui/Player'
import { Toast } from './ui/Toast'

const scrolls = new Map<string, number>()

/** Экран со своей прокруткой, место в которой запоминается */
function Screen({ id, children }: { id: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null)
  useLayoutEffect(() => { ref.current!.scrollTop = scrolls.get(id) ?? 0 }, [id])
  return (
    <motion.main ref={ref} className="screen" onScroll={(e) => { if (e.target === e.currentTarget) scrolls.set(id, e.currentTarget.scrollTop) }}
      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.14 } }} transition={{ duration: 0.34, ease: [0.2, 0.8, 0.2, 1] }}>
      {children}
    </motion.main>
  )
}

export function App() {
  const [route, a, b] = useRoute()
  const { lang, theme, palette, onboarded } = useStore()
  const playing = usePlayer((p) => p.open)
  const n = Number(a)
  const surah = route === 'quran' && SURAHS[n - 1] ? n : 0

  useEffect(NATIVE ? startNative : startReminders, [])
  // Если доступ к геолокации уже дан, тихо обновляем место: человек мог переехать
  useEffect(() => {
    if (get().place.src !== 'gps') return
    // В приложении Android разрешение выдаёт система, а permissions.query о нём не знает
    const allowed = NATIVE ? Promise.resolve(true) : navigator.permissions?.query({ name: 'geolocation' }).then((p) => p.state === 'granted')
    allowed?.then((yes) => (yes ? locate() : null)).then((place) => { if (place) set({ place }) }, () => {})
  }, [])
  useLayoutEffect(() => {
    const root = document.documentElement
    const system = matchMedia('(prefers-color-scheme: light)')
    const apply = () => {
      root.dataset.mode = theme === 'auto' ? (system.matches ? 'light' : 'dark') : theme
      root.dataset.palette = palette
      root.lang = lang
      root.dir = lang === 'ar' ? 'rtl' : 'ltr'
      // До WebView 140 страница не заходит под системные полосы: под ними тёмный фон окна, и значки должны быть светлыми
      const under = +(navigator.userAgent.match(/Chrome\/(\d+)/)?.[1] ?? 0) >= 140
      if (NATIVE) void SystemBars.setStyle({ style: under && root.dataset.mode === 'light' ? SystemBarsStyle.Light : SystemBarsStyle.Dark })
      document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(root).getPropertyValue('--bg-a').trim())
    }
    apply()
    system.addEventListener('change', apply)
    return () => system.removeEventListener('change', apply)
  }, [theme, palette, lang])

  const id = surah ? `surah-${surah}` : ['times', 'quran', 'qibla', 'zikr', 'favorites', 'prefs'].includes(route) ? route : 'home'
  const screen = surah ? <Surah n={surah} at={Number(b) || undefined} /> : { times: <Times />, quran: <Quran />, qibla: <Qibla />, zikr: <Zikr />, favorites: <Favorites />, prefs: <Settings />, home: <Home /> }[id]

  return (
    <MotionConfig reducedMotion="user">
      <div className={`frame at-${surah ? 'surah' : id} ${playing ? 'with-player' : ''}`}>
        <AnimatePresence initial={false}><Screen key={id} id={id}>{screen}</Screen></AnimatePresence>
        <Player />
        <Nav route={surah ? 'quran' : id} />
        <AnimatePresence>{!onboarded && <Welcome />}</AnimatePresence>
        <Toast />
      </div>
    </MotionConfig>
  )
}
