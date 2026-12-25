import { get } from './store'

// Safari на iPhone не поддерживает vibrate(), но даёт тактильный щелчок при переключении системного тумблера
let label: HTMLLabelElement | undefined
function iosTick() {
  if (!label) {
    label = document.createElement('label')
    label.ariaHidden = 'true'
    label.style.display = 'none'
    const input = document.createElement('input')
    input.type = 'checkbox'
    input.setAttribute('switch', '')
    label.append(input)
    document.head.append(label)
  }
  label.click()
}
export function haptic(kind: 'tap' | 'done' = 'tap') {
  if (!get().haptics) return
  if ('vibrate' in navigator) navigator.vibrate(kind === 'done' ? [30, 60, 30, 60, 60] : 12)
  else iosTick()
}

let ctx: AudioContext | undefined
function tone(freq: number, at: number, length: number, volume: number) {
  const c = (ctx ??= new AudioContext())
  if (c.state === 'suspended') void c.resume()
  const [osc, gain, t] = [c.createOscillator(), c.createGain(), c.currentTime + at]
  osc.frequency.value = freq
  gain.gain.setValueAtTime(0, t)
  gain.gain.linearRampToValueAtTime(volume, t + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
  osc.connect(gain).connect(c.destination)
  osc.start(t)
  osc.stop(t + length)
}
export const tick = () => { if (get().sound) tone(660, 0, 0.07, 0.12) }
export const chime = () => { if (get().sound) [523.25, 659.25, 783.99].forEach((f, i) => tone(f, i * 0.16, 1.4, 0.16)) }
