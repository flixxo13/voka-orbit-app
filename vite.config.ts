import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    plugins: [
      react(), 
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['vokaorbit-icon.svg', 'apple-touch-icon.png', 'licenses/plus-jakarta-sans-OFL.txt'],
        workbox: {
          globPatterns: ['**/*.{js,css,html,woff2}'],
        },
        manifest: {
          name: 'VokaOrbit',
          short_name: 'VokaOrbit',
          description: 'Offline-First Vokabeltrainer mit Orbit-Design',
          theme_color: '#7C3AED',
          background_color: '#0A0A2E',
          lang: 'de',
          icons: [
            {
              src: 'pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any'
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any maskable'
            }
          ]
        }
      })
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      port: 3000,
      host: '0.0.0.0',
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
