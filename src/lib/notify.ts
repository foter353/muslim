import { FIVE, timesFor, upcoming, dayIn, type Config } from './prayer'
import { clock, placeName, translate } from './i18n'
import { chime, haptic } from './feedback'
import { PREVIEW } from './audio'
import { get } from './store'
import { toast } from './toast'

export async function askNotifications(): Promise<'granted' | 'denied' | 'none'> {
  if (PREVIEW || !('Notification' in window)) return 'none'
  const p = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission
  return p === 'granted' ? 'granted' : 'denied'
}

export async function fire(text: string, tag: string) {
  toast(text, undefined, 12000)
  chime()
  haptic('done')
  if (PREVIEW || !('Notification' in window) || Notification.permission !== 'granted') return
  const options = { tag, icon: 'icon-192.png', badge: 'icon-192.png', lang: get().lang }
  const reg = await navigator.serviceWorker?.getRegistration()
  // На iPhone и Android показать уведомление можно только через service worker
  if (reg) await reg.showNotification(text, options)
  else new Notification(text, options)
}

/** Раз в несколько секунд проверяет, не наступил ли момент напоминания */
export function startReminders() {
  let last = Date.now()
  const id = setInterval(() => {
    const now = Date.now()
    const s = get()
    // После сна телефона не сообщаем о том, что прошло больше двух минут назад
    const from = Math.max(last, now - 120000)
    last = now
    if (!s.notify) return
    const { list } = upcoming(new Date(from), s)
    for (const { id: p, at } of list.slice(0, 2)) {
      if (!s.notifyFor[p]) continue
      const name = translate(s.lang, p)
      const early = +at - s.notifyBefore * 60000
      if (s.notifyBefore && early > from && early <= now) void fire(translate(s.lang, 'soon', { p: name, n: s.notifyBefore }), 'prayer')
      if (+at > from && +at <= now) void fire(translate(s.lang, 'begins', { p: name }), 'prayer')
    }
  }, 5000)
  return () => clearInterval(id)
}

/** Календарь с напоминаниями: работает, даже когда приложение закрыто */
export function calendarFile(now: Date, days: number, cfg: Config & ReturnType<typeof get>) {
  const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d+/g, '')
  const esc = (t: string) => t.replace(/[\\,;]/g, '\\$&')
  const { y, m, d } = dayIn(now, cfg.place.tz)
  const city = placeName(cfg.place, cfg.lang)
  const events = Array.from({ length: days }, (_, i) => new Date(y, m - 1, d + i)).flatMap((date) => {
    const t = timesFor({ y: date.getFullYear(), m: date.getMonth() + 1, d: date.getDate() }, cfg)
    return FIVE.filter((p) => cfg.notifyFor[p] && t[p] > now).flatMap((p) => {
      const name = translate(cfg.lang, p)
      const alarm = (min: number) => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(name)}`, `TRIGGER:-PT${min}M`, 'END:VALARM']
      return ['BEGIN:VEVENT', `UID:${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}-${p}@nur`, `DTSTAMP:${stamp(now)}`, `DTSTART:${stamp(t[p])}`, 'DURATION:PT15M',
        `SUMMARY:${esc(`${name} ${clock(t[p], cfg.place.tz)}`)}`, `LOCATION:${esc(city)}`, 'TRANSP:TRANSPARENT', ...alarm(0), ...(cfg.notifyBefore ? alarm(cfg.notifyBefore) : []), 'END:VEVENT']
    })
  })
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Nur//Prayer times//RU', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${esc(translate(cfg.lang, 'times'))}`, ...events, 'END:VCALENDAR']
    .map((l) => l.replace(/(.{35})(?=.)/gu, '$1\r\n ')).join('\r\n') + '\r\n'
}

/** true — файл отдан пользователю, false — он передумал */
export async function saveCalendar(): Promise<boolean> {
  const text = calendarFile(new Date(), 30, get())
  const name = 'namaz.ics'
  if (PREVIEW) {
    const downloads = await (window as any).claude?.use('downloads')
    if (!downloads) throw new Error('unavailable')
    await downloads.save({ filename: name, data: text })
    return true
  }
  const file = new File([text], name, { type: 'text/calendar' })
  // Установленное на iPhone приложение не умеет скачивать файлы, там открываем системное меню «Поделиться»
  if (matchMedia('(display-mode: standalone)').matches && navigator.canShare?.({ files: [file] }))
    return navigator.share({ files: [file] }).then(() => true, (e) => { if (e.name === 'AbortError') return false; throw e })
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: name })
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 60000)
  return true
}
