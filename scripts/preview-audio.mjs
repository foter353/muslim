// Кладёт несколько файлов чтения рядом со сборкой для просмотра в Claude: там звук с других сайтов заблокирован.
// Список должен совпадать с available() в src/lib/audio.ts
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync } from 'node:fs'

const surahs = JSON.parse(readFileSync('src/data/surahs.json', 'utf8'))
const files = ['002255', ...surahs.filter((s) => s.n === 1 || s.n >= 112).flatMap((s) => Array.from({ length: s.count }, (_, i) => `${s.n}`.padStart(3, '0') + `${i + 1}`.padStart(3, '0')))]
mkdirSync('dist-preview/audio', { recursive: true })
execFileSync('curl', ['-sSf', '--parallel', '--create-dirs', '--output-dir', 'dist-preview/audio', '--remote-name-all', ...files.map((f) => `https://everyayah.com/data/Alafasy_64kbps/${f}.mp3`)])
console.log(`Аудио для просмотра: ${files.length} файлов`)
