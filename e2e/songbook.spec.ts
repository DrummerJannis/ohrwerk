import type { Page } from '@playwright/test';
import { expect, expectNoA11yViolations, test } from './fixtures';
import { expectAllKeysOnScreen, passDayMoment, unlockAudio, useDebugMode } from './helpers';

useDebugMode();

/**
 * Spielt den gesuchten Ton (der Debug-Schalter verrät ihn mit `data-song-target`) und wartet, bis
 * der Zähler weiterspringt. So zählt kein Ton doppelt, auch bei wiederholten Tönen.
 */
async function playTarget(page: Page) {
  const count = page.locator('[data-song-count]');
  const before = (await count.textContent()) ?? '';
  const target = await page.locator('[data-song-target]').getAttribute('data-song-target');
  expect(target, 'gesuchter Ton').toBeTruthy();
  await page.locator(`[data-midi="${String(target)}"]`).click();
  await expect(count).not.toHaveText(before);
}

/** Spielt bis zum Ende, über „Weiter“ nach jedem Abschnitt. */
async function playToEnd(page: Page) {
  const done = page.locator('[data-song-done]');
  const sectionDone = page.locator('[data-song-section-done]');
  const next = page
    .locator(
      '[data-song-done], [data-song-section-done], [data-song-target]:not([data-song-target=""])',
    )
    .first();
  for (let guard = 0; guard < 120; guard++) {
    await next.waitFor();
    if ((await done.count()) > 0) return;
    if ((await sectionDone.count()) > 0) {
      await page.getByRole('button', { name: 'Weiter' }).click();
      await expect(sectionDone).toHaveCount(0);
      continue;
    }
    await playTarget(page);
  }
  throw new Error('Lied nicht zu Ende gespielt');
}

test.describe('Liederbuch', () => {
  test('vom Üben zum Lied: heraushören, weitermachen, am Stück, neue Tonart', async ({
    page,
    consoleErrors,
  }) => {
    await page.goto('./#/ueben');
    await page.getByRole('link', { name: /^Liederbuch/ }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Liederbuch' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Leicht' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Anspruchsvoll' })).toBeVisible();
    await page.getByRole('link', { name: /^Alle meine Entchen/ }).click();
    await expect(page).toHaveURL(/lieder\/entchen$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Alle meine Entchen' })).toBeVisible();

    // Anhören und anhalten (ein Knopf).
    const listen = page.locator('[data-song-listen]');
    await listen.click();
    await expect(listen).toHaveText('Anhalten');
    await listen.click();
    await expect(listen).toHaveText('Anhören');

    // Heraushören: erster Ton vorgegeben, falsche Taste zeigt die Richtung. Der Ton läuft schon
    // (Anhören war ein Tippen), deshalb fragt die Seite nicht noch einmal.
    await page.getByRole('link', { name: /^Heraushören/ }).click();
    await expect(page.getByRole('dialog', { name: 'Ton einschalten' })).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1, name: 'Heraushören' })).toBeVisible();
    const message = page.locator('[data-song-message]');
    await expect(message).toContainText('Der erste Ton ist vorgegeben: c¹');
    await expect(page.locator('[data-slot="given"]')).toHaveCount(1);
    // Kürzel wie in den Lektionen: Leertaste hört an und hält an, L beginnt langsamer neu.
    const listenSection = page.locator('[data-song-listen]');
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    });
    await page.keyboard.press(' ');
    await expect(listenSection).toHaveText('Anhalten');
    await page.keyboard.press('l');
    await expect(listenSection).toHaveText('Anhalten');
    await page.keyboard.press(' ');
    await expect(listenSection).toHaveText('Abschnitt anhören');
    await page.locator('[data-midi="59"]').click();
    await expect(message).toHaveAttribute('data-song-message', 'wrong');
    await expect(message).toContainText('höher');
    // Der bekannte Ton darf zur Orientierung noch einmal klingen.
    await page.locator('[data-midi="60"]').click();
    await expect(message).toContainText('c¹ kennst du schon');

    // Abschnitt 1 zu Ende: Pause mit „Weiter“, dann der Anker vorn.
    for (let i = 0; i < 5; i++) await playTarget(page);
    const sectionDone = page.locator('[data-song-section-done]');
    await expect(sectionDone).toContainText('Abschnitt 1 geschafft.');
    await page.keyboard.press('Enter');
    await expect(sectionDone).toBeHidden();
    await expect(page.getByText('Abschnitt 2 von 5')).toBeVisible();
    await expect(message).toContainText('Weiter nach g¹');
    await expect(page.locator('[data-slot="given"]')).toHaveText('g¹g¹, letzter Ton davor');

    // Zurück zum Lied: Es merkt sich den Abschnitt und bietet „von vorn“ an.
    await page.getByRole('button', { name: 'Zurück zum Lied' }).click();
    await expect(page).toHaveURL(/lieder\/entchen$/);
    const find = page.getByRole('link', { name: /^Heraushören/ });
    await expect(find).toContainText('Weiter bei Abschnitt 2 von 5');
    await expect(page.locator('[data-song-restart]')).toHaveText('Von vorn beginnen');
    await find.click();
    await expect(page.getByText('Abschnitt 2 von 5')).toBeVisible();
    await playToEnd(page);
    const done = page.locator('[data-song-done]');
    await expect(done).toContainText('„Alle meine Entchen“ herausgehört');
    await expect(page.locator('[data-song-result]')).toHaveText('ohne Fehler');

    // Das erste ganze Lied des Tages zählt wie eine Lektion: erst der Serien-Moment.
    await expect(page.getByRole('link', { name: 'Jetzt am Stück spielen' })).toBeFocused();
    await page.getByRole('link', { name: 'Jetzt am Stück spielen' }).click();
    await passDayMoment(page);

    // Am Stück, ohne Fehler: auswendig, als Nächstes G-Dur.
    await expect(page.getByRole('heading', { level: 1, name: 'Am Stück' })).toBeVisible();
    await expect(page.getByText('Ton 2 von 27')).toBeVisible();
    await expect(page.locator('[data-song-count]')).toHaveText('1/27');
    await playToEnd(page);
    await expect(done).toContainText('am Stück gespielt');
    await expect(done).toContainText('Auswendig, mit höchstens einem Vertipper.');
    await page.getByRole('link', { name: 'In G-Dur spielen' }).click();
    // Zweites Lied: Tagesziel (2) erreicht.
    await passDayMoment(page, 'goal');
    await expect(page).toHaveURL(/entchen\/am-stueck\?tonart=G$/);
    await expect(page.getByText('Alle meine Entchen · G-Dur')).toBeVisible();

    // Auf der Liedseite: zwei Meilensteine erreicht, Tonart wählbar.
    await page.getByRole('button', { name: 'Zurück zum Lied' }).click();
    await expect(page).toHaveURL(/lieder\/entchen\?tonart=G$/);
    const milestones = page.locator('[data-song-milestones] li');
    await expect(milestones.nth(0)).toContainText('Herausgehört · erreicht');
    await expect(milestones.nth(1)).toContainText('Auswendig · erreicht');
    await expect(milestones.nth(1)).toContainText('In C-Dur');
    await expect(milestones.nth(2)).toContainText('In mehreren Tonarten · noch offen');
    await expect(page.getByLabel('Tonart')).toHaveValue('G');
    await expect(page.getByLabel('Tonart').locator('option').first()).toHaveText(
      'C-Dur (Original) · auswendig',
    );

    // In der Übersicht steht der Stand beim Lied.
    await page.getByRole('link', { name: 'Liederbuch' }).first().click();
    await expect(page.getByRole('link', { name: /^Alle meine Entchen/ })).toContainText(
      'Auswendig',
    );
    expect(consoleErrors).toEqual([]);
  });

  test('am Stück: Fehler zählen, die Richtung kommt erst nach dem zweiten', async ({
    page,
    consoleErrors,
  }) => {
    await page.goto('./#/ueben/lieder/entchen/am-stueck');
    await unlockAudio(page);
    const message = page.locator('[data-song-message]');
    await page.locator('[data-midi="59"]').click();
    await expect(message).toHaveText('Nicht ganz.');
    await page.locator('[data-midi="59"]').click();
    await expect(message).toContainText('höher');
    await playToEnd(page);
    await expect(page.locator('[data-song-result]')).toHaveText('2 Fehler');
    await expect(page.locator('[data-song-done]')).toContainText('Fast auswendig');
    // „Noch einmal“ beginnt einen neuen Durchgang an derselben Adresse.
    await page.getByRole('button', { name: 'Noch einmal' }).click();
    await passDayMoment(page);
    await expect(page.locator('[data-song-done]')).toHaveCount(0);
    await expect(page.locator('[data-song-count]')).toHaveText('1/27');
    await expect(page.locator('[data-song-message]')).toContainText('Der erste Ton ist vorgegeben');
    expect(consoleErrors).toEqual([]);
  });

  test('breiteste Klaviatur am Handy: alle Tasten erreichbar, Lied spielbar', async ({
    page,
    consoleErrors,
  }) => {
    // Greensleeves in c-Moll braucht die meisten Tasten (a bis h², gut zwei Oktaven).
    await page.goto('./#/ueben/lieder/greensleeves/am-stueck?tonart=C');
    await unlockAudio(page);
    await expect(page.getByText('Greensleeves · c-Moll')).toBeVisible();
    await expectAllKeysOnScreen(page);
    await playToEnd(page);
    await expect(page.locator('[data-song-done]')).toContainText('am Stück gespielt');
    expect(consoleErrors).toEqual([]);
  });

  test('unbekanntes Lied und unbekannte Übung führen zurück', async ({ page }) => {
    await page.goto('./#/ueben/lieder/gibt-es-nicht');
    await expect(page.getByText('Dieses Lied gibt es nicht')).toBeVisible();
    await page.goto('./#/ueben/lieder/entchen/tanzen');
    await expect(page).toHaveURL(/lieder\/entchen$/);
  });

  test('Barrierefreiheit: Übersicht, Lied, Trainer und Ende', async ({ page }) => {
    await page.goto('./#/ueben/lieder');
    await expect(page.getByRole('heading', { level: 1, name: 'Liederbuch' })).toBeVisible();
    await expectNoA11yViolations(page);
    await page.goto('./#/ueben/lieder/stille-nacht');
    await expect(page.getByRole('heading', { level: 1, name: 'Stille Nacht' })).toBeVisible();
    await expectNoA11yViolations(page);
    await page.goto('./#/ueben/lieder/stille-nacht/heraushoeren');
    await unlockAudio(page);
    await page.locator('[data-midi="59"]').click();
    await expectNoA11yViolations(page);
    const sectionDone = page.locator('[data-song-section-done]');
    for (let guard = 0; guard < 20 && (await sectionDone.count()) === 0; guard++) {
      await playTarget(page);
    }
    await expect(sectionDone).toBeVisible();
    await expectNoA11yViolations(page);
    await page.goto('./#/ueben/lieder/merry/am-stueck');
    await playToEnd(page);
    await expectNoA11yViolations(page);
  });
});
