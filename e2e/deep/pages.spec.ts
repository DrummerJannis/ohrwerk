import { expect, test } from '@playwright/test';
import { seedStats } from '../stats-seed';

/**
 * Tiefenprüfung aller Seiten: hell und dunkel, leer und mit Daten, in der Größe des Projekts und
 * zusätzlich quer (932 × 430). Keine Konsolenfehler, keine verdächtigen Texte, nichts ragt über
 * den Rand. DEEP_SETTINGS (JSON) setzt weitere Einstellungen, z. B. '{"fontScale":1.5}'.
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
const LIBRARY = [
  'intervalle',
  'akkorde',
  'tonleitern',
  'stufen',
  'harmonik',
  'tonhoehe',
  'rhythmus',
  'mehrstimmig',
  'klangtechnik',
  'lieder',
];
const ROUTES = [
  '',
  'lernen',
  'lernen/einstufung',
  ...COURSES.map((course) => `lernen/${course}`),
  'lernen/intervals/r8-r5-up',
  'ueben',
  'ueben/intervalle',
  'ueben/pruefung',
  'ueben/nebenbei',
  'ueben/klaenge',
  ...LIBRARY.map((area) => `ueben/klaenge/${area}`),
  'ueben/klaenge/gibt-es-nicht',
  'ueben/lieder',
  'ueben/lieder/falscher-ton',
  'ueben/lieder/stufen',
  'ueben/lieder/grundton',
  'ueben/lieder/rhythmus',
  'ueben/lieder/intervall',
  'ueben/lieder/welches-lied',
  'ueben/lieder/entchen',
  'ueben/lieder/elise?tonart=Fs',
  'ueben/lieder/greensleeves/heraushoeren?tonart=C',
  'ueben/lieder/stille-nacht/am-stueck',
  'ueben/lieder/amazing/akkorde/heraushoeren',
  'ueben/lieder/elise/akkorde/aus-dem-kopf?tonart=Fs',
  'ueben/lieder/jakob/akkorde/heraushoeren',
  'ueben/lieder/row/akkorde/im-takt',
  'ueben/lieder/amazing/akkorde/im-takt?tonart=F&tempo=langsam&klick=aus',
  'ueben/lieder/jakob/akkorde/im-takt',
  'ueben/lieder/entchen/singen/nachsingen',
  'ueben/lieder/stille-nacht/singen/aus-dem-kopf?tonart=G',
  'ueben/lieder/entchen/singen/gibt-es-nicht',
  'ueben/lieder/gibt-es-nicht',
  'ueben/heraushoeren',
  'ueben/heraushoeren/999',
  'ueben/improvisieren',
  'ueben/echo',
  'ueben/hoerschwelle',
  'ueben/stimmumfang',
  'ueben/eselsbruecken',
  'ueben/eigene/neu',
  'suche',
  'statistik',
  'einstellungen',
  'sound-check',
  'ueber',
  'gestaltung',
  'training',
  'gibt-es-nicht',
  'lernen/gibt-es-nicht',
  'lernen/intervals/r8-r5-up/99',
];
const BAD_TEXT = /undefined|NaN|Infinity|\[object Object\]|\{[a-zA-Z]+\}/;
const EXTRA_SETTINGS = JSON.parse(process.env.DEEP_SETTINGS ?? '{}') as Record<string, unknown>;

for (const landscape of [false, true]) {
  for (const theme of ['dark', 'light'] as const) {
    for (const seeded of [false, true]) {
      const name = `${landscape ? 'quer' : 'hoch'}, ${theme}, ${seeded ? 'mit Daten' : 'leer'}`;
      test(`Alle Seiten (${name})`, async ({ page }) => {
        test.setTimeout(300_000);
        if (landscape) await page.setViewportSize({ width: 932, height: 430 });
        const issues: string[] = [];
        page.on('console', (msg) => {
          if (msg.type() === 'error') issues.push(`${page.url()}: Konsole: ${msg.text()}`);
        });
        page.on('pageerror', (err) => issues.push(`${page.url()}: Ausnahme: ${err.message}`));
        await page.addInitScript(
          ({ theme, extra }) => {
            if (!localStorage.getItem('ohrwerk.settings')) {
              localStorage.setItem(
                'ohrwerk.settings',
                JSON.stringify({ state: { ...extra, theme }, version: 4 }),
              );
            }
          },
          { theme, extra: EXTRA_SETTINGS },
        );
        await page.goto('./');
        if (seeded) {
          await seedStats(page);
          await page.reload();
        }
        for (const route of ROUTES) {
          await page.goto(`./#/${route}`);
          await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
          await page.waitForTimeout(300);
          const tabs = page.getByRole('tab');
          const views = route === 'statistik' ? await tabs.count() : 1;
          for (let i = 0; i < views; i++) {
            if (route === 'statistik') await tabs.nth(i).click();
            const text = await page.locator('body').innerText();
            const match = BAD_TEXT.exec(text);
            if (match) issues.push(`/${route}: verdächtiger Text „${match[0]}“`);
            const overflow = await page.evaluate(() => {
              const doc = document.documentElement;
              const wide = [...document.querySelectorAll('main *')].filter((el) => {
                const r = el.getBoundingClientRect();
                // Die Seitenfigur im Kopf darf absichtlich über den Rand laufen: Sie ist reine
                // Zierde und wird vom Layout abgeschnitten (`overflow-x-clip`), ohne Scrollen.
                return (
                  r.right > doc.clientWidth + 1 &&
                  getComputedStyle(el).position !== 'fixed' &&
                  !el.closest('.overflow-x-auto, .overflow-auto, .page-figure')
                );
              });
              return { page: doc.scrollWidth - doc.clientWidth, elements: wide.length };
            });
            if (overflow.page > 0 || overflow.elements > 0) {
              issues.push(`/${route}: zu breit ${JSON.stringify(overflow)}`);
            }
          }
        }
        expect(issues).toEqual([]);
      });
    }
  }
}
