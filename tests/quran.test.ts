import { readdirSync, readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { DAILY, dailyRef, parseRef, SURAHS, TRANSLATIONS } from '../src/lib/quran'

const load = (id: string): string[][] => JSON.parse(readFileSync(`public/quran/${id}.json`, 'utf8'))

it.each(['ar', 'ar-clean', ...TRANSLATIONS.map((t) => t[0])])('%s: 114 сур, 6236 непустых аятов', (id) => {
  const q = load(id)
  expect(q.map((s) => s.length)).toEqual(SURAHS.map((s) => s.count))
  expect(q.flat().length).toBe(6236)
  expect(q.flat().every((a) => a.trim())).toBe(true)
})
it('каждый файл перевода есть в списке', () => {
  const files = readdirSync('public/quran').filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort()
  expect(files).toEqual(['ar', 'ar-clean', ...TRANSLATIONS.map((t) => t[0])].sort())
})
it('аят дня существует и не повторяется, пока не пройден весь список', () => {
  for (const ref of DAILY) { const [s, a] = parseRef(ref); expect(a >= 1 && a <= SURAHS[s - 1].count, ref).toBe(true) }
  const days = DAILY.map((_, i) => dailyRef(new Date(2026, 11, 25 + i)))
  expect(new Set(days).size).toBe(DAILY.length)
})
