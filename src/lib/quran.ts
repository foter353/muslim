import { useEffect, useState } from 'react'
import surahs from '../data/surahs.json'
import type { Lang } from './store'

export type Surah = (typeof surahs)[number]
export const SURAHS = surahs
export const surahName = (s: Surah, lang: Lang) => (lang === 'ar' ? s.ar : s.name)

// Переводы опубликованы на tanzil.net; имена файлов совпадают с их идентификаторами там
export const TRANSLATIONS: [id: string, name: string][] = [
  ['ru.kuliev', 'Эльмир Кулиев'], ['ru.abuadel', 'Абу Адель'], ['ru.osmanov', 'Магомед-Нури Османов'], ['ru.porokhova', 'Валерия Порохова'],
  ['ru.krachkovsky', 'Игнатий Крачковский'], ['ru.muntahab', 'Аль-Мунтахаб (толкование)'], ['en.sahih', 'Saheeh International (English)'],
  ['tr.diyanet', 'Diyanet İşleri (Türkçe)'], ['az.mammadaliyev', 'Məmmədəliyev və Bünyadov (Azərbaycanca)'],
]

type Text = string[][]
const cache = new Map<string, Promise<Text>>()
export function loadText(id: string): Promise<Text> {
  let p = cache.get(id)
  if (!p) {
    p = fetch(`quran/${id}.json`).then((r) => { if (!r.ok) throw r; return r.json() })
    p.catch(() => cache.delete(id))
    cache.set(id, p)
  }
  return p
}
/** null — загружается, undefined — ошибка */
export function useText(id: string, attempt = 0) {
  const [state, setState] = useState<{ id: string; text: Text | undefined }>()
  useEffect(() => {
    if (!id) return
    let live = true
    loadText(id).then((text) => live && setState({ id, text }), () => live && setState({ id, text: undefined }))
    return () => { live = false }
  }, [id, attempt])
  return state?.id === id ? state.text : null
}

export const parseRef = (ref: string) => ref.split(':').map(Number) as [number, number]
/** Номер аята арабскими цифрами в традиционном знаке конца аята */
export const ayahMark = (n: number) => `\u06DD${n.toLocaleString('ar-EG', { useGrouping: false })}`

export const norm = (s: string) =>
  s.toLowerCase().replace(/ё/g, 'е').replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')

export function searchSurahs(q: string) {
  const n = norm(q).replace(/[-\s'’]/g, '')
  const flat = (s: string) => norm(s).replace(/[-\s'’]/g, '')
  return SURAHS.filter((s) => String(s.n) === n || [s.name, s.meaning, s.en, s.ar].some((x) => flat(x).includes(n)))
}
/** Поиск по арабскому тексту без огласовок и по выбранному переводу */
export async function searchAyahs(q: string, translation: string): Promise<string[]> {
  const direct = q.match(/^\s*(\d{1,3})\s*[:.\s]\s*(\d{1,3})\s*$/)
  if (direct) return +direct[2] >= 1 && +direct[2] <= (SURAHS[+direct[1] - 1]?.count ?? 0) ? [`${+direct[1]}:${+direct[2]}`] : []
  const n = norm(q).trim()
  if (n.length < 3) return []
  const found: string[] = []
  for (const text of await Promise.all(['ar-clean', ...(translation ? [translation] : [])].map(loadText)))
    text.forEach((s, i) => s.forEach((a, j) => { if (norm(a).includes(n)) found.push(`${i + 1}:${j + 1}`) }))
  return [...new Set(found)]
}

// Аят дня. Здесь только ссылки: сам текст берётся из Корана выше. Отобраны аяты, понятные без соседних.
const DAILY = `2:152 2:153 2:155 2:163 2:186 2:195 2:201 2:208 2:255 2:256 2:261 2:263 2:269 2:277 2:286 3:8 3:26 3:31 3:92 3:102 3:103 3:133 3:139 3:159 3:160 3:185 3:190 3:200 4:28 4:36 4:40 4:58 4:86 4:103 4:110 4:122 4:125 4:135 4:147 5:8 5:9 6:17 6:54 6:59 6:103 6:160 6:162 7:23 7:31 7:55 7:56 7:180 7:199 7:204 7:205 8:2 8:29 8:46 9:51 9:71 9:105 9:119 9:129 10:57 10:62 10:107 11:6 11:114 11:115 12:87 13:11 13:28 14:7 14:34 14:40 14:41 15:9 16:18 16:90 16:97 16:125 16:128 17:9 17:23 17:24 17:36 17:53 17:70 17:80 17:82 18:46 18:109 18:110 19:65 19:96 20:8 20:14 20:82 20:114 20:132 21:87 21:107 22:46 22:77 23:115 23:118 24:22 24:35 24:52 25:58 25:63 25:70 25:74 27:19 27:62 28:24 28:77 29:45 29:64 30:21 30:60 31:17 31:18 31:27 31:34 32:17 33:21 33:35 33:41 33:43 33:56 33:70 34:39 35:2 35:5 35:15 35:28 36:58 36:82 39:9 39:10 39:53 39:62 40:44 40:60 41:30 41:33 41:34 42:19 42:25 42:30 42:36 42:43 46:13 46:15 47:7 47:19 47:24 48:4 49:10 49:11 49:12 49:13 50:16 50:18 51:50 51:55 51:56 51:58 53:39 54:17 55:60 57:3 57:4 57:16 57:20 57:21 58:11 59:18 59:22 59:23 59:24 62:9 62:10 63:9 64:11 64:16 65:7 66:8 67:2 67:15 68:4 71:10 73:8 76:9 84:6 93:5 93:11 94:5 94:6 95:4 98:5 99:7 110:3`.split(' ')
export { DAILY }
/** Шаг 89 взаимно прост с длиной списка: соседние дни дают разные суры, повтор — только после полного круга */
export const dailyRef = (d: Date) => DAILY[((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) * 89) % DAILY.length]
