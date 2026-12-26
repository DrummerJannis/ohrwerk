import { describe, expect, it } from 'vitest';
import { musicalLength } from '@/audio/plan';
import type { KeyRef } from '@/theory/keys';
import { evaluateSing, freeTask, perfectAnswer, tonesNeeded, tonesSung } from '../sing/shared';
import type { SingAnswer } from '../types';
import {
  betterSingKey,
  lineMusical,
  linePrompt,
  lineDecided,
  lineTally,
  lineTargets,
  lineTask,
  nextSingLine,
  revealSingLine,
  SING_OVERFLOW_OK,
  singDone,
  singLayout,
  singLine,
  singProgress,
  singResult,
  startSongSing,
} from './song-sing';
import { keySlug, originalKey, songbookKeys, songInKey, songSections } from './songbook';
import { requireSong, SONGS } from './songs';

/** Ohne Messung: mittlere Lage f bis a¹. */
const MID = { low: 53, high: 69 };
const BASS = { low: 40, high: 57 };
const NARROW = { low: 55, high: 64 };
const C: KeyRef = { tonic: 'C', mode: 'major' };
const F: KeyRef = { tonic: 'F', mode: 'major' };

const chroma = (midi: number) => ((midi % 12) + 12) % 12;
const melodyOf = (m: ReturnType<typeof linePrompt>) => m.notes.filter((n) => n.tag === 'melody');

function firstLine(id: string) {
  const line = songSections(requireSong(id).def)[0];
  if (!line) throw new Error(`Keine Zeile in ${id}`);
  return line;
}

describe('Singen im Lied: Lage für die Stimme', () => {
  it('legt das ganze Lied um ganze Oktaven in den Umfang', () => {
    const sk = songInKey('entchen', C);
    expect(singLayout(sk, MID)).toEqual({ octave: 0, overflow: 0 });
    // Eine tiefe Stimme singt eine Oktave tiefer, jede Zeile in derselben Lage.
    const low = singLayout(sk, BASS);
    expect(low).toEqual({ octave: -12, overflow: 0 });
    for (const line of songSections(sk.song.def)) {
      for (const pitch of lineTargets(sk, low, line)) {
        expect(pitch).toBeGreaterThanOrEqual(BASS.low);
        expect(pitch).toBeLessThanOrEqual(BASS.high);
      }
    }
  });

  it('schlägt eine Tonart vor, in der das Lied besser liegt', () => {
    // „Stille Nacht“ umfasst 17 Halbtöne: in C-Dur 5 zu viel, in F-Dur nur einer.
    const def = requireSong('stille-nacht').def;
    expect(singLayout(songInKey(def.id, C), MID).overflow).toBe(5);
    const better = betterSingKey(def, C, MID);
    expect(better && keySlug(better)).toBe('F');
    expect(singLayout(songInKey(def.id, F), MID).overflow).toBe(1);
    // Ein Halbton darüber gilt noch als bequem.
    expect(betterSingKey(def, F, MID)).toBeNull();
    // Passt es schon, gibt es keinen Vorschlag.
    expect(betterSingKey(requireSong('entchen').def, C, MID)).toBeNull();
    // Passt es nirgends besser, auch nicht.
    expect(betterSingKey(requireSong('jakob').def, C, NARROW)).toBeNull();
  });

  it('ein Vorschlag ist immer eine andere Tonart, die besser passt (alle Lieder)', () => {
    for (const def of SONGS) {
      for (const key of songbookKeys(def.mode)) {
        for (const span of [MID, BASS, NARROW]) {
          const here = singLayout(songInKey(def.id, key), span).overflow;
          const better = betterSingKey(def, key, span);
          if (here <= SING_OVERFLOW_OK) expect(better).toBeNull();
          if (!better) continue;
          expect(keySlug(better)).not.toBe(keySlug(key));
          expect(singLayout(songInKey(def.id, better), span).overflow).toBeLessThan(here);
        }
      }
    }
  });
});

describe('Singen im Lied: Vorgabe vor dem Singen', () => {
  const sk = songInKey('entchen', C);
  const layout = singLayout(sk, BASS);
  const line = firstLine('entchen');

  it('Nachsingen spielt die Zeile in der Lage der Stimme, im Rhythmus des Liedes', () => {
    const prompt = linePrompt(sk, layout, line, 'echo', false);
    const melody = melodyOf(prompt);
    expect(melody.map((n) => n.pitch)).toEqual(lineTargets(sk, layout, line));
    expect(melody[0]?.beat).toBe(0);
    const song = sk.song.notes.slice(line.start, line.end);
    expect(melody.map((n) => n.beats)).toEqual(song.map((n) => n.beats));
    expect(musicalLength(prompt)).toBe(musicalLength(lineMusical(sk, layout, line)));
  });

  it('aus dem Kopf klingt nur der erste Ton, etwas länger', () => {
    const prompt = linePrompt(sk, layout, line, 'memory', false);
    expect(prompt.notes).toHaveLength(1);
    expect(prompt.notes[0]).toMatchObject({ beat: 0, beats: 2 });
    expect(prompt.notes[0]?.pitch).toBe(lineTargets(sk, layout, line)[0]);
  });

  it('vor der ersten Zeile steht der Grundakkord, danach erst die Melodie', () => {
    for (const mode of ['echo', 'memory'] as const) {
      const prompt = linePrompt(sk, layout, line, mode, true);
      const chord = prompt.notes.filter((n) => n.tag !== 'melody');
      expect(new Set(chord.map((n) => chroma(n.pitch)))).toEqual(new Set([0, 4, 7]));
      const end = Math.max(...chord.map((n) => n.beat + n.beats));
      for (const note of melodyOf(prompt)) expect(note.beat).toBeGreaterThanOrEqual(end);
      // Der Akkord liegt in mittlerer Lage, auch für eine tiefe Stimme.
      for (const note of chord) expect(note.pitch).toBeGreaterThanOrEqual(36);
    }
    // In Moll ein Molldreiklang.
    const elise = songInKey('elise', originalKey('minor'));
    const minor = linePrompt(elise, singLayout(elise, MID), firstLine('elise'), 'memory', true);
    const tones = minor.notes.filter((n) => n.tag !== 'melody').map((n) => chroma(n.pitch));
    expect(new Set(tones)).toEqual(new Set([9, 0, 4]));
  });
});

describe('Singen im Lied: Aufgabe und Bewertung', () => {
  const answer = (...notes: [number, number, number][]): SingAnswer => ({
    notes: notes.map(([start, end, midi]) => ({ start, end, midi })),
    tolerance: 50,
    octave: false,
  });

  it('frei gesungen, Wiederholungen dürfen in einem Atemzug klingen', () => {
    const targets = [67, 67, 69, 69, 69, 69, 67];
    const task = lineTask(targets);
    expect(task).toMatchObject({ timed: null, showTarget: false, joinRepeats: true });
    expect(task.targets.map((t) => t.midi)).toEqual(targets);
    // Eine Pause beendet das Singen erst nach drei Tönen: G, A, G.
    expect(tonesNeeded(task)).toBe(3);
    expect(tonesNeeded(freeTask(targets))).toBe(7);
    // Abgesetzt gesungen zählen die Wiederholungen nicht doppelt, leicht schief auch nicht.
    const detached = [67.1, 66.8, 69, 69.2, 68.9, 69, 67].map((midi) => ({ midi }));
    expect(tonesSung(task, detached)).toBe(3);
    expect(tonesSung(task, detached.slice(0, 3))).toBe(2);
    expect(tonesSung(freeTask(targets), detached)).toBe(7);
    expect(evaluateSing(task, answer([0, 1, 67], [1.1, 3, 69.2], [3.1, 4, 67]))).toEqual({
      correct: true,
      score: 1,
    });
    // Abgesetzt geht es genauso, und die Lösung im Testmodus ist richtig.
    expect(evaluateSing(task, perfectAnswer(task)).correct).toBe(true);
    // Ein falscher Ton kostet seine ganze Gruppe.
    const sungWrong = answer([0, 1, 67], [1.1, 3, 70], [3.1, 4, 67]);
    const wrong = evaluateSing(task, sungWrong);
    expect(wrong.correct).toBe(false);
    expect(wrong.score).toBeCloseTo(3 / 7, 3);
    // In der Rückmeldung als Töne gezählt, wie man sie singt: 2 von 3.
    expect(lineTally(task, sungWrong)).toEqual({ right: 2, total: 3 });
    expect(lineTally(task, perfectAnswer(task))).toEqual({ right: 3, total: 3 });
    expect(lineTally(task, answer())).toEqual({ right: 0, total: 3 });
  });

  it('eine tiefere Oktave zählt, wenn „Oktave egal“ an ist', () => {
    const task = lineTask([60, 62, 64]);
    const low = answer([0, 0.5, 48], [0.6, 1.1, 50.1], [1.2, 2, 52]);
    expect(evaluateSing(task, low).correct).toBe(false);
    expect(evaluateSing(task, { ...low, octave: true }).correct).toBe(true);
  });
});

describe('Singen im Lied: Durchgang', () => {
  it('zählt, welche Zeilen beim ersten Versuch saßen', () => {
    let s = startSongSing(3, 'echo');
    expect(singProgress(s)).toEqual({ done: 0, total: 3 });
    // Weiter erst nach einem Versuch.
    expect(nextSingLine(s)).toBe(s);
    s = singLine(s, true);
    expect(singProgress(s)).toEqual({ done: 1, total: 3 });
    s = nextSingLine(s);
    s = singLine(s, false);
    s = singLine(s, true);
    expect(s.first).toEqual([true, false, null]);
    expect(s.hit).toEqual([true, true, false]);
    expect(s.tries).toBe(2);
    s = nextSingLine(s);
    expect(s).toMatchObject({ line: 2, tries: 0 });
    s = singLine(s, false);
    s = nextSingLine(s);
    expect(singDone(s)).toBe(true);
    expect(singResult(s)).toEqual({ lines: 3, firstTry: 1, missed: 2 });
    expect(singProgress(s)).toEqual({ done: 3, total: 3 });
    // Danach ändert sich nichts mehr.
    expect(singLine(s, true)).toBe(s);
    expect(nextSingLine(s)).toBe(s);
  });

  it('noch einmal singen ändert den ersten Versuch nicht', () => {
    let s = startSongSing(1, 'memory');
    s = singLine(s, true);
    s = singLine(s, false);
    expect(s.first).toEqual([true]);
    expect(s.hit).toEqual([true]);
    s = nextSingLine(s);
    expect(singResult(s)).toEqual({ lines: 1, firstTry: 1, missed: 0 });
  });

  it('vorgespielt zählt nicht als auf Anhieb, weiter erst nach einem Versuch', () => {
    let s = startSongSing(2, 'memory');
    expect(lineDecided(s)).toBe(false);
    s = revealSingLine(s);
    expect(s.first).toEqual([false, null]);
    expect(s.shown).toEqual([true, false]);
    expect(lineDecided(s)).toBe(true);
    expect(singProgress(s)).toEqual({ done: 0, total: 2 });
    // Noch einmal vorspielen ändert nichts, Weiter geht noch nicht.
    expect(revealSingLine(s)).toBe(s);
    expect(nextSingLine(s)).toBe(s);
    // Danach richtig gesungen: getroffen, aber nicht auf Anhieb.
    s = singLine(s, true);
    expect(s.first).toEqual([false, null]);
    expect(s.hit).toEqual([true, false]);
    s = nextSingLine(s);
    // Nach einem Versuch gibt es nichts mehr vorzuspielen, das zählt.
    s = singLine(s, false);
    expect(revealSingLine(s)).toBe(s);
    s = nextSingLine(s);
    expect(singResult(s)).toEqual({ lines: 2, firstTry: 0, missed: 2 });
    // Gemerkt bleibt nur die vorgespielte Zeile, nicht die nach einem Fehler.
    expect(s.shown).toEqual([true, false]);
    expect(revealSingLine(s)).toBe(s);
    expect(lineDecided(s)).toBe(true);
  });

  it('jede Zeile jedes Liedes ist singbar: Ziele, Vorgabe und ideale Antwort passen', () => {
    for (const def of SONGS) {
      const sk = songInKey(def.id, originalKey(def.mode));
      const layout = singLayout(sk, MID);
      const lines = songSections(def);
      expect(lines.length).toBeGreaterThan(0);
      for (const line of lines) {
        const targets = lineTargets(sk, layout, line);
        expect(targets).toHaveLength(line.end - line.start);
        expect(melodyOf(linePrompt(sk, layout, line, 'echo', false)).map((n) => n.pitch)).toEqual(
          targets,
        );
        const task = lineTask(targets);
        expect(evaluateSing(task, perfectAnswer(task)).correct).toBe(true);
      }
    }
  });
});
