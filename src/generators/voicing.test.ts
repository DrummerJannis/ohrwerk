import { describe, expect, it } from 'vitest';
import { CHORD_TYPES, chordPitchClasses, chromaOf, midiOf } from '@/theory';
import { createRng } from './rng';
import {
  intervalSemitones,
  maxInversion,
  placeAt,
  placeVoicing,
  voiceAt,
  voicingForms,
  voicingKindsFor,
  voicingShape,
  type VoicingKind,
} from './voicing';

const at = (root: string, type: Parameters<typeof voicingShape>[0], kind: VoicingKind, form = 0) =>
  voiceAt(root, voicingShape(type, kind, form));

describe('Voicings', () => {
  it('kennt Halbtöne auch über der Oktave', () => {
    expect(intervalSemitones('3M')).toBe(4);
    expect(intervalSemitones('9M')).toBe(14);
    expect(intervalSemitones('13m')).toBe(20);
  });

  it('enge Lage mit Umkehrungen', () => {
    expect(at('C4', 'dur', 'close')).toEqual(['C4', 'E4', 'G4']);
    expect(at('C4', 'dur', 'close', 1)).toEqual(['E4', 'G4', 'C5']);
    expect(at('C4', 'dur', 'close', 2)).toEqual(['G4', 'C5', 'E5']);
    expect(at('C4', 'dom7', 'close', 3)).toEqual(['Bb4', 'C5', 'E5', 'G5']);
  });

  it('weite Lage: der zweitunterste Ton wandert nach oben', () => {
    expect(at('C4', 'dur', 'open')).toEqual(['C4', 'G4', 'E5']);
    expect(at('C4', 'moll', 'open', 1)).toEqual(['Eb4', 'C5', 'G5']);
  });

  it('Drop-2: der zweithöchste Ton wandert nach unten', () => {
    expect(at('C4', 'maj7', 'drop2')).toEqual(['G3', 'C4', 'E4', 'B4']);
    expect(at('C4', 'm7', 'drop2', 1)).toEqual(['Bb3', 'Eb4', 'G4', 'C5']);
  });

  it('Shell-Voicings: Grundton, Terz und Septime', () => {
    expect(at('C4', 'dom7', 'shell', 0)).toEqual(['C4', 'E4', 'Bb4']);
    expect(at('C4', 'dom7', 'shell', 1)).toEqual(['C4', 'Bb4', 'E5']);
    expect(at('C4', '6', 'shell', 0)).toEqual(['C4', 'E4', 'A4']);
    expect(at('C4', '7sus4', 'shell', 0)).toEqual(['C4', 'F4', 'Bb4']);
  });

  it('Rootless-Voicings: Grundton nur tief im Bass, None statt Grundton', () => {
    expect(at('C4', 'dom7', 'rootless', 0)).toEqual(['C3', 'E4', 'G4', 'Bb4', 'D5']);
    expect(at('C4', 'dom7', 'rootless', 1)).toEqual(['C3', 'Bb4', 'D5', 'E5', 'G5']);
    expect(at('C4', '13', 'rootless', 0)).toEqual(['C3', 'E4', 'A4', 'Bb4', 'D5']);
    expect(at('C4', '7alt', 'rootless', 0)).toEqual(['C3', 'E4', 'Ab4', 'Bb4', 'D#5']);
  });

  it('schreibt Töne richtig', () => {
    expect(at('F#4', 'dom7', 'close')).toEqual(['F#4', 'A#4', 'C#5', 'E5']);
    expect(at('Eb4', 'm7b5', 'close')).toEqual(['Eb4', 'Gb4', 'Bbb4', 'Db5']);
  });

  it('bietet nur sinnvolle Lagen an', () => {
    expect(voicingKindsFor('dur')).toEqual(['close', 'open']);
    expect(voicingKindsFor('maj7')).toEqual(['close', 'open', 'drop2', 'shell', 'rootless']);
    expect(voicingKindsFor('6')).toEqual(['close', 'open', 'drop2', 'shell']);
    expect(voicingKindsFor('add9')).toEqual(['close']);
    expect(voicingKindsFor('11')).toEqual(['close']);
    expect(maxInversion('dur')).toBe(2);
    expect(maxInversion('dom7')).toBe(3);
    expect(maxInversion('9')).toBe(0);
    expect(() => voicingShape('dur', 'drop2')).toThrow();
  });

  it('jede Lage jedes Akkords: aufsteigend, ohne Doppelungen, nur Akkordtöne (plus None)', () => {
    for (const type of CHORD_TYPES) {
      const pcs = new Set(chordPitchClasses('C', type.id).map(chromaOf));
      pcs.add(2); // None bei Rootless
      for (const kind of voicingKindsFor(type.id)) {
        for (let form = 0; form < voicingForms(type.id, kind); form++) {
          const midis = at('C4', type.id, kind, form).map(midiOf);
          for (let i = 1; i < midis.length; i++) {
            expect(midis[i], `${type.id} ${kind} ${String(form)}`).toBeGreaterThan(
              midis[i - 1] ?? 0,
            );
          }
          for (const m of midis) expect(pcs.has(((m % 12) + 12) % 12)).toBe(true);
        }
      }
    }
  });

  it('bleibt im Umfang', () => {
    const rng = createRng(7);
    const range = { low: 48, high: 84 };
    for (let i = 0; i < 300; i++) {
      const type = rng.pick(CHORD_TYPES).id;
      const kind = rng.pick(voicingKindsFor(type));
      const shape = voicingShape(type, kind, rng.int(0, voicingForms(type, kind) - 1));
      const placed = placeVoicing(rng, [range], shape);
      expect(Math.min(...placed.pitches)).toBeGreaterThanOrEqual(range.low);
      expect(Math.max(...placed.pitches)).toBeLessThanOrEqual(range.high);
    }
  });

  it('weicht auf den nächsten Umfang aus, wenn es eng wird', () => {
    const rng = createRng(3);
    const shape = voicingShape('13', 'rootless', 1);
    const placed = placeVoicing(
      rng,
      [
        { low: 60, high: 72 },
        { low: 21, high: 108 },
      ],
      shape,
    );
    expect(placed.pitches.length).toBe(5);
    expect(placeAt('C4', shape).notes[0]).toBe('C3');
  });
});
