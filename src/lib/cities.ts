import { distanceKm } from './prayer'
import type { Place } from './store'

// [латиница, русский, арабский, страна, широта, долгота, часовой пояс, тысяч жителей], крупные города первыми
type Row = [string, string, string, string, number, number, number, number]
let cache: Promise<{ zones: string[]; rows: Row[] }> | undefined

export function loadCities() {
  cache ??= fetch('cities.json').then((r) => { if (!r.ok) throw r; return r.json() }).then(([zones, ...rows]) => ({ zones, rows }))
  cache.catch(() => (cache = undefined))
  return cache
}
const toPlace = (r: Row, zones: string[]): Place =>
  ({ en: r[0], ru: r[1], ar: r[2], cc: r[3], lat: r[4], lng: r[5], tz: zones[r[6]], src: 'manual' })

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[ıİ]/g, 'i').replace(/[أإآ]/g, 'ا').replace(/-/g, ' ').trim()

export async function searchCities(q: string, cc: string): Promise<Place[]> {
  const { zones, rows } = await loadCities()
  const n = norm(q)
  const starts: Row[] = [], has: Row[] = []
  for (const r of rows) {
    if (cc && r[3] !== cc) continue
    const names = n ? [norm(r[0]), norm(r[1]), norm(r[2])] : ['']
    if (names.some((x) => x.startsWith(n))) starts.push(r)
    else if (names.some((x) => x.includes(' ' + n))) has.push(r)
    if (starts.length >= 50) break
  }
  return [...starts, ...has].slice(0, 50).map((r) => toPlace(r, zones))
}
export const countries = async () => [...new Set((await loadCities()).rows.map((r) => r[3]))]

/** Название и часовой пояс по координатам: большой город «накрывает» свои окраины, иначе берём ближайший */
export async function placeAt(lat: number, lng: number): Promise<Place> {
  const { zones, rows } = await loadCities()
  let near = rows[0], best = Infinity
  for (const r of rows) {
    const km = distanceKm({ lat, lng }, { lat: r[4], lng: r[5] })
    if (km < 0.006 * Math.sqrt(r[7] * 1000)) { near = r; break }
    if (km < best) { best = km; near = r }
  }
  return { ...toPlace(near, zones), lat, lng, src: 'gps' }
}

const position = (enableHighAccuracy: boolean, timeout: number) =>
  new Promise<GeolocationPosition>((ok, fail) => navigator.geolocation.getCurrentPosition(ok, fail, { enableHighAccuracy, timeout, maximumAge: 600000 }))

export async function locate(): Promise<Place> {
  // По вышкам и Wi-Fi быстрее. Если такой службы на телефоне нет, включаем GPS.
  const { coords } = await position(false, 8000).catch((e) => { if (e.code === 1) throw e; return position(true, 25000) })
  return placeAt(coords.latitude, coords.longitude)
}
