import {
  CalculationMethod, CalculationParameters, Coordinates, HighLatitudeRule, Madhab, PolarCircleResolution, PrayerTimes, Qibla,
} from 'adhan'
import type { Place } from './store'

export const PRAYERS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const
export type PrayerId = (typeof PRAYERS)[number]
/** Пять обязательных намазов (восход — не намаз) */
export const FIVE = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const
export type Obligatory = (typeof FIVE)[number]

// Углы Фаджра/Иши и поправки задаёт библиотека adhan; для ДУМ РФ — 16°/15°
export const METHODS = {
  turkey: CalculationMethod.Turkey,
  russia: () => new CalculationParameters('Other', 16, 15),
  mwl: CalculationMethod.MuslimWorldLeague,
  makkah: CalculationMethod.UmmAlQura,
  egypt: CalculationMethod.Egyptian,
  karachi: CalculationMethod.Karachi,
  dubai: CalculationMethod.Dubai,
  kuwait: CalculationMethod.Kuwait,
  qatar: CalculationMethod.Qatar,
  singapore: CalculationMethod.Singapore,
  tehran: CalculationMethod.Tehran,
  isna: CalculationMethod.NorthAmerica,
  moonsighting: CalculationMethod.MoonsightingCommittee,
} as const
export type MethodId = keyof typeof METHODS

const BY_COUNTRY: Record<string, MethodId> = {
  TR: 'turkey', RU: 'russia', SA: 'makkah', EG: 'egypt', PK: 'karachi', IN: 'karachi', BD: 'karachi', AF: 'karachi',
  AE: 'dubai', KW: 'kuwait', QA: 'qatar', SG: 'singapore', MY: 'singapore', ID: 'singapore', BN: 'singapore',
  IR: 'tehran', US: 'isna', CA: 'isna', GB: 'moonsighting',
}
export const autoMethod = (cc: string): MethodId => BY_COUNTRY[cc] ?? 'mwl'

// Летом на высоких широтах сумерки не кончаются, и Фаджр с Ишей зависят от принятого правила
const HIGH_LAT = {
  middle: HighLatitudeRule.MiddleOfTheNight, seventh: HighLatitudeRule.SeventhOfTheNight, angle: HighLatitudeRule.TwilightAngle,
}
export type HighLat = keyof typeof HIGH_LAT | 'auto'

export type Config = { place: Place; method: MethodId | 'auto'; madhab: 'shafi' | 'hanafi'; highLat: HighLat }
export type Day = { y: number; m: number; d: number }

/** Календарный день в часовом поясе города, а не телефона */
export function dayIn(date: Date, tz: string): Day {
  const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' })
    .format(date).split('-').map(Number)
  return { y, m, d }
}

export function timesFor(day: Day, { place, method, madhab, highLat }: Config): Record<PrayerId, Date> {
  const at = new Coordinates(place.lat, place.lng)
  const p = METHODS[method === 'auto' ? autoMethod(place.cc) : method]()
  p.madhab = madhab === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi
  p.highLatitudeRule = highLat === 'auto' ? HighLatitudeRule.recommended(at) : HIGH_LAT[highLat]
  // За полярным кругом берём ближайшую широту, где солнце восходит и заходит
  p.polarCircleResolution = PolarCircleResolution.AqrabBalad
  const t = new PrayerTimes(at, new Date(day.y, day.m - 1, day.d), p)
  // У края полярной ночи солнце едва выше горизонта: Аср наступает сразу после Зухра, и погрешность расчёта может поставить его раньше
  const asr = new Date(Math.max(+t.asr, +t.dhuhr))
  return { fajr: t.fajr, sunrise: t.sunrise, dhuhr: t.dhuhr, asr, maghrib: t.maghrib, isha: t.isha }
}

export type Moment = { id: Obligatory; at: Date }

export function upcoming(now: Date, cfg: Config): { prev: Moment; next: Moment; list: Moment[] } {
  const all = [-1, 0, 1].flatMap((shift) => {
    const { y, m, d } = dayIn(now, cfg.place.tz)
    const n = new Date(y, m - 1, d + shift)
    const t = timesFor({ y: n.getFullYear(), m: n.getMonth() + 1, d: n.getDate() }, cfg)
    return FIVE.map((id) => ({ id, at: t[id] }))
  })
  const i = all.findIndex((x) => x.at > now)
  return { prev: all[i - 1], next: all[i], list: all.slice(i, i + 5) }
}

/** Все обязательные намазы на ближайшие дни, начиная с now */
export function nextPrayers(now: Date, days: number, cfg: Config): (Moment & { day: Day })[] {
  const { y, m, d } = dayIn(now, cfg.place.tz)
  return Array.from({ length: days }, (_, i) => new Date(y, m - 1, d + i)).flatMap((n) => {
    const day = { y: n.getFullYear(), m: n.getMonth() + 1, d: n.getDate() }
    const t = timesFor(day, cfg)
    return FIVE.map((id) => ({ id, at: t[id], day }))
  }).filter((x) => x.at > now)
}

/** Оставшееся время: часы и минуты, а в последний час — минуты и секунды */
export function split(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000))
  const [h, m, sec] = [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60]
  return { h, m, s: sec, short: h === 0, big: h ? [h, m] : [m, sec] }
}

const KAABA = { lat: 21.4225241, lng: 39.8261818 }
export const qiblaBearing = (p: { lat: number; lng: number }) => Qibla(new Coordinates(p.lat, p.lng))
export function distanceKm(a: { lat: number; lng: number }, b = KAABA) {
  const r = Math.PI / 180
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 +
    Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}
