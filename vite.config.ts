import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
const base = (process.env.PAGES_BASE_PATH || '').replace(/\/+$/, '') + '/'
export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      scope: base,
      manifest: {
        start_url: base,
        scope: base,
        name: 'Desenreda',
        short_name: 'Desenreda',
        lang: 'es',
        display: 'standalone',
        theme_color: '#101a30',
        background_color: '#101a30',
        icons: [192, 512].map((size) => ({
          src: base + 'icon' + size + '.png',
          sizes: size + 'x' + size,
          type: 'image/png',
        })),
      },
      workbox: { globPatterns: ['**/*.{html,js,css,woff2,jpg,png}'], cleanupOutdatedCaches: true, skipWaiting: true, clientsClaim: true },
    }),
  ],
})
