import { Capacitor } from '@capacitor/core'

/** Просмотр внутри Claude: без service worker, геолокации и звука с других сайтов */
export const PREVIEW = import.meta.env.MODE === 'preview'
/** Приложение Android, собранное через Capacitor */
export const NATIVE = Capacitor.isNativePlatform()
