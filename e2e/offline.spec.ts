import { readdirSync } from 'node:fs';
import type { BrowserContext, Page } from '@playwright/test';
import { isSkippedInterFile } from '../src/ui/theme/fallback-font';
import { expect, mainNav, test } from './fixtures';
import {
  answerAllCorrectly,
  skipHearing,
  summaryHeading,
  unlockAudio,
  useDebugMode,
} from './helpers';

/**
 * Alles, was der Service Worker vorab speichern soll: Code, Stile, Symbole, Klavier-Samples und
 * die Teile der Ersatzschrift Inter, deren Zeichen die App zeigt. Die übrigen Teile (Kyrillisch …)
 * nicht: Keine Seite braucht sie (D-180, fallback-font.ts).
 */
function precachedFiles(): string[] {
  const assets = readdirSync('dist/assets')
    .filter((f) => /\.(js|css|woff2)$/.test(f))
    .filter((f) => !isSkippedInterFile(f))
    .map((f) => `assets/${f}`);
  const samples = readdirSync('dist/samples/piano')
    .filter((f) => f.endsWith('.mp3'))
    .map((f) => `samples/piano/${f}`);
  return [...assets, ...samples, 'manifest.webmanifest', 'favicon.svg', 'pwa-192x192.png'];
}

/** Erstes Laden mit Netz: Service Worker installieren und die Seite übernehmen lassen. */
async function installAndGoOffline(page: Page, context: BrowserContext) {
  await page.goto('./');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
    .toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Start' })).toBeVisible();
}

test.describe('Offline (PWA)', () => {
  test.use({ serviceWorkers: 'allow' });
  useDebugMode();

  test.afterEach(async ({ context }) => {
    await context.setOffline(false);
  });

  test('jede Datei der App kommt ohne Netz aus dem Speicher', async ({ page, context }) => {
    await installAndGoOffline(page, context);
    const files = precachedFiles();
    for (const subset of ['latin', 'extra', 'greek', 'vietnamese']) {
      expect(files.some((f) => f.startsWith(`assets/inter-${subset}-opsz-`))).toBe(true);
    }
    expect(files.length).toBeGreaterThan(40);
    const failed = await page.evaluate(async (urls) => {
      const bad: string[] = [];
      for (const url of urls) {
        try {
          const response = await fetch(url);
          if (!response.ok) bad.push(`${url}: ${String(response.status)}`);
        } catch {
          bad.push(`${url}: kein Netz`);
        }
      }
      return bad;
    }, files);
    expect(failed).toEqual([]);
  });

  test('Lektion mit Klavier, Notenbild und Statistik ohne Netz', async ({
    page,
    context,
    consoleErrors,
  }) => {
    test.setTimeout(120_000);
    await installAndGoOffline(page, context);

    // Klavier-Samples kommen aus dem Speicher, nicht vom Synth-Ersatz.
    await page.goto('./#/sound-check');
    await page
      .getByRole('dialog', { name: 'Ton einschalten' })
      .getByRole('button', { name: 'Tippe zum Starten' })
      .click();
    await expect(page.getByText('alle 30 geladen')).toBeVisible({ timeout: 20_000 });

    // Eine ganze Lektion, gespeichert in der Datenbank.
    await page.goto('./#/lernen/intervals/r8-r5-up/1');
    await page.reload();
    await unlockAudio(page);
    await skipHearing(page);
    await answerAllCorrectly(page);
    await expect(summaryHeading(page)).toHaveText(/^(Bestanden|Geschafft)$/);

    // Das Notenbild steckt in einem nachgeladenen Teil.
    await page.goto('./#/gestaltung');
    await expect(page.getByRole('img', { name: /Violinschlüssel/ }).locator('svg')).toBeVisible();

    await mainNav(page).getByRole('link', { name: 'Statistik' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Statistik' })).toBeVisible();
    await expect(page.getByText('Oktave und Quinte · Kennenlernen')).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });
});
