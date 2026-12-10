import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { fileURLToPath, URL } from 'node:url'

const base = process.env.VITE_BASE_PATH || '/'

// https://vite.dev/config/
export default defineConfig({
  logLevel: 'error',
  base,
  plugins: [
    react(),
    VitePWA({
      // 'prompt': a new version waits until the user reloads (UpdatePrompt.jsx)
      // instead of force-reloading open tabs, which could lose unsaved notes.
      registerType: 'prompt',
      // Registered from src/main.jsx (bundled = same-origin, CSP-safe). No
      // inline/injected registration script.
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'GM/OS — The Game Master OS',
        short_name: 'GM/OS',
        description: 'Keep your whole tabletop campaign in one place and run your sessions — NPCs, locations, prep, notes, initiative, dice, and a live battle map.',
        theme_color: '#0a0a0a',
        background_color: '#0a0a0a',
        display: 'standalone',
        orientation: 'any',
        categories: ['games', 'productivity', 'entertainment'],
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // No skipWaiting/clientsClaim: in 'prompt' mode the new worker waits for
        // the user's Reload (UpdatePrompt calls updateServiceWorker(true)).
        // index.html is NOT precached: pages are fetched network-first, so a
        // fresh visit always gets the latest build instead of the cached one
        // (the old cache-first shell showed the previous version until reload).
        // Hashed assets stay precached, so an open tab keeps working after a deploy.
        globPatterns: ['**/*.{js,css,svg,png,ico,woff2,webmanifest}'],
        navigateFallback: null,
        runtimeCaching: [
          {
            // App pages: network first, cached copy only when offline. Keep
            // sitemap/rss/api/edge functions off this route.
            urlPattern: ({ request, url }) => request.mode === 'navigate'
              && !/^\/(api|functions)\//.test(url.pathname) && !/\.xml$/.test(url.pathname),
            handler: 'NetworkFirst',
            options: { cacheName: 'gmos-pages', networkTimeoutSeconds: 4, expiration: { maxEntries: 30 } },
          },
        ],
        cleanupOutdatedCaches: true,
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
      },
      devOptions: { enabled: false },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        // Split big, rarely-changing libraries out of the entry chunk so it
        // shrinks and the vendor chunks stay cached across deploys. Only
        // libraries every visit needs are grouped here; page-only libraries
        // (recharts, markdown, ...) already live in their lazy page chunks.
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (/node_modules[\\/](@supabase|iceberg-js)[\\/]/.test(id)) return 'vendor-supabase';
          if (/node_modules[\\/](react-router|react-router-dom|@remix-run)[\\/]/.test(id)) return 'vendor-router';
          if (/node_modules[\\/](react-dom|scheduler)[\\/]/.test(id)) return 'vendor-react-dom';
          return undefined;
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  // react-draggable (via react-grid-layout) reads process.env.DRAGGABLE_DEBUG in
  // its drag handlers; `process` is undefined in the browser, so without this it
  // throws on drag-start and the dashboard widgets won't move. Define it away.
  define: {
    'process.env.DRAGGABLE_DEBUG': 'false',
  },
  optimizeDeps: {
    esbuildOptions: {
      define: { 'process.env.DRAGGABLE_DEBUG': 'false' },
    },
  },
})
