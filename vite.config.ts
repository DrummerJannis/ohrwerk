import { readFileSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vite';
import { launchScreens } from './scripts/launch-screens';
import { INTER_SKIPPED_SUBSETS } from './src/ui/theme/fallback-font';
import { THEME_COLORS } from './src/ui/theme/theme-colors';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
  version: string;
};

// Auf GitHub Pages liegt die App unter /<repo-name>/. Der Workflow setzt BASE_PATH.
const base = process.env.BASE_PATH ?? '/';

// Grund im dunklen Design (--canvas): Leiste und Startbildschirm unter Android.
const THEME_COLOR = THEME_COLORS.dark;

export default defineConfig({
  base,
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __BUILD_DATE__: JSON.stringify(new Date().toISOString().slice(0, 10)),
    // Eindeutig je Build: Eine unterbrochene Lektion geht nur in derselben Version weiter (D-163).
    __BUILD_ID__: JSON.stringify(
      `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    ),
  },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  plugins: [
    react(),
    tailwindcss(),
    // Startbilder der installierten App am iPhone und iPad (D-185).
    launchScreens(THEME_COLORS),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'favicon.ico', 'apple-touch-icon-180x180.png'],
      manifest: {
        id: base,
        name: 'Ohrwerk – Gehörbildung',
        short_name: 'Ohrwerk',
        description: 'Gehörbildung vom ersten Ton bis zur Aufnahmeprüfung.',
        lang: 'de',
        dir: 'ltr',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'any',
        background_color: THEME_COLOR,
        theme_color: THEME_COLOR,
        categories: ['education', 'music'],
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest,mp3,woff2}'],
        // Inter ist nur die Ersatzschrift für Geräte ohne Apples Systemschrift (D-180). Vorab
        // liegen die Teile, deren Zeichen die App zeigt, damit sie schon nach dem ersten Besuch
        // überall offline läuft. Die übrigen (Kyrillisch …) kämen erst beim ersten Abruf in den
        // Speicher; ein Test hält die Liste aktuell (fallback-font.ts). Die Startbilder (D-185)
        // holt iOS selbst beim Hinzufügen zum Home-Bildschirm, sie brauchen keinen Platz darin.
        globIgnores: [
          ...INTER_SKIPPED_SUBSETS.map((subset) => `**/inter-${subset}-opsz-*.woff2`),
          'launch/**',
        ],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => /\/assets\/inter-[^/]*\.woff2$/.test(url.pathname),
            handler: 'CacheFirst',
            options: { cacheName: 'ohrwerk-schrift', expiration: { maxEntries: 20 } },
          },
        ],
        cleanupOutdatedCaches: true,
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
      },
      devOptions: { enabled: false },
    }),
  ],
  build: {
    target: 'es2022',
    sourcemap: true,
    // VexFlow samt eingebetteter Notenschrift (Bravura, Academico) ist ein eigener, nachgeladener
    // Teil von gut 1 MB. Er wird nur geladen, wenn ein Notenbild gebraucht wird.
    chunkSizeWarningLimit: 1100,
  },
});
