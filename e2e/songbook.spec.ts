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

/** Legt Liederbuch-Stände direkt in IndexedDB ab und lädt neu (liveQuery sieht das sonst nicht). */
async function putSongs(page: Page, rows: readonly object[]) {
  await page.evaluate(
    (rows) =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open('ohrwerk');
        request.onerror = () => {
          reject(new Error('Datenbank nicht geöffnet'));
        };
        request.onsuccess = () => {
          const tx = request.result.transaction('songProgress', 'readwrite');
          for (const row of rows) tx.objectStore('songProgress').put(row);
          tx.oncomplete = () => {
            request.result.close();
            resolve();
          };
        };
      }),
    [...rows],
  );
  await page.reload();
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
    // Am Handy hochkant steht nur der Kernbereich in einer Reihe: c¹ bis c², alle Töne des Liedes
    // und die Oktave über dem Grundton (D-159). Am Mac die ganze Klaviatur mit etwas Luft.
    const mobile = (page.viewportSize()?.width ?? 1000) < 600;
    await expect(page.locator('[data-core]')).toHaveCount(mobile ? 1 : 0);
    await expect(page.locator('[data-rows]')).toHaveCount(0);
    const keys = await page
      .locator('[data-midi]')
      .evaluateAll((list) => list.map((k) => Number(k.getAttribute('data-midi'))));
    expect([Math.min(...keys), Math.max(...keys)]).toEqual(mobile ? [60, 72] : [57, 76]);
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
    await page.locator('[data-midi="61"]').click();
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
    // Ab jetzt wird aufgefrischt (D-143): Das Lied kommt nach ein paar Tagen wieder.
    await expect(page.locator('[data-song-refresh-next]')).toHaveText(
      /^Zum Auffrischen kommt das Lied in [2-5] Tagen wieder\.$/,
    );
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
    // Nichts ist fällig: nur eine ruhige Zeile, wann das Lied wieder dran ist.
    await expect(page.locator('[data-song-refresh]')).toHaveCount(0);
    await expect(page.locator('[data-song-refresh-next]')).toHaveText(
      /^„Alle meine Entchen“ sitzt gerade\. Zum Auffrischen kommt es in [2-5] Tagen wieder\.$/,
    );
    expect(consoleErrors).toEqual([]);
  });

  test('auffrischen: fällige Lieder am Start, im Liederbuch und auf der Liedseite', async ({
    page,
    consoleErrors,
  }) => {
    await page.goto('./#/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('[data-song-refresh]')).toHaveCount(0);
    const day = 86_400_000;
    const now = Date.now();
    await putSongs(page, [
      // Auswendig aus der Zeit vor dem Auffrischen: gilt als zuletzt vor zehn Tagen gespielt.
      {
        songId: 'entchen',
        foundAt: now - 20 * day,
        best: { C: 0 },
        resume: null,
        updatedAt: now - 10 * day,
      },
      // Sitzt nur in G-Dur, seit zwei Tagen fällig.
      {
        songId: 'haenschen',
        foundAt: now - 30 * day,
        best: { C: 4, G: 1 },
        resume: null,
        review: {
          due: now - 2 * day,
          stability: 3.2,
          difficulty: 5.3,
          scheduledDays: 3,
          reps: 1,
          lapses: 0,
          state: 'review',
          lastReview: now - 5 * day,
          lastReviewDay: '2000-01-01',
        },
        updatedAt: now - 5 * day,
      },
    ]);

    // Startseite: das am längsten fällige Lied, gleich mit dem Weg ans Klavier.
    const block = page.locator('section[data-song-refresh]');
    await expect(block.getByRole('heading', { name: 'Lieder auffrischen' })).toBeVisible();
    await expect(block).toContainText(
      '„Alle meine Entchen“ ist dran. Zuletzt vor 10 Tagen am Stück gespielt.',
    );
    await expect(block.getByRole('link', { name: 'Am Stück spielen' })).toHaveAttribute(
      'href',
      /lieder\/entchen\/am-stueck\?tonart=C$/,
    );
    await expectNoA11yViolations(page);
    await block.getByRole('link', { name: 'Ein weiteres im Liederbuch' }).click();

    // Liederbuch: beide oben, mit der sicheren Tonart.
    await expect(page.getByRole('heading', { level: 1, name: 'Liederbuch' })).toBeVisible();
    const rows = page.locator('[data-song-refresh] a');
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(0)).toContainText('Alle meine Entchen');
    await expect(rows.nth(0)).toContainText('Zuletzt vor 10 Tagen am Stück gespielt');
    await expect(rows.nth(1)).toContainText('Hänschen klein');
    await expect(rows.nth(1)).toContainText('Zuletzt vor 5 Tagen am Stück gespielt · in G-Dur');
    await expect(rows.nth(1)).toHaveAttribute('href', /haenschen\/am-stueck\?tonart=G$/);
    await expectNoA11yViolations(page);

    // Liedseite: Am Stück spielen sagt, dass es dran ist.
    await page.goto('./#/ueben/lieder/entchen');
    await expect(page.getByRole('link', { name: /^Am Stück spielen/ })).toContainText(
      'Zum Auffrischen dran',
    );

    // Einmal sicher am Stück: Das nächste Mal kommt es deutlich später.
    await page.goto('./#/ueben/lieder/entchen/am-stueck?tonart=C');
    await unlockAudio(page);
    await playToEnd(page);
    const next = page.locator('[data-song-refresh-next]');
    await expect(next).toHaveText(/^Zum Auffrischen kommt das Lied in (\d+) Tagen wieder\.$/);
    const gap = Number(/in (\d+) Tagen/.exec((await next.textContent()) ?? '')?.[1]);
    expect(gap).toBeGreaterThan(5);
    await page.getByRole('link', { name: 'Zum Lied' }).click();
    await passDayMoment(page);
    await expect(page.getByRole('link', { name: /^Am Stück spielen/ })).toContainText(
      `Auswendig in C-Dur · Auffrischen in ${String(gap)} Tagen`,
    );

    // Übrig bleibt Hänschen klein, am Start ohne „weitere“.
    await page.goto('./#/ueben/lieder');
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText('Hänschen klein');
    await page.goto('./#/');
    await expect(block).toContainText('„Hänschen klein“ ist dran.');
    await expect(block.getByRole('link', { name: /weitere/ })).toHaveCount(0);
    expect(consoleErrors).toEqual([]);
  });

  test('am Stück: Fehler zählen, die Richtung kommt erst nach dem zweiten', async ({
    page,
    consoleErrors,
  }) => {
    await page.goto('./#/ueben/lieder/entchen/am-stueck');
    await unlockAudio(page);
    const message = page.locator('[data-song-message]');
    await page.locator('[data-midi="61"]').click();
    await expect(message).toHaveText('Nicht ganz.');
    await page.locator('[data-midi="61"]').click();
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
    // Greensleeves in c-Moll braucht die meisten Tasten (a bis h², gut zwei Oktaven). Am Handy steht
    // auch der Kernbereich ohne Luft (c¹ bis a²) noch in zwei Reihen (D-159).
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

  test('Noten mitlesen: Akkorde oder Stufen, der klingende Takt leuchtet', async ({
    page,
    consoleErrors,
  }) => {
    // Erst nach Gehör, dann nachlesen: Die Noten sind anfangs zu (D-169).
    await page.goto('./#/ueben/lieder/jakob');
    const sheetSwitch = page.getByRole('switch', { name: 'Noten mitlesen' });
    const sheet = page.locator('[data-song-sheet]');
    await expect(sheetSwitch).toHaveAttribute('aria-checked', 'false');
    await expect(sheet).toHaveCount(0);
    // Bruder Jakob ist ein Kanon über einem Akkord: nur die Melodie, kein Schalter für Stufen.
    await sheetSwitch.click();
    await expect(
      sheet.getByRole('img', { name: 'Noten von „Bruder Jakob“ in C-Dur, 8 Takte im 4/4-Takt.' }),
    ).toBeVisible();
    await expect(sheet.locator('.vf-score-text text')).toHaveCount(0);
    await expect(page.getByRole('switch', { name: 'Stufen statt Akkordnamen' })).toHaveCount(0);

    // Mit Akkorden: Die Namen stehen über dem Ton, mit dem der Akkord beginnt. Der Schalter gilt
    // für alle Lieder, der Auftakt zählt nicht als Takt.
    await page.goto('./#/ueben/lieder/geburtstag');
    await expect(sheetSwitch).toHaveAttribute('aria-checked', 'true');
    await expect(
      sheet.getByRole('img', {
        name: 'Noten von „Zum Geburtstag viel Glück“ in C-Dur mit Akkorden, Auftakt und 8 Takte im 3/4-Takt.',
      }),
    ).toBeVisible();
    const texts = sheet.locator('.vf-score-text text');
    await expect(texts).toHaveText(['C', 'G7', 'C', 'F', 'C', 'G7', 'C']);
    // Stufen sehen in jeder Tonart gleich aus, die Namen wandern mit.
    const degrees = page.getByRole('switch', { name: 'Stufen statt Akkordnamen' });
    await degrees.click();
    await expect(texts).toHaveText(['I', 'V⁷', 'I', 'IV', 'I', 'V⁷', 'I']);
    await page.getByLabel('Tonart').selectOption('G');
    await expect(texts).toHaveText(['I', 'V⁷', 'I', 'IV', 'I', 'V⁷', 'I']);
    await degrees.click();
    await expect(texts).toHaveText(['G', 'D7', 'G', 'C', 'G', 'D7', 'G']);

    // Beim Anhören leuchtet der Takt, der gerade klingt, und wandert weiter; Anhalten löscht ihn.
    const listen = page.locator('[data-song-listen]');
    const active = sheet.locator('rect.score-bar[data-active]');
    await expect(active).toHaveCount(0);
    await listen.click();
    await expect(listen).toHaveText('Anhalten');
    await expect(active).toHaveCount(1);
    await expect(active).toHaveAttribute('data-bar', '2', { timeout: 10_000 });
    await expect(sheet.locator('rect.score-bar[data-active]')).toHaveCount(1);
    await listen.click();
    await expect(listen).toHaveText('Anhören');
    await expect(active).toHaveCount(0);
    await expectNoA11yViolations(page);
    expect(consoleErrors).toEqual([]);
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
    await page.locator('[data-midi="68"]').click();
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
