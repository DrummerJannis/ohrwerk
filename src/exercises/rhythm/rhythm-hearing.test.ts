import { describe, expect, it } from 'vitest';
import { createRng } from '@/generators/rng';
import { barFits, barTicks, meterDef, RHYTHM_METERS, soundEvents, TPQ } from '@/theory/rhythm';
import type { ExerciseConfig, TapAnswer } from '../types';
import {
  meterBars,
  meterItem,
  meterMusical,
  meterWithClicks,
  parseMeterItem,
  rhythmMeter,
  sortMeters,
} from './meter';
import {
  parsePolyItem,
  polyItem,
  polyMusical,
  polyTapTask,
  polyTargets,
  polyTolerance,
  rhythmPolyrhythm,
  type RhythmPolyQuestion,
} from './polyrhythm';
import {
  parseSubdivisionItem,
  rhythmSubdivision,
  subdivisionItem,
  subdivisionMusical,
  SUBDIVISIONS,
} from './subdivision';
import {
  parseSwingItem,
  rhythmSwing,
  SWING_FEELS,
  SWING_RATIOS,
  swingItem,
  swingMusical,
} from './swing';
import { beatSeconds, isTapAnswer } from './tapping';
import {
  parseTempoItem,
  rhythmTempo,
  TEMPO_LADDER,
  TEMPO_ZONES,
  tempoItem,
  tempoOptions,
  tempoTerm,
  ZONE_RANGES,
} from './tempo';
import {
  MEMORY_TAPS,
  memoryMusical,
  memoryReview,
  memoryTask,
  parseTempoMemoryItem,
  rhythmTempoMemory,
  tempoMemoryItem,
} from './tempo-memory';

const config = (items: string[], params?: ExerciseConfig['params']): ExerciseConfig => ({
  items,
  voices: ['piano'],
  register: 'normal',
  ...(params ? { params } : {}),
});

const taps = (times: number[], hands?: number[]): TapAnswer => ({
  taps: times,
  hands: hands ?? times.map(() => 0),
  input: 'keyboard',
  latencyMs: 0,
});

describe('rhythm.meter', () => {
  it('kennt Karten für alle Taktarten, auch mit Gruppierung', () => {
    expect(parseMeterItem('rmeter:7/8:322')).toBe('7/8:322');
    expect(parseMeterItem('rmeter:13/8')).toBeNull();
    expect(parseMeterItem('rtempo:slow')).toBeNull();
    expect(rhythmMeter.allItems()).toHaveLength(RHYTHM_METERS.length);
  });

  it('baut volle Takte, wiederholt höchstens vier verschiedene und hat je Einsatz einen Ton', () => {
    for (const meter of RHYTHM_METERS) {
      for (let seed = 0; seed < 40; seed++) {
        const q = rhythmMeter.generate(config([meterItem(meter.id)]), createRng(seed));
        expect(q.rhythm.bars).toHaveLength(meterBars(meter));
        for (const bar of q.rhythm.bars) expect(barFits(meter, bar)).toBe(true);
        expect(new Set(q.rhythm.bars.map((b) => b.join())).size).toBeLessThanOrEqual(4);
        expect(q.pitches).toHaveLength(soundEvents(q.rhythm).length);
        for (const p of q.pitches) expect(p).toBeGreaterThanOrEqual(60);
        for (const p of q.pitches) expect(p).toBeLessThanOrEqual(76);
      }
    }
  });

  it('lässt Achtel in allen Taktarten ähnlich schnell laufen (Tempo verrät nichts)', () => {
    for (const meter of RHYTHM_METERS) {
      for (let seed = 0; seed < 30; seed++) {
        const q = rhythmMeter.generate(config([meterItem(meter.id)]), createRng(seed));
        const eighthsPerMinute = q.tempo * 2;
        expect(eighthsPerMinute).toBeGreaterThanOrEqual(160);
        expect(eighthsPerMinute).toBeLessThanOrEqual(252);
      }
    }
  });

  it('mit Betonung: Bassdrum und lautester Ton auf jeder Eins; ohne: alles gleich laut', () => {
    const accented = rhythmMeter.generate(config([meterItem('3/4')]), createRng(5));
    const music = meterMusical(accented);
    const bar = barTicks(meterDef('3/4')) / TPQ;
    const kicks = music.notes.filter((n) => n.voice === 'kick').map((n) => n.beat);
    expect(kicks).toEqual(accented.rhythm.bars.map((_, i) => i * bar));
    const melody = music.notes.filter((n) => n.tag?.startsWith('r'));
    const downbeats = melody.filter((n) => Math.abs((n.beat / bar) % 1) < 1e-9);
    const others = melody.filter((n) => Math.abs((n.beat / bar) % 1) >= 1e-9);
    expect(Math.min(...downbeats.map((n) => n.vel ?? 0))).toBeGreaterThan(
      Math.max(...others.map((n) => n.vel ?? 0)),
    );

    const flat = rhythmMeter.generate(config([meterItem('3/4')], { accent: 'off' }), createRng(5));
    const flatMusic = meterMusical(flat);
    expect(flatMusic.notes.some((n) => n.voice === 'kick')).toBe(false);
    const vels = new Set(flatMusic.notes.filter((n) => n.tag?.startsWith('r')).map((n) => n.vel));
    expect(vels.size).toBe(1);
    // Bass auf jeder Eins bleibt: Harmoniewechsel zeigen den Takt.
    expect(flatMusic.notes.filter((n) => n.voice === 'bass')).toHaveLength(flat.rhythm.bars.length);
  });

  it('spielt zur Antwort die Klicks der gewählten Taktart über dieselbe Musik', () => {
    const q = rhythmMeter.generate(config([meterItem('4/4')]), createRng(2));
    const mine = meterWithClicks(q, '3/4');
    const accents = mine.notes.filter((n) => n.voice === 'clickAccent').map((n) => n.beat);
    expect(accents.slice(0, 3)).toEqual([0, 3, 6]);
    expect(Math.max(...mine.notes.map((n) => n.beat))).toBeLessThan(mine.length ?? 0);
    expect(
      rhythmMeter.playback(q).solution?.notes.filter((n) => n.voice === 'clickAccent'),
    ).toHaveLength(q.rhythm.bars.length);
  });

  it('Auswahl in fester Reihenfolge, Verwechslung und Ähnlichkeit', () => {
    const c = config([meterItem('4/4'), meterItem('2/4'), meterItem('3/4')]);
    const q = rhythmMeter.generate(c, createRng(1), { target: meterItem('3/4') });
    expect(rhythmMeter.choices(c, q)).toEqual(['2/4', '3/4', '4/4']);
    expect(rhythmMeter.evaluate(q, '4/4')).toEqual({
      correct: false,
      score: 0,
      confusion: { expected: meterItem('3/4'), given: meterItem('4/4') },
    });
    expect(sortMeters(['7/8:322', '6/8', '7/8'])).toEqual(['6/8', '7/8', '7/8:322']);
    expect(rhythmMeter.similarity(meterItem('7/8'), meterItem('7/8:322'))).toBe(0.8);
    expect(rhythmMeter.similarity(meterItem('6/8'), meterItem('3/4'))).toBe(0.7);
  });
});

describe('rhythm.tempo', () => {
  it('Auswahl: fünf Leiterwerte im gleichen Abstand, das Ziel ist dabei', () => {
    for (let seed = 0; seed < 300; seed++) {
      const rng = createRng(seed);
      const zone = rng.pick(TEMPO_ZONES);
      const precision = rng.pick(['coarse', 'fine', 'exact'] as const);
      const q = rhythmTempo.generate(config([tempoItem(zone)], { precision }), rng);
      const [low, high] = ZONE_RANGES[zone];
      expect(q.tempo).toBeGreaterThanOrEqual(low);
      expect(q.tempo).toBeLessThanOrEqual(high);
      expect(q.options).toHaveLength(5);
      expect(q.options).toContain(q.tempo);
      const indices = q.options.map((t) => TEMPO_LADDER.indexOf(t));
      expect(q.precision).toBe(precision);
      const step = { coarse: 4, fine: 2, exact: 1 }[precision];
      indices.slice(1).forEach((index, i) => expect(index - (indices[i] ?? 0)).toBe(step));
    }
  });

  it('unbekannte Genauigkeit fällt auf grob zurück', () => {
    const q = rhythmTempo.generate(
      config([tempoItem('fast')], { precision: 'ultra' }),
      createRng(4),
    );
    expect(q.precision).toBe('coarse');
  });

  it('Abstand der Auswahl: grob etwa 20 %, fein etwa 10 %, genau eine Metronomstufe', () => {
    const ratios = (precision: 'coarse' | 'fine' | 'exact') => {
      const options = tempoOptions(96, precision, createRng(3));
      return options.slice(1).map((t, i) => t / (options[i] ?? 1));
    };
    for (const r of ratios('coarse')) expect(r).toBeGreaterThan(1.15);
    for (const r of ratios('coarse')) expect(r).toBeLessThan(1.25);
    for (const r of ratios('fine')) expect(r).toBeGreaterThan(1.06);
    for (const r of ratios('fine')) expect(r).toBeLessThan(1.12);
    expect(ratios('exact')).toHaveLength(4);
    // Jede Metronomstufe ist 3–6 % schneller als die vorige: „genau“ heißt also etwa ±2 %.
    TEMPO_LADDER.slice(1).forEach((t, i) => {
      const ratio = t / (TEMPO_LADDER[i] ?? 1);
      expect(ratio).toBeGreaterThan(1.03);
      expect(ratio).toBeLessThan(1.06);
    });
  });

  it('genau: eine Stufe daneben bringt noch Teilpunkte, weiter daneben weniger', () => {
    const q = rhythmTempo.generate(
      config([tempoItem('moderate')], { precision: 'exact' }),
      createRng(11),
    );
    const index = q.options.indexOf(q.tempo);
    const near = q.options[index > 0 ? index - 1 : index + 1] ?? q.tempo;
    const far = q.options[index > 1 ? index - 2 : index + 2] ?? q.tempo;
    const nearScore = rhythmTempo.evaluate(q, String(near)).score;
    const farScore = rhythmTempo.evaluate(q, String(far)).score;
    expect(nearScore).toBeGreaterThan(0.75);
    expect(nearScore).toBeLessThan(1);
    expect(farScore).toBeLessThan(nearScore);
  });

  it('spielt „Deine Antwort“ im gewählten Tempo und bewertet mit Teilpunkten', () => {
    const q = rhythmTempo.generate(config([tempoItem('moderate')]), createRng(9));
    const other = q.options.find((t) => t !== q.tempo) ?? q.tempo;
    const mine = rhythmTempo.answerPlayback(q, String(other));
    const kicks = mine?.notes.filter((n) => n.voice === 'kick').map((n) => n.beat) ?? [];
    // Zweite Bassdrum (Schlag 3) liegt in Sekunden bei 2 × 60 / gewählt.
    expect(((kicks[1] ?? 0) * 60) / q.tempo).toBeCloseTo((2 * 60) / other, 6);
    expect(rhythmTempo.evaluate(q, String(q.tempo))).toEqual({ correct: true, score: 1 });
    const wrong = rhythmTempo.evaluate(q, String(other));
    expect(wrong.correct).toBe(false);
    expect(wrong.score).toBeLessThan(1);
    expect(tempoTerm(96)).toBe('Andante');
    expect(tempoTerm(132)).toBe('Allegro');
    expect(parseTempoItem('rtempo:fast')).toBe('fast');
    expect(parseTempoItem('rtempo:lahm')).toBeNull();
  });
});

describe('rhythm.tempoMemory', () => {
  const q = rhythmTempoMemory.generate(config([tempoMemoryItem('moderate')]), createRng(4));
  const sec = beatSeconds(q.tempo);
  const steady = (factor: number) =>
    taps(Array.from({ length: MEMORY_TAPS }, (_, k) => 0.4 + k * sec * factor));

  it('Aufnahme ohne Einzähler und Begleitung, Schluss nach acht Tipps', () => {
    const task = memoryTask();
    expect(task.countIn).toBe(0);
    expect(task.maxTaps).toBe(MEMORY_TAPS);
    expect(task.backing.notes).toHaveLength(0);
    expect(rhythmTempoMemory.tapTask?.(q)).toEqual(task);
  });

  it('bewertet das getappte Tempo: grob ±8 %, fein ±5 %, zu wenige Tipps falsch', () => {
    // 6 % längere Abstände = etwa 6 % langsamer.
    expect(rhythmTempoMemory.evaluate(q, steady(1.06)).correct).toBe(true);
    const fine = { ...q, precision: 'fine' as const };
    expect(rhythmTempoMemory.evaluate(fine, steady(1.06)).correct).toBe(false);
    expect(rhythmTempoMemory.evaluate(fine, steady(1.03)).correct).toBe(true);
    expect(rhythmTempoMemory.evaluate(q, taps([0.5, 1.1, 1.7])).correct).toBe(false);
    expect(rhythmTempoMemory.evaluate(q, steady(1.2)).score).toBeLessThan(0.9);
  });

  it('Grafik: Raster im Zieltempo ab dem ersten Tipp, getapptes Tempo dabei', () => {
    const review = memoryReview(q, steady(1));
    expect(review.lanes[0]?.alignment.pairs).toHaveLength(MEMORY_TAPS);
    expect(review.tempo?.target).toBe(q.tempo);
    expect(review.tempo?.tapped).toBeCloseTo(q.tempo, 6);
    expect(review.beats[0]).toBeCloseTo(0.4, 6);
    const fast = memoryReview(q, steady(0.95));
    const offsets = fast.lanes[0]?.alignment.pairs.map((p) => p.offset) ?? [];
    // Wer schneller wird, landet immer früher.
    expect(offsets.at(-1)).toBeLessThan(offsets[1] ?? 0);
  });

  it('mit Störung: zweiter Groove in einem anderen Tempo nach dem ersten', () => {
    const plain = memoryMusical(q);
    const distracted = rhythmTempoMemory.generate(
      config([tempoMemoryItem('moderate')], { distract: 'on' }),
      createRng(4),
    );
    expect(distracted.distractor).not.toBeNull();
    const ratio = (distracted.distractor ?? 0) / distracted.tempo;
    expect(Math.abs(ratio - 1)).toBeGreaterThanOrEqual(0.14);
    expect(Math.abs(ratio - 1)).toBeLessThanOrEqual(0.26);
    expect(memoryMusical(distracted).length).toBeGreaterThan(plain.length ?? 0);
    expect(parseTempoMemoryItem('rtmem:slow')).toBe('slow');
    expect(isTapAnswer(rhythmTempoMemory.solution(q))).toBe(true);
  });
});

describe('rhythm.subdivision', () => {
  it('spielt n gleichmäßige Noten je Schlag zum Klick', () => {
    for (const n of SUBDIVISIONS) {
      const q = rhythmSubdivision.generate(config([subdivisionItem(n)]), createRng(n));
      const chain = subdivisionMusical(q).notes.filter((x) => x.tag === 'chain');
      // Zwei Takte Kette plus Schlussnote.
      expect(chain).toHaveLength(8 * n + 1);
      const gaps = chain.slice(1, n + 1).map((x, i) => x.beat - (chain[i]?.beat ?? 0));
      for (const gap of gaps) expect(gap).toBeCloseTo(1 / n, 9);
      expect(q.tempo * n).toBeLessThanOrEqual(480);
    }
  });

  it('Auswahl sortiert, „Deine Antwort“ in der gewählten Unterteilung', () => {
    const c = config([subdivisionItem(4), subdivisionItem(3), subdivisionItem(2)]);
    const q = rhythmSubdivision.generate(c, createRng(2), { target: subdivisionItem(3) });
    expect(rhythmSubdivision.choices(c, q)).toEqual(['2', '3', '4']);
    const mine = rhythmSubdivision.answerPlayback(q, '4');
    expect(mine?.notes.filter((x) => x.tag === 'chain')).toHaveLength(33);
    expect(rhythmSubdivision.evaluate(q, '4').confusion?.given).toBe(subdivisionItem(4));
    expect(parseSubdivisionItem('rsub:8')).toBeNull();
  });
});

describe('rhythm.swing', () => {
  it('setzt die Off-Beat-Achtel nach dem Swing-Anteil', () => {
    for (const feel of SWING_FEELS) {
      const q = rhythmSwing.generate(config([swingItem(feel)]), createRng(3));
      const hats = swingMusical(q)
        .notes.filter((n) => n.voice === 'hihat')
        .map((n) => n.beat);
      expect((hats[1] ?? 0) - (hats[0] ?? 0)).toBeCloseTo(SWING_RATIOS[feel], 9);
      const line = swingMusical(q).notes.filter((n) => n.tag?.startsWith('l'));
      for (const note of line) {
        const frac = note.beat % 1;
        expect(frac < 1e-9 || Math.abs(frac - SWING_RATIOS[feel]) < 1e-9).toBe(true);
      }
    }
    expect(SWING_RATIOS.triplet).toBeCloseTo(2 / 3, 9);
  });

  it('Auswahl in fester Reihenfolge, „Deine Antwort“ im gewählten Gefühl', () => {
    const c = config([swingItem('triplet'), swingItem('straight')]);
    const q = rhythmSwing.generate(c, createRng(1), { target: swingItem('triplet') });
    expect(rhythmSwing.choices(c, q)).toEqual(['straight', 'triplet']);
    const mine = rhythmSwing.answerPlayback(q, 'straight');
    const hats = mine?.notes.filter((n) => n.voice === 'hihat').map((n) => n.beat) ?? [];
    expect((hats[1] ?? 0) - (hats[0] ?? 0)).toBeCloseTo(0.5, 9);
    expect(parseSwingItem('rswing:shuffle')).toBeNull();
  });
});

describe('rhythm.polyrhythm', () => {
  const tapQ = (item = polyItem(3, 2)): RhythmPolyQuestion =>
    rhythmPolyrhythm.generate(config([item], { input: 'tap' }), createRng(7));

  it('erkennen: oben a, unten b Schläge je Durchgang', () => {
    const q = rhythmPolyrhythm.generate(config([polyItem(4, 3)]), createRng(1));
    const music = polyMusical(q);
    expect(music.notes.filter((n) => n.tag === 'high')).toHaveLength(4 * 4 + 1);
    expect(music.notes.filter((n) => n.tag === 'low')).toHaveLength(3 * 4 + 1);
    expect(rhythmPolyrhythm.solution(q)).toBe('4:3');
    // „Deine Antwort“ 3:2: gleiche Durchgangslänge, andere Teilung.
    const mine = rhythmPolyrhythm.answerPlayback(q, '3:2');
    const high = mine?.notes.filter((n) => n.tag === 'high').map((n) => n.beat) ?? [];
    expect(high.slice(0, 4)).toEqual([0, 1, 2, 3]);
    expect(parsePolyItem('rpoly:3:2')).toEqual({ a: 3, b: 2 });
    expect(parsePolyItem('rpoly:2:3')).toBeNull();
  });

  it('tappen: zwei Spuren, Einzähler ein Durchgang, Lösung richtig', () => {
    for (const [a, b] of [
      [3, 2],
      [4, 3],
      [5, 4],
      [5, 3],
      [7, 4],
    ] as const) {
      const q = tapQ(polyItem(a, b));
      expect(rhythmPolyrhythm.answerModeFor?.(q)).toBe('tap');
      const [low, high] = polyTargets(q);
      expect(low).toHaveLength(3 * b + 1);
      expect(high).toHaveLength(3 * a + 1);
      const task = polyTapTask(q);
      expect(task.hands).toBe(2);
      expect(task.countIn).toBe(b);
      expect(rhythmPolyrhythm.evaluate(q, rhythmPolyrhythm.solution(q))).toEqual({
        correct: true,
        score: 1,
      });
      expect(polyTolerance(q)).toBeGreaterThanOrEqual(0.05);
      expect(polyTolerance(q)).toBeLessThanOrEqual(0.1);
    }
  });

  it('tappen: eine Hand allein oder vertauschte Hände sind falsch', () => {
    const q = tapQ();
    const solution = rhythmPolyrhythm.solution(q) as TapAnswer;
    const leftOnly = taps(
      solution.taps.filter((_, i) => solution.hands[i] === 0),
      solution.hands.filter((h) => h === 0),
    );
    expect(rhythmPolyrhythm.evaluate(q, leftOnly).correct).toBe(false);
    const swapped = { ...solution, hands: solution.hands.map((h) => 1 - h) };
    expect(rhythmPolyrhythm.evaluate(q, swapped).correct).toBe(false);
    const review = rhythmPolyrhythm.tapReview?.(q, solution);
    expect(review?.lanes).toHaveLength(2);
    expect(review?.bars.length).toBeGreaterThanOrEqual(4);
    expect(rhythmPolyrhythm.choices(config([polyItem(3, 2)], { input: 'tap' }), q)).toEqual([]);
  });
});
