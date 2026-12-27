import { describe, expect, it } from 'vitest';
import { render } from '@/audio/plan';
import { createRng } from '@/generators/rng';
import { keysUpTo } from '@/theory/keys';
import { midiOf } from '@/theory/pitch';
import type { ExerciseConfig } from '../types';
import {
  CADENCE_CENTER_MIN,
  cadenceChords,
  degreeOfPitch,
  resolutionPitches,
  spellDegree,
} from './context';
import {
  DEGREE_IDS,
  DIATONIC,
  degreeItem,
  degreeItems,
  degreeNumber,
  degreeSemitones,
  degreeSyllable,
  degreeSimilarity,
  parseDegreeItem,
} from './items';
import { degreeSequence, degreeSequenceItem, parseDegreeSequenceItem } from './sequence';
import { degreeSingle } from './single';

function config(items: string[], extra: Partial<ExerciseConfig> = {}): ExerciseConfig {
  return { items, voices: ['piano'], register: 'normal', ...extra };
}

const mod12 = (n: number) => ((n % 12) + 12) % 12;

/** Letzter Ton einer Musik (nach Beginn sortiert). */
function lastPitch(notes: readonly { beat: number; pitch: number; tag?: string }[]): number {
  const melody = notes.filter((n) => n.tag !== 'drone');
  const sorted = [...melody].sort((a, b) => a.beat - b.beat);
  return sorted[sorted.length - 1]?.pitch ?? -1;
}

describe('Tonstufen: Karten', () => {
  it('liest und schreibt Karten', () => {
    expect(degreeItem('major', 'b3')).toBe('degree:major:b3');
    expect(parseDegreeItem('degree:minor:7')).toEqual({ context: 'minor', id: '7' });
    expect(parseDegreeItem('degree:lydisch:1')).toBeNull();
    expect(parseDegreeItem('degree:major:8')).toBeNull();
    expect(parseDegreeSequenceItem('degseq:dorian:5')).toEqual({ context: 'dorian', length: 5 });
    expect(parseDegreeSequenceItem('degseq:major:9')).toBeNull();
  });

  it('Nachbarstufen sind ähnlicher als entfernte, andere Tonart kaum', () => {
    const [one, two, five] = degreeItems('major', ['1', '2', '5']);
    expect(degreeSimilarity(one ?? '', one ?? '')).toBe(1);
    expect(degreeSimilarity(one ?? '', two ?? '')).toBeGreaterThan(
      degreeSimilarity(one ?? '', five ?? ''),
    );
    expect(degreeSimilarity('degree:major:5', 'degree:minor:5')).toBeLessThan(0.5);
  });

  it('schreibt Stufen richtig (♭3 in Es ist Ges, ♯4 in E ist Ais)', () => {
    expect(spellDegree('Eb4', 'b3', midiOf('Gb4'))).toBe('Gb4');
    expect(spellDegree('E4', '#4', midiOf('A#4'))).toBe('A#4');
    expect(spellDegree('F4', 'b2', midiOf('Gb4'))).toBe('Gb4');
    expect(spellDegree('A3', '7', midiOf('G#4'))).toBe('G#4');
  });
});

describe('Auflösung zum Grundton', () => {
  it('Dur: bis zur Quarte abwärts, ab der Quinte aufwärts', () => {
    expect(resolutionPitches('major', 60, 60)).toEqual([60]);
    expect(resolutionPitches('major', 60, 64)).toEqual([64, 62, 60]);
    expect(resolutionPitches('major', 60, 65)).toEqual([65, 64, 62, 60]);
    expect(resolutionPitches('major', 60, 67)).toEqual([67, 69, 71, 72]);
    expect(resolutionPitches('major', 60, 71)).toEqual([71, 72]);
    expect(resolutionPitches('major', 60, 66)).toEqual([66, 67, 69, 71, 72]);
    expect(resolutionPitches('major', 60, 55)).toEqual([55, 57, 59, 60]);
  });

  it('Moll: natürliche Leiter, erhöhte 6 und 7 melodisch aufwärts', () => {
    expect(resolutionPitches('minor', 60, 63)).toEqual([63, 62, 60]);
    expect(resolutionPitches('minor', 60, 68)).toEqual([68, 70, 72]);
    expect(resolutionPitches('minor', 60, 69)).toEqual([69, 71, 72]);
    expect(resolutionPitches('minor', 60, 71)).toEqual([71, 72]);
  });

  it('endet immer auf dem Grundton', () => {
    for (const context of ['major', 'minor', 'dorian', 'mixolydian'] as const) {
      for (let semis = -12; semis <= 24; semis++) {
        const path = resolutionPitches(context, 62, 62 + semis);
        expect(mod12((path[path.length - 1] ?? 0) - 62)).toBe(0);
        // Schritte höchstens ein Ganzton (plus ggf. übermäßige Sekunde nicht nötig).
        for (let i = 1; i < path.length; i++) {
          expect(Math.abs((path[i] ?? 0) - (path[i - 1] ?? 0))).toBeLessThanOrEqual(2);
        }
      }
    }
  });
});

describe('degree.single', () => {
  it('erzeugt den Ton der Stufe in der Lage, richtig geschrieben', () => {
    const rng = createRng(11);
    const items = degreeItems('major', [...DEGREE_IDS]);
    for (const register of ['narrow', 'normal', 'wide'] as const) {
      for (let i = 0; i < 200; i++) {
        const q = degreeSingle.generate(config(items, { register }), rng);
        const tonic = midiOf(q.tonic);
        expect(degreeOfPitch(tonic, q.pitch)).toBe(q.degree);
        expect(midiOf(q.note)).toBe(q.pitch);
        expect(q.frame).toBe('cadence');
        expect(q.cadence?.length).toBeGreaterThanOrEqual(4);
        const offset = q.pitch - tonic;
        if (register === 'narrow') expect(offset).toBeGreaterThanOrEqual(0);
        if (register !== 'wide') expect(offset).toBeLessThanOrEqual(12);
      }
    }
  });

  it('Kirchentonarten und Parameter „frame“ klingen über dem Drone', () => {
    const rng = createRng(3);
    const modal = degreeSingle.generate(config(degreeItems('dorian', ['6'])), rng);
    expect(modal.frame).toBe('drone');
    expect(modal.cadence).toBeNull();
    const drone = degreeSingle.generate(
      config(degreeItems('major', ['3']), { params: { frame: 'drone' } }),
      rng,
    );
    expect(drone.frame).toBe('drone');
    const tags = degreeSingle.playback(drone).main.notes.map((n) => n.tag);
    expect(tags).toContain('drone');
  });

  it('Auswahl nur aus der Tonart der Frage, chromatisch sortiert', () => {
    const cfg = config([...degreeItems('major', ['5', '1', '3']), ...degreeItems('minor', ['b3'])]);
    const q = degreeSingle.generate(cfg, createRng(1), { target: 'degree:major:3' });
    expect(degreeSingle.choices(cfg, q)).toEqual(['1', '3', '5']);
  });

  it('Auflösung nach der Antwort endet auf dem Grundton, „Deine Antwort“ klingt in der Tonart', () => {
    const rng = createRng(5);
    const cfg = config(degreeItems('minor', [...DIATONIC.minor]));
    for (let i = 0; i < 50; i++) {
      const q = degreeSingle.generate(cfg, rng);
      const after = degreeSingle.playback(q).afterAnswer;
      expect(after).toBeDefined();
      if (!after) continue;
      expect(mod12(lastPitch(after.notes) - midiOf(q.tonic))).toBe(0);
      const wrong = degreeSingle.answerPlayback(q, q.degree === '5' ? '4' : '5');
      expect(wrong && render(wrong).events.length).toBeGreaterThan(0);
    }
    expect(
      degreeSingle.answerPlayback(degreeSingle.example('degree:major:1'), 'quatsch' as never),
    ).toBeNull();
  });

  it('Verwechslung zeigt auf die Karte derselben Tonart', () => {
    const q = degreeSingle.example('degree:minor:b6');
    expect(degreeSingle.evaluate(q, 'b6')).toEqual({ correct: true, score: 1 });
    expect(degreeSingle.evaluate(q, '5')).toEqual({
      correct: false,
      score: 0,
      confusion: { expected: 'degree:minor:b6', given: 'degree:minor:5' },
    });
  });

  it('Lernheft-Beispiele sind fest und stimmen', () => {
    const a = degreeSingle.example('degree:major:7');
    const b = degreeSingle.example('degree:major:7');
    expect(a).toEqual(b);
    expect(a.note).toBe('B4');
    expect(degreeSingle.example('degree:mixolydian:b7').note).toBe('F4');
  });
});

describe('degree.sequence', () => {
  it('Folgen haben die richtige Länge, bleiben im Vorrat und springen höchstens eine Quinte', () => {
    const rng = createRng(8);
    const pool = ['1', '2', '3', '4', '5'];
    const cfg = config([degreeSequenceItem('major', 5), degreeSequenceItem('major', 3)], {
      params: { degrees: pool },
    });
    for (let i = 0; i < 300; i++) {
      const q = degreeSequence.generate(cfg, rng);
      const length = parseDegreeSequenceItem(q.item)?.length;
      expect(q.degrees).toHaveLength(length ?? 0);
      expect(q.pitches).toHaveLength(length ?? 0);
      const tonic = midiOf(q.tonic);
      q.pitches.forEach((p, k) => {
        expect(pool).toContain(q.degrees[k]);
        expect(degreeOfPitch(tonic, p)).toBe(q.degrees[k]);
        expect(midiOf(q.notes[k] ?? '')).toBe(p);
        if (k > 0) expect(Math.abs(p - (q.pitches[k - 1] ?? p))).toBeLessThanOrEqual(7);
      });
    }
    const q = degreeSequence.generate(cfg, rng);
    expect(degreeSequence.choices(cfg, q)).toEqual(pool);
  });

  it('ohne Vorrat: leitereigene Stufen der Tonart', () => {
    const cfg = config([degreeSequenceItem('minor', 4)]);
    const q = degreeSequence.generate(cfg, createRng(2));
    expect(degreeSequence.choices(cfg, q)).toEqual(DIATONIC.minor);
  });

  it('bewertet Schritt für Schritt', () => {
    const q = degreeSequence.example(degreeSequenceItem('major', 3));
    expect(q.degrees).toEqual(['3', '2', '1']);
    expect(degreeSequence.evaluate(q, ['3', '2', '1'])).toEqual({ correct: true, score: 1 });
    expect(degreeSequence.evaluate(q, ['3', '4', '1']).score).toBeCloseTo(2 / 3);
    expect(degreeSequence.evaluate(q, ['3', '2']).correct).toBe(false);
  });

  it('Moll-Beispiele bilden auf die leitereigenen Stufen ab', () => {
    const q = degreeSequence.example(degreeSequenceItem('minor', 3));
    expect(q.degrees).toEqual(['b3', '2', '1']);
    expect(q.notes).toEqual(['Eb4', 'D4', 'C4']);
  });

  it('Halbtonzahl jeder Stufe', () => {
    expect(DEGREE_IDS.map(degreeSemitones)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  });
});

describe('Stufen anzeigen', () => {
  it('Zahlen mit Vorzeichen und Solmisation do- oder la-basiert', () => {
    expect(degreeNumber('b3')).toBe('♭3');
    expect(degreeNumber('#4')).toBe('♯4');
    expect(DEGREE_IDS.map((id) => degreeSyllable(id, 'major')).join(' ')).toBe(
      'do ra re me mi fa fi sol le la te ti',
    );
    expect(DIATONIC.minor.map((id) => degreeSyllable(id, 'minor')).join(' ')).toBe(
      'do re me fa sol le te',
    );
    expect(DIATONIC.minor.map((id) => degreeSyllable(id, 'minor', 'la')).join(' ')).toBe(
      'la ti do re mi fa sol',
    );
    expect(degreeSyllable('7', 'minor', 'la')).toBe('si');
    // la-basiert gilt nur für Moll-Tonarten.
    expect(degreeSyllable('5', 'major', 'la')).toBe('sol');
  });
});

describe('Kadenz vor der Frage (D-164)', () => {
  it('bleibt auch bei tiefem Grundton im Klavierumfang', () => {
    // Basslinien im Melodiediktat: Der Bass der Kadenz lag früher bis E0, unter dem tiefen A.
    const keys = [...keysUpTo(6, 'major'), ...keysUpTo(6, 'minor')];
    for (const key of keys) {
      for (const tonicMidi of [28, 36, 40, 45, 60]) {
        for (let seed = 0; seed < 8; seed++) {
          const chords = cadenceChords(createRng(seed), key, tonicMidi);
          for (const chord of chords) {
            for (const pitch of chord.pitches) {
              expect(pitch).toBeGreaterThanOrEqual(CADENCE_CENTER_MIN - 31);
              expect(pitch).toBeLessThanOrEqual(108);
            }
          }
        }
      }
    }
  });
});
