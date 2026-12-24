import { describe, expect, it } from 'vitest';
import { t, type StringKey } from '@/content/i18n';
import { soundTrait } from '@/content/sound-traits';
import { parseChromaticItem } from '@/exercises/harmony/chromatic';
import { exerciseLogic } from '@/exercises/registry';
import { createRng } from '@/generators/rng';
import {
  chordSymbol,
  intervalLabel,
  keyName,
  midiToNote,
  noteLabel,
  pitchClassLabel,
} from '@/theory';
import type { NoteNames } from '@/ui/hooks/useNoteNames';
import { createLabeler } from '@/ui/session/labels';
import {
  areaForCourse,
  areaFromLegacySlug,
  areaFromSlug,
  areaItems,
  DEFAULT_OPTIONS,
  LIBRARY_AREAS,
  LIBRARY_DIRECTIONS,
  LIBRARY_SECTIONS,
  libraryArea,
  libraryGroups,
  libraryTotal,
  normalizeOptions,
  type LibraryArea,
  type LibraryOptions,
} from './areas';
import { createLibraryNaming } from './names';
import { compareSounds, librarySound } from './sound';

const opts = { naming: 'de' as const, octaves: 'helmholtz' as const };
const names: NoteNames = {
  note: (note) => noteLabel(note, opts),
  midi: (midi) => noteLabel(midiToNote(midi), opts),
  pitchClass: (pc) => pitchClassLabel(pc, 'de'),
  interval: (id) => intervalLabel(id, 'long'),
  intervalLong: (id) => intervalLabel(id, 'long'),
  chord: (root, type, bass) => chordSymbol(root, type, 'de', bass === undefined ? {} : { bass }),
  key: (key) => keyName(key, 'de'),
};
const naming = createLibraryNaming(createLabeler(names), names, {
  degrees: 'numbers',
  minorSolfege: 'do',
});

/** Alle Einstellungen, die ein Bereich anbietet. */
function optionsOf(area: LibraryArea): LibraryOptions[] {
  const def = libraryArea(area);
  const directions = def.direction ? LIBRARY_DIRECTIONS : [DEFAULT_OPTIONS.direction];
  const modes = def.modes.length > 0 ? def.modes : [DEFAULT_OPTIONS.mode];
  return directions.flatMap((direction) => modes.map((mode) => ({ direction, mode })));
}

function names_(area: LibraryArea, options: LibraryOptions = DEFAULT_OPTIONS) {
  return libraryGroups(area, options).flatMap((g) =>
    g.items.map((item) => naming.name({ exercise: g.exercise, item })),
  );
}

describe('Klangbibliothek: Bereiche', () => {
  it('jeder Bereich hat für jede Einstellung nur gültige, nicht leere Gruppen', () => {
    for (const area of LIBRARY_AREAS) {
      for (const options of optionsOf(area)) {
        const groups = libraryGroups(area, options);
        expect(groups.length, area).toBeGreaterThan(0);
        expect(new Set(groups.map((g) => g.key)).size, area).toBe(groups.length);
        for (const group of groups) {
          expect(group.items.length, `${area} ${group.key}`).toBeGreaterThan(0);
          expect(new Set(group.items).size).toBe(group.items.length);
          const known = new Set(exerciseLogic(group.exercise).allItems());
          for (const item of group.items) expect(known.has(item), item).toBe(true);
          expect(t(`library.groups.${group.key}` as StringKey)).not.toContain('library.');
        }
      }
    }
  });

  it('jeder Bereich hat Name, Texte, Kurs und eine eigene Adresse', () => {
    const slugs = LIBRARY_AREAS.map((area) => libraryArea(area).slug);
    expect(new Set(slugs).size).toBe(LIBRARY_AREAS.length);
    for (const area of LIBRARY_AREAS) {
      expect(areaFromSlug(libraryArea(area).slug)).toBe(area);
      for (const key of ['areas', 'areaTexts', 'areaIntros']) {
        expect(t(`library.${key}.${area}` as StringKey)).not.toContain('library.');
      }
    }
    expect(areaFromSlug('gibt-es-nicht')).toBeNull();
    expect(areaFromSlug(undefined)).toBeNull();
    // Die Übersicht zeigt jeden Bereich genau einmal.
    expect(LIBRARY_SECTIONS.flatMap((s) => s.areas).sort()).toEqual([...LIBRARY_AREAS].sort());
  });

  it('alte Adressen des Klanglexikons und Kurse führen zum passenden Bereich', () => {
    expect(areaFromLegacySlug('akkorde')).toBe('chords');
    expect(areaFromLegacySlug('kadenzen')).toBe('harmony');
    expect(areaFromLegacySlug('stufen')).toBe('degrees');
    expect(areaFromLegacySlug(null)).toBeNull();
    expect(areaForCourse('absolute')).toBe('pitch');
    expect(areaForCourse('by-ear')).toBe('songs');
    expect(areaForCourse('engineering')).toBe('engineering');
    expect(areaForCourse('theory')).toBeNull();
    expect(areaForCourse('melody')).toBeNull();
  });

  it('Tonarten, die ein Bereich nicht kennt, fallen auf Dur zurück', () => {
    expect(normalizeOptions('harmony', { direction: 'up', mode: 'dorian' }).mode).toBe('major');
    expect(normalizeOptions('degrees', { direction: 'up', mode: 'dorian' }).mode).toBe('dorian');
    expect(libraryGroups('harmony', { direction: 'up', mode: 'mixolydian' })).toEqual(
      libraryGroups('harmony', DEFAULT_OPTIONS),
    );
  });

  it('Intervalle: ohne Prime, bis zur Oktave und darüber, in jeder Richtung', () => {
    const groups = libraryGroups('intervals', { direction: 'down', mode: 'major' });
    expect(groups.map((g) => g.key)).toEqual(['simple', 'compound']);
    expect(groups[0]?.items).toContain('interval:r8:down');
    expect(groups[0]?.items).not.toContain('interval:r1:down');
    expect(groups[1]?.items).toContain('interval:r15:down');
  });

  it('chromatische Akkorde ohne ihre leitereigenen Gegenstücke', () => {
    for (const mode of ['major', 'minor'] as const) {
      const group = libraryGroups('harmony', { direction: 'up', mode }).find(
        (g) => g.key === 'chromaticChords',
      );
      const tokens = group?.items.map((item) => parseChromaticItem(item)?.token) ?? [];
      expect(tokens.length).toBeGreaterThan(0);
      const diatonic = mode === 'major' ? ['IV', 'ii', 'vi', 'V7'] : ['iv', 'ii0.1'];
      for (const token of diatonic) expect(tokens, mode).not.toContain(token);
    }
    const major = names_('harmony', DEFAULT_OPTIONS);
    expect(major).toContain('V/V');
    expect(major).toContain('Ganzschluss');
  });

  it('Taktarten nach Art getrennt', () => {
    const groups = libraryGroups('rhythm', DEFAULT_OPTIONS);
    const items = (key: string) => groups.find((g) => g.key === key)?.items ?? [];
    expect(items('meterSimple')).toEqual(['rmeter:2/4', 'rmeter:3/4', 'rmeter:4/4']);
    expect(items('meterCompound')).toEqual(['rmeter:6/8', 'rmeter:9/8', 'rmeter:12/8']);
    expect(items('meterOdd')).toContain('rmeter:7/8');
    expect(items('meterOdd')).toContain('rmeter:5/4');
  });

  it('Tontechnik nur mit Oktavbändern und echter Verzerrung, Lieder ganz', () => {
    const eng = libraryGroups('engineering', DEFAULT_OPTIONS).flatMap((g) => g.items);
    expect(eng.some((item) => item.startsWith('eq:third'))).toBe(false);
    expect(eng.some((item) => item.startsWith('fx:'))).toBe(false);
    const songs = libraryGroups('songs', DEFAULT_OPTIONS);
    expect(songs.map((g) => g.key)).toEqual(['songsMajor', 'songsMinor']);
    for (const group of songs) {
      for (const item of group.items) expect(item).toMatch(/^bymel:(songfull|song):/);
    }
  });

  it('zählt jeden Klang einmal über alle Einstellungen', () => {
    // Intervalle: 3 Richtungen, Stufen: 4 Tonarten, Harmonik: Dur und Moll.
    expect(areaItems('intervals').size).toBe(
      3 * libraryGroups('intervals', DEFAULT_OPTIONS).flatMap((g) => g.items).length,
    );
    expect(areaItems('degrees').size).toBe(4 * 12);
    const total = LIBRARY_AREAS.reduce((sum, area) => sum + areaItems(area).size, 0);
    expect(libraryTotal()).toBe(total);
    expect(total).toBeGreaterThan(350);
  });
});

describe('Klangbibliothek: Namen und Hörmerkmale', () => {
  it('kurze, eindeutige Namen je Gruppe', () => {
    for (const area of LIBRARY_AREAS) {
      for (const options of optionsOf(area)) {
        for (const group of libraryGroups(area, options)) {
          const list = group.items.map((item) => naming.name({ exercise: group.exercise, item }));
          expect(new Set(list).size, `${area} ${group.key}: ${list.join(', ')}`).toBe(list.length);
          for (const name of list) {
            expect(name, area).not.toMatch(/^[a-z]+[:.]/);
            expect(name.length).toBeLessThan(60);
          }
        }
      }
    }
  });

  it('Namen nach Art des Klangs', () => {
    expect(names_('degrees')).toContain('Stufe ♭3');
    expect(names_('rhythm')).toContain('3 gegen 2');
    expect(names_('rhythm')).toContain('Langsam: 60–76 BPM');
    expect(names_('rhythm')).toContain('Gerade');
    expect(names_('harmony')).toContain('Zur Dominante (V)');
    expect(names_('engineering')).toContain('B ist 6 dB lauter');
    expect(names_('engineering')).toContain('B mit Hall');
    expect(names_('pitch')).toContain('50 Cent zu hoch');
    expect(names_('songs').length).toBeGreaterThanOrEqual(12);
    const solfege = createLibraryNaming(createLabeler(names), names, {
      degrees: 'solfege',
      minorSolfege: 'do',
    });
    expect(solfege.name({ exercise: 'degree.single', item: 'degree:major:5' })).toBe(
      'Stufe 5\u00a0· sol',
    );
  });

  it('Lieder mit Herkunft und Takt', () => {
    const [group] = libraryGroups('songs', DEFAULT_OPTIONS);
    const item = group?.items[0] ?? '';
    expect(naming.detail({ exercise: 'byEar.melody', item })).toMatch(/^Volkslied.*\s· \d+\/\d+$/);
    expect(naming.detail({ exercise: 'interval.identify', item: 'interval:r5:up' })).toBeNull();
  });

  it('jeder Klang außer den zwölf Tönen und Liedern hat ein Hörmerkmal', () => {
    for (const area of LIBRARY_AREAS) {
      if (area === 'songs') continue;
      for (const options of optionsOf(area)) {
        for (const group of libraryGroups(area, options)) {
          if (group.key === 'tones') continue;
          for (const item of group.items) {
            expect(soundTrait(item), `${area} ${item}`).toMatch(/\S.{10,}/);
          }
        }
      }
    }
  });
});

describe('Klangbibliothek: Abspielen', () => {
  it('jeder Klang lässt sich erzeugen: Musik oder A/B-Vergleich', () => {
    const rng = createRng(7);
    for (const area of LIBRARY_AREAS) {
      for (const options of optionsOf(area)) {
        for (const group of libraryGroups(area, options)) {
          for (const item of group.items) {
            const sound = librarySound({ exercise: group.exercise, item }, 'piano', rng);
            expect(sound.kind, item).toBe(libraryArea(area).ab ? 'ab' : 'musical');
          }
        }
      }
    }
  });

  it('Stufen klingen mit Auflösung, Taktarten mit Zählzeit', () => {
    const rng = createRng(3);
    const degree = librarySound(
      { exercise: 'degree.single', item: 'degree:major:5' },
      'piano',
      rng,
    );
    const q = exerciseLogic('degree.single').generate(
      { items: ['degree:major:5'], voices: ['piano'], register: 'normal' },
      createRng(3),
      { target: 'degree:major:5' },
    );
    const playback = exerciseLogic('degree.single').playback(q);
    expect(degree).toEqual({
      kind: 'musical',
      musical: playback.solution,
      voice: q.voice,
      tempo: playback.tempo,
    });
  });

  it('vergleicht Klänge derselben Übung auf demselben Grundton', () => {
    const [a, b] = compareSounds(
      { exercise: 'chord.quality', item: 'chord:dur' },
      { exercise: 'chord.quality', item: 'chord:moll' },
      'piano',
      createRng(11),
    );
    expect(a.kind).toBe('musical');
    expect(b.kind).toBe('musical');
    // Über Übungen hinweg klingt jeder für sich.
    const [x, y] = compareSounds(
      { exercise: 'chord.quality', item: 'chord:dur' },
      { exercise: 'chord.inversion', item: 'inversion:3:1' },
      'piano',
      createRng(11),
    );
    expect(x.kind).toBe('musical');
    expect(y.kind).toBe('musical');
  });
});
