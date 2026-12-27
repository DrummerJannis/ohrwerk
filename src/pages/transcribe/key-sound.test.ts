import { describe, expect, it } from 'vitest';
import { createRng } from '@/generators/rng';
import { chromaOf, keyScale, type KeyRef } from '@/theory';
import { ALL_KEYS } from '@/theory/identify';
import { cadenceMusical, dronePitches } from './key-sound';

const chord = (music: ReturnType<typeof cadenceMusical>, tag: string) =>
  music.notes.filter((n) => n.tag === tag).map((n) => n.pitch);

describe('Grundton halten (D-178)', () => {
  it('hält Grundton und Quinte tief, Grundton zwischen G und Fis', () => {
    expect(dronePitches({ tonic: 'G', mode: 'major' })).toEqual([43, 50]);
    expect(dronePitches({ tonic: 'C', mode: 'major' })).toEqual([48, 55]);
    expect(dronePitches({ tonic: 'F#', mode: 'minor' })).toEqual([54, 61]);
    for (const key of ALL_KEYS) {
      const [tonic, fifth] = dronePitches(key);
      expect(tonic % 12).toBe(chromaOf(key.tonic));
      expect(tonic).toBeGreaterThanOrEqual(43);
      expect(tonic).toBeLessThanOrEqual(54);
      expect(fifth - tonic).toBe(7);
    }
  });
});

describe('Kadenz zur Tonart (D-178)', () => {
  it('spielt I – IV – V – I, in Moll i – iv – V – i mit Leitton', () => {
    for (const key of ALL_KEYS) {
      const music = cadenceMusical(createRng(7), key);
      expect(music.markers?.map((m) => m.id)).toEqual(['c0', 'c1', 'c2', 'c3']);
      const tonic = chromaOf(key.tonic);
      const classes = (tag: string) => new Set(chord(music, tag).map((p) => p % 12));
      // Bass auf den Grundtönen der Stufen 1, 4, 5, 1.
      const bass = (tag: string) => Math.min(...chord(music, tag)) % 12;
      expect([bass('c0'), bass('c1'), bass('c2'), bass('c3')]).toEqual([
        tonic,
        (tonic + 5) % 12,
        (tonic + 7) % 12,
        tonic,
      ]);
      // Die Dominante ist immer Dur, also mit Leitton.
      expect(classes('c2').has((tonic + 11) % 12)).toBe(true);
      // Tonika mit großer oder kleiner Terz je nach Geschlecht.
      const third = key.mode === 'major' ? 4 : 3;
      expect(classes('c0').has((tonic + third) % 12)).toBe(true);
    }
  });

  it('bleibt bis auf den Leitton in der Tonleiter und in einer bequemen Lage', () => {
    const key: KeyRef = { tonic: 'E', mode: 'minor' };
    const scale = new Set(keyScale(key).map(chromaOf));
    for (let seed = 1; seed <= 20; seed++) {
      const music = cadenceMusical(createRng(seed), key);
      for (const note of music.notes) {
        const pc = note.pitch % 12;
        expect(scale.has(pc) || pc === (chromaOf('E') + 11) % 12).toBe(true);
        expect(note.pitch).toBeGreaterThanOrEqual(28);
        expect(note.pitch).toBeLessThanOrEqual(84);
      }
    }
  });
});
