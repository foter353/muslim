import { useEffect, useMemo, useState } from 'react'
import { countries, locate, searchCities } from '../lib/cities'
import { haptic } from '../lib/feedback'
import { placeName, useT } from '../lib/i18n'
import { set, useStore, type Place } from '../lib/store'
import { toast } from '../lib/toast'
import { Icon } from './Icon'
import { Sheet } from './kit'

export function useLocate(onDone?: () => void) {
  const t = useT()
  const [busy, setBusy] = useState(false)
  async function run() {
    setBusy(true)
    try { set({ place: await locate() }); onDone?.() }
    catch (e) { toast(t((e as GeolocationPositionError).code === 1 ? 'geoDenied' : 'geoFail'), undefined, 7000) }
    finally { setBusy(false) }
  }
  return { busy, run }
}

export function PlacePicker({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT()
  const { lang, place } = useStore()
  const [q, setQ] = useState('')
  const [cc, setCc] = useState('')
  const [list, setList] = useState<Place[] | null | 'error'>(null)
  const [codes, setCodes] = useState<string[]>([])
  const gps = useLocate(onClose)
  const region = useMemo(() => new Intl.DisplayNames([lang], { type: 'region' }), [lang])

  useEffect(() => { if (open) countries().then(setCodes, () => setList('error')) }, [open])
  useEffect(() => {
    if (!open) return
    let live = true
    searchCities(q, cc).then((r) => live && setList(r), () => live && setList('error'))
    return () => { live = false }
  }, [open, q, cc])
  const options = useMemo(() => codes.map((c) => [c, region.of(c) ?? c]).sort((a, b) => a[1].localeCompare(b[1], lang)), [codes, region, lang])

  return (
    <Sheet title={t('place')} open={open} onClose={onClose}>
      <button className="btn gold" disabled={gps.busy} onClick={() => { haptic(); void gps.run() }}><Icon name="locate" size={20} />{t(gps.busy ? 'detecting' : 'detect')}</button>
      <div className="fields">
        <label className="field"><Icon name="search" size={20} /><input id="city" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('searchCity')} aria-label={t('searchCity')} autoComplete="off" /></label>
        <label className="field"><select id="country" value={cc} onChange={(e) => setCc(e.target.value)} aria-label={t('country')}>
          <option value="">{t('allCountries')}</option>
          {options.map(([c, name]) => <option key={c} value={c}>{name}</option>)}
        </select></label>
      </div>
      {list === null && <p className="note">{t('loading')}</p>}
      {list === 'error' && <p className="note">{t('loadFail')}</p>}
      {Array.isArray(list) && !list.length && <p className="note">{t('nothing')}</p>}
      {Array.isArray(list) && list.length > 0 && (
        <div className="group">
          {list.map((p) => (
            <button key={`${p.lat}${p.lng}`} className="row" onClick={() => { haptic(); set({ place: p }); onClose() }}>
              <span className="row-main">{placeName(p, lang)}<small>{region.of(p.cc) ?? p.cc}</small></span>
              {p.lat === place.lat && p.lng === place.lng && <Icon name="check" size={20} />}
            </button>
          ))}
        </div>
      )}
    </Sheet>
  )
}
