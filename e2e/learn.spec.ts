import { expect, expectNoA11yViolations, mainNav, test } from './fixtures';
import {
  answerAllCorrectly,
  passDayMoment,
  summaryHeading,
  unlockAudio,
  useDebugMode,
} from './helpers';

useDebugMode();

/**
 * Lektionen im Browser. Der Debug-Schalter markiert richtige Antworten (`data-correct`,
 * `data-solution`), „Automatisch weiter“ ist aus, damit jeder Schritt vorhersehbar bleibt.
 */
test.describe('Lernen', () => {
  test('Kursübersicht und Lernpfad sind erreichbar und barrierefrei', async ({
    page,
    consoleErrors,
  }) => {
    await page.goto('./');
    await mainNav(page).getByRole('link', { name: 'Lernen' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Lernen' })).toBeFocused();
    await expect(page.getByRole('heading', { level: 2, name: 'Hören' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 3, name: 'Intervalle' })).toBeVisible();
    await expectNoA11yViolations(page);

    await page.getByRole('main').getByRole('link', { name: 'Intervalle', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Intervalle' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: /Erste Schritte/ })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Kennenlernen: Starten' })).toBeVisible();
    await expectNoA11yViolations(page);

    await page.getByRole('link', { name: 'Lernheft' }).first().click();
    await expect(page.getByRole('heading', { level: 2, name: 'Hörbeispiele' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Eselsbrücken' })).toBeVisible();
    await expectNoA11yViolations(page);
    expect(consoleErrors).toEqual([]);
  });

  test('erste Lektion: Hörphase, Fragen, Rückmeldung und Fortschritt', async ({
    page,
    consoleErrors,
  }) => {
    await page.goto('./#/lernen/intervals');
    await page.getByRole('link', { name: 'Kennenlernen: Starten' }).click();
    await expect(mainNav(page)).toBeHidden();
    await unlockAudio(page);

    await expect(page.getByRole('heading', { level: 2, name: 'Hörphase' })).toBeVisible();
    await expect(page.getByText(/^Jetzt: /)).toBeVisible();
    await expectNoA11yViolations(page);
    await page.getByRole('button', { name: 'Los geht’s' }).click();

    // Hörtipp: blättert durch Strategien für diese Übungsart, ohne etwas zu verraten.
    await page.locator('[data-solution]').waitFor();
    const tipButton = page.getByRole('button', { name: 'Hörtipp' });
    await expect(tipButton).toHaveAttribute('aria-expanded', 'false');
    await tipButton.click();
    const tip = page.locator('#hearing-tip');
    await expect(tip).toBeVisible();
    const firstTip = await tip.textContent();
    await page.getByRole('button', { name: 'Noch ein Tipp' }).click();
    await expect(tip).not.toHaveText(firstTip ?? '');

    // Eine falsche Antwort: Rückmeldung, Lösung, Hörmerkmale, Vergleich, Wiederholung später.
    await page.locator('button[data-value]:not([data-correct])').first().click();
    await expect(page.getByRole('heading', { level: 2, name: 'Leider falsch' })).toBeVisible();
    await expect(page.getByText(/^Richtig war: /)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Unterschied hören' })).toBeVisible();
    await expect(page.locator('[data-trait="solution"]')).toBeVisible();
    await expect(page.locator('[data-trait="yours"]')).toContainText('(deine Antwort)');
    await expect(page.getByText('Diese Aufgabe kommt gleich noch einmal.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Weiter' })).toBeFocused();
    await expectNoA11yViolations(page);
    await page.keyboard.press('Enter');

    // Tastenkürzel: Antwort per Taste.
    await page.locator('[data-solution]').waitFor();
    const correct = page.locator('[data-correct="true"]');
    const key = await correct.getAttribute('aria-keyshortcuts');
    expect(key).toBeTruthy();
    await page.keyboard.press(key === 'Z' ? 'y' : (key ?? '1').toLowerCase());
    await expect(page.getByRole('heading', { level: 2, name: /^Richtig/ })).toBeVisible();
    await page.getByRole('button', { name: 'Weiter' }).click();

    await answerAllCorrectly(page);
    await expect(summaryHeading(page)).toHaveText('Bestanden');
    await expect(page.getByText('Neu dazugekommen')).toBeVisible();
    // Fehler-Rückblick: die falsche Antwort mit Lösung zum Anhören und Vergleichen.
    const mistake = page.locator('[data-mistake]');
    await expect(mistake).toHaveCount(1);
    await expect(mistake).toContainText('beim zweiten Mal richtig');
    await expect(mistake.getByRole('button', { name: /^Anhören/ })).toBeVisible();
    await mistake.getByRole('button', { name: /^Vergleichen/ }).click();
    await expectNoA11yViolations(page);

    // Erste Lektion des Tages: Der Lerntag-Moment kommt vor dem Weg zurück zum Kurs.
    await page.getByRole('link', { name: 'Zum Kurs' }).click();
    await expect(page.getByText('Tag in Folge', { exact: true })).toBeVisible();
    await expect(page.getByText('Noch 6 Lerntage bis zum nächsten Pausentag.')).toBeVisible();
    await expectNoA11yViolations(page);
    await passDayMoment(page);
    await expect(page.getByRole('link', { name: 'Kennenlernen: Wiederholen' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Üben: Starten' }).first()).toBeVisible();
    // Der Wegweiser steht genau einmal, über der nächsten Lektion.
    const signpost = page.getByText('Hier geht’s weiter', { exact: true });
    await expect(signpost).toHaveCount(1);
    await expect(
      page
        .getByRole('listitem')
        .filter({ has: signpost })
        .getByRole('link', { name: 'Üben: Starten' }),
    ).toBeVisible();

    // Statistik und Startseite kennen die Lektion.
    await mainNav(page).getByRole('link', { name: 'Statistik' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Letzte Lektionen' })).toBeVisible();
    await expect(page.getByText(/Oktave und Quinte\s· Kennenlernen/)).toBeVisible();
    await page.getByRole('tab', { name: 'Details' }).click();
    await expect(
      page
        .getByRole('region', { name: 'Trefferquote je Intervall' })
        .last()
        .getByRole('cell')
        .first(),
    ).toBeVisible();
    await expectNoA11yViolations(page);

    await mainNav(page).getByRole('link', { name: 'Start' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Weiter lernen' })).toBeVisible();
    await expect(page.getByText('1 von 2 Lektionen')).toBeVisible();
    await expect(page.getByText('1 Tag', { exact: true })).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test('Springen-Test schaltet die Einheiten davor frei', async ({ page, consoleErrors }) => {
    test.setTimeout(120_000);
    await page.goto('./#/lernen/intervals');
    const unit3 = page.locator('li', { has: page.getByText('Einheit 3 ·') }).first();
    await unit3.locator('summary').click();
    await unit3.getByRole('link', { name: 'Springen' }).click();
    await unlockAudio(page);
    await expect(page.getByText(/^Springen-Test: /)).toBeVisible();
    await answerAllCorrectly(page);
    await expect(page.getByText('Geschafft! Alles davor ist jetzt abgeschlossen.')).toBeVisible();
    await page.getByRole('link', { name: 'Zum Kurs' }).click();
    await passDayMoment(page);
    await expect(page.getByText('Einheit 1 · abgeschlossen · übersprungen')).toBeVisible();
    await expect(page.getByText('Einheit 2 · abgeschlossen · übersprungen')).toBeVisible();
    await expect(page.getByText('Einheit 3 · offen')).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test('Lektion abbrechen fragt nach', async ({ page }) => {
    await page.goto('./#/lernen/intervals/r8-r5-up/1');
    await unlockAudio(page);
    await page.getByRole('button', { name: 'Beenden' }).click();
    const dialog = page.getByRole('dialog', { name: 'Lektion beenden?' });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Weitermachen' }).click();
    await expect(dialog).toBeHidden();
    await page.getByRole('button', { name: 'Beenden' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Beenden' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Intervalle' })).toBeVisible();
  });

  test('gesperrte Lektionen lassen sich nicht direkt öffnen', async ({ page }) => {
    await page.goto('./#/lernen/intervals/r8-r5-up/meilenstein');
    await expect(page.getByRole('heading', { level: 1, name: 'Noch gesperrt' })).toBeVisible();
  });
});

test.describe('Üben', () => {
  test('Nachspielen auf der Klaviatur und Intervallketten', async ({ page, consoleErrors }) => {
    test.setTimeout(90_000);
    await page.goto('./');
    await mainNav(page).getByRole('link', { name: 'Üben' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Üben' })).toBeVisible();
    await expectNoA11yViolations(page);

    await page.getByRole('link', { name: /^Intervalle frei üben/ }).click();
    await expect(
      page.getByRole('heading', { level: 1, name: 'Intervalle frei üben' }),
    ).toBeVisible();
    await page.getByRole('radio', { name: 'Intervalle nachspielen' }).click();
    await page.getByRole('radio', { name: '10', exact: true }).click();
    await page.getByRole('button', { name: 'Los geht’s' }).click();
    await unlockAudio(page);
    await page.locator('[data-solution]').waitFor();
    await expectNoA11yViolations(page);
    await answerAllCorrectly(page);
    await expect(summaryHeading(page)).toHaveText('Geschafft');

    await page.getByRole('link', { name: 'Einstellungen ändern' }).click();
    await expect(
      page.getByRole('heading', { level: 1, name: 'Intervalle frei üben' }),
    ).toBeVisible();
    await page.getByRole('radio', { name: 'Intervallketten' }).click();
    await page.getByRole('button', { name: 'Los geht’s' }).click();
    await answerAllCorrectly(page);
    await expect(page.getByText('100 %')).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test('ohne Auswahl lässt sich nicht starten', async ({ page }) => {
    await page.goto('./#/ueben/intervalle');
    await page.getByRole('button', { name: 'Keine' }).click();
    await expect(
      page.getByText('Wähle mindestens zwei Intervalle und eine Richtung.'),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Los geht’s' })).toBeDisabled();
  });

  test('Eselsbrücken: hinzufügen, bearbeiten, löschen und rückgängig', async ({ page }) => {
    await page.goto('./#/ueben/eselsbruecken');
    await expect(page.getByRole('heading', { level: 1, name: 'Eselsbrücken' })).toBeVisible();
    await expect(page.getByText('Alle meine Entchen').first()).toBeVisible();
    await expectNoA11yViolations(page);

    await page.getByRole('button', { name: 'Lied für große Sexte aufwärts hinzufügen' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('textbox', { name: 'Liedtitel' }).fill('Mein Testlied');
    await dialog.getByRole('button', { name: 'Speichern' }).click();
    await expect(page.getByText('Mein Testlied')).toBeVisible();

    await page.getByRole('button', { name: 'Bearbeiten: Mein Testlied' }).click();
    await dialog.getByRole('textbox', { name: 'Liedtitel' }).fill('Mein Lieblingslied');
    await dialog.getByRole('button', { name: 'Speichern' }).click();
    await expect(page.getByText('Mein Lieblingslied')).toBeVisible();

    await page.getByRole('button', { name: 'Löschen: Mein Lieblingslied' }).click();
    await expect(page.getByText('Mein Lieblingslied')).toBeHidden();
    await page.getByRole('button', { name: 'Rückgängig' }).click();
    await expect(page.getByText('Mein Lieblingslied')).toBeVisible();
  });
});

test.describe('Daten', () => {
  test('Backup speichern und wieder laden', async ({ page }) => {
    await page.goto('./#/ueben/eselsbruecken');
    await page.getByRole('button', { name: 'Lied für Tritonus aufwärts hinzufügen' }).click();
    await page.getByRole('dialog').getByRole('textbox', { name: 'Liedtitel' }).fill('Backup-Lied');
    await page.getByRole('dialog').getByRole('button', { name: 'Speichern' }).click();
    await expect(page.getByText('Backup-Lied')).toBeVisible();

    await page.goto('./#/einstellungen');
    await expect(page.getByText('Noch kein Backup gespeichert.')).toBeVisible();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Backup speichern' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^ohrwerk-backup-\d{4}-\d{2}-\d{2}\.json$/);
    // Die Zeile unter den Knöpfen zeigt, wie alt die letzte Sicherung ist (D-138).
    await expect(page.getByText('Letztes Backup: heute.')).toBeVisible();
    const path = await download.path();

    // Daten löschen, dann aus dem Backup zurückholen: erst zusammenführen, dann ersetzen.
    const clearMnemonics = () =>
      page.evaluate(
        () =>
          new Promise<void>((resolve) => {
            const request = indexedDB.open('ohrwerk');
            request.onsuccess = () => {
              const tx = request.result.transaction('mnemonics', 'readwrite');
              tx.objectStore('mnemonics').clear();
              tx.oncomplete = () => resolve();
            };
          }),
      );
    await clearMnemonics();
    await page.getByTestId('backup-file').setInputFiles(path);
    const dialog = page.getByRole('dialog', { name: 'Backup laden?' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/^Backup vom .*: \d+ Versuche/)).toBeVisible();
    await expect(dialog.getByRole('radio', { name: 'Zusammenführen' })).toBeChecked();
    await expectNoA11yViolations(page);
    await dialog.getByRole('button', { name: 'Zusammenführen' }).click();
    await expect(page.getByRole('status', { name: 'Hinweise' })).toContainText(
      'Backup zusammengeführt',
    );
    await page.goto('./#/ueben/eselsbruecken');
    await expect(page.getByText('Backup-Lied')).toBeVisible();

    await page.goto('./#/einstellungen');
    await clearMnemonics();
    await page.getByTestId('backup-file').setInputFiles(path);
    await dialog.getByRole('radio', { name: 'Ersetzen' }).click();
    await expect(dialog.getByText(/werden durch das Backup vom/)).toBeVisible();
    await dialog.getByRole('button', { name: 'Ersetzen' }).click();
    await expect(page.getByRole('status', { name: 'Hinweise' })).toContainText('Backup geladen.');

    await page.goto('./#/ueben/eselsbruecken');
    await expect(page.getByText('Backup-Lied')).toBeVisible();
  });
});
