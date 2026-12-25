import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { HighLat, MethodId, PrayerId } from './prayer'

export type Lang = 'ru' | 'ar'
export type Place = {
  en: string
  ru: string
  ar: string
  cc: string
  lat: number
  lng: number
  tz: string
  src: 'default' | 'gps' | 'manual'
}
export type Zikr = { id: string; name: string; ar: string; tr: string; meaning: string }
export type Session = { id: string; name: string; count: number; goal: number; at: number }

export const ISTANBUL: Place = {
  en: 'Istanbul', ru: 'Стамбул', ar: 'إسطنبول', cc: 'TR', lat: 41.0138, lng: 28.9497, tz: 'Europe/Istanbul', src: 'default',
}

const initial = {
  onboarded: false,
  lang: 'ru' as Lang,
  theme: 'dark' as 'dark' | 'light' | 'auto',
  palette: 'gold' as 'gold' | 'night' | 'emerald' | 'sunset' | 'graphite',
  place: ISTANBUL,
  method: 'auto' as MethodId | 'auto',
  madhab: 'shafi' as 'shafi' | 'hanafi',
  highLat: 'auto' as HighLat,
  notify: false,
  notifyBefore: 10,
  notifyFor: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true } as Record<Exclude<PrayerId, 'sunrise'>, boolean>,
  translation: 'ru.kuliev',
  reciter: 'Alafasy_128kbps',
  arSize: 30,
  trSize: 17,
  sound: true,
  haptics: true,
  // Коран: ссылки на аяты вида «2:255»
  favs: [] as string[],
  marks: [] as string[],
  last: null as string | null,
  audio: [] as string[], // суры, скачанные для чтения без интернета: «чтец/номер»
  // Зикр
  zikr: 'subhanallah',
  myZikr: [] as Zikr[],
  counts: {} as Record<string, number>,
  goals: {} as Record<string, number>,
  daily: {} as Record<string, Record<string, number>>,
  sessions: [] as Session[],
}
export type State = typeof initial

// Хранилище может быть недоступно (приватный режим): приложение тогда работает без сохранения
const memory = new Map<string, string>()
const safeStorage = {
  getItem: (k: string) => { try { return localStorage.getItem(k) } catch { return memory.get(k) ?? null } },
  setItem: (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { memory.set(k, v) } },
  removeItem: (k: string) => { try { localStorage.removeItem(k) } catch { memory.delete(k) } },
}

export const useStore = create<State>()(persist(() => initial, { name: 'nur', version: 1, storage: createJSONStorage(() => safeStorage) }))
export const set = useStore.setState
export const get = useStore.getState

const toggleIn = (list: string[], ref: string) => (list.includes(ref) ? list.filter((r) => r !== ref) : [ref, ...list])
export const toggleFav = (ref: string) => set((s) => ({ favs: toggleIn(s.favs, ref) }))
export const toggleMark = (ref: string) => set((s) => ({ marks: toggleIn(s.marks, ref) }))

export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

const logSession = (s: State, id: string, name: string, count: number, goal: number) =>
  ({ sessions: [{ id, name, count, goal, at: Date.now() }, ...s.sessions].slice(0, 500) })

/** Одно нажатие тасбиха. Возвращает true, когда цель достигнута. */
export function tapZikr(id: string, name: string, goal: number) {
  const s = get()
  // После завершённого круга следующий тап начинает новый
  const before = s.counts[id] ?? 0
  const count = before >= goal ? 1 : before + 1
  const day = dayKey()
  const today = s.daily[day] ?? {}
  const done = count === goal
  set({
    counts: { ...s.counts, [id]: count },
    daily: { ...s.daily, [day]: { ...today, [id]: (today[id] ?? 0) + 1 } },
    ...(done ? logSession(s, id, name, count, goal) : null),
  })
  return done
}

/** Сброс круга. Незавершённый круг попадает в историю, завершённый там уже есть. */
export function resetZikr(id: string, name: string, goal: number) {
  const s = get()
  const count = s.counts[id] ?? 0
  if (!count) return
  set({ counts: { ...s.counts, [id]: 0 }, ...(count < goal ? logSession(s, id, name, count, goal) : null) })
}
