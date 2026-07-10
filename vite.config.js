import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/MorningRoutine/',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/apple-touch-icon.png'],
      manifest: {
        name: 'Morgenroutine',
        short_name: 'Morgen',
        description: 'Miracle Morning – die S.A.V.E.R.S.-Routine, privat auf deinem Gerät.',
        lang: 'de',
        start_url: '/MorningRoutine/',
        scope: '/MorningRoutine/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#F7F7FB',
        theme_color: '#F7F7FB',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,ico}'],
      },
    }),
  ],
})
