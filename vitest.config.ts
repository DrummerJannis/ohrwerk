import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { configDefaults, defineConfig } from 'vitest/config';

// Datumslogik (Streak, Tagesziel, Wochen) läuft in deutscher Zeit, mit Sommerzeit-Umstellung.
// Wer eine andere Zone prüfen will, setzt TZ selbst (z. B. TZ=Pacific/Auckland npm test).
process.env.TZ ??= 'Europe/Berlin';

export default defineConfig({
  plugins: [react()],
  define: {
    __APP_VERSION__: JSON.stringify('0.0.0-test'),
    __BUILD_DATE__: JSON.stringify('2026-01-01'),
    __BUILD_ID__: JSON.stringify('test-build'),
  },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'jsdom',
    // Dazu die Bausteine des Builds (scripts/), z. B. die Startbilder (D-185).
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts'],
    // Audio-Tests laufen im echten Browser (vitest.browser.config.ts).
    exclude: [...configDefaults.exclude, 'src/**/*.browser.test.ts'],
    setupFiles: ['./src/test/setup.ts'],
    restoreMocks: true,
    // Als Text gelesen (?raw): tokens.css im Kontrasttest, die Schriftregeln von Inter im Test der
    // Ersatzschrift (fallback-font.test.ts).
    css: { include: [/tokens\.css/, /@fontsource-variable\/inter\/opsz\.css/] },
  },
});
