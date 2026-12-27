import { describe, expect, it } from 'vitest';
import { chordPitchClasses, keysUpTo, midiOf, pitchClassOf } from '@/theory';
import {
  CADENCES,
  cadencePattern,
  cadencesFor,
  chordVoices,
  generateCadence,
  sopranoPitchClass,
} from './cadence';
import { createRng } from './rng';
import { placements } from './voice-leading';

const ALL_KEYS = [...keysUpTo(6, 'major'), ...keysUpTo(6, 'minor')];

describe('Kadenzen', () => {
  it('kennt die Muster aus dem Plan', () => {
    expect(cadencesFor('major')).toHaveLength(4);
    expect(cadencesFor('minor')).toHaveLength(3);
    expect(() => cadencePattern('x' as never)).toThrow();
    expect(() =>
      generateCadence(createRng(1), { tonic: 'C', mode: 'minor' }, { pattern: 'I-IV-V-I' }),
    ).toThrow();
  });

  it('erzeugt über 1000 Seeds korrekte, gut geführte Kadenzen', () => {
    const sopranoSeen = new Set<string>();
    for (let seed = 0; seed < 1000; seed++) {
      const rng = createRng(seed);
      const key = rng.pick(ALL_KEYS);
      const cadence = generateCadence(rng, key);
      const { chords } = cadence;

      expect(chords.length).toBe(cadence.pattern.steps.length);
      // beginnt und endet auf der Tonika in Grundstellung
      const first = chords[0];
      const last = chords[chords.length - 1];
      expect(first?.root).toBe(key.tonic);
      expect(last?.root).toBe(key.tonic);
      expect(last?.inversion).toBe(0);
      expect(last?.beats).toBe(2);

      let prev: number[] | null = null;
      for (const chord of chords) {
        const pcs = chordPitchClasses(chord.root, chord.type);
        const voices = chordVoices(chord);
        // nur Akkordtöne, korrekt geschrieben
        for (const v of voices) expect(pcs).toContain(pitchClassOf(v));
        // Bass passt zur Umkehrung
        expect(pitchClassOf(chord.bass)).toBe(pcs[chord.inversion]);
        // enge Lage über dem Bass, keine Stimmkreuzung
        const midis = voices.map(midiOf);
        for (let i = 1; i < midis.length; i++) expect(midis[i]).toBeGreaterThan(midis[i - 1] ?? 0);
        expect((midis.at(-1) ?? 0) - (midis[1] ?? 0)).toBeLessThan(12);
        // Oberstimme im Zielbereich um g¹
        expect(midis.at(-1)).toBeGreaterThanOrEqual(60);
        expect(midis.at(-1)).toBeLessThanOrEqual(79);
        // Bass im Bassbereich
        expect(midis[0]).toBeGreaterThanOrEqual(36);
        expect(midis[0]).toBeLessThanOrEqual(53);

        if (prev) {
          const p = prev;
          // Oberstimmen bewegen sich höchstens eine Quarte
          midis.slice(1).forEach((m, i) => {
            expect(Math.abs(m - (p[i + 1] ?? m))).toBeLessThanOrEqual(5);
          });
          // keine Quint- oder Oktavparallelen zwischen irgendwelchen Stimmen
          for (let i = 0; i < midis.length; i++) {
            for (let j = i + 1; j < midis.length; j++) {
              const before = ((((p[j] ?? 0) - (p[i] ?? 0)) % 12) + 12) % 12;
              const after = ((((midis[j] ?? 0) - (midis[i] ?? 0)) % 12) + 12) % 12;
              const moved = midis[i] !== p[i] && midis[j] !== p[j];
              const same =
                Math.sign((midis[i] ?? 0) - (p[i] ?? 0)) ===
                Math.sign((midis[j] ?? 0) - (p[j] ?? 0));
              if (moved && same && before === after) expect([0, 7]).not.toContain(before);
            }
          }
        }
        prev = midis;
      }
      if (first)
        sopranoSeen.add(
          `${cadence.pattern.id}:${String(chordPitchClasses(first.root, first.type).indexOf(sopranoPitchClass(first)))}`,
        );
    }
    // Terz-, Quint- und Oktavlage kommen alle vor
    for (const pattern of CADENCES) {
      for (const pos of [0, 1, 2])
        expect(sopranoSeen.has(`${pattern.id}:${String(pos)}`)).toBe(true);
    }
  });

  it('ist reproduzierbar', () => {
    const a = generateCadence(createRng(99), { tonic: 'Eb', mode: 'major' });
    const b = generateCadence(createRng(99), { tonic: 'Eb', mode: 'major' });
    expect(a).toEqual(b);
  });

  it('löst V⁷ korrekt auf (Leitton aufwärts, Septime abwärts)', () => {
    for (let seed = 0; seed < 200; seed++) {
      const c = generateCadence(
        createRng(seed),
        { tonic: 'C', mode: 'major' },
        { pattern: 'I-ii6-V7-I' },
      );
      const v7 = c.chords[2];
      const i = c.chords[3];
      if (!v7 || !i) throw new Error('fehlt');
      const leading = v7.upper.find((n) => pitchClassOf(n) === 'B');
      const seventh = v7.upper.find((n) => pitchClassOf(n) === 'F');
      const idxL = v7.upper.indexOf(leading ?? '');
      const idxS = v7.upper.indexOf(seventh ?? '');
      expect(midiOf(i.upper[idxL] ?? '') - midiOf(leading ?? '')).toBe(1);
      expect(midiOf(seventh ?? '') - midiOf(i.upper[idxS] ?? '')).toBe(1);
    }
  });

  it('setzt Kadenzen mit tiefer Mitte auch in Tonarten mit Ces (D-164)', () => {
    // Früher: „Ungültiger Ton: Cb-1“, weil die Lagen des Basses unter MIDI 0 gesucht wurden.
    expect(placements('Cb', 0, 30)).toEqual(['Cb0', 'Cb1']);
    for (const key of [
      { tonic: 'Gb', mode: 'major' },
      { tonic: 'Eb', mode: 'minor' },
    ] as const) {
      for (let seed = 0; seed < 50; seed++) {
        const cadence = generateCadence(createRng(seed), key, { center: 45 });
        for (const chord of cadence.chords) {
          for (const note of chordVoices(chord)) expect(midiOf(note)).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });
});
