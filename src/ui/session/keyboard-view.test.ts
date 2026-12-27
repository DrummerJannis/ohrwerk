import { describe, expect, it } from 'vitest';
import { BASS_DROP } from '@/exercises/by-ear/accompany';
import { byEarBass } from '@/exercises/by-ear/bass';
import { byEarChords } from '@/exercises/by-ear/chords';
import { byEarMelody, parseMelodyItem, type MelodyQuestion } from '@/exercises/by-ear/melody';
import { chordPlay } from '@/exercises/chords/play';
import { intervalPlay, type PlayQuestion } from '@/exercises/intervals/play';
import {
  DICTATION_KEYBOARD,
  DICTATION_LEVELS,
  melodyDictation,
  melodyDictationItem,
  type MelodyDictationQuestion,
} from '@/exercises/melody/dictation';
import { parseFindItem, pitchFindNote } from '@/exercises/pitch/find-note';
import { theoryKeys } from '@/exercises/theory/keys';
import type { BaseQuestion, ExerciseConfig, ExerciseId, ExerciseLogic } from '@/exercises/types';
import { createRng } from '@/generators/rng';
import { midiOf } from '@/theory/pitch';
import { CORE_KEY_WIDTH, keyboardRows, ROW_KEY_WIDTH } from '@/ui/components/keyboard-rows';
import type { NoteNames } from '@/ui/hooks/useNoteNames';
import {
  dictationCore,
  handsViews,
  keyboardSpan,
  keyboardViewOf,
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
/** Dasselbe bei 390 px (die meisten anderen iPhones). */
const SMALL_INNER = 340;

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

/** Alle Fragen einer Übung: jede Karte mit zehn Würfen. */
function questionsOf<Q extends BaseQuestion, A>(logic: ExerciseLogic<Q, A>): Q[] {
  return logic
    .allItems()
    .flatMap((item) =>
      Array.from({ length: 10 }, (_, i) => logic.generate(config(item), createRng(i + 1))),
    );
}

interface KeyboardCase {
  id: ExerciseId;
  q: BaseQuestion;
  /** Was die Frage vorgibt. */
  given: string;
  /** Was gesucht ist. */
  answer: string;
}

/** Alle Klaviatur-Fragen der Lektionen außer Melodien (die regelt D-158). */
function keyboardCases(): KeyboardCase[] {
  return [
    ...questionsOf(intervalPlay).map((q) => ({
      id: 'interval.play' as const,
      q,
      given: `${String(q.start)} ${q.direction}`,
      answer: String(q.target),
    })),
    ...questionsOf(pitchFindNote).map((q) => ({
      id: 'pitch.findNote' as const,
      q,
      given: `${parseFindItem(q.item)?.kind ?? ''} ${String(q.reference)}`,
      answer: String(q.target),
    })),
    ...questionsOf(theoryKeys).map((q) => ({
      id: 'theory.keys' as const,
      q,
      given: `${q.kind} ${String(q.root)} ${q.marked.join(' ')}`,
      answer: `${String(q.target)} ${String(q.answer)}`,
    })),
    ...questionsOf(chordPlay).map((q) => ({
      id: 'chord.play' as const,
      q,
      given: String(q.root),
      answer: q.type,
    })),
    ...questionsOf(byEarBass).map((q) => ({
      id: 'byEar.bass' as const,
      q,
      given: String(q.tonic),
      answer: q.bass.join(' '),
    })),
    ...questionsOf(byEarChords).map((q) => ({
      id: 'byEar.chords' as const,
      q,
      given: String(q.tonic),
      answer: q.tokens.join(' '),
    })),
  ];
}

function viewOf({ id, q }: KeyboardCase): KeyboardView {
  const view = keyboardViewOf(id, q, names);
  if (!view) throw new Error(`Keine Klaviatur: ${id}`);
  return view;
}

describe('Klaviatur-Fragen am Handy in einer Reihe (D-160)', () => {
  const cases = keyboardCases();

  it('jede Frage hat einen Kernbereich mit allen vorgegebenen und gesuchten Tasten', () => {
    for (const c of cases) {
      const label = `${c.id} ${c.q.item}`;
      const view = viewOf(c);
      const { low, high, core } = keyboardSpan(view);
      // Ton finden mit freiem Bezugston: Das Ziel liegt darüber oder darunter, also beides.
      if (c.id === 'pitch.findNote' && parseFindItem(c.q.item)?.kind === 'free') {
        expect(core, label).toBeNull();
        continue;
      }
      expect(core, label).not.toBeNull();
      if (!core) continue;
      expect(core[0], label).toBeGreaterThanOrEqual(low);
      expect(core[1], label).toBeLessThanOrEqual(high);
      const keys = [...(view.root === null ? [] : [view.root]), ...view.marked, ...view.targets];
      for (const key of keys) {
        expect(key, label).toBeGreaterThanOrEqual(core[0]);
        expect(key, label).toBeLessThanOrEqual(core[1]);
      }
      // Wo nur die Tonklasse zählt, steht jede Tonklasse darauf.
      if (view.matchBy === 'pitchClass') expect(core[1] - core[0], label).toBeGreaterThan(11);
    }
  });

  it('am iPhone bräuchte jede Frage zwei Reihen, ihr Kernbereich passt in eine', () => {
    for (const c of cases) {
      const { low, high, core } = keyboardSpan(viewOf(c));
      if (!core) continue;
      for (const inner of [IPHONE_INNER, SMALL_INNER]) {
        const label = `${c.id} ${c.q.item} bei ${String(inner)} px`;
        expect(keyboardRows(low, high, inner, ROW_KEY_WIDTH).length, label).toBeGreaterThan(1);
        expect(keyboardRows(core[0], core[1], inner, CORE_KEY_WIDTH), label).toHaveLength(1);
      }
    }
  });

  it('nachspielen: nur die gefragte Richtung, ein Halbton zu weit ist noch darauf', () => {
    for (const c of cases) {
      if (c.id !== 'interval.play') continue;
      const view = viewOf(c);
      const { core } = keyboardSpan(view);
      const start = view.root ?? 0;
      const target = view.targets[0] ?? 0;
      if (!core) throw new Error('kein Kernbereich');
      const up = (c.q as PlayQuestion).direction === 'up';
      // Der Startton steht am Rand (bei einer schwarzen Taste die weiße daneben).
      expect(up ? start - core[0] : core[1] - start, c.q.item).toBeLessThanOrEqual(1);
      expect(up ? target + 1 : target - 1, c.q.item).toBeGreaterThanOrEqual(core[0]);
      expect(up ? target + 1 : target - 1, c.q.item).toBeLessThanOrEqual(core[1]);
    }
  });

  it('Fragen mit denselben Vorgaben zeigen dieselben Tasten: Die Klaviatur verrät nichts', () => {
    const shown = new Map<string, string>();
    const answers = new Map<string, Set<string>>();
    for (const c of cases) {
      const key = `${c.id} ${c.given}`;
      const span = JSON.stringify(keyboardSpan(viewOf(c)));
      const before = shown.get(key);
      if (before === undefined) shown.set(key, span);
      else expect(span, key).toBe(before);
      answers.set(key, (answers.get(key) ?? new Set<string>()).add(c.answer));
    }
    // Jede Übung hat Gruppen mit verschiedenen Antworten, sonst prüfte der Test nichts.
    for (const id of new Set(cases.map((c) => c.id))) {
      const mixed = [...answers].filter(([key, set]) => key.startsWith(`${id} `) && set.size > 1);
      expect(mixed.length, id).toBeGreaterThan(0);
    }
  });

  it('zwei Hände: links die ganze Basslage, gleich für jede Basslinie', () => {
    for (const { q } of melodyQuestions()) {
      if (!q.bass) continue;
      const { bass } = handsViews(q);
      expect([bass.low, bass.high], q.item).toEqual([q.tonic - BASS_DROP, q.tonic - 8]);
      for (const n of q.bass) {
        expect(n, q.item).toBeGreaterThanOrEqual(bass.low);
        expect(n, q.item).toBeLessThanOrEqual(bass.high);
      }
    }
  });
});

describe('Melodiediktat am Handy: Klaviatur nur, wo die Melodie liegen kann (D-162)', () => {
  /** Jede Stufe mit Tonhöhen, je 60 Würfe: so oft, wie es Tonarten und Lagen braucht. */
  function dictations(): { level: string; q: MelodyDictationQuestion }[] {
    const out: { level: string; q: MelodyDictationQuestion }[] = [];
    for (const level of DICTATION_LEVELS) {
      if (level.mode === 'rhythm') continue;
      for (let seed = 1; seed <= 60; seed++) {
        const q = melodyDictation.generate(
          {
            items: [melodyDictationItem(level.id)],
            voices: ['piano'],
            register: 'normal',
            params: {},
          },
          createRng(seed * 7919),
        );
        out.push({ level: level.id, q });
      }
    }
    return out;
  }
  const cases = dictations();

  function spanOf(q: MelodyDictationQuestion, voice: number) {
    const clef = q.voices[voice]?.clef ?? 'treble';
    const core = dictationCore(q, voice);
    return keyboardSpan({
      ...DICTATION_KEYBOARD[clef],
      root: null,
      marked: [],
      targets: [],
      matchBy: 'pitch',
      hint: null,
      labels: 'c',
      ...(core ? { core } : {}),
    });
  }

  it('jeder Ton der Oberstimme liegt im Kernbereich, auch Wechselnoten und Leittöne', () => {
    let chromatic = 0;
    for (const { level, q } of cases) {
      const { low, high, core } = spanOf(q, 0);
      const label = `${level} ${q.key.tonic} ${q.starts[0] ?? ''}`;
      expect(core, label).not.toBeNull();
      if (!core) continue;
      expect(core[0], label).toBeGreaterThanOrEqual(low);
      expect(core[1], label).toBeLessThanOrEqual(high);
      expect(core[1] - core[0], label).toBeGreaterThanOrEqual(12);
      for (const event of q.voices[0]?.melody.events ?? []) {
        if (event.pitch === null) continue;
        const midi = midiOf(event.pitch);
        if (/#|b/.test(event.pitch.slice(1))) chromatic += 1;
        expect(midi, `${label} ${event.pitch}`).toBeGreaterThanOrEqual(core[0]);
        expect(midi, `${label} ${event.pitch}`).toBeLessThanOrEqual(core[1]);
      }
    }
    // Es kamen Töne mit Versetzungszeichen vor, sonst prüfte der Test die Ränder nicht.
    expect(chromatic).toBeGreaterThan(0);
  });

  it('die Unterstimme behält die ganze Klaviatur', () => {
    const two = cases.filter(({ q }) => q.voices.length > 1);
    expect(two.length).toBeGreaterThan(0);
    for (const { q } of two) expect(dictationCore(q, 1)).toBeUndefined();
  });

  it('drei und fünf Töne: eine Reihe an beiden iPhones, vorher zwei oder drei', () => {
    for (const { level, q } of cases) {
      if (level !== 'three' && level !== 'penta') continue;
      const { low, high, core } = spanOf(q, 0);
      if (!core) throw new Error('kein Kernbereich');
      for (const inner of [IPHONE_INNER, SMALL_INNER]) {
        expect(keyboardRows(low, high, inner, ROW_KEY_WIDTH).length, level).toBeGreaterThan(1);
        expect(keyboardRows(core[0], core[1], inner, CORE_KEY_WIDTH), level).toHaveLength(1);
      }
    }
  });

  it('gleiche Vorgaben, gleiche Tasten: Die Klaviatur verrät nichts über die Melodie', () => {
    const shown = new Map<string, string>();
    const melodies = new Map<string, Set<string>>();
    for (const { level, q } of cases) {
      const given = `${level} ${q.key.tonic} ${q.key.mode} ${q.starts[0] ?? ''}`;
      const span = JSON.stringify(spanOf(q, 0));
      const before = shown.get(given);
      if (before === undefined) shown.set(given, span);
      else expect(span, given).toBe(before);
      const melody = JSON.stringify(q.voices[0]?.melody.events.map((e) => e.pitch));
      melodies.set(given, (melodies.get(given) ?? new Set<string>()).add(melody));
    }
    // Viele Gruppen haben verschiedene Melodien, sonst prüfte der Test nichts.
    expect([...melodies.values()].filter((set) => set.size > 1).length).toBeGreaterThan(20);
  });
});
