import { writeFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { midiOf, skipHearing, submitCurrent, unlockAudio, writeDictation } from '../helpers';

/**
 * Tiefenprüfung (nicht in der CI, dauert lange): Jede Einheit jedes Kurses wird freigeschaltet.
 * Für jede Einheit werden das Lernheft und Lektionen geprüft (Standard: erste und letzte). Jede
 * Lektion wird richtig beantwortet und muss am Ende bestehen. Mit DEEP_MODE=wrong-first ist die
 * erste Antwort absichtlich falsch: Dann wird die Rückmeldung geprüft, und die Lektion muss sauber
 * zu Ende gehen. In beiden Fällen muss das Ergebnis zu seinen Kriterien passen („Bestanden“ genau
 * dann, wenn Ergebnis und Zeitziel erfüllt sind). Konsolenfehler, verdächtige Texte („undefined“,
 * „NaN“, offene Platzhalter) und auf dem Handy Tasten außerhalb des Bildschirms werden gesammelt.
 *
 * Umgebungsvariablen:
 * - DEEP_COURSE: nur diese Kurse (Komma-Liste, z. B. 'rhythm,melody')
 * - DEEP_UNIT: nur diese Einheiten (Komma-Liste von Kennungen, z. B. 'meisterrunde,blitz-alle')
 * - DEEP_LESSONS: 'first', 'last', 'all' oder 'ends' (Standard)
 * - DEEP_SHARDS: Kurse in so viele Teile aufteilen (Standard 1)
 * - DEEP_WAIT: Pause vor jeder Antwort in ms (Standard 600, wie ein Mensch). Nicht unter 400:
 *   Die Lektion spielt erst nach 350 ms ab, und eine Antwort vor dem Hören zählt nicht als
 *   schnell (Tempo-Lektionen und Blitz-Meilensteine bestehen sonst nicht).
 * - DEEP_MODE: 'right' (Standard) oder 'wrong-first' (erste Antwort jeder Lektion falsch)
 * - DEEP_SETTINGS: Einstellungen als JSON, z. B. '{"fontScale":1.5,"noteNaming":"intl"}'
 *   (andere Namen und große Schrift verändern Texte und Platzbedarf)
 * - DEEP_REPORT: Ordner für JSON-Berichte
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
const BAD_TEXT = /undefined|NaN|\[object Object\]|\{[a-zA-Z]+\}/;
/** Farbcodes in Playwright-Meldungen. */
const ANSI = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, 'g');
const env = process.env;
const SHARDS = Math.max(1, Number(env.DEEP_SHARDS ?? '1'));
const WAIT = Number(env.DEEP_WAIT ?? '600');
const LESSONS = env.DEEP_LESSONS ?? 'ends';
const WRONG_FIRST = env.DEEP_MODE === 'wrong-first';

const EXTRA_SETTINGS = JSON.parse(env.DEEP_SETTINGS ?? '{}') as Record<string, unknown>;

test.beforeEach(async ({ page }) => {
  await page.addInitScript((extra) => {
    localStorage.setItem('ohrwerk.debug', '1');
    localStorage.setItem(
      'ohrwerk.settings',
      JSON.stringify({ state: { autoAdvance: false, ...extra }, version: 4 }),
    );
  }, EXTRA_SETTINGS);
});

async function completeAll(page: Page, ids: string[]) {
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

const resultHeading = (page: Page) =>
  page
    .getByRole('heading', {
      level: 2,
      name: /^(Bestanden|Noch nicht ganz|Geschafft|Nicht bestanden)/,
    })
    .first();

async function checkPhoneLayout(page: Page, issues: string[], where: string) {
  const layout = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const keys = [...document.querySelectorAll<HTMLElement>('[data-midi]')]
      .filter((k) => {
        const r = k.getBoundingClientRect();
        return r.left < -0.5 || r.right > vw + 0.5;
      })
      .map((k) => k.dataset.midi);
    return { keys, scroll: document.documentElement.scrollWidth - vw };
  });
  if (layout.keys.length > 0 || layout.scroll > 0) {
    issues.push(`${where}: Handy-Layout ${JSON.stringify(layout)}`);
  }
}

/** Ein Ton daneben, der nicht in `avoid` liegt und auf der Klaviatur existiert. */
async function neighbour(
  page: Page,
  midi: number,
  avoid: readonly number[],
): Promise<number | null> {
  for (const step of [1, -1, 2, -2, 3, -3]) {
    const candidate = midi + step;
    if (avoid.includes(candidate)) continue;
    if ((await page.locator(`[data-midi="${String(candidate)}"]`).count()) > 0) return candidate;
  }
  return null;
}

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

/** Notenname eine Stammtonstufe höher oder tiefer, sofern die Taste auf der Klaviatur liegt. */
async function stepAside(page: Page, name: string): Promise<string | null> {
  const match = /^([A-G])(bb|b|##|#)?(-?\d+)$/.exec(name);
  if (!match) return null;
  const [, letter = 'C', accidental = '', octave = '4'] = match;
  const index = LETTERS.indexOf(letter);
  for (const step of [1, -1]) {
    const next = index + step;
    const shift = next > 6 ? 1 : next < 0 ? -1 : 0;
    const candidate = `${LETTERS[(next + 7) % 7] ?? 'C'}${accidental}${String(Number(octave) + shift)}`;
    const count = await page.locator(`[data-midi="${String(midiOf(candidate))}"]`).count();
    if (count > 0) return candidate;
  }
  return null;
}

/**
 * Gibt eine sicher falsche Antwort ab, passend zur Antwortart. Gibt false zurück, wenn es für
 * diese Art keinen einfachen falschen Weg gibt (Diktat, Singen, Tappen): Dann bleibt es richtig.
 */
async function submitWrong(page: Page, solution: unknown): Promise<boolean> {
  const check = page.getByRole('button', { name: 'Prüfen' });
  const key = (midi: number) => page.locator(`[data-midi="${String(midi)}"]`).first();
  const isMidiList = (v: unknown): v is number[] =>
    Array.isArray(v) && v.length > 0 && v.every((x) => typeof x === 'number');

  if (typeof solution === 'number') {
    const wrong = await neighbour(page, solution, [solution]);
    if (wrong === null) return false;
    await key(wrong).click();
    await check.click();
    return true;
  }
  if (isMidiList(solution)) {
    // Akkord greifen: der letzte Ton liegt daneben.
    const wrong = await neighbour(page, solution.at(-1) ?? 60, solution);
    if (wrong === null) return false;
    for (const midi of [...solution.slice(0, -1), wrong]) await key(midi).click();
    await check.click();
    return true;
  }
  if (Array.isArray(solution) && solution.length > 0 && solution.every(isMidiList)) {
    // Akkordfolge: im ersten Akkord liegt ein Ton daneben. Es zählt nur die Tonklasse, und am
    // Handy steht nur eine Oktave da (D-160): also wie beim richtigen Antworten die sichtbare
    // Taste derselben Tonklasse.
    const keys = await page
      .locator('[data-midi]')
      .evaluateAll((list) => list.map((k) => Number(k.getAttribute('data-midi'))));
    const shown = (midi: number) =>
      keys.includes(midi) ? midi : (keys.find((k) => (k - midi) % 12 === 0) ?? midi);
    for (const [i, chord] of solution.entries()) {
      let tones = chord.map(shown);
      if (i === 0) {
        const wrong = await neighbour(page, tones.at(-1) ?? 60, tones);
        if (wrong === null) return false;
        tones = [...tones.slice(0, -1), wrong];
      }
      for (const midi of tones) await key(midi).click();
      await page.getByRole('button', { name: 'Akkord übernehmen' }).click();
    }
    await check.click();
    return true;
  }
  if (
    typeof solution === 'object' &&
    solution !== null &&
    'melody' in solution &&
    'bass' in solution
  ) {
    // Zwei Hände: der erste Grundton liegt einen Ganzton daneben (andere Tonklasse).
    const { melody, bass } = solution as { melody: number[]; bass: number[] };
    for (const midi of melody) {
      await page.locator(`section[data-hand="right"] [data-midi="${String(midi)}"]`).click();
    }
    for (const [i, midi] of bass.entries()) {
      const pick = i === 0 ? midi + 2 : midi;
      const target = page.locator(`section[data-hand="left"] [data-midi="${String(pick)}"]`);
      if ((await target.count()) === 0) return false;
      await target.click();
    }
    await check.click();
    return true;
  }
  const wrongChoice = page.locator('button[data-value]:not([data-correct])').first();
  if (Array.isArray(solution)) {
    // Folge benennen: das erste Glied falsch, der Rest richtig.
    if ((await wrongChoice.count()) === 0) return false;
    await wrongChoice.click();
    for (let left = solution.length - 1; left > 0; left--) {
      await page.locator('[data-correct="true"]').first().click();
    }
    await check.click();
    return true;
  }
  if (typeof solution === 'object' && solution !== null && 'voices' in solution) {
    // Diktat: der erste Ton eine Stufe daneben (im reinen Rhythmusdiktat bleibt es richtig).
    const mode = await page.locator('[data-notation-mode]').getAttribute('data-notation-mode');
    if (mode === 'rhythm') return false;
    const dictation = structuredClone(solution) as Parameters<typeof writeDictation>[1];
    const first = dictation.voices[0]?.find((event) => event.pitch !== null);
    if (!first?.pitch) return false;
    const moved = await stepAside(page, first.pitch);
    if (!moved) return false;
    first.pitch = moved;
    await writeDictation(page, dictation);
    await check.click();
    return true;
  }
  if (typeof solution === 'object' && solution !== null) return false; // Singen, Tappen
  if ((await wrongChoice.count()) === 0) return false;
  await wrongChoice.click();
  return true;
}

/** Passt „Bestanden“ zu den angezeigten Kriterien? Gibt eine Beschreibung des Widerspruchs zurück. */
function inconsistentResult(heading: string, text: string): string | null {
  const score = /Ergebnis (\d+) % \(nötig: (\d+) %\)/.exec(text);
  if (!score) return null; // ohne Bewertung (z. B. freies Üben)
  const tempo = /Im Zeitziel: (\d+) von (\d+) \(nötig: (\d+)\)/.exec(text);
  const scoreOk = Number(score[1]) >= Number(score[2]);
  const tempoOk = tempo ? Number(tempo[1]) >= Number(tempo[3]) : true;
  const passed = /^(Bestanden|Geschafft)/.test(heading);
  if (passed === (scoreOk && tempoOk)) return null;
  return `„${heading}“, aber ${score[0]}${tempo ? `, ${tempo[0]}` : ''}`;
}

/** Spielt eine Lektion durch (mit WRONG_FIRST die erste Antwort falsch); gibt die Zahl der Fragen zurück. */
async function playLesson(
  page: Page,
  issues: string[],
  where: string,
  phone: boolean,
): Promise<{ asked: number; wrong: number; graded: boolean }> {
  const question = page.locator('[data-solution]');
  let asked = 0;
  let wrongAnswers = 0;
  const right = page.getByRole('heading', { level: 2, name: /^Richtig/ });
  // Nicht richtig: ganz falsch oder nur zum Teil („2 von 3 Schritten richtig“).
  const wrong = page.getByRole('heading', {
    level: 2,
    name: /^(Leider falsch|\d+ von \d+ Schritten richtig)$/,
  });
  for (let i = 0; i < 60; i++) {
    await expect(question.or(resultHeading(page)).first()).toBeVisible({ timeout: 30_000 });
    if (await resultHeading(page).isVisible()) break;
    if (phone) await checkPhoneLayout(page, issues, where);
    asked++;
    await page.waitForTimeout(WAIT);
    const raw = (await question.getAttribute('data-solution')) ?? 'null';
    const solution = JSON.parse(raw) as unknown;
    const isTap = typeof solution === 'object' && solution !== null && 'taps' in solution;
    const wrongOnPurpose = WRONG_FIRST && asked === 1 && (await submitWrong(page, solution));
    if (wrongOnPurpose) {
      wrongAnswers++;
    } else if (isTap) {
      const exact = page.getByRole('button', { name: 'Genau tappen (Testmodus)' });
      await expect(exact).toBeVisible();
      await exact.click();
    } else {
      await submitCurrent(page);
    }
    const next = isTap
      ? right.or(wrong).or(resultHeading(page)).first()
      : right.or(wrong).or(question).or(resultHeading(page)).first();
    await expect(next).toBeVisible({ timeout: 60_000 });
    if (wrongOnPurpose) {
      if (await right.isVisible()) {
        issues.push(`${where}: falsche Antwort als richtig gewertet (${raw.slice(0, 160)})`);
      }
      if (await wrong.isVisible()) {
        const feedback = await page.locator('main').innerText();
        if (BAD_TEXT.test(feedback)) issues.push(`${where}: verdächtiger Text in der Rückmeldung`);
      }
    } else if (await wrong.isVisible()) {
      issues.push(`${where}: richtige Antwort als falsch gewertet (${raw.slice(0, 160)})`);
    }
    if ((await right.isVisible()) || (await wrong.isVisible())) {
      await page.getByRole('button', { name: 'Weiter', exact: true }).click();
      await expect(right.or(wrong)).toHaveCount(0);
    }
  }
  await expect(resultHeading(page)).toBeVisible({ timeout: 30_000 });
  const text = (await resultHeading(page).textContent()) ?? '';
  if (wrongAnswers === 0 && !/^(Bestanden|Geschafft)/.test(text)) {
    issues.push(`${where}: „${text}“ trotz nur richtiger Antworten`);
  }
  const summary = await page.locator('main').innerText();
  const conflict = inconsistentResult(text, summary);
  if (conflict) issues.push(`${where}: Ergebnis passt nicht zu den Kriterien: ${conflict}`);
  // Nur richtige Antworten: Das Ergebnis muss 100 % sein (keine heimlichen Teilpunkte).
  const score = /Ergebnis (\d+) %/.exec(summary);
  if (wrongAnswers === 0 && score && score[1] !== '100') {
    issues.push(`${where}: nur richtige Antworten, aber ${score[0]}`);
  }
  // Prüfungsauswertung (Prüfungsvorbereitung): nur richtige Antworten = volle Punkte, Note 1,0.
  const exam = /([\d,]+) von ([\d,]+) Punkten\s· (\d+) %/.exec(summary);
  if (wrongAnswers === 0 && exam && (exam[1] !== exam[2] || !text.includes('Note 1,0'))) {
    issues.push(`${where}: nur richtige Antworten, aber ${exam[0]} („${text}“)`);
  }
  if (BAD_TEXT.test(summary)) issues.push(`${where}: verdächtiger Text in der Zusammenfassung`);
  const graded = /Ergebnis \d+ % \(nötig: \d+ %\)/.test(summary) || exam !== null;
  return { asked, wrong: wrongAnswers, graded };
}

function pickLessons(all: string[]): string[] {
  if (LESSONS === 'all') return all;
  const first = all.slice(0, 1);
  const last = all.slice(-1);
  if (LESSONS === 'first') return first;
  if (LESSONS === 'last') return last;
  return [...new Set([...first, ...last])];
}

const ONLY = env.DEEP_COURSE ? env.DEEP_COURSE.split(',').map((c) => c.trim()) : null;
const UNITS = env.DEEP_UNIT ? env.DEEP_UNIT.split(',').map((u) => u.trim()) : null;
const jobs = COURSES.filter((c) => !ONLY || ONLY.includes(c)).flatMap((courseId) =>
  Array.from({ length: SHARDS }, (_, shard) => ({ courseId, shard })),
);

for (const { courseId, shard } of jobs) {
  test(`Kurs ${courseId} (${String(shard + 1)}/${String(SHARDS)})`, async ({ page }, info) => {
    test.setTimeout(90 * 60_000);
    const phone = (page.viewportSize()?.width ?? 1000) < 600;
    const issues: string[] = [];
    let lessonsPlayed = 0;
    let questionsAsked = 0;
    let wrongGiven = 0;
    let gradedChecked = 0;
    page.on('console', (msg) => {
      if (msg.type() === 'error') issues.push(`${page.url()}: Konsole: ${msg.text()}`);
    });
    page.on('pageerror', (err) => issues.push(`${page.url()}: Ausnahme: ${err.message}`));

    await page.goto(`./#/lernen/${courseId}`);
    const unitItems = page.locator('li[id^="einheit-"]');
    await expect(unitItems.first()).toBeVisible();
    const slugs = await unitItems.evaluateAll((els) =>
      els.map((e) => e.id.replace(/^einheit-/, '')),
    );
    await completeAll(
      page,
      slugs.map((s) => `${courseId}.${s}`),
    );
    await page.reload();
    await expect(page.getByText('Kurs abgeschlossen').first()).toBeVisible();

    // Titel und Lektionen aller Einheiten jetzt lesen, solange der Lernpfad sicher zu sehen ist.
    // Später zurückzuspringen reicht nicht: Ein Sprung nur im Hash kehrt sofort zurück, und die
    // alte Seite steht noch kurz da. So fehlte manchmal die erste Einheit, ohne dass es auffiel.
    const units = await unitItems.evaluateAll(
      (els, course) =>
        els.map((e) => {
          const slug = e.id.replace(/^einheit-/, '');
          const hrefs = [...e.querySelectorAll(`a[href*="/lernen/${course}/${slug}/"]`)].map(
            (a) => a.getAttribute('href') ?? '',
          );
          const title = e.querySelector('summary > span > span')?.textContent.trim() ?? '';
          return { slug, title, hrefs };
        }),
      courseId,
    );

    const mine = units.filter(
      ({ slug }, i) => (!UNITS || UNITS.includes(slug)) && i % SHARDS === shard,
    );
    for (const { slug, title, hrefs } of mine) {
      await page.goto(`./#/lernen/${courseId}/${slug}`);
      // Erst lesen, wenn wirklich das Lernheft dieser Einheit dasteht.
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
      const booklet = await page.locator('main').innerText();
      if (BAD_TEXT.test(booklet)) issues.push(`Lernheft ${courseId}/${slug}: verdächtiger Text`);

      const lessons = [...new Set(hrefs)].filter((h) => !h.endsWith('/springen'));
      if (lessons.length === 0) issues.push(`${courseId}/${slug}: keine Lektion im Lernpfad`);
      for (const href of pickLessons(lessons)) {
        const where = href.replace(/^#?\/?/, '');
        try {
          await page.goto(`./${href}`);
          const gate = page.getByRole('dialog', { name: 'Ton einschalten' });
          const gated = await gate.waitFor({ state: 'visible', timeout: 1500 }).then(
            () => true,
            () => false,
          );
          if (gated) await unlockAudio(page);
          await skipHearing(page);
          const text = await page.locator('main').innerText();
          if (BAD_TEXT.test(text)) issues.push(`${where}: verdächtiger Text`);
          const played = await playLesson(page, issues, where, phone);
          questionsAsked += played.asked;
          wrongGiven += played.wrong;
          if (played.graded) gradedChecked++;
          lessonsPlayed++;
        } catch (err) {
          // Farbcodes aus der Playwright-Meldung entfernen.
          const message = (err as Error).message.replace(ANSI, '');
          issues.push(`${where}: abgebrochen: ${message.split('\n').slice(0, 3).join(' | ')}`);
        }
      }
    }
    const summary = `${String(lessonsPlayed)} Lektionen (${String(gradedChecked)} mit geprüften Kriterien), ${String(questionsAsked)} Fragen, ${String(wrongGiven)} absichtlich falsch`;
    info.annotations.push({ type: 'gespielt', description: summary });
    process.stdout.write(`${courseId} (${String(shard + 1)}/${String(SHARDS)}): ${summary}\n`);
    if (env.DEEP_REPORT) {
      writeFileSync(
        `${env.DEEP_REPORT}/${info.project.name}-${courseId}-${String(shard)}.json`,
        JSON.stringify(
          { lessonsPlayed, gradedChecked, questionsAsked, wrongGiven, issues },
          null,
          2,
        ),
      );
    }
    expect(issues).toEqual([]);
    // Ein Teil ohne Einheiten (mehr Teile als Einheiten) spielt nichts – sonst muss etwas laufen.
    if (mine.length > 0) expect(lessonsPlayed).toBeGreaterThan(0);
  });
}
