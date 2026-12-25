import { useState } from 'react'
import { stop } from '../lib/audio'
import { haptic, tick } from '../lib/feedback'
import { placeName, useT } from '../lib/i18n'
import { fire } from '../lib/notify'
import { NATIVE, PREVIEW } from '../lib/platform'
import { autoMethod, FIVE, METHODS, type MethodId } from '../lib/prayer'
import { set, useStore, type State } from '../lib/store'
import { Icon } from '../ui/Icon'
import { Header, Pick, Row, Segments, Sheet, Slider, Toggle } from '../ui/kit'
import { PlacePicker } from '../ui/PlacePicker'
import { reciterOptions, translationOptions } from './Surah'
import { enableReminders, exportCalendar } from './Times'

const SOURCES = [
  ['Текст Корана и переводы: Tanzil Project', 'https://tanzil.net'], ['Чтение Корана: EveryAyah.com', 'https://everyayah.com'], ['Названия сур: Quran.com', 'https://quran.com'],
  ['Расчёт времени намаза и Киблы: adhan-js', 'https://github.com/batoulapps/adhan-js'], ['Города: GeoNames, CC BY 4.0', 'https://www.geonames.org'], ['Магнитное склонение: World Magnetic Model, NOAA', 'https://www.ncei.noaa.gov/products/world-magnetic-model'],
]
const PALETTES = ['gold', 'night', 'emerald', 'sunset', 'graphite'] as const

export function Settings() {
  const t = useT()
  const s = useStore()
  const [sheet, setSheet] = useState<'place' | 'sources' | 'wipe' | 'install' | null>(null)
  const close = () => setSheet(null)
  const installed = matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true
  const isIos = /iPhone|iPad/.test(navigator.userAgent)

  return (
    <div className="page">
      <Header title={t('settings')} />
      <h2 className="section">{t('look')}</h2>
      <div className="group pad">
        <Segments label={t('theme')} value={s.theme} options={[['dark', t('dark')], ['light', t('light')], ['auto', t('system')]]} onChange={(theme) => set({ theme })} />
        <div className="swatches" role="radiogroup" aria-label={t('background')}>
          {PALETTES.map((p) => <button key={p} role="radio" aria-checked={p === s.palette} onClick={() => { haptic(); set({ palette: p }) }}><i data-palette={p} /><span>{t(p)}</span></button>)}
        </div>
      </div>
      <h2 className="section">{t('prayerGroup')}</h2>
      <div className="group">
        <Row label={t('place')} hint={t(s.place.src === 'gps' ? 'byGps' : s.place.src === 'manual' ? 'byHand' : 'byDefault')} value={`${placeName(s.place, s.lang)} (${s.place.cc})`} onClick={() => setSheet('place')} />
        <Pick label={t('method')} value={s.method} onChange={(method) => set({ method })} hint={t('timesNote')}
          options={[{ value: 'auto', label: t('auto'), hint: t(`m_${autoMethod(s.place.cc)}`) }, ...(Object.keys(METHODS) as MethodId[]).map((m) => ({ value: m, label: t(`m_${m}`) }))]} />
        <Pick label={t('madhab')} value={s.madhab} onChange={(madhab) => set({ madhab })} options={[{ value: 'shafi', label: t('shafi'), hint: t('shafiHint') }, { value: 'hanafi', label: t('hanafi'), hint: t('hanafiHint') }]} />
        <Pick label={t('highLat')} value={s.highLat} onChange={(highLat) => set({ highLat })} hint={t('highLatHint')}
          options={(['auto', 'middle', 'seventh', 'angle'] as const).map((value) => ({ value, label: t(value) }))} />
      </div>
      <h2 className="section">{t('notify')}</h2>
      <div className="group">
        <Toggle label={t('notifyOn')} value={s.notify} onChange={(on) => (on ? void enableReminders(t) : set({ notify: false }))} />
        {s.notify && <>
          <Pick label={t('before')} value={s.notifyBefore} onChange={(notifyBefore) => set({ notifyBefore })} options={[0, 5, 10, 15, 20, 30, 45, 60].map((n) => ({ value: n, label: n ? t('beforeMin', { n }) : t('atTime') }))} />
          {FIVE.map((p) => <Toggle key={p} label={t(p)} value={s.notifyFor[p]} onChange={(on) => set({ notifyFor: { ...s.notifyFor, [p]: on } })} />)}
          <Row label={t('test')} icon="bell" onClick={() => void fire(t('begins', { p: t('dhuhr') }), 'test')} />
        </>}
        {!NATIVE && <Row label={t('toCalendar')} icon="calendar" onClick={() => void exportCalendar(t)} />}
      </div>
      <p className="note">{t(NATIVE ? 'notifyHintApp' : 'notifyHint')}</p>
      <h2 className="section">{t('quran')}</h2>
      <div className="group">
        <Pick label={t('translation')} value={s.translation} options={translationOptions(t('noTranslation'))} onChange={(translation) => set({ translation })} />
        <Pick label={t('reciter')} value={s.reciter} options={reciterOptions(s.lang)} onChange={(reciter) => { stop(); set({ reciter }) }} />
        <Slider label={t('arSize')} value={s.arSize} min={22} max={52} onChange={(arSize) => set({ arSize })} />
        <Slider label={t('trSize')} value={s.trSize} min={13} max={28} onChange={(trSize) => set({ trSize })} />
        <p className="sample"><span className="ar" lang="ar" dir="rtl" style={{ fontSize: s.arSize }}>بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</span><span lang="ru" dir="ltr" style={{ fontSize: s.trSize }}>Во имя Аллаха, Милостивого, Милосердного!</span></p>
      </div>
      <h2 className="section">{t('feel')}</h2>
      <div className="group">
        <Toggle label={t('soundToggle')} value={s.sound} onChange={(sound) => { set({ sound }); tick() }} />
        <Toggle label={t('hapticToggle')} value={s.haptics} onChange={(haptics) => { set({ haptics }); haptic() }} />
      </div>
      <h2 className="section">{t('language')}</h2>
      <div className="group pad"><Segments label={t('language')} value={s.lang} options={[['ru', 'Русский'], ['ar', 'العربية']]} onChange={(lang) => set({ lang })} /></div>
      <h2 className="section">{t('app')}</h2>
      <div className="group">
        {!PREVIEW && !NATIVE && <Row label={t(installed ? 'installed' : 'install')} icon={installed ? 'check' : 'download'} onClick={installed ? undefined : () => setSheet('install')} />}
        <Row label={t('sources')} icon="quran" onClick={() => setSheet('sources')} />
        <Row label={t('wipe')} icon="trash" onClick={() => setSheet('wipe')} />
      </div>
      <p className="note">{t('offlineText')}</p>

      <PlacePicker open={sheet === 'place'} onClose={close} />
      <Sheet title={t('install')} open={sheet === 'install'} onClose={close}><p className="text">{t(isIos ? 'installIos' : 'installOther')}</p></Sheet>
      <Sheet title={t('sources')} open={sheet === 'sources'} onClose={close}>
        <div className="group">{SOURCES.map(([name, url]) => <a key={url} className="row" href={url} target="_blank" rel="noreferrer"><span className="row-main">{name}<small>{new URL(url).host}</small></span><Icon name="right" size={18} /></a>)}</div>
      </Sheet>
      <Sheet title={t('wipe')} open={sheet === 'wipe'} onClose={close}>
        <p className="text">{t('wipeAsk')}</p>
        <button className="btn danger wide" onClick={() => { set({ ...useStore.getInitialState(), onboarded: true, lang: s.lang } as State, true); close() }}>{t('delete')}</button>
        <button className="btn wide" onClick={close}>{t('cancel')}</button>
      </Sheet>
    </div>
  )
}
