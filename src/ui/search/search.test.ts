import { describe, expect, it } from 'vitest';
import { COURSES } from '@/content/courses';
import { SETTINGS_SECTIONS } from '@/pages/settings/sections';
import { COURSE_GROUPS } from '@/ui/learn/course-groups';
import { allSearchEntries, pageEntries, SEARCH_OVERVIEW } from './entries';
import { normalize, prepareIndex, search, searchTokens } from './search';

const index = prepareIndex(allSearchEntries(COURSES));
const top = (query: string) => search(index, query)[0]?.entry;

describe('Normalisierung', () => {
  it('ohne Groß/klein, Akzente, weiche Trennstriche; ß wird ss', () => {
    expect(normalize('Prüfungs\u00ADvorbereitung')).toBe('prufungsvorbereitung');
    expect(normalize('Straße')).toBe('strasse');
    expect(searchTokens('  Dur, Moll – Übung ')).toEqual(['dur', 'moll', 'ubung']);
  });
});

describe('Suche', () => {
  it('sucht erst ab zwei Zeichen', () => {
    expect(search(index, 'a')).toEqual([]);
    expect(search(index, '   ')).toEqual([]);
  });

  it('findet Werkzeuge über Stichwörter', () => {
    expect(top('Backup')?.to).toBe('/einstellungen?bereich=daten');
    expect(top('Kammerton')?.to).toBe('/einstellungen?bereich=klang');
    expect(top('Latenz')?.to).toBe('/einstellungen?bereich=rhythmus');
    expect(top('Metronom')?.to).toBe('/sound-check');
    expect(top('Aufnahmeprüfung')?.to).toBe('/ueben/pruefung');
    expect(top('Stimmumfang')?.to).toBe('/ueben/stimmumfang');
    expect(top('Eselsbrücken')?.to).toBe('/ueben/eselsbruecken');
  });

  it('findet mit und ohne Umlaute', () => {
    expect(top('Horschwelle')?.to).toBe('/ueben/hoerschwelle');
    expect(top('hörschwelle')?.to).toBe('/ueben/hoerschwelle');
  });

  it('ein Kurs steht vor seinen Einheiten', () => {
    const hits = search(index, 'Akkorde');
    expect(hits[0]?.entry).toMatchObject({ kind: 'course', to: '/lernen/chords' });
  });

  it('das Liederbuch und jedes Lied sind zu finden (D-139)', () => {
    expect(top('Liederbuch')?.to).toBe('/ueben/lieder');
    expect(search(index, 'heraushören').map((h) => h.entry.to)).toContain('/ueben/lieder');
    expect(top('Entchen')?.to).toBe('/ueben/lieder/entchen');
    expect(top('Für Elise')?.to).toBe('/ueben/lieder/elise');
  });

  it('„Welches Lied?“ ist zu finden (D-153)', () => {
    const which = '/ueben/lieder/welches-lied';
    expect(top('Welches Lied')?.to).toBe(which);
    expect(top('Lied erkennen')?.to).toBe(which);
    expect(top('Quiz')?.to).toBe(which);
    // „Nebenbei hören“ (mitraten) steht bei „raten“ zu Recht auch oben.
    expect(search(index, 'raten').map((h) => h.entry.to)).toContain(which);
  });

  it('Heraushören mit eigenen Aufnahmen ist zu finden (D-142)', () => {
    expect(top('Heraushören')?.to).toBe('/ueben/heraushoeren');
    expect(top('transkribieren')?.to).toBe('/ueben/heraushoeren');
    expect(top('mp3')?.to).toBe('/ueben/heraushoeren');
    expect(top('Schleife')?.to).toBe('/ueben/heraushoeren');
    expect(top('langsamer')?.to).toBe('/ueben/heraushoeren');
  });

  it('die Klangbibliothek und ihre Bereiche sind zu finden', () => {
    expect(search(index, 'Klangbibliothek')[0]?.entry.to).toBe('/ueben/klaenge');
    expect(search(index, 'lexikon').map((h) => h.entry.to)).toContain('/ueben/klaenge');
    expect(search(index, 'Tonschritte').map((h) => h.entry.to)).toContain(
      '/ueben/klaenge/intervalle',
    );
    expect(search(index, 'Klangbibliothek Akkorde')[0]?.entry.to).toBe('/ueben/klaenge/akkorde');
  });

  it('Einheiten führen an ihre Stelle im Lernpfad', () => {
    const hits = search(index, 'Septakkord').filter((h) => h.entry.kind === 'unit');
    expect(hits.length).toBeGreaterThan(0);
    for (const hit of hits) expect(hit.entry.to).toMatch(/^\/lernen\/[\w-]+#einheit-[\w-]+$/);
  });

  it('jedes Wort muss vorkommen', () => {
    const hits = search(index, 'Terz klein');
    expect(hits.length).toBeGreaterThan(0);
    for (const { entry } of hits) {
      const all = normalize(
        `${entry.title} ${entry.context ?? ''} ${entry.text ?? ''} ${entry.keywords ?? ''}`,
      );
      expect(all).toContain('terz');
      expect(all).toContain('klein');
    }
  });

  it('jeder Kurs, jede Einheit und jeder Einstellungsbereich ist im Index', () => {
    const entries = allSearchEntries(COURSES);
    const units = COURSES.reduce((sum, c) => sum + c.units.length, 0);
    expect(entries.filter((e) => e.kind === 'course')).toHaveLength(COURSES.length);
    expect(entries.filter((e) => e.kind === 'unit')).toHaveLength(units);
    expect(entries.filter((e) => e.kind === 'setting')).toHaveLength(SETTINGS_SECTIONS.length);
  });
});

describe('Kursgruppen', () => {
  it('jeder Kurs steht in genau einer Gruppe', () => {
    const grouped = COURSE_GROUPS.flatMap((g) => g.courses);
    expect(new Set(grouped).size).toBe(grouped.length);
    expect([...grouped].sort()).toEqual(COURSES.map((c) => c.id).sort());
  });
});

describe('Übersicht ohne Suchbegriff', () => {
  const pages = pageEntries();
  const listed = SEARCH_OVERVIEW.flatMap((group) => group.paths);

  it('jeder Eintrag führt zu einer Seite', () => {
    for (const path of listed)
      expect(
        pages.some((p) => p.to === path),
        path,
      ).toBe(true);
    expect(new Set(listed).size).toBe(listed.length);
  });

  it('nennt alle Werkzeuge unter „Üben“ (auch neu hinzugekommene, D-138)', () => {
    const tools = pages
      .map((p) => p.to)
      .filter((to) => /^\/ueben\/[a-z-]+$/.test(to) && !to.startsWith('/ueben/klaenge/'));
    for (const to of new Set(tools)) expect(listed, to).toContain(to);
  });
});
