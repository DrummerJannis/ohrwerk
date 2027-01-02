import type { Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures';

/**
 * Debug-Schalter an (markiert richtige Antworten mit `data-correct` und `data-solution`),
 * „Automatisch weiter“ aus: So bleibt jeder Schritt vorhersehbar.
 */
export function useDebugMode() {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('ohrwerk.debug', '1');
      if (!localStorage.getItem('ohrwerk.settings')) {
        localStorage.setItem(
          'ohrwerk.settings',
          JSON.stringify({ state: { autoAdvance: false }, version: 4 }),
        );
      }
    });
  });
}

/** Jede Taste liegt ganz im sichtbaren Bereich – ohne seitliches Scrollen (Seite und Klaviatur). */
export async function expectAllKeysOnScreen(page: Page) {
  const keys = page.locator('[data-midi]');
  await expect(keys.first()).toBeVisible();
  const outside = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    return [...document.querySelectorAll<HTMLElement>('[data-midi]')]
      .filter((k) => {
        const r = k.getBoundingClientRect();
        return r.left < -0.5 || r.right > vw + 0.5;
      })
      .map((k) => k.dataset.midi);
  });
  expect(outside, 'Tasten außerhalb des Bildschirms').toEqual([]);
  const pageScroll = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(pageScroll).toBeLessThanOrEqual(0);
}

/**
 * Am Handy: Beim Start einer Frage stehen alle Tasten über der festen „Prüfen“-Leiste und unter
 * dem Kopf, ohne dass jemand scrollen muss (D-161).
 */
export async function expectKeysAboveBar(page: Page) {
  await expect(page.locator('[data-midi]').first()).toBeVisible();
  const box = await page.evaluate(() => {
    const keys = [...document.querySelectorAll<HTMLElement>('[data-midi]')].map((k) =>
      k.getBoundingClientRect(),
    );
    const check = [...document.querySelectorAll('button')].find(
      (b) => b.textContent.trim() === 'Prüfen',
    );
    let bar: HTMLElement | null = check ?? null;
    while (bar && getComputedStyle(bar).position !== 'fixed') bar = bar.parentElement;
    const head = document.querySelector('[data-focus-header]')?.getBoundingClientRect();
    return {
      top: Math.min(...keys.map((r) => r.top)),
      bottom: Math.max(...keys.map((r) => r.bottom)),
      bar: bar ? bar.getBoundingClientRect().top : null,
      head: head ? head.bottom : 0,
    };
  });
  expect(box.bar, 'feste Prüfen-Leiste').not.toBeNull();
  expect(box.bottom, 'Tasten über der Leiste').toBeLessThanOrEqual(box.bar ?? 0);
  expect(box.top, 'Tasten unter dem Kopf').toBeGreaterThanOrEqual(box.head);
}

/** Trägt abgeschlossene Einheiten direkt in die Datenbank ein (wie nach bestandenen Lektionen). */
export async function completeUnits(page: Page, units: readonly string[]) {
  await page.goto('./#/lernen');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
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
    [...units],
  );
  await page.reload();
}

/**
 * Ein Block der Startseite liegt wie alle anderen auf einer eigenen Karte (D-180): gleiche Fläche
 * und gleiche Rundung wie das Tagesziel. Blöcke, die nur in bestimmten Lagen erscheinen (etwa nach
 * einer unterbrochenen Lektion), fehlen sonst leicht auf den Prüfbildern.
 */
export async function expectStartCard(page: Page, block: Locator) {
  const look = (el: Element) => {
    const style = getComputedStyle(el);
    return `${style.backgroundColor} ${style.borderTopLeftRadius}`;
  };
  const reference = await page.locator('section[aria-labelledby="today-title"]').evaluate(look);
  expect(await block.evaluate(look)).toBe(reference);
}

export async function unlockAudio(page: Page) {
  const gate = page.getByRole('dialog', { name: 'Ton einschalten' });
  await expect(gate).toBeVisible();
  await gate.getByRole('button', { name: 'Tippe zum Starten' }).click();
  await expect(gate).toBeHidden();
}

export const summaryHeading = (page: Page) =>
  page.getByRole('heading', { level: 2, name: /^(Bestanden|Noch nicht ganz|Geschafft)$/ });

/**
 * Lerntag-Moment (D-134): Nach der ersten Lektion des Tages (und beim erreichten Tagesziel) kommt
 * er zwischen Zusammenfassung und nächstem Schritt. Prüft ihn und geht mit „Weiter“ durch.
 */
export async function passDayMoment(page: Page, kind: 'streak' | 'goal' = 'streak') {
  const heading = page.locator('#day-moment-title');
  await expect(heading).toBeVisible();
  await expect(heading).toBeFocused();
  if (kind === 'goal') await expect(heading).toHaveText('Tagesziel erreicht');
  else await expect(heading).toContainText('in Folge');
  await page.getByRole('button', { name: 'Weiter' }).click();
  await expect(heading).toBeHidden();
}

/**
 * Überspringt die Hörphase, falls die Lektion eine hat. Wiederholt, bis die erste Frage da ist:
 * Unter Last baut sich die Sitzung manchmal erst nach dem ersten Blick auf.
 */
export async function skipHearing(page: Page) {
  const start = page.getByRole('button', { name: 'Los geht’s' });
  const question = page.locator('[data-solution]');
  await expect(async () => {
    if (await question.isVisible()) return;
    if (await start.isVisible()) await start.click({ timeout: 2000 });
    await expect(question).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 20_000 });
}

/** Beantwortet eine Frage falsch (nur Auswahl-Fragen). */
export async function answerWrong(page: Page) {
  await page.locator('[data-solution]').waitFor();
  await page.locator('button[data-value]:not([data-correct])').first().click();
  await expect(page.getByRole('heading', { level: 2, name: 'Leider falsch' })).toBeVisible();
  await page.getByRole('button', { name: 'Weiter' }).click();
}

/** Art der zuletzt beantworteten Frage. */
export type AnswerKind =
  'key' | 'chord' | 'chords' | 'hands' | 'sequence' | 'choice' | 'notation' | 'sing';

/** Lösung eines Melodiediktats im Testmodus (`data-solution`). */
interface DictationSolution {
  voices: { pitch: string | null; value: number; dots: number; tie: boolean }[][];
}

const LETTER_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** MIDI-Nummer eines Notennamens wie `F#4` oder `Bb3`. */
export function midiOf(name: string): number {
  const match = /^([A-G])(bb|b|##|#)?(-?\d+)$/.exec(name);
  if (!match) throw new Error(`Kein Notenname: ${name}`);
  const [, letter = 'C', accidental = '', octave = '4'] = match;
  const alter = { bb: -2, b: -1, '': 0, '#': 1, '##': 2 }[accidental] ?? 0;
  return (Number(octave) + 1) * 12 + (LETTER_PC[letter] ?? 0) + alter;
}

function isDictation(solution: unknown): solution is DictationSolution {
  return typeof solution === 'object' && solution !== null && 'voices' in solution;
}

/**
 * Schreibt ein Melodiediktat über die echte Noteneingabe: Notenwerte, Punkt, Pause, Haltebogen
 * und Klaviertasten, bei zwei Stimmen nacheinander. `limit` bricht nach so vielen Ereignissen ab.
 */
export async function writeDictation(page: Page, solution: DictationSolution, limit = Infinity) {
  const mode = await page.locator('[data-notation-mode]').getAttribute('data-notation-mode');
  let written = 0;
  for (const [index, voice] of solution.voices.entries()) {
    if (solution.voices.length > 1) {
      const name = index === 0 ? /Oberstimme/ : /Unterstimme/;
      await page.getByRole('radio', { name }).click();
    }
    let tied: string | null = null;
    for (const event of voice) {
      if (written >= limit) return;
      written++;
      if (mode === 'pitch') {
        // Rhythmus ist vorgegeben: nur Tonhöhen, gebundene Töne zählen einmal.
        if (event.pitch !== null && tied !== event.pitch) {
          await page.locator(`[data-midi="${String(midiOf(event.pitch))}"]`).click();
        }
      } else if (mode === 'rhythm') {
        if (event.dots) await page.locator('[data-dot]').click();
        if (event.pitch === null) await page.locator('[data-rest]').click();
        await page.locator(`[data-value="${String(event.value)}"]`).click();
      } else {
        await page.locator(`[data-value="${String(event.value)}"]`).click();
        if (event.dots) await page.locator('[data-dot]').click();
        if (event.pitch === null) await page.locator('[data-rest]').click();
        else if (tied === event.pitch) {
          await page.getByRole('button', { name: 'Letzten Ton mit Haltebogen verlängern' }).click();
        } else await page.locator(`[data-midi="${String(midiOf(event.pitch))}"]`).click();
      }
      tied = event.tie ? event.pitch : null;
    }
  }
}

function isHands(value: unknown): value is { melody: number[]; bass: number[] } {
  return (
    typeof value === 'object' &&
    value !== null &&
    Array.isArray((value as { melody?: unknown }).melody) &&
    Array.isArray((value as { bass?: unknown }).bass)
  );
}

/**
 * Klaviatur-Frage: am Handy nur der Kernbereich, in einer Reihe; am Rechner die ganze Klaviatur,
 * ebenfalls in einer Reihe (D-160).
 */
export async function expectKeyboardInOneRow(page: Page) {
  const mobile = (page.viewportSize()?.width ?? 1000) < 600;
  await expect(page.locator('[data-core]')).toHaveCount(mobile ? 1 : 0);
  await expect(page.locator('[data-rows]')).toHaveCount(0);
}

/**
 * Beantwortet die aktuelle Frage richtig (Auswahl, Klaviatur, Akkord, Kette, Bausteine oder
 * Noteneingabe).
 */
export async function answerCurrent(page: Page): Promise<AnswerKind> {
  const kind = await submitCurrent(page);
  await expect(page.getByRole('heading', { level: 2, name: /^Richtig/ })).toBeVisible();
  await page.getByRole('button', { name: 'Weiter' }).click();
  return kind;
}

/** Gibt die richtige Antwort ab, ohne auf die Rückmeldung zu warten (Prüfungen). */
export async function submitCurrent(page: Page): Promise<AnswerKind> {
  const question = page.locator('[data-solution]');
  const solution = JSON.parse((await question.getAttribute('data-solution')) ?? 'null') as unknown;
  let kind: AnswerKind;
  if (isDictation(solution)) {
    await writeDictation(page, solution);
    await page.getByRole('button', { name: 'Prüfen' }).click();
    kind = 'notation';
  } else if (typeof solution === 'number') {
    await page.locator(`[data-midi="${String(solution)}"]`).click();
    await page.getByRole('button', { name: 'Prüfen' }).click();
    kind = 'key';
  } else if (Array.isArray(solution) && solution.every((v) => typeof v === 'number')) {
    // Akkord greifen: alle Akkordtöne antippen (der vorgegebene Grundton wird ignoriert).
    for (const midi of solution) await page.locator(`[data-midi="${String(midi)}"]`).click();
    await page.getByRole('button', { name: 'Prüfen' }).click();
    kind = 'chord';
  } else if (Array.isArray(solution) && solution.length > 0 && solution.every(Array.isArray)) {
    // Akkordfolge greifen: Töne eines Akkords antippen, dann „Akkord übernehmen“. Es zählt nur
    // die Tonklasse, und am Handy steht nur eine Oktave da (D-160): also die sichtbare Taste
    // derselben Tonklasse.
    const keys = await page
      .locator('[data-midi]')
      .evaluateAll((list) => list.map((k) => Number(k.getAttribute('data-midi'))));
    const shown = (midi: number) =>
      keys.includes(midi) ? midi : (keys.find((k) => (k - midi) % 12 === 0) ?? midi);
    for (const chord of solution as number[][]) {
      for (const midi of chord) {
        await page.locator(`[data-midi="${String(shown(midi))}"]`).click();
      }
      await page.getByRole('button', { name: 'Akkord übernehmen' }).click();
    }
    await page.getByRole('button', { name: 'Prüfen' }).click();
    kind = 'chords';
  } else if (isHands(solution)) {
    // Zwei Hände: rechts die Melodie, links die Grundtöne – jede auf ihrer Klaviatur.
    for (const midi of solution.melody) {
      await page.locator(`section[data-hand="right"] [data-midi="${String(midi)}"]`).click();
    }
    for (const midi of solution.bass) {
      await page.locator(`section[data-hand="left"] [data-midi="${String(midi)}"]`).click();
    }
    await page.getByRole('button', { name: 'Prüfen' }).click();
    kind = 'hands';
  } else if (Array.isArray(solution)) {
    for (let left = solution.length; left > 0; left--) {
      await page.locator('[data-correct="true"]').first().click();
    }
    await page.getByRole('button', { name: 'Prüfen' }).click();
    kind = 'sequence';
  } else if (typeof solution === 'object' && solution !== null && 'notes' in solution) {
    // Singen: Im Testmodus gibt es „Perfekt singen (Test)“ statt des Mikrofons.
    await page.getByRole('button', { name: 'Perfekt singen (Test)' }).click();
    kind = 'sing';
  } else {
    await page.locator('[data-correct="true"]').click();
    kind = 'choice';
  }
  return kind;
}

/**
 * Beantwortet alle Fragen richtig bis zur Zusammenfassung.
 * Gibt zurück, wie viele Akkorde gegriffen und wie viele Folgen benannt wurden.
 */
export async function answerAllCorrectly(
  page: Page,
  max = 40,
): Promise<{ chords: number; sequences: number }> {
  let chords = 0;
  let sequences = 0;
  for (let i = 0; i < max; i++) {
    const question = page.locator('[data-solution]');
    await expect(question.or(summaryHeading(page)).first()).toBeVisible();
    if (await summaryHeading(page).isVisible()) return { chords, sequences };
    const kind = await answerCurrent(page);
    if (kind === 'chord') chords++;
    if (kind === 'sequence') sequences++;
  }
  await expect(summaryHeading(page)).toBeVisible();
  return { chords, sequences };
}

/**
 * Tippt per Leertaste mit: plant echte `keydown`-Ereignisse zu den gegebenen Zeiten (Sekunden ab
 * jetzt, plus Versatz in ms). Läuft im Browser, damit die Abstände nicht vom Testlauf abhängen.
 */
export async function scheduleSpaceTaps(page: Page, seconds: readonly number[], shiftMs = 20) {
  await page.evaluate(
    ({ seconds, shiftMs }) => {
      for (const time of seconds) {
        setTimeout(
          // Wie eine echte Taste: am fokussierten Element, mit Bubbling (nicht direkt am window).
          () =>
            (document.activeElement ?? document.body).dispatchEvent(
              new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true }),
            ),
          time * 1000 + shiftMs,
        );
      }
    },
    { seconds: [...seconds], shiftMs },
  );
}

/** Ideale Tipp-Zeiten der aktuellen Tapp-Frage (Testmodus: steht in `data-solution`). */
export async function solutionTaps(page: Page): Promise<number[]> {
  const raw = await page.locator('[data-solution]').getAttribute('data-solution');
  const solution = JSON.parse(raw ?? 'null') as { taps?: number[] } | null;
  return solution?.taps ?? [];
}
