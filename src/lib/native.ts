import { App } from '@capacitor/app'
import { LocalNotifications, type LocalNotificationSchema } from '@capacitor/local-notifications'
import { clock, placeName, translate } from './i18n'
import { nextPrayers } from './prayer'
import { dayKey, get, useStore, type State } from './store'

// Android ограничивает приложение 500 будильниками: 30 дней по 5 намазов с предупреждением — это 300
const DAYS = 30
const channelId = 'prayer'

export function reminders(now: Date, s: State): LocalNotificationSchema[] {
  return nextPrayers(now, DAYS, s).filter((x) => s.notifyFor[x.id]).flatMap(({ id, at }) => {
    const p = translate(s.lang, id)
    const make = (time: number, title: string, early: 0 | 1) => ({
      id: Math.floor(time / 60000) * 2 + early, // не повторяется, даже если предупреждение совпало с другим намазом
      title, body: `${clock(at, s.place.tz)}, ${placeName(s.place, s.lang)}`, channelId, schedule: { at: new Date(time), allowWhileIdle: true },
    })
    const early = +at - s.notifyBefore * 60000
    return [
      ...(s.notifyBefore && early > +now ? [make(early, translate(s.lang, 'soon', { p, n: s.notifyBefore }), 1)] : []),
      make(+at, translate(s.lang, 'begins', { p }), 0),
    ]
  })
}

let queue = Promise.resolve()
let synced = ''
/** Заново ставит напоминания в систему Android: они приходят и при закрытом приложении. Вызовы идут строго по очереди. */
function sync() {
  queue = queue.then(async () => {
    synced = dayKey()
    const { notifications } = await LocalNotifications.getPending()
    if (notifications.length) await LocalNotifications.cancel({ notifications: notifications.map(({ id }) => ({ id })) })
    const s = get()
    if (s.notify && (await LocalNotifications.checkPermissions()).display === 'granted') await LocalNotifications.schedule({ notifications: reminders(new Date(), s) })
  }).catch((e) => console.error('Напоминания не поставлены', e))
  return queue
}

export async function askNative(): Promise<'granted' | 'denied'> {
  const { display } = await LocalNotifications.requestPermissions()
  await sync()
  return display === 'granted' ? 'granted' : 'denied'
}
export const fireNative = async (title: string) => { await LocalNotifications.schedule({ notifications: [{ id: 1, title, body: '', channelId }] }) }

const KEYS = ['place', 'method', 'madhab', 'highLat', 'notify', 'notifyBefore', 'notifyFor', 'lang'] as const
export function startNative() {
  void LocalNotifications.createChannel({ id: channelId, name: translate(get().lang, 'times'), importance: 5, visibility: 1, vibration: true, sound: 'namaz.wav' }).then(sync)
  const off = useStore.subscribe((s, old) => { if (KEYS.some((k) => s[k] !== old[k])) void sync() })
  const handles = [
    // Каждый день, когда приложение открывают, запас напоминаний снова становится 30 дней
    App.addListener('appStateChange', ({ isActive }) => { if (isActive && synced !== dayKey()) void sync() }),
    App.addListener('backButton', ({ canGoBack }) => {
      if (document.querySelector('.sheet')) dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
      else if (canGoBack && location.hash.slice(1) && location.hash !== '#home') history.back()
      else void App.minimizeApp()
    }),
  ]
  return () => { off(); handles.forEach((h) => void h.then((x) => x.remove())) }
}
