import { expect, expectNoA11yViolations, test } from './fixtures';
import { answerCurrent, passDayMoment, submitCurrent, unlockAudio, useDebugMode } from './helpers';

useDebugMode();

test.describe('Prüfungsmodus', () => {
  test('Ablauf ansehen, Profil und Singen wählen', async ({ page, consoleErrors, isMobile }) => {
    await page.goto('./#/ueben');
    await page.getByRole('link', { name: /^Prüfungsmodus/ }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Prüfungsmodus' })).toBeVisible();
    // Breit eine Tabelle, auf dem Handy eine Liste (eine fünfspaltige Tabelle passt dort nicht).
    const overview = isMobile
      ? page.getByRole('list', { name: 'Ablauf' })
      : page.getByRole('table', { name: 'Ablauf' });
    const part = (name: string) =>
      isMobile
        ? overview.getByText(name, { exact: true })
        : overview.getByRole('rowheader', { name });
    await expect(part('Zweistimmiges Diktat')).toBeVisible();
    await expect(part('Vom-Blatt-Singen')).toBeVisible();
    await expectNoA11yViolations(page);

    await page.getByRole('switch', { name: 'Mit Vom-Blatt-Singen' }).click();
    await expect(part('Vom-Blatt-Singen')).toBeHidden();

    await page.getByRole('radio', { name: 'Jazz/Pop' }).click();
    await expect(part('Akkordfolgen')).toBeVisible();
    await expect(part('Zweistimmiges Diktat')).toBeHidden();
    expect(consoleErrors).toEqual([]);
  });

  test('Prüfung ohne Rückmeldung zwischendurch, Note am Ende', async ({ page, consoleErrors }) => {
    test.setTimeout(600_000);
    await page.goto('./#/ueben/pruefung');
    await page.getByRole('switch', { name: 'Mit Vom-Blatt-Singen' }).click();
    await page.getByRole('button', { name: 'Prüfung starten' }).click();
    await unlockAudio(page);
    await expect(page.getByText(/^Prüfungsbedingungen: \d+ Minuten/)).toBeVisible();
    await expect(page.getByText('Intervalle · Frage 1 von 30')).toBeVisible();

    const result = page.getByRole('heading', { level: 2, name: /^(Bestanden|Nicht bestanden)/ });
    for (let i = 0; i < 30; i++) {
      await expect(page.locator('[data-solution]')).toBeVisible();
      await submitCurrent(page);
      // Keine Rückmeldung: Es geht direkt mit der nächsten Frage oder dem Ergebnis weiter.
      await expect(page.getByRole('heading', { level: 2, name: 'Richtig' })).toHaveCount(0);
      if (i === 9) await expect(page.getByText('Akkorde · Frage 11 von 30')).toBeVisible();
    }
    await expect(result).toContainText('Bestanden');
    await expect(page.getByText('1,0', { exact: true })).toBeVisible();
    await expect(page.getByText(/^\d+ von \d+ Punkten\s· 100 %$/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Frage 1 anhören' })).toBeVisible();
    await expectNoA11yViolations(page);

    await page.getByRole('button', { name: 'Neue Prüfung' }).click();
    await expect(page.getByText('Aufnahmeprüfung Klassik · Note 1,0')).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test('Kurs Prüfungsvorbereitung: Voraussetzungen, Probelauf, Mini-Prüfung', async ({
    page,
    consoleErrors,
  }) => {
    test.setTimeout(600_000);
    await page.goto('./#/lernen/pruefung');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Prüfungsvorbereitung' }),
    ).toBeVisible();
    const lead = page.getByText(/^Schließe zuerst diese Einheiten ab/);
    await expect(lead).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Probelauf mit Rückmeldung: Starten' }),
    ).toHaveCount(0);
    await expectNoA11yViolations(page);

    // Die verlangten Einheiten aus den Kursen davor gelten als übersprungen.
    const refs = await lead
      .locator('li a')
      .evaluateAll((links) =>
        links.map((a) => (a.getAttribute('href') ?? '').replace(/^#\/lernen\//, '').split('/')),
      );
    expect(refs.length).toBe(11);
    await page.evaluate(
      (units) =>
        new Promise<void>((resolve, reject) => {
          const request = indexedDB.open('ohrwerk');
          request.onerror = () => reject(new Error('IndexedDB'));
          request.onsuccess = () => {
            const tx = request.result.transaction('unitProgress', 'readwrite');
            const store = tx.objectStore('unitProgress');
            const now = Date.now();
            for (const [courseId = '', slug = ''] of units) {
              store.put({
                unitId: `${courseId}.${slug}`,
                courseId,
                passed: [],
                completedAt: now,
                skipped: true,
                goldAt: null,
                updatedAt: now,
              });
            }
            tx.oncomplete = () => resolve();
          };
        }),
      refs,
    );
    await page.reload();
    await expect(lead).toHaveCount(0);

    // Probelauf: Rückmeldung nach jeder Antwort, Note am Ende.
    await page.getByRole('link', { name: 'Probelauf mit Rückmeldung: Starten' }).click();
    await unlockAudio(page);
    await expect(page.getByText(/^Probelauf: Nach jeder Antwort/)).toBeVisible();
    const result = page.getByRole('heading', { level: 2, name: /^(Bestanden|Nicht bestanden)/ });
    for (let i = 0; i < 12; i++) {
      await expect(page.locator('[data-solution]')).toBeVisible();
      await answerCurrent(page);
    }
    await expect(result).toContainText('Bestanden');
    await expect(page.getByText('1,0', { exact: true })).toBeVisible();
    await expectNoA11yViolations(page);

    // Mini-Prüfung unter Prüfungsbedingungen: ohne Rückmeldung, mit Zeitlimit.
    await page.getByRole('link', { name: 'Nächste Lektion' }).click();
    await passDayMoment(page);
    await expect(page.getByText(/^Prüfungsbedingungen: \d+ Minuten/)).toBeVisible();
    await expect(page.getByText(/^\d+:\d{2}$/)).toBeVisible();
    for (let i = 0; i < 12; i++) {
      await expect(page.locator('[data-solution]')).toBeVisible();
      await submitCurrent(page);
      await expect(page.getByRole('heading', { level: 2, name: 'Richtig' })).toHaveCount(0);
    }
    await expect(result).toContainText('Bestanden');
    await expect(page.getByText('Einheit abgeschlossen')).toBeVisible();
    // Zweite Lektion des Tages: Tagesziel erreicht (Ziel 2).
    await page.getByRole('link', { name: 'Nächste Einheit' }).click();
    await passDayMoment(page, 'goal');
    await expect(
      page.getByRole('heading', { level: 1, name: /Intervalle und Akkorde/ }),
    ).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });
});
