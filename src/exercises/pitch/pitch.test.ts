import { describe, expect, it } from 'vitest';
import { PITCHED_VOICES } from '@/audio/types';
import { createRng } from '@/generators/rng';
import type { ExerciseConfig, ItemKey, Register } from '../types';
import {
  ABSOLUTE_OCTAVES,
  absoluteItem,
  parseAbsolute,
  pitchAbsolute,
  PITCH_CLASSES,
  type AbsoluteMode,
} from './absolute';
import { HL_LEVELS, hlItem, pitchCompare, sameItem } from './compare';
import { contourItem, pitchContour, shapeOf, LONG_SHAPES, SHORT_SHAPES } from './contour';
import { findItem, findOctaveItem, pitchFindNote } from './find-note';
import { intonationItem, pitchIntonation } from './intonation';

function config(items: ItemKey[], register: Register = 'normal'): ExerciseConfig {
  return { items, voices: PITCHED_VOICES, register };
}

describe('pitch.compare', () => {
  it('hält die Halbtonabstände der Stufen ein', () => {
    const rng = createRng(1);
    for (const level of ['wide', 'third', 'step'] as const) {
      for (let i = 0; i < 100; i++) {
        const q = pitchCompare.generate(config([hlItem(level)]), rng);
        const diff = Math.abs(q.second - q.first);
        expect(diff).toBeGreaterThanOrEqual(HL_LEVELS[level].min);
        expect(diff).toBeLessThanOrEqual(HL_LEVELS[level].max);
        expect(q.relation).toBe(q.second > q.first ? 'higher' : 'lower');
        expect(pitchCompare.choices(config([hlItem(level)]), q)).toEqual(['lower', 'higher']);
      }
    }
  });

  it('Cent-Stufen: genau ±Cent oder gleich, alle drei Antworten kommen vor', () => {
    const rng = createRng(2);
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const q = pitchCompare.generate(config([sameItem(20)]), rng);
      seen.add(q.relation);
      const cents = Math.round((q.second - q.first) * 100);
      expect(cents).toBe(q.relation === 'same' ? 0 : q.relation === 'higher' ? 20 : -20);
    }
    expect(seen).toEqual(new Set(['lower', 'same', 'higher']));
  });
});

describe('pitch.contour', () => {
  it('Tonfolgen haben die gefragte Form und Länge', () => {
    const rng = createRng(3);
    const items = [
      ...SHORT_SHAPES.map((s) => contourItem('short', s)),
      ...LONG_SHAPES.map((s) => contourItem('long', s)),
    ];
    for (let i = 0; i < 500; i++) {
      const q = pitchContour.generate(config(items), rng);
      expect(shapeOf(q.pitches)).toBe(q.shape);
      expect(q.pitches.length).toBe(q.item.includes(':short:') ? 3 : q.pitches.length);
      if (q.item.includes(':long:')) expect([4, 5]).toContain(q.pitches.length);
    }
  });

  it('bietet nur Formen derselben Länge an und meldet Verwechslungen', () => {
    const items = [
      contourItem('short', 'up'),
      contourItem('short', 'arch'),
      contourItem('long', 'wave'),
    ];
    const q = pitchContour.example(contourItem('short', 'arch'));
    expect(pitchContour.choices(config(items), q)).toEqual(['up', 'arch']);
    expect(pitchContour.evaluate(q, 'up').confusion).toEqual({
      expected: 'contour:short:arch',
      given: 'contour:short:up',
    });
  });
});

describe('pitch.findNote', () => {
  it('fragt den Ton der Karte bzw. einen Ton der Oktave mit C als Bezug', () => {
    const rng = createRng(4);
    const q = pitchFindNote.generate(config([findItem(64)]), rng);
    expect(q).toMatchObject({ reference: 60, target: 64 });
    for (let i = 0; i < 100; i++) {
      const o = pitchFindNote.generate(config([findOctaveItem(2)]), rng);
      expect(o.reference).toBe(36);
      expect(o.target).toBeGreaterThanOrEqual(36);
      expect(o.target).toBeLessThanOrEqual(48);
    }
    expect(pitchFindNote.evaluate(q, 64).correct).toBe(true);
    expect(pitchFindNote.evaluate(q, 65).confusion).toEqual({
      expected: 'find:64',
      given: 'find:65',
    });
    expect(pitchFindNote.answerPlayback(q, 65)?.notes.map((n) => n.pitch)).toEqual([60, 65]);
  });
});

describe('pitch.intonation', () => {
  it('weicht um genau die Cent der Stufe ab oder ist sauber', () => {
    const rng = createRng(5);
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const q = pitchIntonation.generate(
        config([intonationItem('ref', 15), intonationItem('drone', 5)]),
        rng,
      );
      seen.add(q.tuning);
      const cents = q.mode === 'ref' ? 15 : 5;
      expect(q.deviation).toBe(q.tuning === 'in' ? 0 : q.tuning === 'sharp' ? cents : -cents);
      if (q.mode === 'drone') expect([7, 12, 19]).toContain(q.target - q.root);
      else expect(q.target).toBe(q.root);
      const tone = pitchIntonation
        .playback(q)
        .main.notes.find((n) => n.tag !== 'drone' && n.tag !== 'n0');
      expect(tone?.pitch).toBeCloseTo(q.target + q.deviation / 100, 9);
    }
    expect(seen.size).toBe(3);
  });

  it('„Deine Antwort“ spielt die Variante, die zur Antwort passt', () => {
    const q = pitchIntonation.example(intonationItem('ref', 50));
    const yours = pitchIntonation.answerPlayback(q, 'in');
    expect(yours?.notes.at(-1)?.pitch).toBe(64);
    expect(pitchIntonation.answerPlayback(q, 'quatsch' as never)).toBeNull();
  });
});

describe('pitch.absolute', () => {
  it('spielt die Tonklasse in den Oktaven der Lage, Störtöne nie in derselben Tonklasse', () => {
    const rng = createRng(6);
    const items = [0, 4, 7].map((pc) => absoluteItem(pc));
    for (const register of ['narrow', 'normal', 'wide'] as const) {
      for (let i = 0; i < 100; i++) {
        const q = pitchAbsolute.generate({ items, voices: ['piano'], register }, rng);
        expect(q.pitch % 12).toBe(q.pc);
        expect(ABSOLUTE_OCTAVES[register]).toContain(Math.floor(q.pitch / 12) - 1);
        expect(q.interference).toHaveLength(6);
        for (const p of q.interference) expect(p % 12).not.toBe(q.pc);
        expect(pitchAbsolute.playback(q).prelude).toBeDefined();
        expect(pitchAbsolute.playback(q).reference).toBeUndefined();
      }
    }
  });

  it('Antworten sind die Tonklassen der Einheit, Verwechslungen werden gemeldet', () => {
    const items = [0, 7].map((pc) => absoluteItem(pc));
    const q = pitchAbsolute.example(absoluteItem(7));
    expect(pitchAbsolute.choices(config(items), q)).toEqual(['0', '7']);
    expect(pitchAbsolute.evaluate(q, '0').confusion).toEqual({ expected: 'abs:7', given: 'abs:0' });
    expect(pitchAbsolute.answerPlayback(q, '0')?.notes[0]?.pitch).toBe(60);
    // Hörbeispiele ohne Störtöne.
    expect(pitchAbsolute.playback(q).prelude).toBeUndefined();
  });
});

describe('pitch.absolute: Arten der Meisterschaft (D-128)', () => {
  const rng = createRng(77);
  const gen = (mode: AbsoluteMode, register: Register = 'normal') =>
    pitchAbsolute.generate(
      { items: PITCH_CLASSES.map((pc) => absoluteItem(pc, mode)), voices: ['piano'], register },
      rng,
    );

  it('Karten: alte Form bleibt, neue Arten mit Präfix, Unsinn wird abgelehnt', () => {
    expect(parseAbsolute('abs:7')).toEqual({ mode: 'tone', pc: 7 });
    expect(parseAbsolute('abs:chord:2')).toEqual({ mode: 'chord', pc: 2 });
    expect(absoluteItem(3, 'key')).toBe('abs:key:3');
    for (const bad of ['abs:tone:3', 'abs:foo:3', 'abs:chord:12', 'abs:', 'abs:chord']) {
      expect(parseAbsolute(bad)).toBeNull();
    }
    expect(pitchAbsolute.allItems()).toHaveLength(84);
  });

  it('jede Art trifft die gesuchte Tonklasse', () => {
    for (let i = 0; i < 200; i++) {
      const short = gen('short');
      expect(short.events).toEqual([{ pitches: [short.pitch], beats: 0.4 }]);

      const detuned = gen('detuned');
      const cents = detuned.cents ?? 0;
      expect(Math.abs(cents)).toBeGreaterThanOrEqual(15);
      expect(Math.abs(cents)).toBeLessThanOrEqual(35);
      expect(detuned.events[0]?.pitches[0]).toBeCloseTo(detuned.pitch + cents / 100, 9);
      expect(detuned.pitch % 12).toBe(detuned.pc);

      const dyad = gen('dyad');
      const [low = 0, high = 0] = dyad.events[0]?.pitches ?? [];
      expect(low % 12).toBe(dyad.pc);
      expect(high - low).toBeGreaterThanOrEqual(3);
      expect(high - low).toBeLessThanOrEqual(9);

      const chord = gen('chord');
      const notes = chord.events[0]?.pitches ?? [];
      expect(Math.min(...notes) % 12).toBe(chord.pc);
      expect(['major', 'minor']).toContain(chord.quality);

      const key = gen('key');
      const final = key.events.at(-1)?.pitches ?? [];
      expect(final.some((p) => p % 12 === key.pc)).toBe(true);
      expect(key.events.length).toBeGreaterThanOrEqual(3);

      const melody = gen('melody');
      expect(melody.events).toHaveLength(4);
      expect(melody.events.at(-1)?.pitches[0]).toBe(melody.pitch);
      expect(melody.pitch % 12).toBe(melody.pc);
      for (const e of melody.events.slice(0, 3))
        expect((e.pitches[0] ?? 0) % 12).not.toBe(melody.pc);
    }
  });

  it('Verwechslungen bleiben in derselben Art, „Deine Antwort“ klingt sauber', () => {
    const q = gen('detuned');
    const other = String((q.pc + 1) % 12);
    expect(pitchAbsolute.evaluate(q, other).confusion?.given).toBe(
      absoluteItem((q.pc + 1) % 12, 'detuned'),
    );
    const yours = pitchAbsolute.answerPlayback(q, other);
    expect(Number.isInteger(yours?.notes[0]?.pitch)).toBe(true);
    expect(pitchAbsolute.answerPlayback(q, 'x')).toBeNull();
    const chord = gen('chord');
    const shifted = pitchAbsolute.answerPlayback(chord, String((chord.pc + 2) % 12));
    expect(shifted?.notes).toHaveLength(chord.events[0]?.pitches.length ?? 0);
  });
});
