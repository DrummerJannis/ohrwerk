import { writeFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { skipHearing, submitCurrent, unlockAudio } from '../helpers';

/**
 * Tiefenprüfung (nicht in der CI, dauert lange): Jede Einheit jedes Kurses wird freigeschaltet.
 * Für jede Einheit werden das Lernheft und die erste und letzte Lektion geprüft. Jede Lektion wird
 * ganz richtig beantwortet und muss am Ende bestehen. Konsolenfehler, verdächtige Texte
 * („undefined“, „NaN“, offene Platzhalter) und auf dem Handy Tasten außerhalb des Bildschirms
 * werden gesammelt.
 *
 * Umgebungsvariablen:
 * - DEEP_COURSE: nur diese Kurse (Komma-Liste, z. B. 'rhythm,melody')
 * - DEEP_UNIT: nur diese Einheit
 * - DEEP_LESSONS: 'first', 'last', 'all' oder 'ends' (Standard)
 * - DEEP_SHARDS: Kurse in so viele Teile aufteilen (Standard 1)
 * - DEEP_WAIT: Pause vor jeder Antwort in ms (Standard 600, wie ein Mensch)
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

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('ohrwerk.debug', '1');
    localStorage.setItem(
      'ohrwerk.settings',
      JSON.stringify({ state: { autoAdvance: false }, version: 4 }),
    );
  });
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

/** Spielt eine Lektion nur mit richtigen Antworten durch; gibt die Zahl der Fragen zurück. */
async function playLesson(
  page: Page,
  issues: string[],
  where: string,
  phone: boolean,
): Promise<number> {
  const question = page.locator('[data-solution]');
  let asked = 0;
  const right = page.getByRole('heading', { level: 2, name: 'Richtig' });
  const wrong = page.getByRole('heading', { level: 2, name: 'Leider falsch' });
  for (let i = 0; i < 60; i++) {
    await expect(question.or(resultHeading(page)).first()).toBeVisible({ timeout: 30_000 });
    if (await resultHeading(page).isVisible()) break;
    if (phone) await checkPhoneLayout(page, issues, where);
    asked++;
    await page.waitForTimeout(WAIT);
    const raw = (await question.getAttribute('data-solution')) ?? 'null';
    const solution = JSON.parse(raw) as unknown;
    const isTap = typeof solution === 'object' && solution !== null && 'taps' in solution;
    if (isTap) {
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
    if (await wrong.isVisible()) {
      issues.push(`${where}: richtige Antwort als falsch gewertet (${raw.slice(0, 160)})`);
    }
    if ((await right.isVisible()) || (await wrong.isVisible())) {
      await page.getByRole('button', { name: 'Weiter', exact: true }).click();
      await expect(right.or(wrong)).toHaveCount(0);
    }
  }
  await expect(resultHeading(page)).toBeVisible({ timeout: 30_000 });
  const text = (await resultHeading(page).textContent()) ?? '';
  if (!/^(Bestanden|Geschafft)/.test(text)) {
    issues.push(`${where}: „${text}“ trotz nur richtiger Antworten`);
  }
  return asked;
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

    const mine = slugs.filter(
      (slug, i) => (!env.DEEP_UNIT || slug === env.DEEP_UNIT) && i % SHARDS === shard,
    );
    for (const slug of mine) {
      await page.goto(`./#/lernen/${courseId}/${slug}`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const booklet = await page.locator('main').innerText();
      if (BAD_TEXT.test(booklet)) issues.push(`Lernheft ${courseId}/${slug}: verdächtiger Text`);

      await page.goto(`./#/lernen/${courseId}#einheit-${slug}`);
      const links = page.locator(`#einheit-${slug} a[href*="/lernen/${courseId}/${slug}/"]`);
      await expect(links.first()).toBeAttached();
      const hrefs = await links.evaluateAll((els) => els.map((e) => e.getAttribute('href') ?? ''));
      const lessons = [...new Set(hrefs)].filter((h) => !h.endsWith('/springen'));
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
          questionsAsked += await playLesson(page, issues, where, phone);
          lessonsPlayed++;
        } catch (err) {
          // Farbcodes aus der Playwright-Meldung entfernen.
          const message = (err as Error).message.replace(ANSI, '');
          issues.push(`${where}: abgebrochen: ${message.split('\n').slice(0, 3).join(' | ')}`);
        }
      }
    }
    const summary = `${String(lessonsPlayed)} Lektionen, ${String(questionsAsked)} Fragen`;
    info.annotations.push({ type: 'gespielt', description: summary });
    process.stdout.write(`${courseId} (${String(shard + 1)}/${String(SHARDS)}): ${summary}\n`);
    if (env.DEEP_REPORT) {
      writeFileSync(
        `${env.DEEP_REPORT}/${info.project.name}-${courseId}-${String(shard)}.json`,
        JSON.stringify({ lessonsPlayed, questionsAsked, issues }, null, 2),
      );
    }
    expect(issues).toEqual([]);
    // Ein Teil ohne Einheiten (mehr Teile als Einheiten) spielt nichts – sonst muss etwas laufen.
    if (mine.length > 0) expect(lessonsPlayed).toBeGreaterThan(0);
  });
}
