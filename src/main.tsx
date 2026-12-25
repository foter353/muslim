import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import { App } from './App'
import { PREVIEW } from './lib/audio'
import './styles/app.css'

if (!PREVIEW) registerSW({ immediate: true })
// Просим браузер не удалять закладки и историю при нехватке места
void navigator.storage?.persist?.().catch(() => {})
createRoot(document.getElementById('root')!).render(<App />)
