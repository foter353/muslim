import { create } from 'zustand'
import { translate } from './i18n'
import { NATIVE, PREVIEW } from './platform'
import { SURAHS, surahName } from './quran'
import { get, set } from './store'
import { toast } from './toast'

// Каталоги EveryAyah.com: отдельный mp3 на каждый аят
export const RECITERS: [id: string, ru: string, ar: string][] = [
  ['Alafasy_128kbps', 'Мишари Рашид аль-Афаси', 'مشاري راشد العفاسي'], ['Husary_128kbps', 'Махмуд Халиль аль-Хусари', 'محمود خليل الحصري'],
  ['Minshawy_Murattal_128kbps', 'Мухаммад Сиддик аль-Миншави', 'محمد صديق المنشاوي'], ['Abdul_Basit_Murattal_192kbps', 'Абдуль-Басит Абдус-Самад', 'عبد الباسط عبد الصمد'],
  ['Abdurrahmaan_As-Sudais_192kbps', 'Абдуррахман ас-Судайс', 'عبد الرحمن السديس'], ['MaherAlMuaiqly128kbps', 'Махир аль-Муайкли', 'ماهر المعيقلي'],
  ['Yasser_Ad-Dussary_128kbps', 'Ясир ад-Дусари', 'ياسر الدوسري'], ['Saood_ash-Shuraym_128kbps', 'Сауд аш-Шурейм', 'سعود الشريم'],
  ['Hudhaify_128kbps', 'Али аль-Хузайфи', 'علي الحذيفي'], ['Nasser_Alqatami_128kbps', 'Насир аль-Катами', 'ناصر القطامي'],
]
export const reciterName = () => { const s = get(); return RECITERS.find((r) => r[0] === s.reciter)![s.lang === 'ar' ? 2 : 1] }

const file = (s: number, a: number) => `${String(s).padStart(3, '0')}${String(a).padStart(3, '0')}.mp3`
// В просмотре звук с других сайтов заблокирован: туда кладётся несколько файлов рядом со страницей
const url = (s: number, a: number, reciter = get().reciter) => (PREVIEW ? `audio/${file(s, a)}` : `https://everyayah.com/data/${reciter}/${file(s, a)}`)
const available = (s: number, a: number) => !PREVIEW || s === 1 || s >= 112 || (s === 2 && a === 255)

type Player = { s: number; a: number; whole: boolean; playing: boolean; open: boolean }
export const usePlayer = create<Player>()(() => ({ s: 1, a: 1, whole: false, playing: false, open: false }))
const st = usePlayer.setState

const audio = new Audio()
const ahead = new Audio()
if (!PREVIEW) audio.crossOrigin = ahead.crossOrigin = 'anonymous' // иначе service worker не сможет отдать скачанный файл
ahead.preload = 'auto'

/** a = 0 — басмала перед сурой: в чтении она записана отдельным файлом (1:1) */
const src = (s: number, a: number) => (a ? url(s, a) : url(1, 1))

async function load(from: string, saved: boolean) {
  audio.pause()
  // На сайте скачанный файл отдаёт service worker, в приложении Android его нет, поэтому берём из кэша сами
  const hit = NATIVE && saved ? await (await caches.open('audio')).match(from) : undefined
  if (audio.src.startsWith('blob:')) URL.revokeObjectURL(audio.src)
  audio.src = hit ? URL.createObjectURL(await hit.blob()) : from
  void audio.play().catch(() => {}) // об ошибке сообщит событие error
}

function start(s: number, a: number, whole: boolean) {
  if (!available(s, a || 1)) { toast(translate(get().lang, 'audioPreview')); return }
  st({ s, a, whole, playing: true, open: true })
  void load(src(s, a), get().audio.includes(`${get().reciter}/${s}`))
  if (whole && a < SURAHS[s - 1].count && !NATIVE) ahead.src = src(s, a + 1)
  if ('mediaSession' in navigator)
    navigator.mediaSession.metadata = new MediaMetadata({
      title: `${surahName(SURAHS[s - 1], get().lang)}${a ? `, ${s}:${a}` : ''}`, artist: reciterName(), artwork: [{ src: 'icon-512.png', sizes: '512x512', type: 'image/png' }],
    })
}
export const playAyah = (s: number, a: number) => start(s, a, false)
export const playSurah = (s: number, from = 1) => start(s, from === 1 && s !== 1 && s !== 9 ? 0 : from, true)
export const step = (by: number) => {
  const p = usePlayer.getState()
  const a = p.a + by
  if (a >= 1 && a <= SURAHS[p.s - 1].count) start(p.s, a, p.whole)
}
export const toggle = () => { if (audio.paused) void audio.play().catch(() => {}); else audio.pause() }
export const stop = () => { audio.pause(); st({ open: false, playing: false }) }

audio.onplay = () => st({ playing: true })
audio.onpause = () => st({ playing: false })
audio.onended = () => {
  const p = usePlayer.getState()
  if (p.whole && p.a < SURAHS[p.s - 1].count) start(p.s, p.a + 1, true)
  else stop()
}
audio.onerror = () => { st({ playing: false }); toast(translate(get().lang, 'audioFail')) }
if ('mediaSession' in navigator) {
  const on = (a: MediaSessionAction, f: () => void) => navigator.mediaSession.setActionHandler(a, f)
  on('play', toggle); on('pause', toggle); on('nexttrack', () => step(1)); on('previoustrack', () => step(-1)); on('stop', stop)
}

/** Скачивает чтение суры в кэш, чтобы слушать без сети */
export async function downloadSurah(s: number, onProgress: (percent: number) => void) {
  const { reciter } = get()
  const cache = await caches.open('audio')
  const urls = Array.from({ length: SURAHS[s - 1].count }, (_, i) => url(s, i + 1, reciter))
  if (s !== 1 && s !== 9) urls.unshift(url(1, 1, reciter))
  let done = 0
  const queue = [...urls]
  await Promise.all(Array.from({ length: 5 }, async () => {
    for (let u = queue.shift(); u; u = queue.shift()) {
      if (!(await cache.match(u))) await cache.add(u)
      onProgress(Math.round((++done / urls.length) * 100))
    }
  }))
  set((x) => ({ audio: [...new Set([...x.audio, `${reciter}/${s}`])] }))
}
