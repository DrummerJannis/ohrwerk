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
import { KEYS_SHOWN, keyLine, readChord } from './finder-text';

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
