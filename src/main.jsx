import { StrictMode } from 'react'
import { SystemBars, SystemBarsStyle, SystemBarType } from '@capacitor/core'
import { createRoot } from 'react-dom/client'
import { platform } from './lib/platform'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// On the website, install the offline helper (service worker) so HABLO can be added to the home screen
// and keeps working with weak internet. The Android and desktop apps already have their files on the device.
if (platform === 'web' && import.meta.env.PROD) {
  import('virtual:pwa-register').then(({ registerSW }) => registerSW({ immediate: true }))
}

// In the Android app, white clock and battery icons on the navy band at the top of the screen.
if (platform === 'android') {
  SystemBars.setStyle({ style: SystemBarsStyle.Dark, bar: SystemBarType.StatusBar }).catch(() => {})
}
