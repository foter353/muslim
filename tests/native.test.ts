import { expect, it } from 'vitest'
import { reminders } from '../src/lib/native'
import { useStore } from '../src/lib/store'

const s = { ...useStore.getInitialState(), notify: true }
const now = new Date('2026-12-25T10:00:00Z') // 13:00 в Стамбуле, Зухр в 13:09

it('напоминания: не больше 500, без прошедших и с разными номерами', () => {
  for (const notifyBefore of [0, 10, 60]) {
    const list = reminders(now, { ...s, notifyBefore })
    expect(list.length).toBeLessThanOrEqual(300)
    expect(list.every((x) => x.schedule!.at! > now)).toBe(true)
    expect(new Set(list.map((x) => x.id)).size).toBe(list.length)
    expect(list.every((x) => x.id < 2 ** 31)).toBe(true)
  }
})
it('предупреждение, которое уже опоздало, не ставится, а сам намаз остаётся', () => {
  const [first] = reminders(now, s)
  expect(first.title).toBe('Наступило время намаза: Зухр')
  expect(first.body).toBe('13:09, Стамбул')
})
it('напоминает только о выбранных намазах', () => {
  const list = reminders(now, { ...s, notifyBefore: 0, notifyFor: { fajr: true, dhuhr: false, asr: false, maghrib: false, isha: false } })
  expect(list.length).toBe(29)
  expect(list.every((x) => x.title.endsWith('Фаджр'))).toBe(true)
})
