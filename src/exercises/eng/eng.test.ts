import { describe, expect, it } from 'vitest';
import { OCTAVE_Q, THIRD_Q, type AbTask, type EffectSpec } from '@/audio/effects';
import { createRng } from '@/generators/rng';
import type { ExerciseConfig, ItemKey } from '../types';
import { COMP_SETTINGS, engCompression } from './compression';
import { DIST_DRIVE, engDistortion, FX_KINDS, fxItem, parseDistortionItem } from './distortion';
import { engEq, eqItem, parseEqItem } from './eq';
import { engLevel, levelItem, parseLevelItem } from './level';
import { mixLoop } from './loop';
import { engPan, PAN_VALUES, panItem } from './pan';
import { engReverb, REVERB_SETTINGS, reverbItem } from './reverb';
import { pickSource } from './shared';

function config(items: readonly ItemKey[], params?: ExerciseConfig['params']): ExerciseConfig {
  return { items, voices: ['piano'], register: 'normal', ...(params ? { params } : {}) };
}

const other = (side: 'a' | 'b') => (side === 'a' ? 'b' : 'a');
const types = (effects: readonly EffectSpec[]) => effects.map((e) => e.type);

describe('Quellen', () => {
  it('Loop: zwei Takte Schlagzeug, Bass und Akkorde im Klavierumfang', () => {
    const { music, tempo } = mixLoop(createRng(3));
    expect(tempo).toBeGreaterThanOrEqual(92);
    expect(tempo).toBeLessThanOrEqual(112);
    expect(music.length).toBe(8);
    const voices = new Set(music.notes.map((n) => n.voice));
    expect([...voices].sort()).toEqual(['bass', 'epiano', 'hihat', 'kick', 'snare']);
    for (const n of music.notes) expect(n.beat + n.beats).toBeLessThanOrEqual(8);
  });

  it('Luftiger Loop: ohne Hi-Hat, mit kurzen Akkorden und Pausen dazwischen', () => {
    const { music } = mixLoop(createRng(3), { sparse: true });
    expect(music.notes.some((n) => n.voice === 'hihat')).toBe(false);
    const chords = music.notes.filter((n) => n.voice === 'epiano');
    expect(chords.length).toBeGreaterThan(0);
    for (const n of chords) expect(n.beats).toBeLessThanOrEqual(0.5);
  });

  it('„gemischt“ liefert Rauschen und Loops, sonst gilt die Einstellung', () => {
    const rng = createRng(1);
    const kinds = new Set(
      Array.from(
        { length: 40 },
        () => pickSource(rng, config([], { source: 'mixed' }), 'noise').kind,
      ),
    );
    expect([...kinds].sort()).toEqual(['loop', 'noise']);
    expect(pickSource(rng, config([], { source: 'loop' }), 'noise').kind).toBe('loop');
    expect(pickSource(rng, config([]), 'noise').kind).toBe('noise');
    expect(pickSource(rng, config([], { source: 'quatsch' }), 'loop').kind).toBe('loop');
  });
});

describe('eng.eq', () => {
  it('kennt Oktav- und Terzbänder in beide Richtungen', () => {
    expect(engEq.allItems()).toHaveLength((9 + 25) * 2);
    expect(parseEqItem('eq:oct:1000:up')).toEqual({ set: 'oct', freq: 1000, direction: 'up' });
    expect(parseEqItem('eq:third:1250:down')).toEqual({
      set: 'third',
      freq: 1250,
      direction: 'down',
    });
    expect(parseEqItem('eq:oct:1250:up')).toBeNull();
    expect(parseEqItem('eq:oct:1000:sideways')).toBeNull();
  });

  it('hebt auf B genau ein Band an, A bleibt unbearbeitet, beide gleich laut', () => {
    const item = eqItem('oct', 2000, 'up');
    const q = engEq.generate(config([item]), createRng(2));
    expect(q.answer).toBe(item);
    expect(q.task.a).toEqual([]);
    expect(q.task.b).toEqual([{ type: 'eq', freq: 2000, gainDb: 10, q: OCTAVE_Q }]);
    expect(q.task.matchLoudness).toBe(true);
    expect(q.task.source.kind).toBe('noise');
  });

  it('senkt ab, schmaler bei Terzen, Hub einstellbar', () => {
    const down = engEq.generate(config([eqItem('oct', 250, 'down')]), createRng(2));
    expect(down.task.b).toEqual([{ type: 'eq', freq: 250, gainDb: -12, q: OCTAVE_Q }]);
    const third = engEq.generate(
      config([eqItem('third', 315, 'up')], { gainDb: 6, source: 'loop' }),
      createRng(2),
    );
    expect(third.task.b).toEqual([{ type: 'eq', freq: 315, gainDb: 6, q: THIRD_Q }]);
    expect(third.task.source.kind).toBe('loop');
  });

  it('bietet Bänder derselben Art und Richtung nach Frequenz an', () => {
    const items = [
      eqItem('oct', 1000, 'up'),
      eqItem('oct', 125, 'up'),
      eqItem('oct', 500, 'down'),
      eqItem('third', 800, 'up'),
    ];
    const c = config(items);
    const q = engEq.generate(c, createRng(1), { target: eqItem('oct', 1000, 'up') });
    expect(engEq.choices(c, q)).toEqual(['eq:oct:125:up', 'eq:oct:1000:up']);
  });

  it('wertet Verwechslungen zwischen Bändern aus', () => {
    const q = engEq.example(eqItem('oct', 1000, 'up'));
    expect(engEq.evaluate(q, 'eq:oct:2000:up')).toEqual({
      correct: false,
      score: 0,
      confusion: { expected: 'eq:oct:1000:up', given: 'eq:oct:2000:up' },
    });
  });

  it('Nachbarbänder ähneln sich mehr als ferne', () => {
    const near = engEq.similarity('eq:oct:1000:up', 'eq:oct:2000:up');
    const far = engEq.similarity('eq:oct:1000:up', 'eq:oct:16000:up');
    expect(near).toBeGreaterThan(far);
    expect(engEq.similarity('eq:oct:1000:up', 'eq:oct:1000:down')).toBe(0.5);
  });

  it('Beispiele folgen der Quelle der Einheit', () => {
    expect(engEq.example('eq:oct:63:up').task.source.kind).toBe('noise');
    expect(engEq.example('eq:oct:63:up', { source: 'loop' }).task.source.kind).toBe('loop');
  });
});

describe('eng.level', () => {
  it('B ist um den Pegel der Karte lauter oder leiser', () => {
    const rng = createRng(4);
    const seen = new Set<string>();
    for (let i = 0; i < 40; i++) {
      const q = engLevel.generate(config([levelItem(3)]), rng);
      const gain = q.task.b[0];
      expect(gain?.type).toBe('gain');
      if (gain?.type !== 'gain') continue;
      expect(Math.abs(gain.db)).toBe(3);
      expect(q.answer).toBe(gain.db > 0 ? 'louder' : 'quieter');
      expect(q.task.matchLoudness).toBe(false);
      seen.add(q.answer);
    }
    expect(seen.size).toBe(2);
    expect(parseLevelItem('level:5')).toBeNull();
  });
});

describe('eng.pan', () => {
  it('A steht in der Mitte, B an der Stellung der Karte; Auswahl von links nach rechts', () => {
    const c = config([panItem('r'), panItem('l'), panItem('c')]);
    const q = engPan.generate(c, createRng(1), { target: panItem('r') });
    expect(q.task.a).toEqual([]);
    expect(q.task.b).toEqual([{ type: 'pan', pan: PAN_VALUES.r }]);
    expect(engPan.choices(c, q)).toEqual(['pan:l', 'pan:c', 'pan:r']);
  });
});

describe('eng.reverb', () => {
  it('die richtige Seite hat Hall, mehr Anteil oder die längere Fahne', () => {
    const rng = createRng(6);
    for (const kind of ['which', 'amount', 'length'] as const) {
      for (let i = 0; i < 10; i++) {
        const q = engReverb.generate(config([reverbItem(kind)]), rng);
        const side = q.answer as 'a' | 'b';
        expect(q.task[side]).toEqual(REVERB_SETTINGS[kind].more);
        expect(q.task[other(side)]).toEqual(REVERB_SETTINGS[kind].less);
        expect(q.task.matchLoudness).toBe(true);
        // Luftiger Loop, damit die Hallfahne in den Pausen klingt.
        expect(q.task.source.kind).toBe('loop');
        if (q.task.source.kind === 'loop') {
          expect(q.task.source.music.notes.some((n) => n.voice === 'hihat')).toBe(false);
        }
      }
    }
  });
});

describe('eng.compression', () => {
  it('genau eine Seite ist komprimiert, lautheitsangeglichen', () => {
    const rng = createRng(8);
    const sides = new Set<string>();
    for (let i = 0; i < 30; i++) {
      const q = engCompression.generate(config(['comp:light']), rng);
      const side = q.answer as 'a' | 'b';
      expect(q.task[side]).toEqual([COMP_SETTINGS.light]);
      expect(q.task[other(side)]).toEqual([]);
      expect(q.task.matchLoudness).toBe(true);
      sides.add(side);
    }
    expect(sides.size).toBe(2);
  });
});

describe('eng.distortion', () => {
  it('Verzerrung: eine Seite verzerrt, lautheitsangeglichen', () => {
    const q = engDistortion.generate(config(['dist:strong']), createRng(9));
    const side = q.answer as 'a' | 'b';
    expect(q.task[side]).toEqual([{ type: 'distort', drive: DIST_DRIVE.strong, mix: 1 }]);
    expect(q.task[other(side)]).toEqual([]);
    expect(engDistortion.choices(config(['dist:strong']), q)).toEqual(['a', 'b']);
  });

  it('Mix: B hat genau den gefragten Effekt; Pegel und Panorama ohne Lautheitsausgleich', () => {
    const expected: Record<string, EffectSpec['type']> = {
      eq: 'eq',
      level: 'gain',
      pan: 'pan',
      reverb: 'reverb',
      compression: 'compress',
      distortion: 'distort',
    };
    const rng = createRng(10);
    for (const fx of FX_KINDS) {
      const q = engDistortion.generate(config(FX_KINDS.map(fxItem)), rng, { target: fxItem(fx) });
      const task: AbTask = q.task;
      expect(task.a).toEqual([]);
      expect(types(task.b)).toEqual([expected[fx]]);
      expect(task.matchLoudness).toBe(fx !== 'level' && fx !== 'pan');
      expect(q.answer).toBe(fxItem(fx));
    }
    const c = config([fxItem('reverb'), fxItem('level')]);
    const q = engDistortion.generate(c, rng);
    expect(engDistortion.choices(c, q)).toEqual(['fx:level', 'fx:reverb']);
    expect(
      engDistortion.evaluate(q, q.answer === 'fx:level' ? 'fx:reverb' : 'fx:level'),
    ).toMatchObject({ correct: false, confusion: { expected: q.answer } });
  });

  it('kennt beide Kartenfamilien', () => {
    expect(parseDistortionItem('dist:medium')).toEqual({ family: 'dist', level: 'medium' });
    expect(parseDistortionItem('fx:pan')).toEqual({ family: 'fx', fx: 'pan' });
    expect(parseDistortionItem('fx:chorus')).toBeNull();
    expect(engDistortion.similarity('fx:compression', 'fx:distortion')).toBeGreaterThan(
      engDistortion.similarity('fx:compression', 'fx:pan'),
    );
  });
});
