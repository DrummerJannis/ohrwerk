import { describe, expect, it } from 'vitest';
import {
  chordSymbol,
  intervalLabel,
  keyName,
  midiOf,
  midiToNote,
  noteLabel,
  pitchClassLabel,
} from '@/theory';
import { keysForNotes } from '@/theory/identify';
import type { NoteNames } from '@/ui/hooks/useNoteNames';
import {
  degreeLine,
  keyFromValue,
  keyOptions,
  KEYS_SHOWN,
  keyLine,
  keyValue,
  readChord,
  readTrail,
  savedKey,
  spellInKey,
} from './finder-text';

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

const m = (...notes: string[]) => notes.map(midiOf);
const line = (...notes: string[]) => keyLine(keysForNotes(m(...notes)), names);
const chord = (...notes: string[]) => readChord(m(...notes), names, 'de');
const C = { tonic: 'C', mode: 'major' } as const;
const E = { tonic: 'E', mode: 'major' } as const;
const G = { tonic: 'G', mode: 'major' } as const;
const aMinor = { tonic: 'A', mode: 'minor' } as const;
const csMinor = { tonic: 'C#', mode: 'minor' } as const;

describe('keyLine', () => {
  it('bittet unter drei Tönen um Geduld', () => {
    expect(keyLine(null, names).kind).toBe('wait');
    expect(line('C4', 'D4').text).toContain('Ab drei verschiedenen Tönen');
  });

  it('nennt Dur und parallele Moll zusammen', () => {
    expect(line('C4', 'D4', 'E4', 'F4', 'B4')).toEqual({
      kind: 'match',
      text: 'C-Dur oder a-Moll',
    });
    expect(line('C4', 'D4', 'E4', 'F4').text).toBe('C-Dur oder a-Moll\u00a0· F-Dur oder d-Moll');
  });

  it('kürzt lange Listen und nennt die Zahl der übrigen', () => {
    const text = line('Eb4', 'Bb4', 'Ab4', 'Db5').text;
    expect(text.split('\u00a0· ')).toHaveLength(KEYS_SHOWN + 1);
    expect(text).toMatch(/und 1 weitere$/);
  });

  it('nennt Moll mit Leitton und die erhöhten Töne', () => {
    expect(line('A4', 'B4', 'C5', 'F#4', 'G#4').text).toBe(
      'a-Moll mit Fis und Gis\u00a0· cis-Moll mit His',
    );
  });

  it('sagt ehrlich, wenn keine Tonart alle Töne enthält', () => {
    expect(line('C4', 'E4', 'G4', 'A#4', 'B4').text).toBe(
      'Keine Tonart enthält alle Töne. Fast: C-Dur oder a-Moll bis auf B\u00a0· G-Dur oder e-Moll bis auf B\u00a0· F-Dur oder d-Moll bis auf H',
    );
    expect(keyLine({ classes: 6, matches: [] }, names)).toEqual({
      kind: 'none',
      text: 'Keine Tonart enthält alle diese Töne. War ein Suchton daneben? Dann leere die Liste und spiel nur die Töne, die stimmen.',
    });
  });
});

describe('readChord', () => {
  it('erklärt ohne Töne, wie es geht', () => {
    const empty = readChord([], names, 'de');
    expect(empty.title).toContain('Tippe die Töne an');
    expect(empty.memo).toBe('');
  });

  it('nennt ein Intervall bei zwei Tönen', () => {
    expect(chord('C4', 'E4').title).toBe('Intervall: große Terz');
    expect(chord('C4', 'E4').detail).toBeNull();
    expect(chord('C4', 'D5').title).toBe('Für einen Akkord fehlen noch Töne.');
  });

  it('benennt Akkord, Umkehrung und schreibt die Töne im Akkord', () => {
    const c = chord('E4', 'G4', 'C5');
    expect(c.title).toBe('C/E');
    expect(c.detail).toBe('C-Dur, E im Bass');
    expect(c.notes).toBe('e¹ g¹ c²');
    expect(c.memo).toBe('C/E (e¹ g¹ c²)');
    // Des-Dur: des¹ statt cis¹, as¹ wie auf der Klaviatur.
    expect(chord('C#4', 'F4', 'G#4').notes).toBe('des¹ f¹ as¹');
  });

  it('sagt dazu, wenn die Quinte fehlt', () => {
    const c = chord('C4', 'E4', 'A#4');
    expect(c.title).toBe('C7');
    expect(c.detail).toBe('Dominantseptakkord auf C, ohne Quinte');
  });

  it('lässt unbekannte Klänge offen, merkt sich aber die Töne', () => {
    const c = chord('C4', 'C#4', 'D4');
    expect(c.title).toContain('Kein bekannter Akkord');
    expect(c.memo).toBe('c¹ cis¹ d¹');
  });
});

describe('festgelegte Tonart (D-177)', () => {
  it('speichert die Tonart als Wert und liest nur die 24 bekannten zurück', () => {
    expect(keyValue(null)).toBe('');
    expect(keyValue(aMinor)).toBe('A:minor');
    expect(keyFromValue('A:minor')).toEqual(aMinor);
    expect(keyFromValue('')).toBeNull();
    expect(keyFromValue('H:major')).toBeNull();
    expect(savedKey({ tonic: 'Eb', mode: 'major' })).toEqual({ tonic: 'Eb', mode: 'major' });
    expect(savedKey({ tonic: 'D#', mode: 'minor' })).toBeNull();
    expect(savedKey({ tonic: 'C', mode: 'dorian' })).toBeNull();
    expect(savedKey(undefined)).toBeNull();
    expect(savedKey('C:major')).toBeNull();
  });

  it('bietet erst die passenden Tonarten an, dann alle 24', () => {
    const options = keyOptions(keysForNotes(m('C4', 'D4', 'E4', 'F4', 'B4')), names);
    expect(options[0]).toEqual({ value: '', label: 'Noch offen' });
    const fits = options.filter((o) => o.group === 'Passt zu deinen Tönen').map((o) => o.label);
    expect(fits).toEqual(['C-Dur', 'a-Moll']);
    expect(options.filter((o) => o.group === 'Dur')).toHaveLength(12);
    expect(options.filter((o) => o.group === 'Moll')).toHaveLength(12);
    expect(keyOptions(null, names)).toHaveLength(25);
  });

  it('schreibt Vorschläge so, wie die Auswahl sie kennt (dis-Moll wird es-Moll)', () => {
    const fits = keyOptions(keysForNotes(m('F#4', 'A#4', 'C#5', 'B4')), names).filter(
      (o) => o.group === 'Passt zu deinen Tönen',
    );
    expect(fits.map((o) => o.label)).toEqual(['Fis-Dur', 'es-Moll', 'H-Dur', 'gis-Moll']);
    expect(fits.map((o) => o.value)).toContain('Eb:minor');
  });

  it('nennt Stufen wie in Dur, chromatische mit ♭2, ♭3, ♯4, ♭6 und ♭7', () => {
    expect(degreeLine(m('C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4'), C)).toBe('1 2 3 4 5 6 7');
    expect(degreeLine(m('A3', 'B3', 'C4', 'D4', 'E4', 'F4', 'G4', 'G#4'), aMinor)).toBe(
      '1 2 ♭3 4 5 ♭6 ♭7 7',
    );
    expect(degreeLine(m('C#4', 'D#4', 'F#4', 'G#4', 'A#4'), C)).toBe('♭2 ♭3 ♯4 ♭6 ♭7');
  });

  it('schreibt Töne in der Tonart', () => {
    expect(spellInKey(68, E)).toBe('G#4');
    expect(spellInKey(68, { tonic: 'Eb', mode: 'major' })).toBe('Ab4');
    expect(spellInKey(61, C)).toBe('Db4');
    const played = readTrail(m('E4', 'G#4', 'B4'), names, E);
    expect(played).toEqual({ notes: 'e¹ gis¹ h¹', degrees: '1 3 5', memo: 'e¹ gis¹ h¹ (1 3 5)' });
    expect(readTrail(m('E4', 'G#4'), names, null)).toEqual({
      notes: 'e¹ as¹',
      degrees: null,
      memo: 'e¹ as¹',
    });
  });

  it('gibt dem Akkord seine Stufe und schreibt ihn in der Tonart', () => {
    const c = readChord(m('E4', 'G4', 'C5'), names, 'de', C);
    expect(c.title).toBe('C/E');
    expect(c.degree).toBe('Stufe I⁶ in C-Dur');
    expect(c.memo).toBe('C/E · I⁶ (e¹ g¹ c²)');
    // Ohne Tonart heißt der Klang As-Dur, in cis-Moll ist es die Dominante Gis-Dur.
    expect(chord('G#4', 'C5', 'D#5').title).toBe('As');
    const v = readChord(m('G#4', 'C5', 'D#5'), names, 'de', csMinor);
    expect(v.title).toBe('Gis');
    expect(v.detail).toBe('Gis-Dur');
    expect(v.degree).toBe('Stufe V in cis-Moll');
    expect(v.notes).toBe('gis¹ his¹ dis²');
    expect(readChord(m('A#3', 'D4', 'F4'), names, 'de', C).degree).toBe('Stufe ♭VII in C-Dur');
    expect(readChord(m('D4', 'F#4', 'A4', 'C5'), names, 'de', G).degree).toBe('Stufe V⁷ in G-Dur');
    expect(readChord(m('B3', 'D4', 'F4'), names, 'de', aMinor).degree).toBe('Stufe ii° in a-Moll');
  });

  it('schreibt keine Doppel-Bs, nennt aber die Stufe nach ihrer Schreibweise', () => {
    const db = { tonic: 'Db', mode: 'major' } as const;
    expect(spellInKey(62, db)).toBe('D4');
    expect(spellInKey(69, db)).toBe('A4');
    expect(readTrail(m('Db4', 'D4', 'A4'), names, db).memo).toBe('des¹ d¹ a¹ (1 ♭2 ♭6)');
    const borrowed = readChord(m('A3', 'C#4', 'E4'), names, 'de', db);
    expect(borrowed.title).toBe('A');
    expect(borrowed.notes).toBe('a cis¹ e¹');
    expect(borrowed.degree).toBe('Stufe ♭VI in Des-Dur');
    // Kreuz-Tonarten: ♯4 bleibt erhöht (his in Fis-Dur), Doppelkreuze gibt es nicht.
    expect(spellInKey(60, { tonic: 'F#', mode: 'major' })).toBe('B#3');
  });

  it('nennt ohne Akkord keine Stufe, schreibt die Töne aber in der Tonart', () => {
    const two = readChord(m('E4', 'G#4'), names, 'de', E);
    expect(two.title).toBe('Intervall: große Terz');
    expect(two.degree).toBeNull();
    expect(two.notes).toBe('e¹ gis¹');
  });
});
