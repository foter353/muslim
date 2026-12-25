import { describe, expect, it } from 'vitest'
import { autoMethod, dayIn, distanceKm, FIVE, qiblaBearing, split, timesFor, upcoming, type Config } from '../src/lib/prayer'
import { ISTANBUL, type Place } from '../src/lib/store'

const place = (cc: string, lat: number, lng: number, tz: string): Place => ({ ...ISTANBUL, cc, lat, lng, tz })
const cfg = (p: Place): Config => ({ place: p, method: 'auto', madhab: 'shafi', highLat: 'auto' })
const hm = (d: Date, tz: string) => d.toLocaleTimeString('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit' })

describe('намазы', () => {
  it('Мекка: метод Умм аль-Кура, Иша через 90 минут после Магриба', () => {
    const p = place('SA', 21.4225, 39.8262, 'Asia/Riyadh')
    expect(autoMethod('SA')).toBe('makkah')
    const t = timesFor({ y: 2026, m: 12, d: 25 }, cfg(p))
    expect((+t.isha - +t.maghrib) / 60000).toBe(90)
    expect(hm(t.dhuhr, p.tz)).toMatch(/^12:2\d$/)
  })

  it('аср по ханафитскому мазхабу позже', () => {
    const day = { y: 2026, m: 6, d: 1 }
    const a = timesFor(day, cfg(ISTANBUL)).asr
    expect(+timesFor(day, { ...cfg(ISTANBUL), madhab: 'hanafi' }).asr).toBeGreaterThan(+a)
  })

  it('время существует и идёт по порядку, включая Заполярье', () => {
    const places = [ISTANBUL, place('RU', 55.75, 37.62, 'Europe/Moscow'), place('RU', 59.94, 30.31, 'Europe/Moscow'),
      place('RU', 68.97, 33.09, 'Europe/Moscow'), place('RU', 69.35, 88.2, 'Asia/Krasnoyarsk'), place('ID', -6.2, 106.8, 'Asia/Jakarta')]
    for (const p of places) for (let m = 1; m <= 12; m++) {
      const t = Object.values(timesFor({ y: 2026, m, d: 21 }, cfg(p))).map(Number)
      expect(t.every(Number.isFinite), `${p.lat} месяц ${m}`).toBe(true)
      expect([...t].sort((a, b) => a - b), `${p.lat} месяц ${m}`).toEqual(t)
    }
  })

  it('ближайший намаз верен в любую минуту суток и на стыке дней', () => {
    for (let i = 0; i < 24 * 60; i += 7) {
      const now = new Date(Date.UTC(2026, 11, 31, 0, i))
      const { prev, next, list } = upcoming(now, cfg(ISTANBUL))
      expect(+prev.at).toBeLessThanOrEqual(+now)
      expect(+next.at).toBeGreaterThan(+now)
      expect(list.map((x) => x.id).sort()).toEqual([...FIVE].sort())
    }
  })

  it('день берётся по часовому поясу города', () => {
    const t = new Date('2026-12-25T22:30:00Z')
    expect(dayIn(t, 'Europe/Istanbul')).toEqual({ y: 2026, m: 12, d: 26 })
    expect(dayIn(t, 'America/New_York')).toEqual({ y: 2026, m: 12, d: 25 })
  })

  it('обратный отсчёт', () => {
    expect(split((6 * 60 + 48) * 60000 + 59000).big).toEqual([6, 48])
    expect(split(48 * 60000 + 5000)).toMatchObject({ short: true, big: [48, 5] })
    expect(split(-5).big).toEqual([0, 0])
  })
})

describe('кибла', () => {
  it.each([['Стамбул', 41.0138, 28.9497, 151.6], ['Москва', 55.752, 37.6178, 176.4], ['Нью-Йорк', 40.7128, -74.006, 58.5], ['Джакарта', -6.2, 106.8, 295.2]])(
    '%s', (_n, lat, lng, deg) => expect(Math.abs(qiblaBearing({ lat, lng }) - deg)).toBeLessThan(0.5))
  it('расстояние от Стамбула до Мекки около 2400 км', () => expect(distanceKm(ISTANBUL)).toBeCloseTo(2404, -2))
})
