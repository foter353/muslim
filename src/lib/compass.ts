import { useEffect, useRef, useState } from 'react'
import geomagnetism from 'geomagnetism'
import { NATIVE, PREVIEW } from './platform'

type IosEvent = DeviceOrientationEvent & { webkitCompassHeading?: number; webkitCompassAccuracy?: number }
type Status = 'off' | 'waiting' | 'on' | 'denied' | 'none'

/** Разница между магнитным и географическим севером. Датчики телефона показывают магнитный. */
export const declination = (lat: number, lng: number) => geomagnetism.model(new Date(), { allowOutOfBoundsModel: true }).point([lat, lng]).decl

export const wrap = (d: number) => ((d % 360) + 360) % 360
/** Кратчайший поворот от a к b, от −180 до 180 */
export const turn = (a: number, b: number) => wrap(b - a + 180) - 180

/** Курс верхнего края телефона относительно магнитного севера или null, если датчик не знает, где север */
export function magneticHeading(e: IosEvent, screenAngle: number) {
  if (typeof e.webkitCompassHeading === 'number') return wrap(e.webkitCompassHeading + screenAngle)
  if (e.absolute && e.alpha !== null) return wrap(360 - e.alpha + screenAngle)
  return null
}

export function useCompass(lat: number, lng: number, onHeading: (trueHeading: number) => void) {
  const [status, setStatus] = useState<Status>('off')
  const [accuracy, setAccuracy] = useState<number | null>(null)
  const decl = declination(lat, lng)
  const cb = useRef({ onHeading, decl })
  cb.current = { onHeading, decl }

  const listening = status === 'waiting' || status === 'on'
  useEffect(() => {
    if (!listening) return
    let smooth: number | null = null
    const read = (e: Event) => {
      const raw = magneticHeading(e as IosEvent, screen.orientation?.angle ?? 0)
      if (raw === null) return
      const h = wrap(raw + cb.current.decl)
      smooth = smooth === null ? h : wrap(smooth + turn(smooth, h) * 0.2) // сглаживаем дрожание датчика
      cb.current.onHeading(smooth)
      setStatus('on')
      const acc = (e as IosEvent).webkitCompassAccuracy
      if (acc !== undefined) setAccuracy(acc < 0 ? 180 : Math.round(acc))
    }
    const type = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation'
    addEventListener(type, read)
    const timer = setTimeout(() => setStatus((s) => (s === 'waiting' ? 'none' : s)), 2500)
    return () => { removeEventListener(type, read); clearTimeout(timer) }
  }, [listening])

  /** На iPhone доступ к датчикам можно запросить только из нажатия */
  async function start() {
    try {
      if (PREVIEW) await (await (window as any).claude?.use('permissions'))?.request(['motion'])
      // В приложении Android датчики доступны без запроса
      const ask = !NATIVE && (window.DeviceOrientationEvent as any)?.requestPermission
      if (ask && (await ask.call(DeviceOrientationEvent)) !== 'granted') return setStatus('denied')
      setStatus('waiting')
    } catch { setStatus(PREVIEW ? 'none' : 'denied') }
  }
  return { status, accuracy, decl, start }
}
