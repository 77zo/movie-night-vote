import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,woff2}'],
        navigateFallbackDenylist: [/^\/api\.php/],
      },
      manifest: {
        name: "Tonight's Film · فيلم الليلة",
        short_name: "Tonight's Film",
        theme_color: '#173e30',
        display: 'standalone',
        icons: [192, 512].map((n) => ({
          src: '/icon-' + n + '.png',
          sizes: n + 'x' + n,
          type: 'image/png',
        })),
      },
    }),
  ],
  server: { proxy: { '/api.php': 'http://127.0.0.1:8000' } },
  test: { environment: 'jsdom', include: ['tests/*.test.jsx'] },
});
