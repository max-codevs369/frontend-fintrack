import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      injectManifest: { globPatterns: ['**/*.{js,css,html,png,svg,woff2}'] },
      manifest: {
        id: '/',
        name: 'FinTrack Money',
        short_name: 'FinTrack',
        description: 'Catat pemasukan, pengeluaran, anggaran, dan target tabungan dengan mudah.',
        lang: 'id',
        theme_color: '#059669',
        background_color: '#f8fafc',
        start_url: '/dashboard',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        categories: ['finance', 'productivity'],
        icons: [
          { src: '/wallet-icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/wallet-icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/wallet-icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Catat transaksi', short_name: 'Catat', url: '/dashboard?add=1', icons: [{ src: '/wallet-icon-192.png', sizes: '192x192' }] },
          { name: 'Riwayat', short_name: 'Riwayat', url: '/dashboard?tab=transactions', icons: [{ src: '/wallet-icon-192.png', sizes: '192x192' }] },
        ],
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/recharts') || id.includes('node_modules/d3-') || id.includes('node_modules/victory')) return 'charts';
          if (id.includes('node_modules/@fortawesome')) return 'icons';
          if (id.includes('node_modules/react') || id.includes('node_modules/scheduler')) return 'react';
          return undefined;
        },
      },
    },
  },
});
