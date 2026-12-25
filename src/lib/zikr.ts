import type { Lang, State, Zikr } from './store'
import { dayKey } from './store'

export const ZIKRS: Zikr[] = [
  { id: 'subhanallah', name: 'СубханАллах', ar: 'سُبْحَانَ اللَّهِ', tr: 'Субхана-Ллах', meaning: 'Пречист Аллах' },
  { id: 'alhamdulillah', name: 'Альхамдулиллях', ar: 'الْحَمْدُ لِلَّهِ', tr: 'Аль-хамду ли-Ллях', meaning: 'Хвала Аллаху' },
  { id: 'allahuakbar', name: 'Аллаху Акбар', ar: 'اللَّهُ أَكْبَرُ', tr: 'Аллаху акбар', meaning: 'Аллах велик' },
  { id: 'astaghfirullah', name: 'Астагфируллах', ar: 'أَسْتَغْفِرُ اللَّهَ', tr: 'Астагфиру-Ллах', meaning: 'Прошу прощения у Аллаха' },
  { id: 'tahlil', name: 'Ля иляха илля-Ллах', ar: 'لَا إِلَٰهَ إِلَّا اللَّهُ', tr: 'Ля иляха илля-Ллах', meaning: 'Нет божества, кроме Аллаха' },
]
export const DEFAULT_GOAL = 33
/** В арабском интерфейсе готовые зикры называются их же текстом */
export const zikrName = (z: Zikr, lang: Lang) => (lang === 'ar' ? z.ar || z.name : z.name)

export const lastDays = (n: number, now = new Date()) =>
  Array.from({ length: n }, (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - n + 1 + i))
const sum = (o: Record<string, number> = {}) => Object.values(o).reduce((a, b) => a + b, 0)

export function zikrStats(daily: State['daily'], now = new Date()) {
  const week = lastDays(7, now).map((d) => ({ d, n: sum(daily[dayKey(d)]) }))
  const by: Record<string, number> = {}
  for (const day of Object.values(daily)) for (const [id, n] of Object.entries(day)) by[id] = (by[id] ?? 0) + n
  return { today: week[6].n, week, weekTotal: week.reduce((a, x) => a + x.n, 0), total: sum(by), by: Object.entries(by).sort((a, b) => b[1] - a[1]) }
}
