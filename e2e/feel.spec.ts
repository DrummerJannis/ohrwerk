import type { Page } from '@playwright/test';
import { expect, expectNoA11yViolations, test } from './fixtures';
import { unlockAudio } from './helpers';

/**
 * Bedienung wie in einer iOS-App (D-181): Art des Seitenwechsels, echte Schritte im Verlauf mit
 * Scrollstelle, Tabs mit Gedächtnis, Lektion als Blatt, kleiner Titel oben, Blätter zum
 * Herunterziehen und gleitende Segmente.
 */

const root = (page: Page) => page.locator('html');
const title = (page: Page, name: string) => page.getByRole('heading', { level: 1, name });
const historyIndex = (page: Page) =>
  page.evaluate(() => (window.history.state as { idx: number }).idx);
const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

test.describe('Bedienung wie in iOS (D-181)', () => {
  test('tiefer hinein und zurück: Art des Wechsels, ein Schritt im Verlauf, alte Scrollstelle', async ({
    page,
  }) => {
    await page.goto('./#/lernen');
    await expect(title(page, 'Lernen')).toBeVisible();
    const learn = await historyIndex(page);
    // Die letzte Kurszeile, wenn die Liste steht (sie kommt aus der Datenbank).
    const course = page.locator('main a[href^="#/lernen/"]').last();
    await expect(page.locator('main a[href="#/lernen/intervals"]')).toBeVisible();
    await course.evaluate((el) => {
      el.scrollIntoView({ block: 'center', behavior: 'instant' });
    });
    const y = await scrollY(page);
    expect(y).toBeGreaterThan(0);
    await course.click();
    await expect(page.getByRole('link', { name: 'Alle Kurse' })).toBeVisible();
    await expect(root(page)).toHaveAttribute('data-nav', 'forward');
    expect(await historyIndex(page)).toBe(learn + 1);
    await expect.poll(() => scrollY(page)).toBe(0);

    await page.getByRole('link', { name: 'Alle Kurse' }).click();
    await expect(title(page, 'Lernen')).toBeVisible();
    await expect(root(page)).toHaveAttribute('data-nav', 'back');
    // Zurück ist ein echter Schritt im Verlauf, kein neuer Eintrag obendrauf.
    expect(await historyIndex(page)).toBe(learn);
    await expect.poll(() => scrollY(page)).toBe(y);
  });

  test('Lektion kommt als Blatt und geht wieder, ohne den Verlauf zu füllen', async ({ page }) => {
    await page.goto('./#/lernen/intervals');
    await expect(title(page, 'Intervalle')).toBeVisible();
    const course = await historyIndex(page);
    await page.locator('main a[href="#/lernen/intervals/r8-r5-up/1"]').first().click();
    await unlockAudio(page);
    await expect(root(page)).toHaveAttribute('data-nav', 'up');
    await page.getByRole('button', { name: 'Beenden' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Beenden' }).click();
    await expect(title(page, 'Intervalle')).toBeVisible();
    await expect(root(page)).toHaveAttribute('data-nav', 'down');
    expect(await historyIndex(page)).toBe(course);
  });

  test('Tabs merken sich ihre Seite, noch einmal angetippt geht es zum Anfang', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'Die Tab-Leiste gibt es nur am Handy.');
    const tabs = page.getByRole('navigation', { name: 'Hauptnavigation' });
    await page.goto('./#/lernen/intervals');
    await expect(title(page, 'Intervalle')).toBeVisible();
    await expect(
      page.locator('main a[href="#/lernen/intervals/r8-r5-up/1"]').first(),
    ).toBeVisible();
    await tabs.getByRole('link', { name: 'Statistik' }).click();
    await expect(title(page, 'Statistik')).toBeVisible();
    // Zwischen den Tabs wechselt die Seite sofort, ohne Schieben.
    await expect(root(page)).toHaveAttribute('data-nav', 'tab');
    await tabs.getByRole('link', { name: 'Lernen' }).click();
    await expect(title(page, 'Intervalle')).toBeVisible();
    await tabs.getByRole('link', { name: 'Lernen' }).click();
    await expect(title(page, 'Lernen')).toBeVisible();
    await page.evaluate(() => {
      window.scrollTo(0, 400);
    });
    await expect.poll(() => scrollY(page)).toBe(400);
    await tabs.getByRole('link', { name: 'Lernen' }).click();
    await expect.poll(() => scrollY(page)).toBe(0);
    await expect(title(page, 'Lernen')).toBeVisible();
  });

  test('kleiner Titel oben beim Scrollen, mit Zurück-Winkel', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'Am Mac steht der Titel in der Seitenleiste.');
    await page.goto('./#/lernen/intervals');
    await expect(title(page, 'Intervalle')).toBeVisible();
    await expect(
      page.locator('main a[href="#/lernen/intervals/r8-r5-up/1"]').first(),
    ).toBeVisible();
    const bar = page.locator('#kompakter-titel');
    await expect(bar).not.toHaveAttribute('data-collapsed');
    await page.evaluate(() => {
      window.scrollTo(0, 800);
    });
    await expect.poll(() => scrollY(page)).toBe(800);
    await expect(bar).toHaveAttribute('data-collapsed');
    await expect(bar).toContainText('Intervalle');
    await expect(bar).toContainText('Alle Kurse');
    await expectNoA11yViolations(page);
    await bar.locator('[data-compact-back]').click();
    await expect(title(page, 'Lernen')).toBeVisible();
    await expect(root(page)).toHaveAttribute('data-nav', 'back');
    await expect(bar).not.toHaveAttribute('data-collapsed');
  });

  test('Blatt am Handy: kurz gezogen federt es zurück, weit gezogen geht es', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'Nur am Handy erscheinen Dialoge als Blatt.');
    await page.goto('./#/einstellungen');
    await expect(title(page, 'Einstellungen')).toBeVisible();
    await page.keyboard.press('?');
    const dialog = page.getByRole('dialog', { name: 'Tastenkürzel' });
    await expect(dialog).toBeVisible();
    await page.evaluate(() =>
      Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))),
    );
    const handle = await dialog.elementHandle();
    const box = await dialog.getByRole('heading', { name: 'Tastenkürzel' }).boundingBox();
    if (!box) throw new Error('Blatt nicht gefunden');
    const cdp = await page.context().newCDPSession(page);
    const x = box.x + 20;
    const y = box.y + box.height / 2;
    const drag = async (distance: number, steps: number, pause: number) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      for (let i = 1; i <= steps; i++) {
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [{ x, y: y + (distance * i) / steps }],
        });
        await page.waitForTimeout(pause);
      }
    };
    const release = () =>
      cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });

    await drag(60, 6, 30);
    expect(await handle.evaluate((el) => (el as HTMLElement).style.translate)).toMatch(/60/);
    await page.waitForTimeout(150);
    await release();
    await expect(dialog).toBeVisible();
    await expect.poll(() => handle.evaluate((el) => (el as HTMLElement).style.translate)).toBe('');
    // Mitten im Zurückfedern wieder gegriffen: Es bleibt unter dem Finger und geht mit.
    await page.waitForTimeout(60);
    await drag(420, 10, 16);
    await release();
    await expect(dialog).toBeHidden();
    // Die Seite darunter ist danach wieder bedienbar.
    await page.getByRole('radio', { name: '3 Lektionen' }).click();
    await expect(page.getByRole('radio', { name: '3 Lektionen' })).toBeChecked();
  });

  test('Segmente: der Knopf gleitet zur neuen Wahl', async ({ page }) => {
    await page.goto('./#/einstellungen');
    const group = page.getByRole('radiogroup', { name: 'Tagesziel' });
    await expect(group).toBeVisible();
    const thumb = group.locator('.seg-thumb');
    const target = group.getByRole('radio', { name: '3 Lektionen' });
    await target.click();
    await expect(target).toBeChecked();
    const chosen = await target.boundingBox();
    await expect
      .poll(async () => {
        const at = await thumb.boundingBox();
        return at && chosen ? Math.round(at.x - chosen.x) + Math.round(at.y - chosen.y) : null;
      })
      .toBe(0);
  });
});
