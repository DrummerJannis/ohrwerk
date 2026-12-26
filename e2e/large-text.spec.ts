import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { unlockAudio } from './helpers';
import { seedStats } from './stats-seed';

/**
 * Große Schrift auf kleinen Handys (D-151): Bei 150 % Schrift auf 320 und 390 px bricht kein Wort
 * mitten im Wort um (Silbentrennung mit Strich ist erlaubt), kein Text ragt aus Seite oder Knopf.
 * Geprüft werden die Stellen, an denen die Prüfsonde über alle Seiten und Lektionen Fehler fand:
 * Antwortraster, Hörphase, Notenwerte, Klangbibliothek, Kursseite, Prüfungsliste, Einstellungen,
 * Statistik und Lizenzen.
 */

const COURSES = [
  'intervals',
  'pitch',
  'absolute',
  'theory',
  'chords',
  'scales',
  'degrees',
  'harmony',
  'by-ear',
  'rhythm',
  'melody',
  'singing',
  'pruefung',
  'polyphony',
  'engineering',
];

/** Was bei der aktuellen Ansicht nicht passt, als lesbare Liste (leer, wenn alles passt). */
async function textProblems(page: Page): Promise<string[]> {
  // Laufende Einblendungen abwarten: Mitten im Gleiten liegen Zeilen noch übereinander.
  await page.evaluate(() =>
    Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))),
  );
  return page.evaluate(() => {
    const out: string[] = [];
    const doc = document.documentElement;
    if (doc.scrollWidth > doc.clientWidth) out.push(`Seite ${String(doc.scrollWidth)} px breit`);
    const words = /[^\s\-–—/\u00ad]+[-–—/\u00ad]?/g;
    const rectsOf = (node: Node, start: number, end: number) => {
      const range = document.createRange();
      range.setStart(node, start);
      range.setEnd(node, end);
      return [...range.getClientRects()].filter((r) => r.width > 0.5 && r.height > 0.5);
    };
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const el = node.parentElement;
      const value = node.nodeValue ?? '';
      if (!el || value.trim() === '' || el.closest('svg, script, style, .sr-only')) continue;
      // Wo Silbentrennung an ist, darf ein Wort mit Strich umbrechen. Den Strich zeichnet der
      // Browser dazu; sein Kasten hängt an den Zeichen rechts und links der Trennstelle (sie haben
      // dann zwei Kästen, ihr eigener ist der letzte). Fehlt er, ist es ein Notumbruch
      // („Kennenlerne“ über „n 2“): Das Wort passt nicht in die Spalte und darf dort nicht
      // getrennt werden. Der Strich eines geschützten Trennstrichs (&shy;) am Zeilenende hängt
      // auch am ersten Zeichen der nächsten Zeile; darum zählt je Zeichen nur sein eigener Kasten.
      const hyphens = getComputedStyle(el).hyphens === 'auto';
      for (let m = words.exec(value); m; m = words.exec(value)) {
        const word = m[0];
        const index = m.index;
        if (word.replace(/[^\p{L}\p{N}]/gu, '').length < 2) continue;
        const lines = rectsOf(node, index, index + word.length);
        const first = lines[0];
        if (!first || !lines.some((r) => Math.abs(r.top - first.top) > first.height / 2)) continue;
        const boxes = (i: number) => rectsOf(node, index + i, index + i + 1);
        const start = boxes(0).at(-1);
        if (!start) continue;
        let at = 1;
        let dashed = false;
        for (; at < word.length; at++) {
          const own = boxes(at);
          const box = own.at(-1);
          if (box && Math.abs(box.top - start.top) > start.height / 2) {
            dashed = own.length > 1 || boxes(at - 1).length > 1;
            break;
          }
        }
        if (at === word.length) continue;
        if (!hyphens) out.push(`„${word}“ bricht mitten im Wort`);
        else if (!dashed) {
          out.push(`„${word.slice(0, at)}|${word.slice(at)}“ bricht ohne Trennstrich`);
        }
      }
    }
    for (const control of document.querySelectorAll<HTMLElement>('button, a, [role="tab"]')) {
      if (control.clientWidth > 0 && control.scrollWidth > control.clientWidth + 1) {
        out.push(`„${control.innerText.trim().slice(0, 30)}“ ragt aus dem Knopf`);
      }
    }
    return out;
  });
}

/** Schaltet alle Einheiten frei (wie nach der Tiefenprüfung), damit jede Lektion offen ist. */
async function unlockAllUnits(page: Page) {
  const ids: string[] = [];
  for (const course of COURSES) {
    await page.goto(`./#/lernen/${course}`);
    await page.locator('li[id^="einheit-"]').first().waitFor();
    const slugs = await page
      .locator('li[id^="einheit-"]')
      .evaluateAll((items) => items.map((li) => li.id.slice('einheit-'.length)));
    ids.push(...slugs.map((slug) => `${course}.${slug}`));
  }
  await page.evaluate(
    (ids) =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open('ohrwerk');
        request.onerror = () => {
          reject(new Error('Datenbank nicht geöffnet'));
        };
        request.onsuccess = () => {
          const tx = request.result.transaction('unitProgress', 'readwrite');
          const store = tx.objectStore('unitProgress');
          const now = Date.now();
          for (const id of ids) {
            store.put({
              unitId: id,
              courseId: id.split('.')[0],
              passed: ['meilenstein'],
              completedAt: now,
              skipped: true,
              goldAt: null,
              updatedAt: now,
            });
          }
          tx.oncomplete = () => {
            request.result.close();
            resolve();
          };
        };
      }),
    ids,
  );
}

/** Öffnet die erste Lektion einer Einheit bis zur ersten Frage (Hörphase wird mitgeprüft). */
async function openLesson(page: Page, path: string, problems: string[]) {
  await page.goto(`./#/lernen/${path}/1`);
  const gate = page.getByRole('dialog', { name: 'Ton einschalten' });
  const go = page.getByRole('button', { name: 'Los geht’s' });
  const question = page.locator('button[data-value]').first();
  await expect(gate.or(go).or(question).first()).toBeVisible();
  // Der Ton wird nur einmal je Sitzung eingeschaltet (und Musiklehre braucht ihn nicht immer).
  if (await gate.isVisible()) await unlockAudio(page);
  if (await go.isVisible()) {
    problems.push(...(await textProblems(page)).map((p) => `${path} Hörphase: ${p}`));
    await go.click();
  }
  await expect(question).toBeVisible();
  problems.push(...(await textProblems(page)).map((p) => `${path} Frage: ${p}`));
  // Antwortnamen werden höchstens auf 85 % verkleinert; reicht das nicht, gibt es weniger Spalten.
  const shrunk = await page
    .locator('.answer-grid button[data-value]')
    .evaluateAll((buttons: HTMLElement[]) =>
      buttons.flatMap((button) => {
        const base = parseFloat(getComputedStyle(button).fontSize);
        const sizes = [...button.querySelectorAll('*')]
          .filter(
            (el) =>
              el.getClientRects().length > 0 &&
              [...el.childNodes].some(
                (n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim() !== '',
              ),
          )
          .map((el) => parseFloat(getComputedStyle(el).fontSize));
        const smallest = Math.min(base, ...sizes);
        return smallest < base * 0.84
          ? [`„${button.innerText.trim()}“ auf ${String(Math.round((smallest / base) * 100))} %`]
          : [];
      }),
    );
  problems.push(...shrunk.map((p) => `${path} Frage: ${p} verkleinert`));
}

test.skip(({ isMobile }) => !isMobile, 'Gilt für Handys; der Rechner hat Platz genug.');

for (const width of [320, 390]) {
  test.describe(`große Schrift auf ${String(width)} px`, () => {
    test.use({ viewport: { width, height: 800 } });

    test.beforeEach(async ({ page }) => {
      await page.addInitScript(() => {
        localStorage.setItem('ohrwerk.debug', '1');
        localStorage.setItem(
          'ohrwerk.settings',
          JSON.stringify({ state: { fontScale: 1.5, autoAdvance: false }, version: 4 }),
        );
      });
    });

    test('Seiten: Klangbibliothek, Kurse, Prüfungen, Lieder, Einstellungen, Statistik', async ({
      page,
    }) => {
      test.setTimeout(120_000);
      await page.goto('./');
      await seedStats(page);
      await page.reload();
      const problems: string[] = [];
      for (const route of [
        'ueben/klaenge/rhythmus',
        'ueben/klaenge/akkorde',
        'ueben/klaenge/intervalle',
        'lernen/harmony',
        'lernen/melody',
        'ueben/klaenge/tonleitern',
        'ueben/pruefung',
        'ueben/lieder',
        'ueben/improvisieren',
        'ueben/echo',
        'einstellungen',
        'ueber',
        'gestaltung',
      ]) {
        const before = await page.title();
        await page.goto(`./#/${route}`);
        await expect(page).not.toHaveTitle(before);
        await page.getByRole('heading', { level: 1 }).first().waitFor();
        await page.evaluate(() => {
          for (const details of document.querySelectorAll('details')) details.open = true;
        });
        problems.push(...(await textProblems(page)).map((p) => `/${route}: ${p}`));
      }
      await page.goto('./#/statistik');
      const tabs = page.getByRole('tab');
      await expect(tabs.first()).toBeVisible();
      for (let i = 0; i < (await tabs.count()); i++) {
        await tabs.nth(i).click();
        await expect(tabs.nth(i)).toHaveAttribute('aria-selected', 'true');
        const name = (await tabs.nth(i).textContent()) ?? '';
        problems.push(...(await textProblems(page)).map((p) => `/statistik ${name}: ${p}`));
      }
      expect(problems).toEqual([]);
    });

    test('Singen im Lied: Liedseite, Vorgabe, Tonart-Vorschlag, Rückmeldung, Ergebnis', async ({
      page,
    }) => {
      test.setTimeout(120_000);
      await page.addInitScript(() => {
        localStorage.setItem('ohrwerk.fakeMic', '1');
      });
      const problems: string[] = [];
      const check = async (where: string) => {
        problems.push(...(await textProblems(page)).map((p) => `${where}: ${p}`));
      };
      await page.goto('./#/ueben/lieder/entchen');
      await page.getByRole('heading', { level: 1 }).first().waitFor();
      await check('Liedseite');
      await page.goto('./#/ueben/lieder/stille-nacht/singen/aus-dem-kopf?tonart=C');
      await unlockAudio(page);
      await page.getByRole('button', { name: 'Mikrofon einschalten' }).click();
      await expect(page.locator('[data-sing-key-hint]')).toBeVisible();
      await check('Vorgabe mit Tonart-Vorschlag');
      // Eine stille Aufnahme: Die Rückmeldung hat dann zwei Knöpfe übereinander.
      await page.getByRole('button', { name: 'Singen', exact: true }).click();
      await expect(page.locator('[data-sing="recording"]')).toBeVisible();
      await page.getByRole('button', { name: 'Fertig' }).click();
      await page.getByRole('button', { name: 'Als falsch werten' }).click();
      await expect(page.locator('[data-feedback-retry]')).toBeVisible();
      await check('Rückmeldung');
      for (let line = 2; line <= 6; line++) {
        await page.getByRole('button', { name: 'Weiter' }).click();
        await expect(page.locator('[data-sing-line]')).toHaveText(`Zeile ${String(line)} von 6`);
        await page.getByRole('button', { name: 'Perfekt singen (Test)' }).click();
        await expect(page.locator('#feedback-title')).toBeVisible();
      }
      await page.getByRole('button', { name: 'Zum Ergebnis' }).click();
      await expect(page.locator('[data-sing-done]')).toBeVisible();
      await check('Ergebnis');
      expect(problems).toEqual([]);
    });

    test('Welches Lied?: Start, Frage, Rückmeldung und Ergebnis', async ({ page }) => {
      test.setTimeout(120_000);
      const problems: string[] = [];
      const check = async (where: string) => {
        problems.push(...(await textProblems(page)).map((p) => `${where}: ${p}`));
      };
      await page.goto('./#/ueben/lieder/welches-lied?seed=4');
      await unlockAudio(page);
      await check('Start');
      await page.getByRole('button', { name: 'Los geht’s' }).click();
      for (let i = 0; i < 8; i++) {
        const solution = String(
          await page.locator('[data-song-which-answer]').getAttribute('data-song-which-answer'),
        );
        const titles = await page
          .locator('[data-song-which-option]')
          .evaluateAll((els) => els.map((e) => e.getAttribute('data-song-which-option') ?? ''));
        const choice = i === 0 ? String(titles.find((t) => t !== solution)) : solution;
        await page.locator(`[data-song-which-option="${choice}"]`).click();
        if (i === 0) await check('Frage');
        await page.getByRole('button', { name: 'Prüfen' }).click();
        await expect(page.locator('#feedback-title')).toBeVisible();
        if (i === 0) await check('Rückmeldung');
        await page.getByRole('button', { name: i === 7 ? 'Zum Ergebnis' : 'Weiter' }).click();
      }
      await expect(page.locator('[data-song-which-done]')).toBeVisible();
      await check('Ergebnis');
      expect(problems).toEqual([]);
    });

    test('Lektionen: Hörphase, Antwortraster und Notenwerte', async ({ page }) => {
      test.setTimeout(120_000);
      await page.goto('./');
      await page.getByRole('heading', { level: 1 }).first().waitFor();
      await unlockAllUnits(page);
      await page.reload();
      const problems: string[] = [];
      for (const path of [
        'chords/neunerakkorde',
        'intervals/blitz-alle',
        'intervals/bis-quinte',
        'theory/umkehrungen-generalbass',
        'scales/alle-moll',
        'melody/nur-rhythmus',
      ]) {
        await openLesson(page, path, problems);
      }
      expect(problems).toEqual([]);
    });
  });
}
