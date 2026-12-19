import { expect, test } from './fixtures';

/**
 * Wächter für „Start < 2 s“ (Phase 13): misst die größte sichtbare Darstellung (LCP) der
 * Startseite. Ohne Drosselung liegt sie lokal bei etwa 0,2 s; die Grenze lässt CI-Rechnern
 * reichlich Luft und schlägt erst an, wenn der Start spürbar langsamer geworden ist.
 */
test('Startseite steht in unter 2 Sekunden', async ({ page, consoleErrors }) => {
  await page.goto('./');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Willkommen bei Ohrwerk' }),
  ).toBeVisible();
  const lcp = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        new PerformanceObserver((list) => {
          resolve(list.getEntries().at(-1)?.startTime ?? Number.POSITIVE_INFINITY);
        }).observe({ type: 'largest-contentful-paint', buffered: true });
      }),
  );
  expect(lcp).toBeLessThan(2000);
  expect(consoleErrors).toEqual([]);
});
