import type { Page } from '@playwright/test';
import { expect, expectNoA11yViolations, test } from './fixtures';

/**
 * Heraushören (D-142): eigene Aufnahme laden, abspielen, Schleife mit Pause zum Nachspielen,
 * Tempo, Abschnitte, Klaviatur und Notizen. Die Aufnahme entsteht im Test: eine kleine Melodie
 * als WAV, damit kein fremdes Material im Projekt liegt.
 */

/** 12 Sekunden Melodie, ein Ton je 0,6 s, Mono 16 kHz. */
function melodyWav(seconds = 12): Buffer {
  const rate = 16_000;
  const notes = [60, 62, 64, 65, 67, 65, 64, 62, 60, 64, 67, 72, 67, 64, 60, 55, 60, 64, 67, 72];
  const per = seconds / notes.length;
  const samples = Math.round(rate * seconds);
  const data = Buffer.alloc(44 + samples * 2);
  data.write('RIFF', 0);
  data.writeUInt32LE(36 + samples * 2, 4);
  data.write('WAVE', 8);
  data.write('fmt ', 12);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20);
  data.writeUInt16LE(1, 22);
  data.writeUInt32LE(rate, 24);
  data.writeUInt32LE(rate * 2, 28);
  data.writeUInt16LE(2, 32);
  data.writeUInt16LE(16, 34);
  data.write('data', 36);
  data.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i++) {
    const t = i / rate;
    const n = Math.min(notes.length - 1, Math.floor(t / per));
    const local = t - n * per;
    const f = 440 * 2 ** (((notes[n] ?? 69) - 69) / 12);
    const env = Math.min(1, local / 0.01) * Math.exp(-3 * local);
    const v = 0.6 * env * Math.sin(2 * Math.PI * f * local);
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2);
  }
  return data;
}

const wave = (page: Page) => page.locator('[data-waveform]');
const playButton = (page: Page) => page.locator('[data-play]');
const loopToggle = (page: Page) => page.locator('[data-loop-toggle]');
const summary = (page: Page) => page.locator('[data-loop-summary]');

/** Stelle in ganzen Sekunden (vom Wellenbild, das als Schieberegler bedienbar ist). */
async function position(page: Page): Promise<number> {
  return Number(await wave(page).getAttribute('aria-valuenow'));
}

async function addRecording(page: Page, name = 'Mein Lied.wav') {
  await page.goto('./#/ueben/heraushoeren');
  await expect(page.getByRole('heading', { level: 1, name: 'Heraushören' })).toBeVisible();
  await page
    .locator('[data-recording-input]')
    .setInputFiles({ name, mimeType: 'audio/wav', buffer: melodyWav() });
  await expect(page).toHaveURL(/#\/ueben\/heraushoeren\/\d+$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(name.replace(/\.wav$/, ''));
  await expect(wave(page)).not.toHaveAttribute('aria-disabled', 'true');
}

test('Aufnahme laden, in Schleife mit Pause üben, und alles bleibt gemerkt', async ({
  page,
  consoleErrors,
}) => {
  test.setTimeout(90_000);
  // Über „Üben“ finden
  await page.goto('./#/ueben');
  await page.getByRole('link', { name: /Heraushören/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Heraushören' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Noch keine Aufnahme' })).toBeVisible();

  await addRecording(page);
  // Das Wellenbild wird nach dem Laden gezeichnet.
  await expect(wave(page).locator('svg').first()).toBeVisible({ timeout: 15_000 });
  await expect(wave(page)).toHaveAttribute('aria-valuetext', '0 Sekunden von 12 Sekunden');

  // Abspielen: Die Stelle läuft.
  await playButton(page).click();
  await expect(playButton(page)).toHaveAttribute('aria-label', 'Anhalten');
  await expect.poll(() => position(page), { timeout: 10_000 }).toBeGreaterThanOrEqual(1);

  // Anfang hier, eine gute Sekunde später das Ende: Die Schleife läuft sofort.
  await page.getByRole('button', { name: 'Anfang setzen' }).click();
  await expect(summary(page)).toContainText('Jetzt das Ende setzen');
  // Die Position zählt ganze Sekunden, abgerundet; der echte Anfang liegt bis zu einer Sekunde
  // dahinter. Erst zwei Sekunden weiter ist die Stelle sicher länger als die kürzeste Schleife.
  const start = await position(page);
  await expect
    .poll(() => position(page), { timeout: 10_000, intervals: [100] })
    .toBeGreaterThanOrEqual(start + 2);
  await page.getByRole('button', { name: 'Ende setzen' }).click();
  await expect(summary(page)).toContainText(' bis ');
  await expect(loopToggle(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('switch', { name: 'Schleife wiederholen' })).toBeChecked();
  // Drei Sekunden später ist die Stelle immer noch in der Schleife.
  await page.waitForTimeout(3000);
  expect(await position(page)).toBeLessThanOrEqual(start + 3);

  // Pause zum Nachspielen: „Jetzt du“ erscheint, „Weiter“ überspringt sie.
  await page.getByRole('radio', { name: 'Zum Nachspielen' }).click();
  await expect(page.locator('[data-your-turn]')).toBeVisible({ timeout: 8000 });
  await expect(playButton(page)).toHaveAttribute('aria-label', 'Anhalten');
  await page.getByRole('button', { name: 'Weiter' }).click();
  await expect(page.locator('[data-your-turn]')).toBeHidden();
  await page.getByRole('radio', { name: 'Keine' }).click();

  // Als Abschnitt merken
  await page.getByRole('button', { name: 'Schleife als Abschnitt merken' }).click();
  const rows = page.locator('[data-sections] li');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('Abschnitt 1');
  await expect(page.getByRole('button', { name: 'Schleife als Abschnitt merken' })).toBeDisabled();

  // Tempo
  await page.getByRole('button', { name: '75 % Tempo' }).click();
  await expect(page.getByRole('button', { name: '75 % Tempo' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByRole('slider', { name: 'Tempo' })).toHaveAttribute(
    'aria-valuetext',
    '75 %',
  );

  // Töne suchen und in die Notizen übernehmen
  await page.locator('[data-midi="60"]').first().click();
  await page.locator('[data-midi="64"]').first().click();
  await expect(page.locator('[data-trail]')).not.toBeEmpty();
  await page.getByRole('button', { name: 'In die Notizen' }).click();
  await expect(page.getByText('In den Notizen.')).toBeVisible();
  const notes = page.getByRole('textbox', { name: 'Was du herausgehört hast' });
  await expect(notes).not.toHaveValue('');
  await notes.press('End');
  await notes.pressSequentially(' Tonart C-Dur');

  // Anhalten (das Textfeld verliert dabei den Fokus und speichert)
  await playButton(page).click();
  await expect(playButton(page)).toHaveAttribute('aria-label', 'Abspielen');
  const loopText = await summary(page).innerText();

  await expectNoA11yViolations(page);

  // Neu laden: Schleife, Tempo, Abschnitt und Notizen sind noch da.
  await page.reload();
  await expect(wave(page)).not.toHaveAttribute('aria-disabled', 'true');
  await expect(summary(page)).toHaveText(loopText);
  await expect(page.getByRole('button', { name: '75 % Tempo' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.locator('[data-sections] li')).toHaveCount(1);
  await expect(page.getByRole('textbox', { name: 'Was du herausgehört hast' })).toHaveValue(
    /Tonart C-Dur$/,
  );
  // Das Wellenbild wird nicht noch einmal berechnet, sondern kommt gespeichert.
  await expect(wave(page).locator('svg').first()).toBeVisible();

  // Liste: zuletzt geöffnet, mit Abschnitten
  await page.getByRole('button', { name: 'Schließen' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Heraushören' })).toBeVisible();
  const row = page.getByRole('link', { name: /Mein Lied/ });
  await expect(row).toContainText('0:12');
  await expect(row).toContainText('1 Abschnitt');
  await expect(page.getByText(/nicht in der Datensicherung/)).toBeVisible();
  expect(consoleErrors).toEqual([]);
});

test('Tonart zu den gespielten Tönen und Akkord aus gesammelten Tönen (D-176)', async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  await addRecording(page);
  const key = (midi: number) => page.locator(`[data-midi="${String(midi)}"]`).first();

  // Unter drei Tönen bittet Ohrwerk um Geduld, dann nennt es passende Tonarten.
  await key(60).click();
  await key(62).click();
  await expect(page.locator('[data-keys="wait"]')).toBeVisible();
  for (const midi of [64, 65, 71]) await key(midi).click();
  const keys = page.locator('[data-keys="match"]');
  await expect(keys).toContainText('C-Dur oder a-Moll');
  await expect(keys).toContainText('Welcher Grundton klingt in der Aufnahme nach Zuhause?');

  // Akkord bauen: Jeder Tipp sammelt einen Ton, ein zweiter Tipp nimmt ihn wieder heraus.
  await page.getByRole('radio', { name: 'Akkord bauen' }).click();
  await expect(page.locator('[data-chord]')).toContainText('Tippe die Töne an');
  for (const midi of [64, 67, 72]) await key(midi).click();
  const builder = page.locator('[data-chord-builder]');
  await expect(page.locator('[data-chord]')).toHaveText('C/E');
  await expect(builder).toContainText('C-Dur, E im Bass');
  await expect(builder).toContainText('e¹ g¹ c²');
  await key(64).click();
  await expect(page.locator('[data-chord]')).toHaveText('Intervall: reine Quarte');
  await key(64).click();
  await expect(page.locator('[data-chord]')).toHaveText('C/E');
  await page.getByRole('button', { name: 'Zusammen' }).click();
  await page.getByRole('button', { name: 'Nacheinander' }).click();
  await expectNoA11yViolations(page);

  // In die Notizen: Akkord mit seinen Tönen, danach ist die Sammlung leer.
  await builder.getByRole('button', { name: 'In die Notizen' }).click();
  await expect(page.getByText('In den Notizen.')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Was du herausgehört hast' })).toHaveValue(
    /C\/E \(e¹ g¹ c²\)/,
  );
  await expect(page.locator('[data-chord]')).toContainText('Tippe die Töne an');

  // Zurück bei den Einzeltönen stehen die gespielten Töne und die Tonart noch da.
  await page.getByRole('radio', { name: 'Einzeltöne' }).click();
  await expect(keys).toContainText('C-Dur oder a-Moll');
  expect(consoleErrors).toEqual([]);
});

test('ein am MIDI-Keyboard gegriffener Akkord wird benannt (D-176)', async ({ page }) => {
  // Test-Keyboard statt Web MIDI: braucht den Debug-Schalter.
  await page.addInitScript(() => {
    localStorage.setItem('ohrwerk.debug', '1');
    localStorage.setItem('ohrwerk.fakeMidi', '1');
  });
  await page.goto('./#/einstellungen');
  const midi = page.locator('[data-midi-status]');
  await midi.getByRole('button', { name: 'MIDI-Keyboard verbinden' }).click();
  await expect(midi).toHaveAttribute('data-midi-status', 'ready');
  await addRecording(page);
  await expect
    .poll(() => page.evaluate(() => typeof window.__ohrwerkFakeMidi === 'object'))
    .toBe(true);
  await page.evaluate(() => window.__ohrwerkFakeMidi?.chord([64, 67, 72]));
  const grabbed = page.locator('[data-grabbed]');
  await expect(grabbed).toContainText('Gegriffen: C/E');
  await expect(grabbed).toContainText('C-Dur, E im Bass');
  // Der Akkord bleibt nach dem Loslassen stehen, die Töne zählen als gespielt.
  await expect(page.locator('[data-trail]')).toHaveText('e¹ g¹ c²');
  await expect(grabbed).toContainText('C/E');
});

test('Tonart der Aufnahme festlegen: Tonleiter, Stufen, Akkordstufe, Kadenz und Grundton (D-177, D-178)', async ({
  page,
}) => {
  await addRecording(page);
  const key = (midi: number) => page.locator(`[data-midi="${String(midi)}"]`).first();
  const songKey = page.getByRole('combobox', { name: 'Tonart der Aufnahme' });
  await expect(songKey).toHaveValue('');

  // Vorschläge aus den gespielten Tönen stehen oben in der Auswahl.
  for (const midi of [60, 62, 64, 65, 71]) await key(midi).click();
  await expect(songKey.locator('optgroup[label="Passt zu deinen Tönen"] option')).toHaveText([
    'C-Dur',
    'a-Moll',
  ]);
  await songKey.selectOption('C:major');

  // Die Klaviatur zeigt Grundton und Tonleiter, die Töne stehen als Stufen da. Fremde Töne
  // heißen für Screenreader wie ihre Stufe (♭2 = des), die C-Tasten sichtbar weiter c.
  await expect(page.getByRole('button', { name: 'c¹, Grundton' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'd¹, in der Tonart' })).toBeVisible();
  await expect(page.locator('[data-midi="61"]').first()).toHaveAccessibleName('des¹');
  await expect(page.locator('[data-degrees]')).toHaveText('Stufen in C-Dur: 1 2 3 4 7');

  // Akkord bauen: G7 ist die Dominante.
  await page.getByRole('radio', { name: 'Akkord bauen' }).click();
  for (const midi of [55, 59, 62, 65]) await key(midi).click();
  await expect(page.locator('[data-chord]')).toHaveText('G7');
  await expect(page.locator('[data-chord-degree]')).toHaveText('Stufe V⁷ in C-Dur');
  await expectNoA11yViolations(page);

  // Kadenz und Grundton halten: Der Halteton läuft, bis man ihn ausschaltet.
  await expect(page.getByText(/Passt die Tonart, klingt er ruhig/)).toBeVisible();
  await page.getByRole('button', { name: 'Kadenz' }).click();
  await page.getByRole('button', { name: 'Grundton halten' }).click();
  await expect(page.getByRole('button', { name: 'Grundton aus' })).toBeVisible();
  await page.getByRole('button', { name: 'Grundton aus' }).click();
  await expect(page.getByRole('button', { name: 'Grundton halten' })).toBeVisible();

  // Die Tonart bleibt gemerkt und steht in der Liste.
  await page.reload();
  await expect(wave(page)).not.toHaveAttribute('aria-disabled', 'true');
  await expect(songKey).toHaveValue('C:major');
  await expect(page.getByRole('button', { name: 'c¹, Grundton' })).toBeVisible();
  await page.getByRole('button', { name: 'Schließen' }).click();
  await expect(page.getByRole('link', { name: /Mein Lied/ })).toContainText('C-Dur');

  // In Moll die natürliche Tonleiter: g gehört dazu, gis zeigt sich erst als Stufe 7.
  await page.getByRole('link', { name: /Mein Lied/ }).click();
  await songKey.selectOption('A:minor');
  await expect(page.locator('[data-midi="67"]').first()).toHaveAccessibleName('g¹, in der Tonart');
  await expect(page.locator('[data-midi="68"]').first()).toHaveAccessibleName('gis¹');

  // Wieder offen: keine Tonleiter mehr, und ein laufender Halteton endet.
  await page.getByRole('button', { name: 'Grundton halten' }).click();
  await songKey.selectOption('');
  await expect(page.locator('[data-midi="60"]').first()).toHaveAccessibleName('c¹');
  await expect(page.locator('[data-key-tools]')).toHaveCount(0);
  await songKey.selectOption('C:major');
  await expect(page.getByRole('button', { name: 'Grundton halten' })).toBeVisible();
});

test('Tempo der Aufnahme mittippen (D-179)', async ({ page }) => {
  await addRecording(page);
  await expect(wave(page)).not.toHaveAttribute('aria-disabled', 'true');
  const tap = page.locator('[data-tap-tempo]');
  const readout = page.locator('[data-bpm]');
  await expect(readout).toHaveText(/mindestens viermal/);

  await tap.click();
  await expect(readout).toHaveText('Noch 3× tippen');
  for (let i = 0; i < 3; i++) {
    await page.waitForTimeout(450);
    await tap.click();
  }
  await expect(readout).toHaveText(/^Tempo der Aufnahme: etwa \d+ BPM$/);
  const bpm = Number(/etwa (\d+) BPM/.exec((await readout.textContent()) ?? '')?.[1]);
  expect(bpm).toBeGreaterThan(80);
  expect(bpm).toBeLessThan(140);

  // Langsamer abgespielt: Das Original bleibt, dazu das Tempo, das man gerade hört.
  await page.getByRole('button', { name: '50 % Tempo' }).click();
  await expect(readout).toHaveText(
    new RegExp(`etwa ${String(bpm)} BPM\u00a0· bei 50 % etwa ${String(Math.round(bpm / 2))}$`),
  );

  // Auch die Taste T tippt; nach langer Pause beginnt das Zählen von vorn.
  await page.waitForTimeout(2100);
  await page.locator('body').press('t');
  await expect(readout).toHaveText('Noch 3× tippen');
  // Bleibt es bei einem Tipp, zeigt die Anzeige nach der Pause wieder das gemessene Tempo.
  await expect(readout).toContainText(`etwa ${String(bpm)} BPM`, { timeout: 4000 });

  // Gemerkt und in der Liste.
  await page.reload();
  await expect(readout).toContainText(`etwa ${String(bpm)} BPM`);
  await page.getByRole('button', { name: 'Schließen' }).click();
  await expect(page.getByRole('link', { name: /Mein Lied/ })).toContainText(`${String(bpm)} BPM`);
});

test('Tastenkürzel, Umbenennen, Abschnitt zurückholen und Aufnahme löschen', async ({
  page,
  isMobile,
  consoleErrors,
}) => {
  test.setTimeout(90_000);
  await addRecording(page, 'Probe.wav');

  if (!isMobile) {
    // Leertaste spielt, A und B setzen die Schleife, L schaltet sie aus.
    await page.keyboard.press('Space');
    await expect(playButton(page)).toHaveAttribute('aria-label', 'Anhalten');
    await expect.poll(() => position(page), { timeout: 10_000 }).toBeGreaterThanOrEqual(1);
    await page.keyboard.press('a');
    const start = await position(page);
    await expect.poll(() => position(page), { timeout: 10_000 }).toBeGreaterThanOrEqual(start + 2);
    await page.keyboard.press('b');
    await expect(loopToggle(page)).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('l');
    await expect(loopToggle(page)).toHaveAttribute('aria-pressed', 'false');
    await page.keyboard.press('Space');
    await expect(playButton(page)).toHaveAttribute('aria-label', 'Abspielen');
    // Pfeil links springt zurück (höchstens bis zum Anfang).
    await page.keyboard.press('ArrowLeft');
    await expect.poll(() => position(page)).toBe(0);
  } else {
    // Am Handy: Ende ohne Anfang nimmt die Sekunden davor.
    await playButton(page).click();
    await expect.poll(() => position(page), { timeout: 10_000 }).toBeGreaterThanOrEqual(2);
    await page.getByRole('button', { name: 'Ende setzen' }).click();
    await expect(summary(page)).toContainText('0:00,0 bis');
    await playButton(page).click();
  }

  // Umbenennen
  await page.getByRole('button', { name: 'Umbenennen' }).click();
  const dialog = page.getByRole('dialog', { name: 'Aufnahme umbenennen' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('textbox', { name: 'Name' }).fill('Blues in F');
  await dialog.getByRole('button', { name: 'Speichern' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Blues in F');

  // Abschnitt merken, umbenennen, löschen und zurückholen
  await page.getByRole('button', { name: 'Schleife als Abschnitt merken' }).click();
  await page.getByRole('button', { name: '„Abschnitt 1“ umbenennen' }).click();
  const sectionDialog = page.getByRole('dialog', { name: '„Abschnitt 1“ umbenennen' });
  await sectionDialog.getByRole('textbox', { name: 'Name des Abschnitts' }).fill('Refrain');
  await sectionDialog.getByRole('textbox', { name: 'Name des Abschnitts' }).press('Enter');
  await expect(sectionDialog).toBeHidden();
  const rows = page.locator('[data-sections] li');
  await expect(rows.first()).toContainText('Refrain');
  await page.getByRole('button', { name: '„Refrain“ löschen' }).click();
  await expect(rows).toHaveCount(0);
  await expect(page.getByText('„Refrain“ gelöscht.')).toBeVisible();
  await page.getByRole('button', { name: 'Rückgängig' }).click();
  await expect(rows).toHaveCount(1);

  // Antippen übt den Abschnitt in Schleife.
  await rows
    .first()
    .getByRole('button', { name: /^Refrain/ })
    .click();
  await expect(playButton(page)).toHaveAttribute('aria-label', 'Anhalten');
  await expect(loopToggle(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(rows.first().getByRole('button', { name: /^Refrain/ })).toHaveAttribute(
    'aria-current',
    'true',
  );

  // Löschen mit Rückfrage
  await page.getByRole('button', { name: 'Aufnahme löschen' }).click();
  const confirm = page.getByRole('dialog', { name: '„Blues in F“ löschen?' });
  await confirm.getByRole('button', { name: 'Aufnahme löschen' }).click();
  await expect(page).toHaveURL(/#\/ueben\/heraushoeren$/);
  await expect(page.getByRole('heading', { name: 'Noch keine Aufnahme' })).toBeVisible();
  await expect(page.getByText('Aufnahme gelöscht.')).toBeVisible();
  expect(consoleErrors).toEqual([]);
});

test('falsche Dateien und fehlende Aufnahmen werden freundlich erklärt', async ({
  page,
  consoleErrors,
}) => {
  await page.goto('./#/ueben/heraushoeren');
  await page.locator('[data-recording-input]').setInputFiles({
    name: 'einkauf.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('Milch, Brot'),
  });
  await expect(page.getByText('Das ist keine Audio- oder Videodatei.')).toBeVisible();
  await expect(page).toHaveURL(/#\/ueben\/heraushoeren$/);

  // Kaputte Datei mit passender Endung: Der Browser kann sie nicht abspielen.
  await page.locator('[data-recording-input]').setInputFiles({
    name: 'kaputt.mp3',
    mimeType: 'audio/mpeg',
    buffer: Buffer.from('kein echter Ton'),
  });
  await expect(page.getByText(/kann die Datei nicht abspielen/)).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole('heading', { name: 'Noch keine Aufnahme' })).toBeVisible();

  await page.goto('./#/ueben/heraushoeren/999');
  await expect(page.getByText('Diese Aufnahme gibt es nicht mehr.')).toBeVisible();
  await page.getByRole('link', { name: 'Zu den Aufnahmen' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Heraushören' })).toBeVisible();
  expect(consoleErrors).toEqual([]);
});

test('nur echte Übungszeit zählt: Abspielen wird als Sitzung gespeichert', async ({ page }) => {
  test.setTimeout(60_000);
  await addRecording(page, 'Zeit.wav');
  await playButton(page).click();
  await expect.poll(() => position(page), { timeout: 10_000 }).toBeGreaterThanOrEqual(3);
  await playButton(page).click();
  // Liegen lassen zählt nicht mit.
  await page.waitForTimeout(2500);
  await page.getByRole('button', { name: 'Schließen' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Heraushören' })).toBeVisible();
  const read = () =>
    page.evaluate(
      () =>
        new Promise<{ type: string; durationMs: number; questions: number }[]>(
          (resolve, reject) => {
            const request = indexedDB.open('ohrwerk');
            request.onerror = () => reject(new Error('DB'));
            request.onsuccess = () => {
              const db = request.result;
              const all = db.transaction('sessions', 'readonly').objectStore('sessions').getAll();
              all.onsuccess = () => {
                resolve(all.result as { type: string; durationMs: number; questions: number }[]);
                db.close();
              };
              all.onerror = () => reject(new Error('Sitzungen'));
            };
          },
        ),
    );
  await expect
    .poll(async () => (await read()).filter((s) => s.type === 'transcribe').length)
    .toBe(1);
  const [session] = (await read()).filter((s) => s.type === 'transcribe');
  expect(session?.questions).toBe(0);
  // Rund drei Sekunden Musik, die stille Zeit danach nicht.
  expect(session?.durationMs).toBeGreaterThanOrEqual(2500);
  expect(session?.durationMs).toBeLessThan(5500);
});

for (const theme of ['light', 'dark'] as const) {
  const label = theme === 'light' ? 'hellen' : 'dunklen';
  test(`Spieler im ${label} Design ohne axe-Befund, auch während „Jetzt du“`, async ({ page }) => {
    test.setTimeout(60_000);
    await page.addInitScript((value) => {
      localStorage.setItem('ohrwerk.settings', JSON.stringify({ state: { theme: value } }));
    }, theme);
    await addRecording(page, 'Farben.wav');
    await page.getByRole('button', { name: '50 % Tempo' }).click();
    await playButton(page).click();
    await page.getByRole('button', { name: 'Anfang setzen' }).click();
    const start = await position(page);
    await expect.poll(() => position(page), { timeout: 10_000 }).toBeGreaterThanOrEqual(start + 2);
    await page.getByRole('button', { name: 'Ende setzen' }).click();
    await page.getByRole('radio', { name: 'Zum Nachspielen' }).click();
    await expect(page.locator('[data-your-turn]')).toBeVisible({ timeout: 10_000 });
    await expectNoA11yViolations(page);
    await playButton(page).click();
    await expect(playButton(page)).toHaveAttribute('aria-label', 'Abspielen');
  });
}
