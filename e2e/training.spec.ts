import type { Page } from '@playwright/test';
import { expect, expectNoA11yViolations, mainNav, test } from './fixtures';
import {
  answerAllCorrectly,
  answerWrong,
  completeUnits,
  expectKeyboardInOneRow,
  expectKeysAboveBar,
  passDayMoment,
  scheduleSpaceTaps,
  skipHearing,
  solutionTaps,
  summaryHeading,
  unlockAudio,
  midiOf,
  useDebugMode,
  writeDictation,
} from './helpers';

useDebugMode();

/** Erste Lektion eines Kurses starten (Kursseite → erste offene Lektion). */
async function startFirstLesson(page: Page, courseId: string) {
  await page.goto(`./#/lernen/${courseId}`);
  await page
    .getByRole('link', { name: /: Starten$/ })
    .first()
    .click();
  await unlockAudio(page);
  await skipHearing(page);
}

test.describe('Neue Kurse', () => {
  test('Tonhöhe: erste Lektion mit Höher/Tiefer', async ({ page, consoleErrors }) => {
    await startFirstLesson(page, 'pitch');
    await expect(page.getByText('Ist der zweite Ton höher oder tiefer?')).toBeVisible();
    await expectNoA11yViolations(page);
    await answerAllCorrectly(page);
    await expect(summaryHeading(page)).toHaveText('Bestanden');
    expect(consoleErrors).toEqual([]);
  });

  test('Musiklehre: Tasten auf der Klaviatur finden und benennen', async ({
    page,
    consoleErrors,
  }) => {
    await startFirstLesson(page, 'theory');
    // Wissensfragen klingen erst nach der Antwort: kein großer Abspielknopf.
    await expect(page.getByRole('button', { name: 'Abspielen' })).toBeHidden();
    await expect(page.getByRole('group', { name: /Klaviatur/ })).toBeVisible();
    await expectKeyboardInOneRow(page);
    await expectNoA11yViolations(page);
    await answerAllCorrectly(page);
    await expect(summaryHeading(page)).toHaveText('Bestanden');
    expect(consoleErrors).toEqual([]);
  });

  test('Akkorde: erste Lektion Dur oder Moll', async ({ page, consoleErrors }) => {
    await startFirstLesson(page, 'chords');
    await expect(page.getByText('Welcher Akkord ist das?')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Arpeggiert' })).toBeVisible();
    await expectNoA11yViolations(page);
    await answerAllCorrectly(page);
    await expect(summaryHeading(page)).toHaveText('Bestanden');
    expect(consoleErrors).toEqual([]);
  });

  test('Akkorde greifen: Springen-Test mit Antworten auf der Klaviatur', async ({
    page,
    consoleErrors,
  }) => {
    test.setTimeout(120_000);
    await page.goto('./#/lernen/chords');
    const unit7 = page.locator('li', { has: page.getByText('Einheit 7 ·') }).first();
    await unit7.locator('summary').click();
    await unit7.getByRole('link', { name: 'Springen' }).click();
    await unlockAudio(page);
    await expect(page.getByText(/^Springen-Test: /)).toBeVisible();
    const { chords } = await answerAllCorrectly(page);
    expect(chords).toBeGreaterThan(0);
    await expect(page.getByText('Geschafft! Alles davor ist jetzt abgeschlossen.')).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test('Tonleitern: erste Lektion Dur oder Moll', async ({ page, consoleErrors }) => {
    await startFirstLesson(page, 'scales');
    await expect(page.getByText('Welche Tonleiter ist das?')).toBeVisible();
    await expectNoA11yViolations(page);
    await answerWrong(page);
    await answerAllCorrectly(page);
    await expect(summaryHeading(page)).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test('Tonstufen: erste Lektion Grundton nach der Kadenz', async ({ page, consoleErrors }) => {
    await startFirstLesson(page, 'degrees');
    await expect(page.getByText('Welche Stufe ist der Ton nach der Kadenz?')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Nur Referenz' })).toBeVisible();
    await expectNoA11yViolations(page);
    await answerWrong(page);
    await answerAllCorrectly(page);
    await expect(summaryHeading(page)).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test('Tonstufen: Springen-Test mit Tonfolgen', async ({ page, consoleErrors }) => {
    test.setTimeout(120_000);
    await page.goto('./#/lernen/degrees');
    const unit8 = page.locator('li', { has: page.getByText('Einheit 8 ·') }).first();
    await unit8.locator('summary').click();
    await unit8.getByRole('link', { name: 'Springen' }).click();
    await unlockAudio(page);
    await expect(page.getByText(/^Springen-Test: /)).toBeVisible();
    const { sequences } = await answerAllCorrectly(page);
    expect(sequences).toBeGreaterThan(0);
    await expect(page.getByText('Geschafft! Alles davor ist jetzt abgeschlossen.')).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test('Harmonik: Voraussetzung aus Tonstufen, dann erste Lektion', async ({
    page,
    consoleErrors,
  }) => {
    test.setTimeout(150_000);
    // Einheit 1 braucht „Tonstufen › Dreiklangstöne“: Der Kurs ist gesperrt, aber nicht „abgeschlossen“.
    await page.goto('./#/lernen/harmony');
    await expect(page.getByText('Kurs abgeschlossen')).toHaveCount(0);
    // Die aktuelle Einheit ist schon aufgeklappt.
    const unit1 = page.locator('li', { has: page.getByText('Einheit 1 ·') }).first();
    await expect(unit1.getByText(/Schließe zuerst diese Einheit ab/)).toBeVisible();
    await expectNoA11yViolations(page);
    await unit1.getByRole('link', { name: 'Tonstufen › Dreiklangstöne' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Dreiklangstöne' })).toBeVisible();

    // Voraussetzung per Springen-Test erfüllen (Einheit 3 schließt 1 und 2 ab).
    await page.goto('./#/lernen/degrees');
    const unit3 = page.locator('li', { has: page.getByText('Einheit 3 ·') }).first();
    await unit3.locator('summary').click();
    await unit3.getByRole('link', { name: 'Springen' }).click();
    await unlockAudio(page);
    await answerAllCorrectly(page);
    await expect(page.getByText('Geschafft! Alles davor ist jetzt abgeschlossen.')).toBeVisible();

    // Der Ton ist seit dem Springen-Test eingeschaltet.
    await page.goto('./#/lernen/harmony');
    await page
      .getByRole('link', { name: /: Starten$/ })
      .first()
      .click();
    await skipHearing(page);
    await expect(
      page.getByText('Welcher Akkord der Tonart erklingt nach der Kadenz?'),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Nur Referenz' })).toBeVisible();
    await expectNoA11yViolations(page);
    await answerWrong(page);
    await answerAllCorrectly(page);
    await expect(summaryHeading(page)).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test('Harmonik: Springen-Test mit Akkorddiktat', async ({ page, consoleErrors }) => {
    test.setTimeout(150_000);
    await page.goto('./#/lernen/harmony');
    const unit12 = page.locator('li', { has: page.getByText('Einheit 12 ·') }).first();
    await unit12.locator('summary').click();
    await unit12.getByRole('link', { name: 'Springen' }).click();
    await unlockAudio(page);
    await expect(page.getByText(/^Springen-Test: /)).toBeVisible();
    const { sequences } = await answerAllCorrectly(page);
    expect(sequences).toBeGreaterThan(0);
    await expect(page.getByText('Geschafft! Alles davor ist jetzt abgeschlossen.')).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test('Harmonik: Springen-Test bis zur Modulation, Lernheft Doppeldominante', async ({
    page,
    consoleErrors,
  }) => {
    test.setTimeout(180_000);
    await page.goto('./#/lernen/harmony');
    const unit26 = page.locator('li', { has: page.getByText('Einheit 26 ·') }).first();
    await unit26.locator('summary').click();
    await unit26.getByRole('link', { name: 'Springen' }).click();
    await unlockAudio(page);
    await expect(page.getByText(/^Springen-Test: /)).toBeVisible();
    await answerAllCorrectly(page);
    await expect(page.getByText('Geschafft! Alles davor ist jetzt abgeschlossen.')).toBeVisible();

    await page.goto('./#/lernen/harmony/doppeldominante');
    await expect(page.getByRole('heading', { level: 1, name: 'Doppeldominante' })).toBeVisible();
    await expect(page.getByText('in C-Dur: D-Dur vor G-Dur')).toBeVisible();
    await expectNoA11yViolations(page);
    expect(consoleErrors).toEqual([]);
  });

  test('Nach Gehör spielen: Melodie auf der Klaviatur, mit Zurück', async ({
    page,
    consoleErrors,
  }) => {
    test.setTimeout(150_000);
    await page.goto('./#/lernen/by-ear');
    await page
      .getByRole('link', { name: /: Starten$/ })
      .first()
      .click();
    await unlockAudio(page);
    await skipHearing(page);
    await expect(
      page.getByText('Spiel den zweiten Ton nach. Der erste ist markiert.'),
    ).toBeVisible();
    await expect(page.getByText('Startton', { exact: true })).toBeVisible();
    // Am Handy nur die Oktave in Spielrichtung, in einer Reihe (D-160).
    await expectKeyboardInOneRow(page);
    await expectNoA11yViolations(page);

    // Erst daneben tippen, zurücknehmen, dann falsch abgeben.
    const solution = JSON.parse(
      (await page.locator('[data-solution]').getAttribute('data-solution')) ?? '[]',
    ) as number[];
    const target = solution[0] ?? 60;
    const check = page.getByRole('button', { name: 'Prüfen' });
    await page.locator(`[data-midi="${String(target + 1)}"]`).click();
    await expect(check).toBeEnabled();
    await page.getByRole('button', { name: 'Zurück', exact: true }).click();
    await expect(check).toBeDisabled();
    await page.locator(`[data-midi="${String(target + 1)}"]`).click();
    await check.click();
    await expect(page.getByRole('heading', { level: 2, name: 'Leider falsch' })).toBeVisible();
    await page.getByRole('button', { name: 'Weiter' }).click();

    await answerAllCorrectly(page);
    await expect(summaryHeading(page)).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test('Rhythmus: Diktat aus Bausteinen, Zurück und Lösung im Notenbild', async ({
    page,
    consoleErrors,
  }) => {
    test.setTimeout(180_000);
    // Einheit 1 („Den Puls finden“) per Springen-Test überspringen: Tapp-Fragen im Testmodus.
    await page.goto('./#/lernen/rhythm');
    const unit2 = page.locator('li', { has: page.getByText('Einheit 2 ·') }).first();
    await unit2.locator('summary').click();
    await unit2.getByRole('link', { name: 'Springen' }).click();
    await unlockAudio(page);
    await expect(page.getByText(/^Springen-Test: /)).toBeVisible();
    await answerAllCorrectly(page);
    await expect(page.getByText('Geschafft! Alles davor ist jetzt abgeschlossen.')).toBeVisible();
    await page.getByRole('link', { name: 'Zum Kurs' }).click();
    await passDayMoment(page);
    await page
      .getByRole('link', { name: /: Starten$/ })
      .first()
      .click();
    await skipHearing(page);
    await expect(page.getByText(/^Hör zu und bau den Rhythmus aus Bausteinen nach/)).toBeVisible();
    const palette = page.getByRole('group', { name: 'Bausteine' });
    await expect(palette.locator('svg').first()).toBeVisible();
    await expectNoA11yViolations(page);

    // Einen falschen Baustein setzen, zurücknehmen, dann absichtlich falsch füllen.
    const check = page.getByRole('button', { name: 'Prüfen' });
    const undo = page.getByRole('button', { name: 'Zurück', exact: true });
    const wrong = palette.locator('button[data-cell]:not([data-correct]):enabled').first();
    await wrong.click();
    await expect(undo).toBeEnabled();
    await undo.click();
    await expect(undo).toBeDisabled();
    await expect(check).toBeDisabled();
    await wrong.click();
    const enabled = palette.locator('button[data-cell]:enabled');
    for (let i = 0; i < 32 && (await check.isDisabled()); i++) await enabled.first().click();
    await check.click();
    await expect(page.getByRole('heading', { level: 2, name: 'Leider falsch' })).toBeVisible();
    await expect(
      page.getByRole('img', { name: 'Lösung im Notenbild' }).locator('svg'),
    ).toBeVisible();
    await expect(page.getByRole('img', { name: 'Deine Eingabe im Notenbild' })).toBeVisible();
    await expectNoA11yViolations(page);
    await page.getByRole('button', { name: 'Weiter' }).click();

    await answerAllCorrectly(page);
    await expect(summaryHeading(page)).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test('Rhythmus: zum Klick tappen, Auswertung mit Abweichungs-Grafik', async ({
    page,
    consoleErrors,
  }) => {
    test.setTimeout(90_000);
    await page.goto('./#/lernen/rhythm/puls-finden/1');
    await unlockAudio(page);
    await skipHearing(page);
    await expect(page.getByText('Tippe jeden Schlag zum Klick mit.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Tappen starten' })).toBeVisible();
    await expectNoA11yViolations(page);

    // Mit Enter starten, dann per Leertaste auf die Schläge tappen.
    const taps = await solutionTaps(page);
    expect(taps.length).toBeGreaterThanOrEqual(16);
    await page.keyboard.press('Enter');
    await scheduleSpaceTaps(page, taps);
    await expect(page.getByText('Jetzt!')).toBeVisible({ timeout: 10_000 });
    const result = page.getByRole('heading', { level: 2, name: /^(Richtig|Leider falsch)/ });
    await expect(result).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText('Abweichung je Einsatz')).toBeVisible();
    await expect(page.getByRole('img', { name: /^Grafik: Abweichung jedes Tipps/ })).toBeVisible();
    await expect(page.getByText(/^Mittel [+\u22120-9]+ ms, Streuung \d+ ms/)).toBeVisible();
    await expectNoA11yViolations(page);
    await page.getByRole('button', { name: 'Weiter' }).click();

    await answerAllCorrectly(page);
    await expect(summaryHeading(page)).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test('Rhythmus: Taktart, Tempo-Gedächtnis und Polyrhythmus nach dem Springen-Test', async ({
    page,
    consoleErrors,
  }) => {
    test.setTimeout(240_000);
    // Springen bis vor „Quintolen“: prüft Taktarten, Tempo, Swing, Unterteilung, Polyrhythmen.
    await page.goto('./#/lernen/rhythm');
    const unit = page.locator('li', { has: page.getByText('Einheit 24 ·') }).first();
    await unit.locator('summary').click();
    await unit.getByRole('link', { name: 'Springen' }).click();
    await unlockAudio(page);
    await answerAllCorrectly(page, 60);
    await expect(page.getByText('Geschafft! Alles davor ist jetzt abgeschlossen.')).toBeVisible();

    // Taktart hören: falsch antworten, die Lösung nennt die Zählweise.
    await page.goto('./#/lernen/rhythm/taktart-zwei-drei-vier/1');
    await skipHearing(page);
    await expect(page.getByText('Welche Taktart hörst du?')).toBeVisible();
    await page.locator('button[data-value]:not([data-correct])').first().click();
    await expect(page.getByText(/^Richtig war: \d\/4\s· gezählt: 1 2/)).toBeVisible();
    await expectNoA11yViolations(page);

    // Tempo-Gedächtnis: ohne Einzähler, nach acht Tipps sofort ausgewertet.
    await page.goto('./#/lernen/rhythm/tempo-gedaechtnis/1');
    await skipHearing(page);
    await expect(page.getByText(/^Kein Einzähler: Tippe los/)).toBeVisible();
    const taps = await solutionTaps(page);
    expect(taps).toHaveLength(8);
    await page.getByRole('button', { name: 'Tappen starten' }).click();
    await scheduleSpaceTaps(page, taps);
    await expect(page.getByRole('heading', { level: 2, name: /^Richtig/ })).toBeVisible({
      timeout: 20_000,
    });
    await expect(
      page.getByText(/^Getappt: \d+ BPM, Ziel: \d+ BPM \([+\u22120-9]+ %\)\.$/),
    ).toBeVisible();
    await expectNoA11yViolations(page);

    // Polyrhythmus hören: zwei Antworten, die Lösung nennt beide Stimmen.
    await page.goto('./#/lernen/rhythm/polyrhythmen-3-2-4-3/1');
    await skipHearing(page);
    await expect(page.getByText('Welcher Polyrhythmus ist das? (oben : unten)')).toBeVisible();
    await page.locator('button[data-value]:not([data-correct])').first().click();
    await expect(
      page.getByText(/^Richtig war: \d:\d: oben \d, unten \d Schläge je Durchgang$/),
    ).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test('Rhythmus: Latenz-Assistent in den Einstellungen', async ({ page, consoleErrors }) => {
    test.setTimeout(60_000);
    await page.goto('./#/einstellungen');
    const card = page.locator('#rhythmus');
    await expect(card.getByText('Noch nichts gemessen.', { exact: false })).toBeVisible();
    // Der Klick entsperrt den Ton direkt (Nutzergeste), ohne Ton-Dialog.
    await card.getByRole('button', { name: 'Latenz messen' }).click();
    // 100 BPM: vier Klicks Einzähler, dann zwölf Klicks zum Mittappen (60 ms später als der Klick).
    const clicks = Array.from({ length: 12 }, (_, i) => (4 + i) * 0.6);
    await scheduleSpaceTaps(page, clicks, 60);
    await expect(card.getByText(/^Gemessen: -?\d+ ms für Tastatur\. Gespeichert\.$/)).toBeVisible({
      timeout: 20_000,
    });
    await expect(card.getByRole('button', { name: 'Wert für Tastatur löschen' })).toBeVisible();
    await expectNoA11yViolations(page);
    await card.getByRole('button', { name: 'Wert für Tastatur löschen' }).click();
    await expect(card.getByText('Noch nichts gemessen.', { exact: false })).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test('Musiklehre: Noten lesen im Violin- und Bassschlüssel', async ({ page, consoleErrors }) => {
    test.setTimeout(150_000);
    await page.goto('./#/lernen/theory');
    const unit = page.locator('li', { has: page.getByText('Einheit 9 ·') }).first();
    await unit.locator('summary').click();
    await unit.getByRole('link', { name: 'Springen' }).click();
    await unlockAudio(page);
    await expect(page.getByText(/^Springen-Test: /)).toBeVisible();
    // Der Test mischt alle Übungen der Einheiten davor zufällig – ob ein Notenbild darunter ist,
    // ist Zufall. Deshalb danach gezielt eine Lektion im Bassschlüssel öffnen.
    await answerAllCorrectly(page);
    await expect(page.getByText('Geschafft! Alles davor ist jetzt abgeschlossen.')).toBeVisible();

    await page.goto('./#/lernen/theory/bassschluessel/1');
    await skipHearing(page);
    const image = page.getByRole('img', { name: 'Notenbild zur Frage' });
    await expect(image.locator('svg')).toBeVisible();
    await expectNoA11yViolations(page);
    await answerAllCorrectly(page);
    await expect(summaryHeading(page)).toHaveText(/^(Bestanden|Geschafft)$/);
    expect(consoleErrors).toEqual([]);
  });

  test('Musiklehre: Vorzeichen, Kadenzen und Jazz-Symbole nach dem Springen-Test', async ({
    page,
    consoleErrors,
  }) => {
    test.setTimeout(240_000);
    // Springen bis vor „Erweiterte Funktionen“: Intervalle, Quintenzirkel, Akkorde, Stufen, Skalen.
    await page.goto('./#/lernen/theory');
    const unit = page.locator('li', { has: page.getByText('Einheit 22 ·') }).first();
    await unit.locator('summary').click();
    await unit.getByRole('link', { name: 'Springen' }).click();
    await unlockAudio(page);
    await answerAllCorrectly(page, 60);
    await expect(page.getByText('Geschafft! Alles davor ist jetzt abgeschlossen.')).toBeVisible();

    const image = page.getByRole('img', { name: 'Notenbild zur Frage' });
    // Quintenzirkel: nur die Vorzeichnung im Notenbild, die Lösung nennt die Vorzeichen.
    await page.goto('./#/lernen/theory/quintenzirkel/1');
    await skipHearing(page);
    await expect(page.getByText('Welche Dur-Tonart hat diese Vorzeichen?')).toBeVisible();
    await expect(image.locator('svg')).toBeVisible();
    await page.locator('button[data-value]:not([data-correct])').first().click();
    await expect(
      page.getByText(/^Richtig war: [A-H][a-z]*-Dur: (keine Vorzeichen|\d (Kreuz|Kreuze|B) \()/),
    ).toBeVisible();
    await expectNoA11yViolations(page);

    // Kadenzen: vier Akkorde in einem Takt, die Lösung nennt die Akkordfolge.
    await page.goto('./#/lernen/theory/kadenzen-schluesse/1');
    await skipHearing(page);
    await expect(page.getByText(/^Welcher Schluss steht am Ende\? \(/)).toBeVisible();
    await expect(image.locator('svg')).toBeVisible();
    await page.locator('button[data-value]:not([data-correct])').first().click();
    await expect(page.getByText(/^Richtig war: \S+schluss \(.+\): \S+( – \S+)+$/)).toBeVisible();
    await page.getByRole('button', { name: 'Weiter' }).click();
    await answerAllCorrectly(page);
    await expect(summaryHeading(page)).toHaveText(/^(Bestanden|Geschafft)$/);

    // Jazz-Symbole: Optionstöne mit Vorzeichen, Lösung mit allen Tönen.
    await page.goto('./#/lernen/theory/jazz-symbole/1');
    await skipHearing(page);
    await expect(page.getByText('Welches Akkordsymbol passt?')).toBeVisible();
    await expect(image.locator('svg')).toBeVisible();
    await page.locator('button[data-value]:not([data-correct])').first().click();
    await expect(page.getByText(/^Richtig war: \S+: \S+( – \S+){4,}/)).toBeVisible();
    await expectNoA11yViolations(page);
    expect(consoleErrors).toEqual([]);
  });

  test('Melodiediktat: Springen-Test über die Noteneingabe, Fehler im Notenbild', async ({
    page,
    consoleErrors,
  }) => {
    test.setTimeout(300_000);
    // Springen bis „Acht Takte“: Tonhöhen zum Rhythmus, nur Rhythmus, beides, zwei Stimmen.
    await page.goto('./#/lernen/melody');
    const unit = page.locator('li', { has: page.getByText('Einheit 16 ·') }).first();
    await unit.locator('summary').click();
    await unit.getByRole('link', { name: 'Springen' }).click();
    await unlockAudio(page);
    await skipHearing(page);
    await expect(page.locator('[data-notation-mode]')).toBeVisible();
    await expectNoA11yViolations(page);
    await answerAllCorrectly(page, 30);
    await expect(page.getByText('Geschafft! Alles davor ist jetzt abgeschlossen.')).toBeVisible();

    // Erste Lektion: Rhythmus ist vorgegeben, ein falscher letzter Ton wird markiert.
    await page.goto('./#/lernen/melody/drei-toene/1');
    await skipHearing(page);
    await expect(page.locator('[data-notation-mode="pitch"]')).toBeVisible();
    await expect(page.getByRole('img', { name: 'Vorgegebener Rhythmus' })).toBeVisible();
    const raw = await page.locator('[data-solution]').getAttribute('data-solution');
    const solution = JSON.parse(raw ?? 'null') as {
      voices: { pitch: string | null; value: number; dots: number; tie: boolean }[][];
    };
    const pitched = (solution.voices[0] ?? []).filter((e) => e.pitch !== null);
    const check = page.getByRole('button', { name: 'Prüfen' });
    await writeDictation(page, solution, pitched.length - 1);
    await expect(check).toBeDisabled();
    const lastPitch = midiOf(pitched.at(-1)?.pitch ?? 'C4');
    const wrong = lastPitch < 80 ? lastPitch + 2 : lastPitch - 2;
    await page.locator(`[data-midi="${String(wrong)}"]`).click();
    await check.click();
    await expect(page.getByRole('heading', { level: 2, name: /^Richtig/ })).toBeHidden();
    await expect(page.getByText('Lösung', { exact: true })).toBeVisible();
    await expect(page.getByText('Deine Eingabe', { exact: true })).toBeVisible();
    await expectNoA11yViolations(page);
    expect(consoleErrors).toEqual([]);
  });

  test('Melodiediktat am kleinen Handy: Notenbild und Klaviatur ohne Scrollen (D-162)', async ({
    page,
    consoleErrors,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'Nur am Handy liegt „Prüfen“ fest unten.');
    await page.setViewportSize({ width: 390, height: 664 });
    await completeUnits(page, ['theory.violinschluessel', 'degrees.fuenftonraum']);
    await page.goto('./#/lernen/melody/drei-toene/1');
    await unlockAudio(page);
    await skipHearing(page);
    await expect(page.locator('[data-notation-mode="pitch"]')).toBeVisible();
    // Nur die Lagen, in denen die Melodie liegen kann: eine Reihe statt drei.
    await expectKeyboardInOneRow(page);
    await expectKeysAboveBar(page);
    // Das Notenbild, in das die Töne wandern, steht ganz unter dem Kopf; nur der vorgegebene
    // Rhythmus darüber darf unter den Kopf rollen.
    const staff = page.getByRole('img', { name: 'Deine Eingabe im Notenbild' });
    const head = await page
      .locator('[data-focus-header]')
      .evaluate((el) => el.getBoundingClientRect().bottom);
    expect(await staff.evaluate((el) => el.getBoundingClientRect().top)).toBeGreaterThanOrEqual(
      head,
    );
    // In C-Dur ohne Wechselnoten legt die Vorzeichnung jede Schreibweise fest.
    await expect(page.getByRole('button', { name: /enharmonisch umdeuten/ })).toHaveCount(0);
    await expectNoA11yViolations(page);

    // Eingeben verschiebt nichts: Die Tasten bleiben über der Leiste.
    const raw = await page.locator('[data-solution]').getAttribute('data-solution');
    const solution = JSON.parse(raw ?? 'null') as {
      voices: { pitch: string | null; value: number; dots: number; tie: boolean }[][];
    };
    await writeDictation(page, solution);
    await expectKeysAboveBar(page);
    await page.getByRole('button', { name: 'Prüfen' }).click();
    await expect(page.getByRole('heading', { level: 2, name: /^Richtig/ })).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test('Kursübersicht zeigt alle Kurse, Absolutes Gehör als Zusatzkurs', async ({ page }) => {
    await page.goto('./#/lernen');
    for (const name of [
      'Intervalle',
      'Tonhöhe',
      'Musiklehre',
      'Absolutes Gehör',
      'Akkorde',
      'Tonleitern und Modi',
      'Tonstufen',
      'Harmonik',
      'Nach Gehör spielen',
      'Rhythmus',
      'Melodiediktat',
      'Singen',
      'Mehrstimmiges Hören',
      'Tontechnisches Hören',
    ]) {
      await expect(page.getByRole('heading', { level: 3, name })).toBeVisible();
    }
    // Vier Gruppen statt einer langen Liste; Absolutes Gehör steht bei den Zusatzkursen.
    for (const name of ['Hören', 'Wissen und Rhythmus', 'Anwenden', 'Zusatzkurse']) {
      await expect(page.getByRole('heading', { level: 2, name })).toBeVisible();
    }
    await expect(
      page
        .getByRole('region', { name: 'Zusatzkurse' })
        .getByRole('link', { name: 'Absolutes Gehör' }),
    ).toBeVisible();
    await expectNoA11yViolations(page);
  });
});

test.describe('Tagestraining', () => {
  test('ohne Lernkarten: freundlicher Hinweis', async ({ page }) => {
    await page.goto('./#/training');
    await expect(page.getByRole('heading', { name: 'Noch nichts zu wiederholen' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Zu den Kursen' })).toBeVisible();
    await expectNoA11yViolations(page);
  });

  test('nach einer Lektion: Training von der Startseite aus', async ({ page, consoleErrors }) => {
    test.setTimeout(120_000);
    await startFirstLesson(page, 'intervals');
    await answerAllCorrectly(page);

    await page.goto('./');
    const card = page.getByRole('region', { name: 'Tagestraining' });
    await expect(card).toBeVisible();
    // Startseite und Training planen gleich: dieselben Fragen, dieselbe Dauer (D-138).
    const line = card.locator('p', { hasText: /Fragen?\s· etwa \d+ min/ });
    const [, questions, minutes] =
      /(\d+) Fragen?\s· etwa (\d+) min/.exec(await line.innerText()) ?? [];
    expect(questions).toBeDefined();
    await expectNoA11yViolations(page);
    await card.getByRole('link', { name: 'Training starten' }).click();
    // Erst der Überblick: wie viele Fragen, welche Kurse heute dabei sind.
    await expect(
      page.getByRole('heading', { level: 2, name: `${String(questions)} Fragen` }),
    ).toBeVisible();
    await expect(page.getByText(`etwa ${String(minutes)} min`, { exact: true })).toBeVisible();
    await expect(page.getByRole('listitem').filter({ hasText: /^Intervalle$/ })).toBeVisible();
    await expectNoA11yViolations(page);
    await page.getByRole('button', { name: 'Los geht’s' }).click();
    await unlockAudio(page);
    await answerAllCorrectly(page, 80);
    await expect(summaryHeading(page)).toHaveText('Geschafft');
    await expect(page.getByText(/^Training geschafft/)).toBeVisible();
    await expectNoA11yViolations(page);

    // Lektion und Training: Serie und Tagesziel in einem Moment.
    await page.getByRole('link', { name: 'Zur Startseite' }).click();
    await expect(page.getByText('Tagesziel erreicht', { exact: true })).toBeVisible();
    await passDayMoment(page);
    await expect(page.getByText('2 von 2 Lektionen')).toBeVisible();
    await mainNav(page).getByRole('link', { name: 'Statistik' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Lernkarten' })).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });
});

test.describe('Tagestraining auswählen', () => {
  test('Kurse abwählen, Thema in der Frage herausnehmen, rückgängig und wieder aufnehmen', async ({
    page,
    consoleErrors,
  }) => {
    test.setTimeout(150_000);
    await startFirstLesson(page, 'intervals');
    await answerAllCorrectly(page);
    // Zweiter Kurs (der Ton ist schon an).
    await page.goto('./#/lernen/pitch');
    await page
      .getByRole('link', { name: /: Starten$/ })
      .first()
      .click();
    await skipHearing(page);
    await answerAllCorrectly(page);

    await page.goto('./#/training');
    const plan = page.getByRole('heading', { level: 2, name: /^\d+ Fragen$/ });
    await expect(plan).toBeVisible();
    const before = await plan.textContent();
    const chips = page.getByRole('region', { name: /^\d+ Fragen$/ }).getByRole('listitem');
    await expect(chips.filter({ hasText: /^Intervalle$/ })).toBeVisible();
    await expect(chips.filter({ hasText: /^Tonhöhe$/ })).toBeVisible();

    // Tonhöhe für heute abwählen: die Auswahl bleibt gespeichert.
    await page.getByRole('button', { name: 'Anpassen' }).click();
    const pitch = page.getByRole('switch', { name: 'Tonhöhe' });
    await expect(pitch).toBeChecked();
    await expectNoA11yViolations(page);
    await pitch.click();
    await expect(pitch).not.toBeChecked();
    await page.getByRole('button', { name: 'Fertig' }).click();
    await expect(page.getByText('Heute nicht dabei: Tonhöhe')).toBeVisible();
    await expect(plan).not.toHaveText(before ?? '');
    await page.reload();
    await expect(page.getByText('Heute nicht dabei: Tonhöhe')).toBeVisible();

    // Alles abgewählt: Start geht nicht, die Schalter sind gleich offen.
    await page.getByRole('button', { name: 'Anpassen' }).click();
    await page.getByRole('switch', { name: 'Intervalle' }).click();
    await expect(page.getByText(/^Heute ist nichts ausgewählt/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Los geht’s' })).toBeDisabled();
    await page.getByRole('switch', { name: 'Intervalle' }).click();
    await page.getByRole('switch', { name: 'Tonhöhe' }).click();
    await expect(page.getByRole('switch', { name: 'Tonhöhe' })).toBeChecked();

    await page.getByRole('button', { name: 'Los geht’s' }).click();
    await unlockAudio(page);
    const exclude = page.getByRole('button', { name: /^„.+“ nicht mehr im Tagestraining$/ });
    await expect(exclude).toBeVisible();
    const topic = (await exclude.textContent())?.match(/„(.+)“/)?.[1] ?? '';
    expect(topic.length).toBeGreaterThan(0);
    const progressText = page.getByText(/^Frage 1 von \d+$/);
    await expect(progressText).toBeVisible();
    const total = Number((await progressText.textContent())?.match(/von (\d+)/)?.[1]);

    // Herausnehmen: Hinweis mit Rückgängig, weniger Fragen.
    await exclude.click();
    const notice = page
      .getByRole('status')
      .filter({ hasText: 'kommt nicht mehr im Tagestraining' });
    await expect(notice).toContainText(`„${topic}“`);
    await expect(
      page.getByText(new RegExp(`^Frage 1 von (?!${String(total)}$)\\d+$`)),
    ).toBeVisible();
    await expectNoA11yViolations(page);
    await notice.getByRole('button', { name: 'Rückgängig' }).click();
    await expect(notice).toBeHidden();
    await expect(page.getByText(`Frage 1 von ${String(total)}`, { exact: true })).toBeVisible();

    // Diesmal wirklich herausnehmen und das Training beenden.
    await page.getByRole('button', { name: `„${topic}“ nicht mehr im Tagestraining` }).click();
    await answerAllCorrectly(page, 80);
    await expect(summaryHeading(page)).toHaveText('Geschafft');

    // Bei der nächsten Runde steht das Thema unter „Nicht im Tagestraining“ und lässt sich zurückholen.
    await page.getByRole('button', { name: 'Noch eine Runde' }).click();
    await passDayMoment(page);
    const topics = page.getByRole('region', { name: 'Nicht im Tagestraining' });
    await expect(topics.getByText(topic, { exact: true })).toBeVisible();
    await expectNoA11yViolations(page);
    await topics.getByRole('button', { name: `Wieder aufnehmen: „${topic}“` }).click();
    await expect(topics).toBeHidden();
    expect(consoleErrors).toEqual([]);
  });
});

test.describe('Schwächen gezielt üben', () => {
  test('Verwechslungen werden zum Kontrast-Drill', async ({ page, consoleErrors }) => {
    test.setTimeout(120_000);
    await startFirstLesson(page, 'intervals');
    await answerWrong(page);
    await answerWrong(page);
    await answerAllCorrectly(page);

    await page.goto('./#/ueben');
    const drill = page.getByRole('link', { name: /↔.*Drill starten$/ }).first();
    await expect(drill).toBeVisible();
    await expectNoA11yViolations(page);
    await drill.click();
    // Ton ist seit der Lektion schon an (Wechsel nur innerhalb der Seite).
    await skipHearing(page);
    await expect(page.locator('button[data-value]')).toHaveCount(2);
    await answerAllCorrectly(page);
    await expect(summaryHeading(page)).toHaveText('Geschafft');
    expect(consoleErrors).toEqual([]);
  });

  test('Hörschwelle messen und speichern', async ({ page, consoleErrors }) => {
    test.setTimeout(120_000);
    await page.goto('./#/ueben/hoerschwelle');
    await expect(page.getByRole('heading', { level: 1, name: 'Hörschwelle messen' })).toBeVisible();
    await expect(page.getByText('Noch keine Messung.')).toBeVisible();
    await expectNoA11yViolations(page);
    await page.getByRole('button', { name: 'Messung starten' }).click();
    await unlockAudio(page);

    // Unter 20 Cent absichtlich falsch: So entstehen Wendepunkte um etwa 20 Cent.
    const result = page.getByTestId('threshold-value');
    for (let i = 0; i < 80; i++) {
      const answer = page.locator('button[data-correct]:enabled').first();
      await expect(answer.or(result).first()).toBeVisible();
      if (await result.isVisible()) break;
      const cents = Number(await page.locator('[data-cents]').getAttribute('data-cents'));
      const wanted = cents >= 20 ? 'true' : 'false';
      await page.locator(`button[data-correct="${wanted}"]:enabled`).click();
      await expect(page.locator('button[data-correct]:enabled')).toHaveCount(0);
    }
    await expect(result).toHaveText(/^\d+ Cent$/);
    const cents = Number((await result.textContent())?.replace(/\D/g, ''));
    expect(cents).toBeGreaterThan(8);
    expect(cents).toBeLessThan(45);
    await expect(page.getByRole('heading', { name: 'Bisherige Messungen' })).toBeVisible();
    await expect(page.getByText(/: \d+ Cent$/)).toBeVisible();
    await expectNoA11yViolations(page);
    expect(consoleErrors).toEqual([]);
  });
});
