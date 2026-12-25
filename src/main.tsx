import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import { App } from './App'
import { NATIVE, PREVIEW } from './lib/platform'
import './styles/app.css'

if (!PREVIEW && !NATIVE) registerSW({ immediate: true })
// Просим браузер не удалять закладки и историю при нехватке места
void navigator.storage?.persist?.().catch(() => {})
createRoot(document.getElementById('root')!).render(<App />)
