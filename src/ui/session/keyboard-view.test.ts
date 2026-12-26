import { describe, expect, it } from 'vitest';
import { byEarMelody, parseMelodyItem, type MelodyQuestion } from '@/exercises/by-ear/melody';
import type { ExerciseConfig } from '@/exercises/types';
import { createRng } from '@/generators/rng';
import { CORE_KEY_WIDTH, keyboardRows, ROW_KEY_WIDTH } from '@/ui/components/keyboard-rows';
import type { NoteNames } from '@/ui/hooks/useNoteNames';
import {
  handsViews,
  keyboardSpan,
  keyboardViewOf,
  melodyCore,
  type KeyboardView,
} from './keyboard-view';

/** Die Ansicht braucht Namen nur für Hinweistexte. */
const names: NoteNames = {
  note: () => '',
  midi: () => '',
  pitchClass: () => '',
  interval: () => '',
  intervalLong: () => '',
  chord: () => '',
  key: () => '',
};

const config = (item: string): ExerciseConfig => ({
  items: [item],
  voices: ['piano'],
  register: 'normal',
  params: { keys: 6 },
});

/** Innenbreite der Klaviatur in einer Lektion, gemessen bei 430 px Bildschirmbreite. */
const IPHONE_INNER = 380;

/** Alle Melodiefragen der Lektionen: jede Karte mit 20 Würfen. */
function melodyQuestions(): { kind: string; q: MelodyQuestion; view: KeyboardView }[] {
  const list: { kind: string; q: MelodyQuestion; view: KeyboardView }[] = [];
  for (const item of byEarMelody.allItems()) {
    const kind = parseMelodyItem(item)?.kind ?? '';
    for (let seed = 1; seed <= 20; seed++) {
      const q = byEarMelody.generate(config(item), createRng(seed));
      const view = q.bass ? handsViews(q).melody : keyboardViewOf('byEar.melody', q, names);
      if (view) list.push({ kind, q, view });
    }
  }
  return list;
}

describe('Kernbereich einer Melodie (D-158)', () => {
  it('umfasst die Melodie und die Oktave über dem Grundton, ohne Luft', () => {
    // Innerhalb der Oktave: genau die Oktave, die Ränder verraten nichts.
    expect(melodyCore([60, 62, 64, 67], 60)).toEqual([60, 72]);
    // Darüber oder darunter: genau bis zum äußersten Ton.
    expect(melodyCore([55, 60, 64, 76], 60)).toEqual([55, 76]);
    // Untergrenze, etwa die Trennstelle zwischen den Händen.
    expect(melodyCore([50, 57, 62], 57, 53)).toEqual([53, 69]);
  });

  it('wird auf weiße Tasten gerundet und bleibt innerhalb der Klaviatur', () => {
    const plain: KeyboardView = {
      low: 54,
      high: 80,
      root: null,
      marked: [],
      targets: [],
      matchBy: 'pitch',
      hint: null,
      labels: 'c',
    };
    expect(keyboardSpan(plain)).toEqual({ low: 53, high: 81, core: null });
    expect(keyboardSpan({ ...plain, core: [56, 78] })).toEqual({
      low: 53,
      high: 81,
      core: [55, 79],
    });
    expect(keyboardSpan({ ...plain, core: [40, 100] }).core).toEqual([53, 81]);
  });

  it('liegt in jeder Melodiefrage innerhalb der Klaviatur und enthält alle Töne', () => {
    for (const { kind, q, view } of melodyQuestions()) {
      const { low, high, core } = keyboardSpan(view);
      expect(core, kind).not.toBeNull();
      if (!core) continue;
      expect(core[0], kind).toBeGreaterThanOrEqual(low);
      expect(core[1], kind).toBeLessThanOrEqual(high);
      for (const n of q.notes) {
        expect(n, kind).toBeGreaterThanOrEqual(core[0]);
        expect(n, kind).toBeLessThanOrEqual(core[1]);
      }
      // Der Kernbereich ist kleiner als die ganze Klaviatur, sonst hilft er nichts.
      expect(core[1] - core[0], kind).toBeLessThan(high - low);
      // Zwei Hände: Die Melodie-Klaviatur beginnt nie unter der Trennstelle.
      if (q.bass) expect(core[0], kind).toBeGreaterThanOrEqual(q.tonic - 7);
    }
  });

  it('am iPhone (430 px): die ganze Klaviatur bräuchte Reihen, der Kernbereich meist nicht', () => {
    const tally = new Map<string, { all: number; rowsBefore: number; oneRow: number }>();
    for (const { kind, view } of melodyQuestions()) {
      const { low, high, core } = keyboardSpan(view);
      const before = keyboardRows(low, high, IPHONE_INNER, ROW_KEY_WIDTH).length > 1;
      const shown =
        before && core ? keyboardRows(core[0], core[1], IPHONE_INNER, CORE_KEY_WIDTH) : [];
      const entry = tally.get(kind) ?? { all: 0, rowsBefore: 0, oneRow: 0 };
      entry.all++;
      if (before) entry.rowsBefore++;
      if (before && shown.length === 1) entry.oneRow++;
      tally.set(kind, entry);
    }
    // Fünf Töne: Bisher stand jede Frage in zwei Reihen, jetzt jede in einer.
    expect(tally.get('penta')).toMatchObject({ rowsBefore: 100, oneRow: 100 });
    // Lieder Ton für Ton: bisher alle in zwei Reihen, jetzt die meisten in einer.
    const song = tally.get('song');
    expect(song?.rowsBefore).toBe(song?.all);
    expect((song?.oneRow ?? 0) / (song?.all ?? 1)).toBeGreaterThan(0.7);
    // Dur, Moll und Transponieren: ebenso die meisten.
    for (const kind of ['major', 'minor', 'transpose']) {
      const t = tally.get(kind);
      expect((t?.oneRow ?? 0) / (t?.rowsBefore ?? 1), kind).toBeGreaterThan(0.7);
    }
  });
});
