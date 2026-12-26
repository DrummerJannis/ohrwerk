import { describe, expect, it } from 'vitest';
import { VOICE_RANGES } from '@/audio/types';
import { chordSymbol } from '@/theory/chords';
import {
  JAM_BEATS,
  jamBarAt,
  jamBars,
  jamCycle,
  jamFit,
  jamKeyRef,
  jamMarks,
  jamPlan,
  jamSlice,
  jamSummary,
  jamTip,
  type JamNote,
} from './jam';
import { JAM_KEYS, JAM_STYLES } from './jam-options';

const symbols = (style: Parameters<typeof jamPlan>[0], key: Parameters<typeof jamPlan>[1]) =>
  jamPlan(style, key, 'medium').chords.map((c) => chordSymbol(c.root, c.type, 'intl'));

describe('Folgen und Tonarten', () => {
  it('spielt die vier Folgen in C-Dur und a-Moll', () => {
    expect(symbols('pop', 'C')).toEqual(['C', 'G', 'Am', 'F']);
    expect(symbols('cadence', 'C')).toEqual(['C', 'F', 'G', 'C']);
    expect(symbols('minor', 'C')).toEqual(['Am', 'F', 'C', 'G']);
    expect(symbols('blues', 'C')).toEqual([
      'C7',
      'C7',
      'C7',
      'C7',
      'F7',
      'F7',
      'C7',
      'C7',
      'G7',
      'F7',
      'C7',
      'G7',
    ]);
  });

  it('nimmt für Moll die Paralleltonart: dieselben Vorzeichen wie in Dur', () => {
    expect(jamKeyRef('minor', 'G')).toEqual({ tonic: 'E', mode: 'minor' });
    expect(jamKeyRef('minor', 'Bb')).toEqual({ tonic: 'G', mode: 'minor' });
    expect(jamKeyRef('pop', 'Eb')).toEqual({ tonic: 'Eb', mode: 'major' });
    expect(symbols('minor', 'Eb')).toEqual(['Cm', 'A♭', 'E♭', 'B♭']);
  });

  it('zeigt als Tonvorrat Pentatonik und beim Blues die Blues-Tonleiter', () => {
    expect(jamPlan('pop', 'C', 'calm').scale).toEqual([0, 2, 4, 7, 9]);
    expect(jamPlan('minor', 'C', 'calm').scale).toEqual([9, 0, 2, 4, 7]);
    expect(jamPlan('blues', 'C', 'calm').scale).toEqual([0, 3, 5, 6, 7, 10]);
    // Für die Auswertung: die ganze Tonart, beim Blues Moll- und Dur-Blues zusammen.
    expect(jamPlan('pop', 'C', 'calm').inKey).toEqual([0, 2, 4, 5, 7, 9, 11]);
    expect(jamPlan('minor', 'G', 'calm').inKey).toEqual([0, 2, 4, 6, 7, 9, 11]);
    expect(jamPlan('blues', 'C', 'calm').inKey).toEqual([0, 2, 3, 4, 5, 6, 7, 9, 10]);
  });

  it('kennt drei Tempi', () => {
    expect(['calm', 'medium', 'lively'].map((t) => jamPlan('pop', 'C', t as never).tempo)).toEqual([
      72, 92, 112,
    ]);
  });
});

describe('Begleitung', () => {
  it('füllt jeden Takt jeder Folge in jeder Tonart, Bass und Akkorde im Umfang', () => {
    for (const style of JAM_STYLES) {
      for (const key of JAM_KEYS) {
        const plan = jamPlan(style, key, 'medium');
        const cycle = jamCycle(plan, { drums: true });
        expect(cycle.length).toBe(jamBars(plan) * JAM_BEATS);
        const bass = cycle.notes.filter((n) => n.tag === 'bass');
        const chords = cycle.notes.filter((n) => n.tag === 'chord');
        for (const n of bass) {
          expect(n.pitch).toBeGreaterThanOrEqual(VOICE_RANGES.bass.low);
          expect(n.pitch).toBeLessThanOrEqual(VOICE_RANGES.bass.high);
        }
        // Akkorde um das eingestrichene C, unter der rechten Hand und über dem Bass.
        for (const n of chords) {
          expect(n.pitch).toBeGreaterThanOrEqual(48);
          expect(n.pitch).toBeLessThanOrEqual(72);
        }
        for (let bar = 0; bar < jamBars(plan); bar++) {
          const inBar = (n: { beat: number }) =>
            n.beat >= bar * JAM_BEATS && n.beat < (bar + 1) * JAM_BEATS;
          const tones = plan.chords[bar]?.tones ?? [];
          const heard = chords.filter(inBar).map((n) => ((n.pitch % 12) + 12) % 12);
          expect(heard.length).toBeGreaterThan(0);
          for (const pc of heard) expect(tones).toContain(pc);
          expect(bass.find(inBar)?.pitch).toSatisfy(
            (p: number) => p % 12 === plan.chords[bar]?.rootChroma,
          );
        }
      }
    }
  });

  it('führt die Stimmen glatt: Von Akkord zu Akkord springt keine Oberstimme weiter als eine Quinte', () => {
    for (const style of JAM_STYLES) {
      const plan = jamPlan(style, 'C', 'medium');
      const chords = jamCycle(plan, { drums: false }).notes.filter((n) => n.tag === 'chord');
      const byBar = Array.from({ length: jamBars(plan) }, (_, bar) =>
        chords
          .filter((n) => Math.floor(n.beat / JAM_BEATS) === bar)
          .map((n) => n.pitch)
          .sort((a, b) => b - a),
      );
      for (let bar = 1; bar < byBar.length; bar++) {
        const top = byBar[bar]?.[0] ?? 0;
        const before = byBar[bar - 1]?.[0] ?? 0;
        expect(Math.abs(top - before)).toBeLessThanOrEqual(7);
      }
    }
  });

  it('spielt gerade Folgen mit Achteln, den Blues im Shuffle; ohne Schlagzeug nur Bass und Akkorde', () => {
    const hats = (style: 'pop' | 'blues') =>
      jamCycle(jamPlan(style, 'C', 'medium'), { drums: true })
        .notes.filter((n) => n.voice === 'hihat' && n.beat < JAM_BEATS)
        .map((n) => Math.round(n.beat * 1000) / 1000);
    expect(hats('pop')).toEqual([0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5]);
    expect(hats('blues')).toEqual([0, 0.667, 1, 1.667, 2, 2.667, 3, 3.667]);
    const quiet = jamCycle(jamPlan('pop', 'C', 'medium'), { drums: false });
    expect(new Set(quiet.notes.map((n) => n.tag))).toEqual(new Set(['bass', 'chord']));
  });

  it('schneidet einen Takt heraus, der genau einen Takt lang ist', () => {
    const plan = jamPlan('pop', 'C', 'medium');
    const cycle = jamCycle(plan, { drums: true });
    const bar = jamSlice(cycle, 2);
    expect(bar.length).toBe(JAM_BEATS);
    expect(bar.notes.length).toBe(cycle.notes.filter((n) => Math.floor(n.beat / 4) === 2).length);
    for (const n of bar.notes) {
      expect(n.beat).toBeGreaterThanOrEqual(0);
      expect(n.beat).toBeLessThan(JAM_BEATS);
    }
    // Takt 3 ist a-Moll: Der Bass beginnt auf A.
    expect(bar.notes.find((n) => n.tag === 'bass' && n.beat === 0)?.pitch).toSatisfy(
      (p: number) => p % 12 === 9,
    );
  });

  it('klingt in jeder Runde gleich', () => {
    const plan = jamPlan('blues', 'F', 'lively');
    expect(jamCycle(plan, { drums: true })).toEqual(jamCycle(plan, { drums: true }));
  });
});

describe('Klaviatur und Takt', () => {
  it('findet den Takt der Runde, auch in der zweiten Runde', () => {
    const plan = jamPlan('pop', 'C', 'medium');
    expect(jamBarAt(plan, -2)).toBe(0);
    expect(jamBarAt(plan, 0)).toBe(0);
    expect(jamBarAt(plan, 3.99)).toBe(0);
    expect(jamBarAt(plan, 4)).toBe(1);
    expect(jamBarAt(plan, 17)).toBe(0);
    expect(jamBarAt(plan, 30)).toBe(3);
  });

  it('zeigt den Tonvorrat, bei „Akkordtöne“ dazu den Akkord, auch außerhalb des Vorrats', () => {
    const plan = jamPlan('pop', 'C', 'medium');
    expect(jamMarks(plan, 0, 'none', 60, 72).size).toBe(0);
    const scale = jamMarks(plan, 3, 'scale', 60, 72);
    expect([...scale.keys()]).toEqual([60, 62, 64, 67, 69, 72]);
    expect(new Set(scale.values())).toEqual(new Set(['scale']));
    // Takt 4 ist F-Dur: F (65) gehört nicht zur Pentatonik, ist aber Akkordton.
    const chord = jamMarks(plan, 3, 'chord', 60, 72);
    expect(chord.get(65)).toBe('chord');
    expect(chord.get(69)).toBe('chord');
    expect(chord.get(60)).toBe('chord');
    expect(chord.get(62)).toBe('scale');
    expect(chord.has(61)).toBe(false);
  });

  it('bewertet Töne zum Akkord ihres Taktes', () => {
    const plan = jamPlan('blues', 'C', 'medium');
    expect(jamFit(plan, 0, 64)).toBe('chord'); // E zu C7
    expect(jamFit(plan, 0, 63)).toBe('scale'); // Es: Blue Note
    expect(jamFit(plan, 4, 69)).toBe('chord'); // A zu F7
    expect(jamFit(plan, 0, 62)).toBe('key'); // D: None zu C7, aus dem Dur-Blues
    expect(jamFit(plan, 0, 61)).toBe('outside'); // Des
    expect(jamFit(plan, 0, 71)).toBe('outside'); // H reibt sich am B von C7 ...
    expect(jamFit(plan, 8, 71)).toBe('chord'); // ... ist zu G7 aber Akkordton
    const pop = jamPlan('pop', 'C', 'medium');
    expect(jamFit(pop, 0, 65)).toBe('key'); // F: in C-Dur, nicht in der Pentatonik
    expect(jamFit(pop, 0, 66)).toBe('outside'); // Fis
  });
});

describe('Auswertung', () => {
  const plan = jamPlan('pop', 'C', 'medium');
  const note = (beat: number, pitch: number): JamNote => ({ beat, pitch });

  it('zählt passende Töne und Akkordtöne zur Eins, knapp davor zählt zum neuen Akkord', () => {
    const played = [
      note(0, 60), // C zu C: Akkordton auf der Eins
      note(1, 62), // D: im Vorrat
      note(2.5, 61), // Cis: daneben
      note(3.85, 71), // H knapp vor Takt 2 (G-Dur): Akkordton auf der Eins
      note(8.3, 62), // D in Takt 3 (a-Moll): zur Eins, aber kein Akkordton
      note(13, 65), // F in Takt 4: Akkordton, nicht zur Eins
    ];
    expect(jamSummary(plan, played)).toEqual({ notes: 6, fitting: 5, landings: 3, landed: 2 });
  });

  it('Töne der Tonart außerhalb der Pentatonik passen, Töne außerhalb der Tonart nicht', () => {
    const played = [note(1, 65), note(2, 71), note(3, 70), note(5, 65)];
    // F und H zu C-Dur liegen in der Tonart, B nicht; F zu G-Dur ebenso.
    expect(jamSummary(plan, played)).toEqual({ notes: 4, fitting: 3, landings: 0, landed: 0 });
  });

  it('zählt einen Takt einmal, auch mit mehreren Tönen zur Eins, und weiter über die Runden', () => {
    const played = [note(16, 62), note(16.1, 67), note(16.2, 64)];
    expect(jamSummary(plan, played)).toEqual({ notes: 3, fitting: 3, landings: 1, landed: 1 });
  });

  it('schlägt den nächsten Schritt vor', () => {
    const base = { notes: 40, fitting: 38, landings: 10, landed: 7 };
    expect(jamTip({ ...base, notes: 5, fitting: 5 }, 'chord')).toBe('more');
    expect(jamTip({ ...base, fitting: 20 }, 'chord')).toBe('stay');
    expect(jamTip({ ...base, landed: 3 }, 'chord')).toBe('land');
    expect(jamTip(base, 'chord')).toBe('lessHelp');
    expect(jamTip(base, 'scale')).toBe('lessHelp');
    expect(jamTip(base, 'none')).toBe('other');
  });
});
