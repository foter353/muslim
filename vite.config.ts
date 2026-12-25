import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(({ mode }) => ({
  base: './', // относительные пути: приложение можно положить в любую папку сайта
  build: { target: 'es2022', outDir: mode === 'preview' ? 'dist-preview' : 'dist' },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: null,
      disable: mode === 'preview',
      manifest: {
        name: 'Нур: намаз, Коран, зикр', short_name: 'Нур', lang: 'ru', description: 'Время намаза, полный Коран с переводом, Кибла и тасбих',
        start_url: './', scope: './', display: 'standalone', orientation: 'portrait', background_color: '#140b04', theme_color: '#2b1706', categories: ['lifestyle', 'education'],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Сразу сохраняются приложение, арабский текст, основной перевод и города; остальные переводы — при первом открытии
        globPatterns: ['**/*.{js,css,html,woff2,png,svg}', 'quran/{ar,ar-clean,ru.kuliev}.json', 'cities.json'],
        maximumFileSizeToCacheInBytes: 5e6,
        runtimeCaching: [
          { urlPattern: ({ url }) => url.pathname.includes('/quran/'), handler: 'CacheFirst', options: { cacheName: 'translations' } },
          // Аудио попадает в кэш только по кнопке «Скачать»: здесь его лишь читаем (плеер просит файл по частям)
          { urlPattern: ({ url }) => url.host === 'everyayah.com', handler: 'CacheFirst', options: { cacheName: 'audio', rangeRequests: true, cacheableResponse: { statuses: [299] }, matchOptions: { ignoreVary: true } } },
        ],
      },
    }),
  ],
}))
