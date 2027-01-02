import type { CDPSession, Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { seedStats } from './stats-seed';

/** Die Statistik mit Übungsgeschichte; das Wochendiagramm der Übersicht mittig im Bild. */
async function weekChart(page: Page): Promise<Locator> {
  await page.goto('./#/statistik');
  await expect(page.getByRole('heading', { name: 'Deine Woche' })).toBeVisible();
  await seedStats(page);
  await page.reload();
  const plot = page.getByRole('tabpanel', { name: 'Überblick' }).locator('[data-chart]').first();
  await expect(plot).toBeAttached();
  await plot.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  return plot;
}

/** Was die Anzeige über dem Diagramm für Säule `i` sagen muss: wie die Zeile der Tabelle. */
function rowText(plot: Locator, i: number): Promise<string> {
  return plot.evaluate((el, index) => {
    const row = el.nextElementSibling?.querySelectorAll('tbody tr')[index];
    return `${row?.querySelector('th')?.textContent ?? ''}: ${row?.querySelector('td')?.textContent ?? ''}`;
  }, i);
}

/** Mitte der Säule `i` (7 Säulen) und eine Höhe im Diagramm. */
async function spots(plot: Locator) {
  const box = await plot.boundingBox();
  if (!box) throw new Error('Kein Diagramm');
  return {
    box,
    x: (i: number) => box.x + (box.width / 7) * (i + 0.5),
    y: box.y + box.height * 0.6,
  };
}

function finger(cdp: CDPSession) {
  const at = (type: 'touchStart' | 'touchMove', x: number, y: number) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [{ x, y }] });
  return {
    down: (x: number, y: number) => at('touchStart', x, y),
    move: (x: number, y: number) => at('touchMove', x, y),
    up: () => cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }),
  };
}

test.describe('Statistik mit dem Finger ablesen (D-188)', () => {
  test('Antippen, Entlangfahren und Halten zeigen den Wert; senkrecht scrollt die Seite', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'Mit dem Finger geht es am Handy.');
    const plot = await weekChart(page);
    const callout = plot.locator('[data-chart-callout]');
    const touch = finger(await page.context().newCDPSession(page));
    const { box, x, y } = await spots(plot);
    await expect(callout).toHaveCount(0);

    // Antippen zeigt den Wert, noch einmal Antippen nimmt ihn weg.
    await touch.down(x(2), y);
    await touch.up();
    await expect(callout).toHaveText(await rowText(plot, 2));
    await touch.down(x(2) + 3, y + 2);
    await touch.up();
    await expect(callout).toHaveCount(0);

    // Seitlich entlang wandert die Anzeige mit; die Seite bleibt dabei stehen.
    const scrolled = await page.evaluate(() => window.scrollY);
    await touch.down(x(0), y);
    for (let step = 1; step <= 12; step++) {
      await touch.move(x(0) + ((x(6) - x(0)) * step) / 12, y + (step % 3));
      await page.waitForTimeout(16);
      if (step === 6) await expect(callout).toHaveText(await rowText(plot, 3));
    }
    await touch.up();
    await expect(callout).toHaveText(await rowText(plot, 6));
    expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);
    // Am rechten Rand bleibt sie ganz im Diagramm.
    const edge = await callout.boundingBox();
    expect(edge && edge.x + edge.width).toBeLessThanOrEqual(box.x + box.width + 0.5);
    expect(edge?.x).toBeGreaterThanOrEqual(box.x - 0.5);

    // Woanders tippen nimmt sie weg.
    const heading = await page.getByRole('heading', { name: 'Deine Woche' }).boundingBox();
    if (!heading) throw new Error('Keine Überschrift');
    await touch.down(heading.x + 10, heading.y + heading.height / 2);
    await touch.up();
    await expect(callout).toHaveCount(0);

    // Liegen gelassen zeigt sie den Wert schon vor dem Loslassen.
    await touch.down(x(5), y);
    await expect(callout).toHaveText(await rowText(plot, 5));
    await touch.up();
    await expect(callout).toHaveText(await rowText(plot, 5));
    await touch.down(heading.x + 10, heading.y + heading.height / 2);
    await touch.up();

    // Senkrecht über dem Diagramm gewischt scrollt die Seite und zeigt nichts.
    const before = await page.evaluate(() => window.scrollY);
    await touch.down(x(3), y);
    for (let step = 1; step <= 12; step++) {
      await touch.move(x(3) + step * 0.5, y - step * 14);
      await page.waitForTimeout(16);
    }
    await touch.up();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before + 50);
    await expect(callout).toHaveCount(0);
  });

  test('mit der Maus beim Darüberfahren wie bisher', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'Die Maus gibt es am Mac.');
    const plot = await weekChart(page);
    const callout = plot.locator('[data-chart-callout]');
    const { box, x, y } = await spots(plot);
    await page.mouse.move(x(1), y);
    await expect(callout).toHaveText(await rowText(plot, 1));
    await page.mouse.move(x(4), y);
    await expect(callout).toHaveText(await rowText(plot, 4));
    // Ein Klick wählt nichts aus: Weg mit der Maus, weg mit der Anzeige.
    await page.mouse.down();
    await page.mouse.up();
    await page.mouse.move(box.x + box.width + 200, box.y - 200);
    await expect(callout).toHaveCount(0);
  });
});
