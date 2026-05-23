import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['hubEats.svg', 'favicon.svg'],
      workbox: {
        // Bypass cache pour les routes API (toujours fetch)
        navigateFallbackDenylist: [/^\/api\//, /^\/ws/],
        runtimeCaching: [
          {
            // Images MinIO et CDN : cache long
            urlPattern: ({ url }) => url.hostname.includes('minio') || url.hostname.includes('cdn'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'hubeats-images',
              expiration: { maxEntries: 200, maxAgeSeconds: 30 * 24 * 60 * 60 },
            },
          },
          {
            // Google Fonts
            urlPattern: ({ url }) => url.hostname === 'fonts.gstatic.com' || url.hostname === 'fonts.googleapis.com',
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts',
              expiration: { maxEntries: 30, maxAgeSeconds: 365 * 24 * 60 * 60 },
            },
          },
        ],
      },
      manifest: {
        name: 'HubEats Back-office',
        short_name: 'HubEats',
        description: 'Back-office HubEats — gestion menu, commandes, stocks et pilotage en temps réel.',
        theme_color: '#009246',
        background_color: '#FFFFFF',
        display: 'standalone',
        orientation: 'any',
        scope: '/',
        start_url: '/',
        lang: 'fr-MA',
        categories: ['business', 'food', 'productivity'],
        icons: [
          {
            src: '/hubEats.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
          },
          {
            src: '/hubEats.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'maskable',
          },
        ],
      },
      devOptions: {
        enabled: false, // pas en dev pour éviter le cache pendant le dev
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
  },
});
