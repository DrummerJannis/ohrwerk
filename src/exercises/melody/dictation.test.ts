import { describe, expect, it } from 'vitest';
import { createRng } from '@/generators/rng';
import { melodyTicks, type MelodyEvent } from '@/theory/melody';
import { midiOf } from '@/theory/pitch';
import { barTicks, meterDef, TPQ } from '@/theory/rhythm';
import type { ExerciseConfig } from '../types';
import { spellInKey } from './notation-input';
import {
  DICTATION_KEYBOARD,
  DICTATION_LEVELS,
  dictationReview,
  melodyDictation,
  melodyDictationItem,
  type MelodyDictationQuestion,
  parseMelodyDictationItem,
  spellingMatters,
} from './dictation';

function config(items: string[], params: ExerciseConfig['params'] = {}): ExerciseConfig {
  return { items, register: 'normal', voices: ['piano'], params };
}

const SEEDS = Array.from({ length: 25 }, (_, i) => 300 + i * 13);

describe('melody.dictation', () => {
  it('jeder Ton liegt auf der Klaviatur der Eingabe (auch am Handy erreichbar)', () => {
    for (const level of DICTATION_LEVELS) {
      for (let seed = 0; seed < 300; seed++) {
        const q = melodyDictation.generate(
          config([melodyDictationItem(level.id)]),
          createRng(seed * 7 + 1),
        );
        for (const voice of q.voices) {
          const { low, high } = DICTATION_KEYBOARD[voice.clef];
          for (const e of voice.melody.events) {
            if (e.pitch === null) continue;
            const midi = midiOf(e.pitch);
            expect(midi, `${level.id} ${voice.clef} ${e.pitch}`).toBeGreaterThanOrEqual(low);
            expect(midi, `${level.id} ${voice.clef} ${e.pitch}`).toBeLessThanOrEqual(high);
          }
        }
      }
    }
  }, 60_000);

  it('jede Stufe erzeugt vollständige Diktate in ihrem Rahmen', () => {
    for (const level of DICTATION_LEVELS) {
      for (const seed of SEEDS) {
        const q = melodyDictation.generate(
          config([melodyDictationItem(level.id)]),
          createRng(seed),
        );
        expect(q.mode).toBe(level.mode);
        expect(q.voices).toHaveLength(level.twoVoices ? 2 : 1);
        const bar = barTicks(meterDef(q.meter));
        for (const v of q.voices) expect(melodyTicks(v.melody)).toBe(level.bars * bar);
        expect(q.voices[0]?.clef).toBe(level.register === 'bass' ? 'bass' : 'treble');
        expect(Math.abs(q.signature)).toBeLessThanOrEqual(level.keys);
        expect(level.modes).toContain(q.key.mode);
        expect(q.starts[0]).toBe(q.voices[0]?.melody.events[0]?.pitch);
        expect(melodyDictation.evaluate(q, melodyDictation.solution(q)).correct).toBe(true);
      }
    }
  });

  it('Karten werden streng gelesen', () => {
    expect(parseMelodyDictationItem('mdict:three')?.id).toBe('three');
    expect(parseMelodyDictationItem('mdict:foo')).toBeNull();
    expect(parseMelodyDictationItem('mdict:three:x')).toBeNull();
  });

  it('ein falscher Ton: falsch, aber mit Teilpunkten; Notenbild markiert den Fehler', () => {
    const q = melodyDictation.example(melodyDictationItem('both'));
    const events = q.voices[0]?.melody.events ?? [];
    const wrong: MelodyEvent[] = events.map((e, i) =>
      i === 1 && e.pitch ? { ...e, pitch: midiOf(e.pitch) > 64 ? 'C4' : 'C6' } : { ...e },
    );
    const result = melodyDictation.evaluate(q, { voices: [wrong] });
    expect(result.correct).toBe(false);
    expect(result.score).toBeGreaterThan(0.8);
    const [review] = dictationReview(q, { voices: [wrong] });
    expect(review?.comparison.pitchRight).toBe(events.length - 1);
    const marks = review?.answer?.bars.flatMap((b) => b.notes.map((n) => n.mark));
    expect(marks?.filter((m) => m === 'wrong')).toHaveLength(1);
  });

  it('nur Tonhöhe: andere Notenwerte sind egal; Parameter überschreiben die Stufe', () => {
    const q = melodyDictation.generate(
      config([melodyDictationItem('three')], { bars: 1 }),
      createRng(4),
    );
    expect(melodyTicks(q.voices[0]!.melody)).toBe(barTicks(meterDef(q.meter)));
    const quarters = (q.voices[0]?.melody.events ?? []).map((e) => ({
      ...e,
      value: 4 as const,
      dots: 0 as const,
    }));
    expect(melodyDictation.evaluate(q, { voices: [quarters] }).correct).toBe(true);
    const both = melodyDictation.generate(
      config([melodyDictationItem('three')], { mode: 'both' }),
      createRng(4),
    );
    expect(both.mode).toBe('both');
  });

  it('nur Rhythmus: beliebige Tonhöhen, Notenbild auf einer Linie', () => {
    const q = melodyDictation.example(melodyDictationItem('rhythm'));
    const events = (q.voices[0]?.melody.events ?? []).map((e) => ({ ...e, pitch: 'B4' }));
    expect(melodyDictation.evaluate(q, { voices: [events] }).correct).toBe(true);
    const [review] = dictationReview(q, { voices: [events] });
    expect(review?.solution.clef).toBe('rhythm');
    const sound = melodyDictation.answerPlayback(q, { voices: [events] });
    const solution = melodyDictation.playback(q).main;
    expect(sound?.notes.map((n) => n.pitch)).toEqual(solution.notes.map((n) => n.pitch));
  });

  it('Abspielen: Kadenz und Anfangston vorweg, dann die Melodie; zweistimmig beide Stimmen', () => {
    const q: MelodyDictationQuestion = melodyDictation.example(melodyDictationItem('twoVoices'));
    const playback = melodyDictation.playback(q);
    const reference = playback.prelude;
    expect(reference?.notes.filter((n) => n.tag === 'start').map((n) => n.pitch)).toEqual(
      q.starts.map(midiOf),
    );
    expect(playback.main.length).toBe(melodyTicks(q.voices[0]!.melody) / TPQ);
    const tags = new Set(playback.main.notes.map((n) => n.tag));
    expect(tags).toEqual(new Set(['v0', 'v1']));
    expect(melodyDictation.evaluate(q, { voices: [q.voices[0]!.melody.events] }).correct).toBe(
      false,
    );
  });
});

describe('Umdeuten nur, wo die Schreibweise offen ist (D-162)', () => {
  function questions(): MelodyDictationQuestion[] {
    const out: MelodyDictationQuestion[] = [];
    for (const level of DICTATION_LEVELS) {
      if (level.mode === 'rhythm') continue;
      for (let seed = 1; seed <= 40; seed++) {
        out.push(
          melodyDictation.generate(
            {
              items: [melodyDictationItem(level.id)],
              voices: ['piano'],
              register: 'normal',
              params: {},
            },
            createRng(seed * 104729),
          ),
        );
      }
    }
    return out;
  }
  const all = questions();

  it('offen mit Wechselnoten, Modulation oder in Moll', () => {
    const levels = new Set(all.filter((q) => spellingMatters(q)).map((q) => q.level));
    for (const id of ['chromatic', 'modulating', 'minorChromatic', 'master', 'minor']) {
      expect(levels.has(id), id).toBe(true);
    }
    for (const id of ['three', 'penta', 'triad', 'scale', 'both', 'keys']) {
      expect(levels.has(id), id).toBe(false);
    }
    expect(all.filter((q) => q.key.mode === 'minor').every((q) => spellingMatters(q))).toBe(true);
  });

  it('sonst schreibt die Klaviatur jeden richtigen Ton schon richtig', () => {
    let notes = 0;
    for (const q of all) {
      if (spellingMatters(q)) continue;
      for (const voice of q.voices) {
        for (const event of voice.melody.events) {
          if (event.pitch === null) continue;
          notes += 1;
          expect(spellInKey(midiOf(event.pitch), q.signature), `${q.level} ${event.pitch}`).toBe(
            event.pitch,
          );
        }
      }
    }
    expect(notes).toBeGreaterThan(1000);
  });
});
