// Скачивает и проверяет данные приложения. Запуск: npm run data
//  • Коран (арабский текст и переводы) — tanzil.net, сохраняется дословно
//  • Названия сур на русском — api.quran.com
//  • Города — GeoNames (CC BY 4.0)
import { execFileSync } from 'node:child_process'
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import assert from 'node:assert/strict'

const CACHE = process.env.DATA_CACHE ?? '.cache'
mkdirSync(CACHE, { recursive: true })
mkdirSync('public/quran', { recursive: true })

function get(url, file) {
  const path = `${CACHE}/${file}`
  if (!existsSync(path) || !statSync(path).size) execFileSync('curl', ['-sSfL', '-o', path, url])
  return path
}
const text = (url, file) => readFileSync(get(url, file), 'utf8')
// Одна сура — одна строка файла: удобно смотреть и сравнивать
const lines = (rows) => '[\n' + rows.map((r) => JSON.stringify(r)).join(',\n') + '\n]\n'

// ---------- Коран ----------
const tanzil = (type, extra = '') =>
  `https://tanzil.net/pub/download/index.php?quranType=${type}&outType=xml&agree=true${extra}`
const parse = (xml) =>
  [...xml.matchAll(/<sura index="\d+"[^>]*>([\s\S]*?)<\/sura>/g)].map((s) =>
    [...s[1].matchAll(/<aya index="\d+" text="([^"]*)"/g)].map((a) => a[1]),
  )
const uthmaniXml = text(tanzil('uthmani', '&marks=true&sajdah=true&rub=false&tatweel=true'), 'tanzil-uthmani.xml')
const uthmani = parse(uthmaniXml)
const clean = parse(text(tanzil('simple-clean'), 'tanzil-clean.xml'))
for (const q of [uthmani, clean]) {
  assert.equal(q.length, 114)
  assert.equal(q.flat().length, 6236)
  assert(q.flat().every((t) => t.trim()))
}
const counts = uthmani.map((s) => s.length)
writeFileSync('public/quran/ar.json', lines(uthmani))
writeFileSync('public/quran/ar-clean.json', lines(clean))
writeFileSync('public/quran/LICENSE.txt', uthmaniXml.match(/<!--([\s\S]*?)-->/)[1].trim() + '\n')

for (const id of ['ru.kuliev', 'ru.abuadel', 'ru.osmanov', 'ru.porokhova', 'ru.krachkovsky', 'ru.muntahab', 'en.sahih', 'tr.diyanet', 'az.mammadaliyev']) {
  const all = text(`https://tanzil.net/trans/?transID=${id}&type=txt`, `t-${id}.txt`).split(/\r?\n/).slice(0, 6236)
  assert(all.length === 6236 && all.every((l) => l.trim() && !l.startsWith('#')), id)
  let i = 0
  writeFileSync(`public/quran/${id}.json`, lines(counts.map((n) => all.slice(i, (i += n)))))
}

// ---------- Суры ----------
const RU = `аль-Фатиха,аль-Бакара,Али Имран,ан-Ниса,аль-Маида,аль-Анам,аль-Араф,аль-Анфаль,ат-Тауба,Юнус,Худ,Юсуф,ар-Раад,Ибрахим,аль-Хиджр,ан-Нахль,аль-Исра,аль-Кахф,Марьям,Та Ха,аль-Анбия,аль-Хаджж,аль-Муминун,ан-Нур,аль-Фуркан,аш-Шуара,ан-Намль,аль-Касас,аль-Анкабут,ар-Рум,Лукман,ас-Саджда,аль-Ахзаб,Саба,Фатыр,Йа Син,ас-Саффат,Сад,аз-Зумар,Гафир,Фуссылат,аш-Шура,аз-Зухруф,ад-Духан,аль-Джасия,аль-Ахкаф,Мухаммад,аль-Фатх,аль-Худжурат,Каф,аз-Зарият,ат-Тур,ан-Наджм,аль-Камар,ар-Рахман,аль-Вакиа,аль-Хадид,аль-Муджадила,аль-Хашр,аль-Мумтахана,ас-Сафф,аль-Джумуа,аль-Мунафикун,ат-Тагабун,ат-Таляк,ат-Тахрим,аль-Мульк,аль-Калам,аль-Хакка,аль-Мааридж,Нух,аль-Джинн,аль-Муззаммиль,аль-Муддассир,аль-Кыяма,аль-Инсан,аль-Мурсалят,ан-Наба,ан-Назиат,Абаса,ат-Таквир,аль-Инфитар,аль-Мутаффифин,аль-Иншикак,аль-Бурудж,ат-Тарик,аль-Аля,аль-Гашия,аль-Фаджр,аль-Балад,аш-Шамс,аль-Лейль,ад-Духа,аш-Шарх,ат-Тин,аль-Аляк,аль-Кадр,аль-Баййина,аз-Зальзаля,аль-Адият,аль-Кариа,ат-Такасур,аль-Аср,аль-Хумаза,аль-Филь,Курайш,аль-Маун,аль-Каусар,аль-Кафирун,ан-Наср,аль-Масад,аль-Ихлас,аль-Фаляк,ан-Нас`.split(',')
const chapters = JSON.parse(text('https://api.quran.com/api/v4/chapters?language=ru', 'ch-ru.json')).chapters
assert.equal(RU.length, 114)
assert.deepEqual(chapters.map((c) => c.verses_count), counts)
// Где источник даёт лишь другую запись имени, пишем её единообразно
const MEANING = { 10: 'Юнус', 12: 'Юсуф', 25: 'Различение', 34: 'Саба', 38: 'Сад', 85: 'Созвездия' }
const cap = (s) => s[0].toUpperCase() + s.slice(1)
writeFileSync('src/data/surahs.json', lines(chapters.map((c, i) => ({
  n: c.id, ar: c.name_arabic, name: cap(RU[i]), meaning: MEANING[c.id] ?? c.translated_name.name.trim(), en: c.name_simple, count: c.verses_count, makkan: c.revelation_place === 'makkah',
}))))

// ---------- Города ----------
const unzip = (zip, name) => {
  if (!existsSync(`${CACHE}/${name}`)) execFileSync('unzip', ['-oq', zip, name, '-d', CACHE])
  return `${CACHE}/${name}`
}
const dump = 'https://download.geonames.org/export/dump/'
const cities = readFileSync(unzip(get(dump + 'cities15000.zip', 'c15.zip'), 'cities15000.txt'), 'utf8').trim().split('\n').map((l) => l.split('\t'))
  .filter((c) => c[7] !== 'PPLX' && c[7] !== 'PPLH' && c[7] !== 'PPLQ' && c[7] !== 'PPLW') // без районов и исчезнувших мест
const ids = new Set(cities.map((c) => c[0]))
const local = { ru: new Map(), ar: new Map() }
for await (const line of createInterface({ input: createReadStream(unzip(get(dump + 'alternateNamesV2.zip', 'alt.zip'), 'alternateNamesV2.txt')) })) {
  const [, id, lang, name, preferred, , colloquial, historic] = line.split('\t')
  const map = local[lang]
  if (!map || !ids.has(id) || colloquial === '1') continue
  // Современное основное имя важнее обычного, прежнее берём, только если другого нет
  const rank = historic === '1' ? 0 : preferred === '1' ? 2 : 1
  if (rank > (map.get(id)?.rank ?? -1)) map.set(id, { name, rank })
}
const zones = [...new Set(cities.map((c) => c[17]))].sort()
cities.sort((a, b) => b[14] - a[14])
writeFileSync('public/cities.json', lines([zones, ...cities.map((c) => [
  c[1], local.ru.get(c[0])?.name ?? '', local.ar.get(c[0])?.name ?? '', c[8], +(+c[4]).toFixed(4), +(+c[5]).toFixed(4), zones.indexOf(c[17]), Math.round(c[14] / 1000),
])]))
console.log(`Готово: 114 сур, 6236 аятов, ${cities.length} городов (${local.ru.size} с русским названием)`)
