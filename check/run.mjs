import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync, appendFileSync } from 'node:fs'
const P = 'io.github.foter353.nur', OUT = 'check/out/'; mkdirSync(OUT, { recursive: true })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const say = (s) => { console.log(s); appendFileSync(OUT + 'result.txt', s + '\n') }
let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; say(`${c ? 'ok  ' : 'FAIL'} ${n} ${x}`) }
const adb = (...a) => { try { return execFileSync('adb', a, { encoding: 'utf8', timeout: 60000, maxBuffer: 5e7, stdio: ['ignore', 'pipe', 'pipe'] }).trim() } catch (e) { return `${e.stdout ?? ''}${e.stderr ?? ''}`.trim() } }
const sh = (c) => adb('shell', c)
const shot = (n) => { try { writeFileSync(OUT + n + '.png', execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 5e7, timeout: 30000 })) } catch (e) { say('нет снимка ' + n) } }
let ws, id = 0; const waits = new Map()
async function connect() {
  for (let i = 0; i < 30; i++) {
    try {
      const pid = sh(`pidof ${P}`).split(/\s/)[0]; if (!pid) throw 0
      adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid}`)
      const page = (await (await fetch('http://127.0.0.1:9333/json')).json()).find((x) => x.type === 'page' && x.url.startsWith('https://localhost'))
      ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((a, b) => { ws.onopen = a; ws.onerror = b })
      ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) waits.get(d.id)?.(d); else if (d.method === 'Runtime.exceptionThrown') { bad++; say('FAIL исключение в странице ' + JSON.stringify(d.params.exceptionDetails.exception?.description ?? d.params).slice(0, 300)) } else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') say('консоль: ' + JSON.stringify(d.params.args.map((a) => a.value ?? a.description)).slice(0, 300)) }
      await send('Runtime.enable'); return
    } catch { await sleep(1000) }
  }
  throw new Error('страница не открылась')
}
const send = (method, params = {}) => new Promise((r, j) => { const n = ++id; const t = setTimeout(() => j(new Error('нет ответа ' + method)), 20000); waits.set(n, (d) => { clearTimeout(t); r(d.result) }); ws.send(JSON.stringify({ id: n, method, params })) })
const js = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description?.slice(0, 200)); return r.result.value }
const until = async (expr, ms = 15000) => { for (const t = Date.now(); Date.now() - t < ms; await sleep(300)) { const v = await js(`(v=>v instanceof Node||v&&!v.trim?!!v:v)(${expr})`); if (v) return v } return false }
const click = (text) => js(`(()=>{const e=[...document.querySelectorAll('button,a')].find(x=>x.offsetParent&&(x.innerText.includes(${JSON.stringify(text)})||x.ariaLabel===${JSON.stringify(text)}));e?.click();return !!e})()`)
async function tapSystem(re) { // кнопка системного окна
  for (let i = 0; i < 12; i++) {
    sh('uiautomator dump /sdcard/u.xml'); const m = sh('cat /sdcard/u.xml').match(new RegExp(`text="(?:${re})"[^>]*bounds="\\[(\\d+),(\\d+)\\]\\[(\\d+),(\\d+)\\]"`, 'i'))
    if (m) { sh(`input tap ${(+m[1] + +m[3]) / 2 | 0} ${(+m[2] + +m[4]) / 2 | 0}`); return true } await sleep(700)
  } return false
}
const step = async (name, f) => { try { await f() } catch (e) { bad++; say(`FAIL ${name}: ${e.message}`) } }
const start = () => sh(`am start -W -n ${P}/.MainActivity`)

adb('root'); await sleep(3000); adb('wait-for-device'); sh('setprop persist.sys.timezone Europe/Istanbul'); sh('settings put system screen_off_timeout 1800000'); sh('settings put global hide_error_dialogs 1'); for (const k of ['window_animation_scale', 'transition_animation_scale', 'animator_duration_scale']) sh(`settings put global ${k} 0`); await sleep(60000); sh('locksettings set-disabled true'); sh('input keyevent 82')
say(`Android ${sh('getprop ro.build.version.release')}, WebView ${sh('dumpsys webviewupdate').match(/Current WebView package[^\n]*/)?.[0]}`)
say(adb('install', '-r', 'debug.apk')); adb('emu', 'geo', 'fix', '49.10', '55.80')
await step('запуск', async () => { start(); await connect(); ok('приложение открылось', await until(`document.body.innerText.includes('Определить местоположение')`)); await sleep(5000); shot('1-welcome')
  say(JSON.stringify(await js(`({chrome:navigator.userAgent.match(/Chrome\\/[\\d.]+/)[0],native:Capacitor.isNativePlatform(),w:innerWidth,h:innerHeight,screen:screen.height,env:(()=>{const d=document.createElement('div');d.style.cssText='padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)';document.body.append(d);const c=getComputedStyle(d);const r=[c.paddingTop,c.paddingBottom];d.remove();return r})()})`))) })
if (bad) { shot('0-stop'); say('устройства: ' + adb('devices')); process.exit(0) }
await step('геолокация', async () => { await click('Определить местоположение'); ok('система спросила о местоположении', await tapSystem('While using the app|Only this time')); const fix = setInterval(() => adb('emu', 'geo', 'fix', '49.10', '55.80'), 2000); const v = await until(`document.querySelector('.place')?.innerText.includes('Казань')`, 40000); ok('город по GPS', v, await js(`document.querySelector('.place')?.innerText+' '+(document.querySelector('.toast')?.innerText??'')`)); if (!v) await click('Пока оставить Стамбул'); clearInterval(fix); await sleep(2500); shot('2-home') })
if (process.env.ONLY) {
  sh('settings put global animator_duration_scale 1'); await sleep(4000); say('движение: ' + await js(`matchMedia('(prefers-reduced-motion: reduce)').matches`)); shot('a-anim-on')
  sh('settings put global animator_duration_scale 0'); await sleep(6000); say('движение: ' + await js(`matchMedia('(prefers-reduced-motion: reduce)').matches`)); shot('b-anim-off')
  await js(`document.querySelectorAll('.cloud').forEach(e=>e.style.willChange='auto')`); await sleep(3000); shot('c-no-willchange')
  await js(`document.querySelectorAll('.nav,.round').forEach(e=>{e.style.backdropFilter='none'})`); await sleep(3000); shot('d-no-backdrop')
  await js(`location.hash='quran'`); await sleep(3000); await js(`location.hash='home'`); await sleep(4000); shot('e-return')
  process.exit(0)
}
await step('назад', async () => { await js(`document.querySelectorAll('.nav button')[1].click()`); await until(`document.querySelector('.surahs')`); await sleep(500); shot('3-quran'); await js(`document.querySelector('.surahs .row').click()`); await until(`document.querySelector('.ayah .tr')`); await sleep(700); shot('4-surah'); sh('input keyevent 4'); ok('«Назад» из суры ведёт к списку', await until(`location.hash==='#quran'`, 12000)); await sleep(500); sh('input keyevent 4'); ok('«Назад» ведёт на главный', await until(`location.hash===''||location.hash==='#home'`, 12000)); await sleep(500); sh('input keyevent 4'); await sleep(4000); ok('«Назад» на главном сворачивает', !new RegExp(`(topResumedActivity|mResumedActivity|ResumedActivity).*${P}`).test(sh('dumpsys activity activities'))); start(); await sleep(1000) })
await step('звук', async () => { await js(`location.hash='quran-112'`); await until(`document.querySelector('.ayah .tr')`); await click('Слушать суру'); ok('чтение по сети играет', await until(`document.querySelector('.ayah.playing')?.dataset.a==='2'`, 25000)); await click('Остановить'); await click('Вид текста'); await sleep(600); await click('Скачать чтение этой суры'); ok('сура скачана', await until(`document.body.innerText.includes('доступно без интернета')`, 30000)); shot('5-view'); sh('input keyevent 4'); await sleep(900); sh('cmd connectivity airplane-mode enable'); await sleep(2500); await js(`document.querySelector('.surah-head .btn').click()`); ok('без сети играет скачанное', await until(`document.querySelector('.ayah.playing')?.dataset.a==='3'`, 30000)); await click('Остановить'); sh('cmd connectivity airplane-mode disable') })
await step('кибла', async () => { await js(`location.hash='qibla'`); await sleep(1500); adb('emu', 'sensor', 'set', 'acceleration', '0:0:9.81'); adb('emu', 'sensor', 'set', 'magnetic-field', '0:22:-40'); await click('Включить компас'); await sleep(3500); const t = await js(`document.querySelector('.hint').innerText`); ok('компас получает данные датчика', /Повернитесь|обращены/.test(t), t); shot('6-qibla-north'); adb('emu', 'sensor', 'set', 'magnetic-field', '-22:0:-40'); await sleep(3500); const t2 = await js(`document.querySelector('.hint').innerText`); ok('подсказка меняется при повороте', t !== t2, `${t} → ${t2}`); shot('6-qibla-turned') })
await step('зикр', async () => { await js(`location.hash='zikr'`); await until(`document.querySelector('.tasbih')`); await sleep(600); const r = await js(`(()=>{const r=document.querySelector('.tasbih').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,devicePixelRatio,screen.height-innerHeight]})()`); for (let i = 0; i < 3; i++) { sh(`input tap ${r[0] * r[2] | 0} ${(r[1]) * r[2] + 60 | 0}`); await sleep(900) } ok('нажатие пальцем считает', await js(`+document.querySelector('.number b').innerText`) === 3, await js(`document.querySelector('.number b').innerText`)); ok('вибрация дошла до системы', new RegExp(P).test(sh('dumpsys vibrator_manager'))); shot('7-zikr') })
let next
await step('напоминания', async () => { await js(`location.hash='prefs'`); await sleep(800); await js(`[...document.querySelectorAll('[role=switch]')].find(x=>x.innerText.includes('Напоминать')).click()`); ok('система спросила об уведомлениях', await tapSystem('Allow')); await sleep(2500); const n = await js(`Capacitor.Plugins.LocalNotifications.getPending().then(x=>x.notifications.map(y=>({t:y.title,b:y.body,at:+new Date(y.schedule.at)})))`); ok('напоминания стоят на 30 дней', n.length >= 280, `${n.length}`); const al = sh('dumpsys alarm'); const mine = al.split('\n').filter((l) => /tag=.*localnotifications|TimedNotificationPublisher/.test(l)).length; ok('будильники есть в системе', mine > 100, mine); ok('право на точные будильники', /true|granted/.test(await js(`Capacitor.Plugins.LocalNotifications.checkExactNotificationSetting().then(x=>JSON.stringify(x))`))); shot('8-settings'); next = n.sort((a, b) => a.at - b.at)[0]; say(`ближайшее: ${next.t} / ${next.b} / ${new Date(next.at).toISOString()}`) })
await step('закрытое приложение', async () => { ws.close(); sh('settings put global auto_time 0'); sh('input keyevent 3'); await sleep(1500); sh(`date @${Math.floor(next.at / 1000) - 25}`); sh(`am kill ${P}`); await sleep(1000); let pid = sh(`pidof ${P}`); if (pid) { sh(`kill -9 ${pid}`); await sleep(1000); pid = sh(`pidof ${P}`) } ok('процесс приложения закрыт', !pid, pid); await sleep(45000); const d = sh('dumpsys notification --noredact'); ok('напоминание пришло при закрытом приложении', d.includes(next.t), next.t); ok('со своим звуком', /raw\/namaz/.test(d)); sh('cmd statusbar expand-notifications'); await sleep(2000); shot('9-notification'); sh('cmd statusbar collapse') })
await step('перезагрузка', async () => { adb('reboot'); await sleep(5000); adb('wait-for-device'); for (let i = 0; i < 60 && sh('getprop sys.boot_completed') !== '1'; i++) await sleep(2000); await sleep(75000); const mine = sh('dumpsys alarm').split('\n').filter((l) => /TimedNotificationPublisher/.test(l)).length; ok('после перезагрузки напоминания на месте', mine > 100, mine) })
await step('светлая тема и арабский', async () => { sh('input keyevent 82'); start(); await connect(); await sleep(1500); ok('данные пережили перезагрузку', /Казань|Стамбул/.test(await js(`document.querySelector('.place')?.innerText`))); await js(`location.hash='prefs'`); await sleep(700); await click('Светлая'); await click('العربية'); await sleep(500); await js(`location.hash='home'`); await sleep(1800); shot('10-light-ar'); ws.close() })
await step('итоговая сборка', async () => { say(adb('uninstall', P)); say(adb('install', 'release.apk')); adb('logcat', '-c'); start(); await sleep(9000); shot('11-release'); ok('release запущен', !!sh(`pidof ${P}`)); const log = adb('logcat', '-d'); ok('release без падений', !/FATAL EXCEPTION|crash detected/.test(log), (log.match(/FATAL EXCEPTION[\s\S]{0,500}/) ?? [''])[0]) })
writeFileSync(OUT + 'logcat.txt', adb('logcat', '-d').slice(-400000))
say(bad ? `ПРОВАЛЕНО: ${bad}` : 'ВСЁ ПРОШЛО'); process.exit(0)
