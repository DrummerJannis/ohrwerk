import type { Page } from '@playwright/test';
import { expect, expectNoA11yViolations, test } from './fixtures';
import { passDayMoment, unlockAudio, useDebugMode } from './helpers';

useDebugMode();

/**
 * Tippt den gesuchten Akkord (der Debug-Schalter markiert ihn mit `data-correct`) und wartet,
 * bis der Zähler weiterspringt.
 */
async function pickTarget(page: Page) {
  const count = page.locator('[data-chord-count]');
  const before = (await count.textContent()) ?? '';
  await page.locator('[data-chord-palette] button[data-correct]').click();
  await expect(count).not.toHaveText(before);
}

/** Tippt bis zum Ende, über „Weiter“ nach jeder Zeile. */
async function pickToEnd(page: Page) {
  const done = page.locator('[data-chord-done]');
  const rowDone = page.locator('[data-chord-row-done]');
  const next = page
    .locator('[data-chord-done], [data-chord-row-done], [data-chord-palette] button[data-correct]')
    .first();
  for (let guard = 0; guard < 60; guard++) {
    await next.waitFor();
    if ((await done.count()) > 0) return;
    if ((await rowDone.count()) > 0) {
      await page.getByRole('button', { name: 'Weiter' }).click();
      await expect(rowDone).toHaveCount(0);
      continue;
    }
    await pickTarget(page);
  }
  throw new Error('Begleitung nicht zu Ende gesetzt');
}

/** Hält mehrere Tasten zugleich wie mit mehreren Fingern und lässt sie wieder los. */
async function grab(page: Page, notes: readonly number[]) {
  await page.evaluate((midis) => {
    midis.forEach((midi, i) => {
      const key = document.querySelector(`[data-midi="${String(midi)}"]`);
      key?.dispatchEvent(
        new PointerEvent('pointerdown', { pointerId: 40 + i, pointerType: 'touch', bubbles: true }),
      );
    });
    midis.forEach((midi, i) => {
      const key = document.querySelector(`[data-midi="${String(midi)}"]`);
      key?.dispatchEvent(
        new PointerEvent('pointerup', { pointerId: 40 + i, pointerType: 'touch', bubbles: true }),
      );
    });
  }, notes);
}

test.describe('Liederbuch: Begleiten', () => {
  test('vom Lied zur Begleitung: heraushören, aus dem Kopf, neue Tonart', async ({
    page,
    consoleErrors,
  }) => {
    await page.goto('./#/ueben/lieder/mary');
    await expect(page.getByRole('heading', { level: 2, name: 'Begleiten' })).toBeVisible();
    await page.getByRole('link', { name: /^Akkorde heraushören/ }).click();
    await expect(page).toHaveURL(/lieder\/mary\/akkorde\/heraushoeren\?tonart=C$/);
    await unlockAudio(page);
    await expect(page.getByText('Mary Had a Little Lamb · C-Dur')).toBeVisible();
    const count = page.locator('[data-chord-count]');
    await expect(count).toHaveText('0/5');
    await expect(page.locator('[data-chord-position]')).toHaveText('Zeile 1 von 2');
    await expect(page.locator('[data-chord-slots] li')).toHaveCount(3);

    // Leertaste hört an und hält an, wie in den Lektionen.
    const listen = page.locator('[data-chord-listen]');
    await page.keyboard.press(' ');
    await expect(listen).toHaveText('Anhalten');
    await page.keyboard.press(' ');
    await expect(listen).toHaveText('Zeile anhören');

    // Falscher Akkord über die Taste 2 (F), dann die Hilfe: Der gesuchte ist markiert.
    await page.keyboard.press('2');
    await expect(page.locator('[data-chord-message]')).toHaveAttribute(
      'data-chord-message',
      'wrong',
    );
    await expect(count).toHaveText('0/5');
    await page.locator('[data-chord-hint]').click();
    await expect(page.locator('[data-chord-message]')).toHaveText(
      'Der gesuchte Akkord ist markiert.',
    );
    await expect(page.locator('[data-chord-hint]')).toBeDisabled();
    await expect(page.locator('[data-chord-value="I"]')).toContainText('gesucht');

    // Richtig über die Taste 1: Feld gefüllt, Griff steht da.
    await page.keyboard.press('1');
    await expect(count).toHaveText('1/5');
    await expect(page.locator('[data-chord-slots] [data-slot="found"]')).toHaveCount(1);
    await expect(page.locator('[data-chord-grip]')).toHaveText('Griff für C: C – E – G');

    // Zeile zu Ende: Pause mit „Weiter“ im Fokus, Enter geht weiter.
    await pickTarget(page);
    await pickTarget(page);
    await expect(page.locator('[data-chord-row-done]')).toContainText('Zeile 1 geschafft');
    await expect(page.getByRole('button', { name: 'Weiter' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-chord-position]')).toHaveText('Zeile 2 von 2');
    await pickToEnd(page);

    const done = page.locator('[data-chord-done]');
    await expect(done).toContainText('Akkorde zu „Mary Had a Little Lamb“ herausgehört');
    await expect(page.locator('[data-chord-result]')).toHaveText('1 Fehler · 1 Hilfe');
    const sheet = page.locator('[data-chord-sheet] li');
    await expect(sheet).toHaveCount(2);
    await expect(sheet.first()).toContainText('Zeile 1');
    await expect(sheet.first()).toContainText('G');

    // Aus dem Kopf: nur die Melodie, ohne Pause zwischen den Zeilen.
    const toPlay = page.getByRole('link', { name: 'Jetzt aus dem Kopf begleiten' });
    await expect(toPlay).toBeFocused();
    await toPlay.click();
    await passDayMoment(page);
    await expect(page).toHaveURL(/akkorde\/aus-dem-kopf\?tonart=C$/);
    await expect(page.locator('[data-chord-listen]')).toHaveText('Melodie anhören');
    await expect(page.locator('[data-chord-message]')).toContainText('Du hörst nur die Melodie');
    await pickTarget(page);
    await pickTarget(page);
    await pickTarget(page);
    await expect(page.locator('[data-chord-row-done]')).toHaveCount(0);
    await pickToEnd(page);
    await expect(done).toContainText('aus dem Kopf begleitet');
    await expect(done).toContainText('Die Begleitung sitzt');

    // Nächste Tonart: G-Dur.
    await page.getByRole('link', { name: 'In G-Dur begleiten' }).click();
    await passDayMoment(page, 'goal');
    await expect(page.getByText('Mary Had a Little Lamb · G-Dur')).toBeVisible();
    await expect(page.locator('[data-chord-count]')).toHaveText('0/5');

    // Liedseite: Meilenstein erreicht, Bestwert in C-Dur.
    await page.getByRole('button', { name: 'Zurück zum Lied' }).click();
    await expect(page).toHaveURL(/lieder\/mary\?tonart=G$/);
    const milestones = page.locator('[data-song-milestones]');
    const accompanied = milestones.locator('li', { hasText: 'Begleitung sitzt' });
    await expect(accompanied).toContainText('erreicht');
    await expect(accompanied).toContainText('In C-Dur');
    // Der letzte Schritt kommt noch: im Takt begleiten (D-141).
    await expect(milestones.locator('li').last()).toContainText('Im Takt begleitet');
    await expect(milestones.locator('li').last()).not.toContainText('erreicht');
    await page.getByLabel('Tonart').selectOption('C');
    await expect(page.getByRole('link', { name: /^Aus dem Kopf begleiten/ })).toContainText(
      'Begleitung sitzt in C-Dur',
    );

    // Übersicht: Stand des Liedes mit Begleitung.
    await page.goto('./#/ueben/lieder');
    await expect(page.getByRole('link', { name: /^Mary Had a Little Lamb/ })).toContainText(
      'Begleitung sitzt',
    );
    expect(consoleErrors).toEqual([]);
  });

  test('Aus dem Kopf: nach zwei falschen Akkorden ist der richtige markiert', async ({
    page,
    consoleErrors,
  }) => {
    await page.goto('./#/ueben/lieder/merry/akkorde/aus-dem-kopf');
    await unlockAudio(page);
    const wrong = page.locator('[data-chord-palette] button:not([data-correct])');
    await wrong.nth(0).click();
    await expect(page.locator('[data-chord-message]')).toContainText('Nicht ganz');
    await wrong.nth(1).click();
    await expect(page.locator('[data-chord-message]')).toContainText(
      'Der gesuchte Akkord ist markiert',
    );
    await expect(page.locator('[data-chord-palette] button[data-correct]')).toContainText(
      'gesucht',
    );
    await pickToEnd(page);
    await expect(page.locator('[data-chord-result]')).toHaveText('2 Fehler · 1 Hilfe');
    await expect(page.locator('[data-chord-done]')).toContainText('Fast geschafft');
    // „Noch einmal“ beginnt von vorn.
    await page.getByRole('button', { name: 'Noch einmal' }).click();
    await passDayMoment(page);
    await expect(page.locator('[data-chord-done]')).toHaveCount(0);
    await expect(page.locator('[data-chord-count]')).toHaveText('0/9');
    expect(consoleErrors).toEqual([]);
  });

  test.describe('mit Test-Keyboard', () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript(() => {
        localStorage.setItem('ohrwerk.fakeMidi', '1');
      });
    });

    test('MIDI-Keyboard greift Akkorde, auch am Handy ohne Klaviatur', async ({
      page,
      consoleErrors,
    }) => {
      await page.goto('./#/einstellungen');
      const card = page.locator('[data-midi-status]');
      await card.getByRole('button', { name: 'MIDI-Keyboard verbinden' }).click();
      await expect(card).toHaveAttribute('data-midi-status', 'ready');
      await page.goto('./#/ueben/lieder/mary/akkorde/aus-dem-kopf');
      await unlockAudio(page);
      const count = page.locator('[data-chord-count]');
      await expect(count).toHaveText('0/5');
      const play = async (notes: readonly number[]) => {
        await page.evaluate((midis) => {
          for (const midi of midis) window.__ohrwerkFakeMidi?.play(midi, 90);
          for (const midi of midis) window.__ohrwerkFakeMidi?.release(midi);
        }, notes);
      };
      // C-Dur, dann G-Dur als Umkehrung: beides zählt, ohne Klaviatur auf dem Bildschirm.
      await play([60, 64, 67]);
      await expect(count).toHaveText('1/5');
      await play([59, 62, 67]);
      await expect(count).toHaveText('2/5');
      expect(consoleErrors).toEqual([]);
    });
  });

  test('am Mac: Akkorde auf der Klaviatur greifen, am Handy das Griffbild', async ({
    page,
    consoleErrors,
  }) => {
    await page.goto('./#/ueben/lieder/mary/akkorde/heraushoeren');
    await unlockAudio(page);
    const wide = (page.viewportSize()?.width ?? 0) >= 640;
    if (!wide) {
      // Am Handy hochkant: flaches Griffbild statt Klaviatur, getippt wird in der Auswahl.
      await expect(page.locator('[data-chord-diagram]')).toBeVisible();
      await expect(page.locator('[data-midi]')).toHaveCount(0);
      await pickTarget(page);
      await expect(page.locator('[data-chord-diagram] [data-marked]')).toHaveCount(3);
      expect(consoleErrors).toEqual([]);
      return;
    }
    const count = page.locator('[data-chord-count]');
    // C-Dur in Grundstellung, dann G-Dur als Umkehrung: beides zählt.
    await grab(page, [60, 64, 67]);
    await expect(count).toHaveText('1/5');
    await grab(page, [59, 62, 67]);
    await expect(count).toHaveText('2/5');
    // Ein Akkord außerhalb der Auswahl (a-Moll) zählt als Fehler, zwei Töne und ein Cluster nicht.
    await expect(page.locator('[data-chord-message]')).toHaveCount(0);
    await grab(page, [57, 60, 64]);
    await expect(page.locator('[data-chord-message]')).toHaveAttribute(
      'data-chord-message',
      'wrong',
    );
    await grab(page, [60, 64]);
    await grab(page, [60, 62, 64]);
    await expect(count).toHaveText('2/5');
    // Ein falscher Griff aus der Auswahl (F-Dur) blinkt auf seinem Knopf.
    await grab(page, [60, 65, 69]);
    await expect(page.locator('[data-chord-value="IV"] svg')).toBeVisible();
    await grab(page, [55, 60, 64]);
    await expect(page.locator('[data-chord-row-done]')).toBeVisible();
    await expect(page.locator('[data-midi="60"]')).toHaveAccessibleName(/richtig/);
    expect(consoleErrors).toEqual([]);
  });

  test('Lieder ohne Akkorde und unbekannte Übungen führen zurück', async ({ page }) => {
    await page.goto('./#/ueben/lieder/jakob');
    await expect(page.getByRole('heading', { level: 1, name: 'Bruder Jakob' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Begleiten' })).toHaveCount(0);
    await page.goto('./#/ueben/lieder/jakob/akkorde/heraushoeren');
    await expect(page).toHaveURL(/lieder\/jakob$/);
    await page.goto('./#/ueben/lieder/mary/akkorde/tanzen');
    await expect(page).toHaveURL(/lieder\/mary$/);
  });

  test('Barrierefreiheit: Trainer, Zeile geschafft und Ende', async ({ page }) => {
    await page.goto('./#/ueben/lieder/amazing/akkorde/heraushoeren');
    await unlockAudio(page);
    await expectNoA11yViolations(page);
    await page.locator('[data-chord-palette] button:not([data-correct])').first().click();
    await page.locator('[data-chord-hint]').click();
    await expectNoA11yViolations(page);
    const rowDone = page.locator('[data-chord-row-done]');
    for (let guard = 0; guard < 10 && (await rowDone.count()) === 0; guard++) {
      await pickTarget(page);
    }
    await expect(rowDone).toBeVisible();
    await expectNoA11yViolations(page);
    await page.goto('./#/ueben/lieder/elise/akkorde/aus-dem-kopf?tonart=E');
    await pickToEnd(page);
    await expect(page.locator('[data-chord-done]')).toBeVisible();
    await expectNoA11yViolations(page);
  });
});
