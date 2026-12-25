import { useSyncExternalStore } from 'react'

// Маршруты в хеше (#quran-2-255): работают на любом статическом хостинге
const read = () => location.hash.slice(1) || 'home'

export const useRoute = () =>
  useSyncExternalStore((cb) => (addEventListener('hashchange', cb), () => removeEventListener('hashchange', cb)), read).split('-')

// Глубина хранится в самой записи истории, поэтому верна и после кнопки «Назад» браузера
const depth = (): number => history.state?.depth ?? 0

export function go(to: string, replace = false) {
  if (to === read()) return
  const next = depth() + (replace ? 0 : 1)
  if (replace) location.replace(`#${to}`)
  else location.hash = to
  history.replaceState({ depth: next }, '')
}
/** Назад по истории, а если страницу открыли по ссылке, то на родительский раздел */
export function back(parent: string) {
  if (depth()) history.back()
  else go(parent, true)
}
