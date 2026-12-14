import { describe, expect, it } from 'vitest';
import { render } from '@/audio/plan';
import { createRng } from '@/generators/rng';
import { CELLS, meterDef, meterSlots, rhythmLength, TPQ } from '@/theory/rhythm';
import { codeTicks, theoryRhythm, theoryRhythmItem } from '../theory/rhythm';
import { naturalsIn, parseStaffItem, staffItem, theoryStaff } from '../theory/staff';
import type { ExerciseConfig } from '../types';
import {
  answerRhythm,
  cellFitsAt,
  dictationItem,
  dictationReview,
  groupBars,
  paletteFor,
  rhythmDictation,
} from './dictation';
import { DICTATION_LEVELS, dictationLevel } from './levels';
import { rhythmMusical } from './shared';

const config = (items: string[], params?: ExerciseConfig['params']): ExerciseConfig => ({
  items,
  voices: ['piano'],
  register: 'normal',
  ...(params ? { params } : {}),
});

describe('rhythm.dictation', () => {
  it('jede Stufe: Bausteine existieren, passen in mindestens eine Taktart, das Neue ist in der Auswahl', () => {
    const ids = new Set(CELLS.map((c) => c.id));
    for (const level of DICTATION_LEVELS) {
      for (const cell of level.vocab.cells) expect(ids.has(cell.id), cell.id).toBe(true);
      for (const meter of level.meters) {
        const palette = paletteFor(level, meter);
        expect(palette.length).toBeGreaterThan(1);
      }
      for (const focus of level.vocab.focus ?? [])
        expect(level.meters.some((m) => paletteFor(level, m).includes(focus))).toBe(true);
    }
  });

  it('Fragen je Stufe: Lösung aus der Auswahl, gleich klingende Schreibweise zählt', () => {
    for (const level of DICTATION_LEVELS) {
      const rng = createRng(3);
      for (let i = 0; i < 20; i++) {
        const q = rhythmDictation.generate(config([dictationItem(level.id)]), rng);
        expect(level.meters).toContain(q.rhythm.meter);
        expect(q.rhythm.bars).toHaveLength(level.bars);
        for (const id of q.rhythm.bars.flat()) expect(q.palette).toContain(id);
      }
    }
    const q = rhythmDictation.example(dictationItem('quarter'));
    expect(rhythmDictation.evaluate(q, rhythmDictation.solution(q)).correct).toBe(true);
  });

  it('Halbe statt gebundener Viertel ist richtig, falsche Länge nicht', () => {
    const base = rhythmDictation.example(dictationItem('tie'));
    const q = { ...base, rhythm: { meter: '4/4', bars: [['q~', 'q', '88', 'q']] } };
    expect(rhythmDictation.evaluate(q, ['h', '88', 'q'])).toEqual({ correct: true, score: 1 });
    const wrong = rhythmDictation.evaluate(q, ['q', 'q', '88', 'q']);
    expect(wrong.correct).toBe(false);
    expect(wrong.score).toBe(0.75);
    expect(rhythmDictation.evaluate(q, ['h', '88'])).toEqual({ correct: false, score: 0 });
    // Unbrauchbare Antworten (etwa aus alten Daten) zählen als falsch statt abzustürzen.
    expect(rhythmDictation.evaluate(q, 'h' as unknown as string[])).toEqual({
      correct: false,
      score: 0,
    });
  });

  it('Taktzahl aus den Lektions-Angaben, Tempo im Bereich der Stufe', () => {
    const level = dictationLevel('eighth');
    const q = rhythmDictation.generate(
      config([dictationItem('eighth')], { bars: 3 }),
      createRng(1),
    );
    expect(q.rhythm.bars).toHaveLength(3);
    expect(q.tempo).toBeGreaterThanOrEqual(level?.tempo[0] ?? 0);
    expect(q.tempo).toBeLessThanOrEqual(level?.tempo[1] ?? 0);
  });

  it('6/8: Tempo für die punktierte Viertel umgerechnet', () => {
    const q = rhythmDictation.generate(
      config([dictationItem('exam')], { meters: ['6/8'] }),
      createRng(2),
    );
    expect(q.rhythm.meter).toBe('6/8');
    expect(q.tempo).toBeGreaterThanOrEqual(Math.round(66 * 1.5));
  });

  it('Eingabe: was passt an die Stelle, Takte gruppieren, Notenbild mit Markierungen', () => {
    expect(cellFitsAt('4/4', 3, 'h')).toBe(false);
    expect(cellFitsAt('4/4', 2, 'h')).toBe(true);
    expect(cellFitsAt('7/8', 2, 'c.888')).toBe(true);
    expect(cellFitsAt('7/8', 0, 'c.888')).toBe(false);
    expect(groupBars('3/4', ['q', 'h', '88'])).toEqual([['q', 'h'], ['88']]);
    const q = {
      ...rhythmDictation.example(dictationItem('eighth')),
      rhythm: { meter: '2/4', bars: [['88', 'q']] },
    };
    expect(answerRhythm(q, ['88', 'q'])).toEqual(q.rhythm);
    const review = dictationReview(q, ['q', 'q']);
    expect(review.answer?.bars[0]?.notes.map((n) => n.mark)).toEqual(['wrong', 'right']);
    expect(review.solution.time).toBe('2/4');
  });

  it('Klang: Einzähler, Puls und Töne in der richtigen Länge', () => {
    const rhythm = { meter: '3/4', bars: [['h', 'q']] };
    const musical = rhythmMusical(rhythm);
    const tones = musical.notes.filter((n) => n.voice === undefined);
    expect(tones.map((n) => n.beat)).toEqual([3, 5]);
    expect(tones[0]?.beats).toBeCloseTo(2 * 0.88);
    expect(musical.notes.filter((n) => n.tag === 'pulse')).toHaveLength(6);
    expect(musical.length).toBe((3 * TPQ + rhythmLength(rhythm)) / TPQ);
    const plan = render(musical, { tempo: 60 });
    expect(plan.duration).toBeCloseTo(6, 5);
  });
});

describe('theory.rhythm', () => {
  it('Verhältnisse und Lücken rechnen richtig', () => {
    const q = theoryRhythm.example(theoryRhythmItem('ratio', 'q.:8'));
    expect(q.answer).toBe('3');
    expect(theoryRhythm.choices(config([q.item]), q)).toContain('3');
    expect(codeTicks('h.')).toBe(3 * TPQ);
  });

  it('Lücke: Takt plus fehlender Wert ergibt genau einen vollen Takt', () => {
    for (const code of ['h', 'q', '8', 'q.', '16']) {
      for (let seed = 0; seed < 30; seed++) {
        const q = theoryRhythm.generate(
          config([theoryRhythmItem('missing', code)]),
          createRng(seed),
        );
        const meter = meterDef(q.meter ?? '4/4');
        const prefix = q.prefix.reduce(
          (sum, c) => sum + (c === 'h' ? 2 * TPQ : c.startsWith('+') ? codeTicks(c.slice(1)) : TPQ),
          0,
        );
        expect(prefix + codeTicks(code)).toBe(meterSlots(meter).length * TPQ);
      }
    }
  });

  it('Taktart: der gezeigte Takt passt zur Lösung, Verwechslung wird erfasst', () => {
    const q = theoryRhythm.generate(config([theoryRhythmItem('meter', '6/8')]), createRng(4));
    expect(q.rhythm?.meter).toBe('6/8');
    expect(theoryRhythm.notation?.(q)?.time).toBeNull();
    expect(theoryRhythm.evaluate(q, '3/4')).toMatchObject({
      correct: false,
      confusion: { expected: 'trhy:meter:6/8', given: 'trhy:meter:3/4' },
    });
  });

  it('Auswahl nur aus den Karten der Lektion', () => {
    const items = ['w', 'h', 'q'].map((c) => theoryRhythmItem('value', c));
    const q = theoryRhythm.generate(config(items), createRng(1));
    expect(theoryRhythm.choices(config(items), q)).toEqual(['w', 'h', 'q']);
  });
});

describe('theory.staff', () => {
  it('Lesebereiche: nur Stammtöne, Grenzen werden geprüft', () => {
    expect(naturalsIn(60, 72)).toEqual([60, 62, 64, 65, 67, 69, 71, 72]);
    expect(parseStaffItem(staffItem('name', 'treble', 61))).toBeNull();
    expect(parseStaffItem(staffItem('name', 'treble', 81))).toBeNull();
    expect(parseStaffItem(staffItem('octave', 'treble', 84))).not.toBeNull();
  });

  it('Oktav-Auswahl enthält die Lösung, gleicher Buchstabe, im Klavierumfang', () => {
    for (let seed = 0; seed < 50; seed++) {
      const q = theoryStaff.generate(config([staffItem('octave', 'bass', 36)]), createRng(seed));
      expect(q.options).toContain(36);
      for (const m of q.options) {
        expect(m % 12).toBe(0);
        expect(m).toBeGreaterThanOrEqual(24);
        expect(m).toBeLessThanOrEqual(96);
      }
    }
  });

  it('Notenbild mit Schlüssel, Lösung als Tonklasse', () => {
    const q = theoryStaff.example(staffItem('name', 'bass', 53));
    expect(theoryStaff.notation?.(q)?.clef).toBe('bass');
    expect(theoryStaff.solution(q)).toBe('5');
    expect(theoryStaff.evaluate(q, '5').correct).toBe(true);
    expect(theoryStaff.evaluate(q, '7').correct).toBe(false);
  });
});
