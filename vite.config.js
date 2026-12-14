import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Relative paths so the same build works on a website and inside the Android app.
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    // Installable web app that keeps working offline. Registered in main.jsx (website only, not the Android app).
    VitePWA({
      injectRegister: false,
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'HABLO',
        short_name: 'HABLO',
        description: 'Learn. Progress. Succeed. English through HABLO fables.',
        lang: 'en',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#14532d',
        theme_color: '#14532d',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Do not cache the Supabase library chunk until it is needed.
        globPatterns: ['**/*.{js,css,html,svg,png}'],
        globIgnores: ['**/dist-*.js'],
        navigateFallback: 'index.html',
      },
    }),
  ],
})
