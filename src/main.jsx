import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Capacitor } from '@capacitor/core'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// On the website, install the offline helper (service worker) so HABLO can be added to the home screen
// and keeps working with weak internet. The Android and desktop apps already have their files on the device.
if (!Capacitor.isNativePlatform() && window.location.protocol.startsWith('http') && import.meta.env.PROD) {
  import('virtual:pwa-register').then(({ registerSW }) => registerSW({ immediate: true }))
}
