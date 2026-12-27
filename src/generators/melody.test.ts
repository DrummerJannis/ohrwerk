import { describe, expect, it } from 'vitest';
import { keysUpTo, type KeyRef } from '@/theory/keys';
import { melodySound, melodyTicks } from '@/theory/melody';
import { midiOf } from '@/theory/pitch';
import { barTicks, meterDef } from '@/theory/rhythm';
import {
  generateLowerVoice,
  generateMelody,
  MELODY_METERS,
  type GeneratedMelody,
  type MelodyOptions,
} from './melody';
import { createRng } from './rng';

const SEEDS = Array.from({ length: 60 }, (_, i) => 1000 + i * 37);
const C: KeyRef = { tonic: 'C', mode: 'major' };

function base(overrides: Partial<MelodyOptions> = {}): MelodyOptions {
  return {
    key: C,
    meter: '4/4',
    bars: 2,
    rhythm: 'basic',
    range: 'octave',
    maxLeap: 4,
    stepShare: 0.75,
    ...overrides,
  };
}

const mod7 = (n: number) => ((n % 7) + 7) % 7;

/** Prüft die Regeln, die für jede erzeugte Melodie gelten müssen. */
function checkRules(result: GeneratedMelody, options: MelodyOptions) {
  const { melody, steps } = result;
  const bar = barTicks(meterDef(melody.meter));
  expect(melodyTicks(melody)).toBe(options.bars * bar);
  expect(steps).toHaveLength(melody.events.length);
  const midis = melody.events.map((e) => midiOf(e.pitch ?? 'C4'));
  const [min, max] = options.register === 'bass' ? [40, 62] : [59, 81];
  for (const m of midis) {
    expect(m).toBeGreaterThanOrEqual(min);
    expect(m).toBeLessThanOrEqual(max);
  }
  expect([0, 2, 4]).toContain(mod7(steps[0] ?? 0));
  const last = steps[steps.length - 1] ?? 0;
  if (options.modulate) expect(mod7(last)).toBe(4);
  else if (options.half) expect([4, 6, 1]).toContain(mod7(last));
  else expect(mod7(last)).toBe(0);
  for (let i = 1; i < steps.length; i++) {
    const move = (steps[i] ?? 0) - (steps[i - 1] ?? 0);
    expect(Math.abs(move)).toBeLessThanOrEqual(options.maxLeap);
    const semis = Math.abs((midis[i] ?? 0) - (midis[i - 1] ?? 0));
    if (result.raised[i] === 0 && result.raised[i - 1] === 0) {
      // Kein Tritonus-Sprung und keine übermäßige Sekunde.
      expect(semis).not.toBe(6);
      if (Math.abs(move) === 1) expect(semis).toBeLessThanOrEqual(2);
    }
    if (i >= 2) {
      const prevMove = (steps[i - 1] ?? 0) - (steps[i - 2] ?? 0);
      if (Math.abs(prevMove) >= 3) {
        // Sprung ab der Quarte: Schritt in die Gegenrichtung.
        expect(Math.abs(move)).toBe(1);
        expect(Math.sign(move)).toBe(-Math.sign(prevMove));
      }
    }
  }
}

describe('Melodie-Generator', () => {
  it('gleicher Seed, gleiche Melodie', () => {
    const a = generateMelody(createRng(7), base({ bars: 4 }));
    const b = generateMelody(createRng(7), base({ bars: 4 }));
    expect(a.melody).toEqual(b.melody);
  });

  it('Regeln in allen Taktarten, Rhythmus-Stufen und Umfängen', () => {
    for (const meter of MELODY_METERS) {
      for (const rhythm of ['fixed', 'basic', 'dotted'] as const) {
        for (const range of ['penta', 'octave', 'wide'] as const) {
          for (const seed of SEEDS.slice(0, 8)) {
            const options = base({
              meter,
              rhythm,
              range,
              bars: 4,
              maxLeap: range === 'penta' ? 2 : 5,
            });
            checkRules(generateMelody(createRng(seed), options), options);
          }
        }
      }
    }
  });

  it('Leitton geht zur Tonika, Schluss schrittweise oder aus der Dominante', () => {
    for (const seed of SEEDS) {
      const options = base({ bars: 4 });
      const { steps } = generateMelody(createRng(seed), options);
      steps.forEach((s, i) => {
        if (mod7(s) !== 6 || i === steps.length - 1) return;
        const next = steps[i + 1] ?? 0;
        const before = steps[i - 1];
        const scaleDown = before === s + 1 && next === s - 1;
        if (!scaleDown) expect(next).toBe(s + 1);
      });
      const pen = steps[steps.length - 2] ?? 0;
      expect([4, 6, 1]).toContain(mod7(pen));
    }
  });

  it('Drei Töne: nur Grundton, Sekunde und Terz in festen Vierteln', () => {
    for (const seed of SEEDS) {
      const options = base({ rhythm: 'fixed', range: 'three', maxLeap: 2, stepShare: 0.9 });
      const result = generateMelody(createRng(seed), options);
      checkRules(result, options);
      expect(result.steps.every((s) => s >= 0 && s <= 2)).toBe(true);
      expect(result.melody.events.slice(0, -1).every((e) => e.value === 4)).toBe(true);
      expect(result.melody.events.at(-1)?.value).toBe(2);
    }
  });

  it('Moll mit Leitton (harmonisch), ohne übermäßige Sekunde', () => {
    for (const key of keysUpTo(2, 'minor')) {
      for (const seed of SEEDS.slice(0, 10)) {
        const options = base({ key, bars: 4 });
        const result = generateMelody(createRng(seed), options);
        checkRules(result, options);
      }
    }
    const a = generateMelody(createRng(3), base({ key: { tonic: 'A', mode: 'minor' }, bars: 4 }));
    // Leitton gis statt g.
    const pitches = a.melody.events.map((e) => e.pitch ?? '');
    expect(pitches.some((p) => p.startsWith('G') && !p.startsWith('G#'))).toBe(false);
  });

  it('Tonarten werden richtig gespellt (Vorzeichen der Tonart)', () => {
    const result = generateMelody(
      createRng(5),
      base({ key: { tonic: 'Eb', mode: 'major' }, bars: 4, range: 'wide', maxLeap: 5 }),
    );
    for (const e of result.melody.events) {
      const letter = e.pitch?.[0];
      if (letter === 'E' || letter === 'A' || letter === 'B') expect(e.pitch?.[1]).toBe('b');
    }
  });

  it('Basslinie im Bassschlüssel', () => {
    for (const seed of SEEDS.slice(0, 20)) {
      const options = base({
        register: 'bass',
        bassLine: true,
        bars: 4,
        maxLeap: 4,
        stepShare: 0.6,
      });
      checkRules(generateMelody(createRng(seed), options), options);
    }
  });

  it('Auftakt: eine Zählzeit vorweg, der Schlusstakt ist entsprechend kürzer', () => {
    for (const meter of ['3/4', '4/4'] as const) {
      for (const seed of SEEDS.slice(0, 15)) {
        const options = base({ meter, pickup: true, bars: 4, rhythm: 'dotted' });
        const result = generateMelody(createRng(seed), options);
        expect(result.melody.pickup).toBe(840);
        checkRules(result, options);
      }
    }
    // 6/8 ohne Auftakt.
    const sixEight = generateMelody(createRng(1), base({ meter: '6/8', pickup: true }));
    expect(sixEight.melody.pickup).toBe(0);
  });

  it('Eigene Harmoniefolge: je Takt die gewünschte Funktion, betonte Töne meist Akkordtöne', () => {
    const tones: Record<string, number[]> = {
      T: [0, 2, 4],
      S: [3, 5, 0],
      D: [4, 6, 1],
      Tp: [5, 0, 2],
    };
    const plan = ['T', 'Tp', 'S', 'D'] as const;
    let strong = 0;
    let fit = 0;
    for (const meter of ['4/4', '3/4'] as const) {
      for (const seed of SEEDS) {
        const options = base({ meter, bars: 4, plan, arpeggio: true, stepShare: 0.6 });
        const result = generateMelody(createRng(seed), options);
        checkRules(result, options);
        expect(result.harmony.map((h) => h.fn)).toEqual(plan);
        const bar = barTicks(meterDef(meter));
        let at = 0;
        result.melody.events.forEach((e, i) => {
          const beat = (at % bar) / (bar / (meter === '4/4' ? 4 : 3));
          const fn = plan[Math.floor(at / bar)] ?? 'T';
          at += melodyTicks({ events: [e] });
          // Der Schlusston liegt auf der Tonika, nicht im Akkord des letzten Takts.
          if (i === result.melody.events.length - 1) return;
          if (beat !== 0 && !(meter === '4/4' && beat === 2)) return;
          strong++;
          if (tones[fn]?.includes(mod7(result.steps[i] ?? 0))) fit++;
        });
      }
    }
    expect(fit / strong).toBeGreaterThan(0.75);
    // Passt die Länge nicht, gilt der Standardplan.
    const other = generateMelody(createRng(3), base({ bars: 4, plan: ['T', 'D'] }));
    expect(other.harmony.map((h) => h.fn)).toEqual(['T', 'S', 'D', 'D']);
  });

  it('Schlusstakt mit Dominante: vor dem Schlusston steht noch mindestens ein Ton', () => {
    for (const meter of MELODY_METERS) {
      for (const seed of SEEDS.slice(0, 30)) {
        const options = base({ meter, bars: 4, cadenceBar: true });
        const result = generateMelody(createRng(seed), options);
        checkRules(result, options);
        const bar = barTicks(meterDef(meter));
        const events = result.melody.events;
        const lastTicks = melodyTicks({ events: events.slice(-1) });
        // Der Schlusston füllt den letzten Takt nicht.
        expect(lastTicks).toBeLessThan(bar);
      }
    }
  });

  it('Halbschluss endet auf einem Ton der Dominante', () => {
    for (const seed of SEEDS.slice(0, 20)) {
      const options = base({ bars: 4, half: true });
      checkRules(generateMelody(createRng(seed), options), options);
    }
  });

  it('Chromatische Wechselnoten: mindestens eine, immer zwischen zwei gleichen Tönen', () => {
    for (const key of keysUpTo(1, 'major')) {
      for (const seed of SEEDS.slice(0, 12)) {
        const options = base({ key, bars: 4, chromatic: true, stepShare: 0.8 });
        const result = generateMelody(createRng(seed), options);
        checkRules(result, options);
        const spots = result.raised.flatMap((r, i) => (r === 1 ? [i] : []));
        expect(spots.length).toBeGreaterThan(0);
        for (const i of spots) {
          const around = [result.melody.events[i - 1]?.pitch, result.melody.events[i + 1]?.pitch];
          expect(around[0]).toBe(around[1]);
          const mid = midiOf(result.melody.events[i]?.pitch ?? 'C4');
          expect(midiOf(around[0] ?? 'C4') - mid).toBe(1);
        }
      }
    }
  });

  it('Modulation: zweite Hälfte in der Oberquinte mit ihrem Leitton, Schluss auf deren Grundton', () => {
    for (const seed of SEEDS.slice(0, 20)) {
      const options = base({ bars: 4, modulate: true });
      const result = generateMelody(createRng(seed), options);
      checkRules(result, options);
      expect(result.melody.events.some((e) => e.pitch?.startsWith('F#'))).toBe(true);
      expect(result.melody.events.at(-1)?.pitch?.[0]).toBe('G');
    }
  });

  it('Periode: Nachsatz beginnt wie der Vordersatz, Vordersatz endet auf der Dominante', () => {
    for (const seed of SEEDS.slice(0, 15)) {
      const options = base({ bars: 8, form: 'period' });
      const result = generateMelody(createRng(seed), options);
      checkRules(result, options);
      const bar = barTicks(meterDef('4/4'));
      const sound = melodySound(result.melody);
      const inBars = (from: number, to: number) =>
        sound
          .filter((n) => n.at >= from * bar && n.at < to * bar)
          .map((n) => [n.midi, n.ticks, n.at % (2 * bar)]);
      expect(inBars(4, 6)).toEqual(inBars(0, 2));
      const antecedentEnd = sound.filter((n) => n.at < 4 * bar).at(-1);
      const index = sound.indexOf(antecedentEnd ?? sound[0]!);
      expect([4, 6, 1]).toContain(mod7(result.steps[index] ?? 0));
    }
  });

  it('Unterstimme: unter der Melodie, ohne Quint- und Oktavparallelen, Schluss auf dem Grundton', () => {
    for (const meter of ['4/4', '3/4'] as const) {
      for (const seed of SEEDS.slice(0, 20)) {
        const upper = generateMelody(createRng(seed), base({ meter, bars: 4 }));
        const lower = generateLowerVoice(createRng(seed + 1), upper);
        expect(melodyTicks(lower)).toBe(melodyTicks(upper.melody));
        const top = melodySound(upper.melody);
        const bottom = melodySound(lower);
        const topAt = (at: number) => top.find((n) => n.at <= at && at < n.at + n.ticks)?.midi ?? 0;
        let prev: [number, number] | null = null;
        for (const n of bottom) {
          const t = topAt(n.at);
          const b = n.midi ?? 0;
          expect(b).toBeLessThan(t);
          if (prev) {
            const before = (prev[0] - prev[1]) % 12;
            const now = (t - b) % 12;
            if ((before === 7 || before === 0) && before === now) expect(prev[1]).toBe(b);
          }
          prev = [t, b];
        }
        expect(bottom.at(-1)?.pitch?.replace(/\d+$/, '')).toBe('C');
      }
    }
  });
});
