import { defineConfig } from '@playwright/test';
import base from './playwright.config';

/**
 * Tiefenprüfung (`npm run e2e:deep`): alle Kurse und Seiten, dauert je nach Rechner 30 bis 60
 * Minuten. Läuft nicht in der CI; Optionen stehen in `e2e/deep/courses.spec.ts`.
 */
export default defineConfig({
  ...base,
  testDir: 'e2e/deep',
  testIgnore: [],
  retries: 0,
  reporter: 'line',
  use: { ...base.use, actionTimeout: 20_000 },
});
