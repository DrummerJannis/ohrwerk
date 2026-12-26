import { describe, expect, it } from 'vitest';
import { createRng } from '@/generators/rng';
import type { KeyRef } from '@/theory/keys';
import type { SongProgress } from './song-progress';
import { songbookKeys, songInKey, songMusical } from './songbook';
import { requireSong, SONGS } from './songs';
import {
  changeableNotes,
  describeChange,
  FIRST_CHANGEABLE,
  isRightAnswer,
  keyChromas,
  makeSnippet,
  nearMiss,
  NO_ERROR_MAX,
  planRound,
  snippetMusical,
  snippetRange,
  snippetStarts,
  songWeight,
  WRONG_NOTE_LEVELS,
  WRONG_NOTE_ROUND,
  wrongNoteLineFits,
  wrongNoteOptions,
  type WrongNoteSnippet,
} from './wrong-note';

const C: KeyRef = { tonic: 'C', mode: 'major' };
const A_MINOR: KeyRef = { tonic: 'A', mode: 'minor' };
const NONE = new Map<string, SongProgress>();

const pcs = (set: Set<number>) => [...set].sort((a, b) => a - b);

describe('Falscher Ton: welche Töne falsch klingen dürfen', () => {
  it('kennt die Töne der Tonart, in Moll mit allen drei Formen', () => {
    expect(pcs(keyChromas(C))).toEqual([0, 2, 4, 5, 7, 9, 11]);
    expect(pcs(keyChromas(A_MINOR))).toEqual([0, 2, 4, 5, 6, 7, 8, 9, 11]);
  });

  it('„Deutlich“: ein Halbton daneben, aber nie ein Ton der Tonart', () => {
    // C D E G A … in C-Dur
    const notes = [60, 62, 64, 67, 69, 71, 72];
    expect(wrongNoteOptions(notes, 2, C, 'clear')).toEqual([63]); // E → Es, nicht F
    expect(wrongNoteOptions(notes, 3, C, 'clear')).toEqual([68, 66]); // G → Gis oder Fis
    expect(wrongNoteOptions(notes, 5, C, 'clear')).toEqual([70]); // H → B, nicht C
    expect(wrongNoteOptions(notes, 6, C, 'clear')).toEqual([73]); // C → Cis, nicht H
  });

  it('„Fein“: der Nachbarton aus der Tonleiter, möglichst nicht der Ton davor oder danach', () => {
    expect(wrongNoteOptions([60, 62, 64, 67], 2, C, 'subtle')).toEqual([65]); // D kommt davor
    expect(wrongNoteOptions([60, 60, 64, 64], 2, C, 'subtle')).toEqual([65, 62]);
    // Beide Nachbarn kommen schon vor: dann doch einer davon.
    expect(wrongNoteOptions([60, 62, 64, 65], 2, C, 'subtle')).toEqual([65, 62]);
  });

  it('die ersten Töne bleiben richtig, ebenso Töne außerhalb der Tonleiter', () => {
    for (let i = 0; i < FIRST_CHANGEABLE; i++) {
      expect(wrongNoteOptions([64, 65, 67], i, C, 'clear')).toEqual([]);
    }
    // gis in a-Moll (harmonisch): bleibt, wie es ist.
    expect(wrongNoteOptions([57, 59, 68], 2, A_MINOR, 'subtle')).toEqual([]);
    // f und g in a-Moll: Ein Halbton daneben liegt noch in einer Moll-Form.
    expect(wrongNoteOptions([57, 59, 65], 2, A_MINOR, 'clear')).toEqual([]);
    expect(wrongNoteOptions([57, 59, 67], 2, A_MINOR, 'clear')).toEqual([]);
    expect(wrongNoteOptions([57, 59, 64], 2, A_MINOR, 'clear')).toEqual([63]); // e → es
  });

  it('jedes Lied hat in jeder Tonart und Stufe eine Stelle mit einem möglichen Fehler', () => {
    for (const def of SONGS) {
      for (const key of songbookKeys(def.mode)) {
        const sk = songInKey(def.id, key);
        for (const level of WRONG_NOTE_LEVELS) {
          const possible = snippetStarts(def).filter(
            (s) => changeableNotes(sk, snippetRange(def, s).range, level).length > 0,
          );
          expect(possible.length, `${def.id} ${key.tonic} ${level}`).toBeGreaterThan(0);
        }
      }
    }
  });
});

describe('Falscher Ton: Stellen', () => {
  it('eine Stelle sind zwei Abschnitte, je einer pro Zeile', () => {
    const def = requireSong('entchen').def; // Abschnitte 6, 5, 5, 6, 5
    expect(snippetStarts(def)).toEqual([0, 1, 2, 3]);
    expect(snippetRange(def, 1)).toEqual({ range: { start: 6, end: 16 }, lines: [5, 5] });
  });

  it('der falsche Ton liegt in der Stelle, ersetzt den richtigen und passt zur Stufe', () => {
    const rng = createRng(7);
    for (const def of SONGS) {
      for (const level of WRONG_NOTE_LEVELS) {
        const key = rng.pick(songbookKeys(def.mode));
        const sk = songInKey(def.id, key);
        for (const section of snippetStarts(def)) {
          const snippet = makeSnippet(def.id, key, section, level, true, rng);
          const length = snippet.range.end - snippet.range.start;
          expect(snippet.lines.reduce((a, b) => a + b, 0)).toBe(length);
          const change = snippet.change;
          if (!change) continue;
          expect(change.index).toBeGreaterThanOrEqual(FIRST_CHANGEABLE);
          expect(change.index).toBeLessThan(length);
          expect(change.from).toBe(sk.notes[snippet.range.start + change.index]);
          const step = Math.abs(change.to - change.from);
          const inKey = keyChromas(key).has(((change.to % 12) + 12) % 12);
          if (level === 'clear') {
            expect(step).toBe(1);
            expect(inKey).toBe(false);
          } else {
            expect(step === 1 || step === 2).toBe(true);
            expect(inKey).toBe(true);
          }
        }
      }
    }
  });

  it('ohne Fehler bleibt die Stelle, wie sie ist', () => {
    const snippet = makeSnippet('jakob', C, 0, 'clear', false, createRng(1));
    expect(snippet.change).toBeNull();
  });
});

describe('Falscher Ton: Runde', () => {
  it('sechs verschiedene Lieder, die erste Stelle mit Fehler, höchstens zwei ohne', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const round = planRound(NONE, seed % 2 ? 'clear' : 'subtle', createRng(seed));
      expect(round).toHaveLength(WRONG_NOTE_ROUND);
      expect(new Set(round.map((s) => s.songId)).size).toBe(WRONG_NOTE_ROUND);
      expect(round[0]?.change).not.toBeNull();
      expect(round.filter((s) => s.change === null).length).toBeLessThanOrEqual(NO_ERROR_MAX);
    }
  });

  it('ohne Übung nur bekannte Kinderlieder (leichte Stufe)', () => {
    for (let seed = 1; seed <= 50; seed++) {
      for (const snippet of planRound(NONE, 'clear', createRng(seed))) {
        expect(requireSong(snippet.songId).def.level).toBe(1);
      }
    }
  });

  it('Lieder, an denen man geübt hat, kommen öfter und auch aus schweren Stufen', () => {
    const memorized: SongProgress = { foundAt: 1, best: { A: 0 }, resume: null };
    const progress = new Map([['elise', memorized]]);
    expect(songWeight(requireSong('elise').def, memorized)).toBe(4);
    expect(songWeight(requireSong('elise').def, undefined)).toBe(0);
    expect(songWeight(requireSong('entchen').def, undefined)).toBe(1);
    let elise = 0;
    for (let seed = 1; seed <= 100; seed++) {
      if (planRound(progress, 'clear', createRng(seed)).some((s) => s.songId === 'elise')) {
        elise += 1;
      }
    }
    expect(elise).toBeGreaterThan(80);
  });

  it('dieselbe Saat ergibt dieselbe Runde', () => {
    expect(planRound(NONE, 'subtle', createRng(42))).toEqual(
      planRound(NONE, 'subtle', createRng(42)),
    );
  });

  it('bringt Stellen wieder, die danebenlagen, nach denselben Regeln wie alle (D-148)', () => {
    const mary = requireSong('mary').def;
    const last = snippetStarts(mary).length;
    expect(wrongNoteLineFits({ songId: 'mary', section: 0 }, 'clear')).toBe(true);
    expect(wrongNoteLineFits({ songId: 'mary', section: last }, 'clear')).toBe(false);
    expect(wrongNoteLineFits({ songId: 'gibtsnicht', section: 0 }, 'clear')).toBe(false);
    // Mit der Tonart, in der sie danebenlagen: Sie kommen in einer anderen wieder, auch wenn es
    // die Originaltonart war (dort passt sonst sicher ein falscher Ton).
    const again = [
      { songId: 'mary', section: last },
      { songId: 'mary', section: 1, key: 'C' },
      { songId: 'jakob', section: 1, key: 'G' },
      { songId: 'entchen', section: 0 },
    ];
    const avoided: Record<string, string> = { mary: 'C', jakob: 'G' };
    const places = new Set<number>();
    const keys = new Set<string>();
    let withError = 0;
    let right = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const level = seed % 2 ? 'clear' : 'subtle';
      const round = planRound(NONE, level, createRng(seed), WRONG_NOTE_ROUND, again);
      expect(round).toHaveLength(WRONG_NOTE_ROUND);
      expect(new Set(round.map((s) => s.songId)).size).toBe(WRONG_NOTE_ROUND);
      expect(round[0]?.change).not.toBeNull();
      expect(round.filter((s) => s.change === null).length).toBeLessThanOrEqual(NO_ERROR_MAX);
      const back = round.filter((s) => s.again);
      expect(back.map((s) => [s.songId, s.section]).sort()).toEqual([
        ['jakob', 1],
        ['mary', 1],
      ]);
      for (const s of back) {
        if (s.change) withError += 1;
        else right += 1;
        expect(s.key.tonic).not.toBe(avoided[s.songId]);
        keys.add(s.key.tonic);
      }
      round.forEach((s, i) => {
        if (s.again) places.add(i);
      });
    }
    expect(places.size).toBeGreaterThan(3);
    expect(keys.size).toBeGreaterThan(3);
    // Meist mit einem neuen falschen Ton, manchmal ganz richtig: Der Hinweis verrät nichts.
    expect(withError).toBeGreaterThan(right);
    expect(right).toBeGreaterThan(0);
    expect(planRound(NONE, 'clear', createRng(9), WRONG_NOTE_ROUND, [])).toEqual(
      planRound(NONE, 'clear', createRng(9)),
    );
  });
});

describe('Falscher Ton: Antwort und Klang', () => {
  const withError: WrongNoteSnippet = {
    songId: 'entchen',
    key: C,
    section: 0,
    lines: [6, 5],
    range: { start: 0, end: 11 },
    change: { index: 4, from: 67, to: 68 },
  };
  const clean: WrongNoteSnippet = { ...withError, change: null };

  it('wertet den Ton oder „alles richtig“ aus, knapp daneben eigens', () => {
    expect(isRightAnswer(withError, 4)).toBe(true);
    expect(isRightAnswer(withError, 3)).toBe(false);
    expect(isRightAnswer(withError, 'none')).toBe(false);
    expect(isRightAnswer(clean, 'none')).toBe(true);
    expect(isRightAnswer(clean, 4)).toBe(false);
    expect(nearMiss(withError, 3)).toBe('early');
    expect(nearMiss(withError, 5)).toBe('late');
    expect(nearMiss(withError, 7)).toBeNull();
    expect(nearMiss(clean, 3)).toBeNull();
  });

  it('der falsche Ton klingt nur in der Fassung mit Fehler, sonst ist alles gleich', () => {
    const sk = songInKey('entchen', C);
    const original = songMusical(sk, withError.range, true);
    const right = snippetMusical(withError, { altered: false, chords: true, lead: false });
    const wrong = snippetMusical(withError, { altered: true, chords: true, lead: false });
    expect(right).toEqual(original);
    const melody = (m: typeof wrong) => m.notes.filter((n) => n.tag === 'melody');
    expect(melody(wrong).map((n) => n.pitch)).toEqual(
      melody(right).map((n, i) => (i === 4 ? 68 : n.pitch)),
    );
    expect(wrong.notes.filter((n) => n.tag !== 'melody')).toEqual(
      right.notes.filter((n) => n.tag !== 'melody'),
    );
  });

  it('ohne Begleitung nur die Melodie; mit `lead` vorher der Tonika-Akkord', () => {
    const bare = snippetMusical(withError, { altered: true, chords: false, lead: false });
    expect(bare.notes.every((n) => n.tag === 'melody')).toBe(true);
    const lead = snippetMusical(withError, { altered: true, chords: false, lead: true });
    const first = lead.notes.find((n) => n.tag === 'melody');
    expect(lead.notes.some((n) => n.tag === 'chord' && n.beat === 0)).toBe(true);
    expect(first?.beat).toBe(2.5);
  });

  it('benennt die Änderung in der Tonart', () => {
    expect(describeChange({ index: 2, from: 64, to: 63 }, C)).toEqual({
      from: 'E',
      to: 'Eb',
      direction: 'down',
      semitones: 1,
    });
    expect(describeChange({ index: 2, from: 67, to: 68 }, C)).toMatchObject({ to: 'G#' });
    // Fein: Nachbarton aus der Tonleiter
    expect(describeChange({ index: 2, from: 64, to: 62 }, C)).toMatchObject({
      to: 'D',
      direction: 'down',
      semitones: 2,
    });
    // A-Dur: h höher heißt c (nicht his); Es-Dur: f tiefer heißt e (nicht fes).
    expect(describeChange({ index: 2, from: 59, to: 60 }, { tonic: 'A', mode: 'major' }).to).toBe(
      'C',
    );
    expect(describeChange({ index: 2, from: 65, to: 64 }, { tonic: 'Eb', mode: 'major' })).toEqual({
      from: 'F',
      to: 'E',
      direction: 'down',
      semitones: 1,
    });
  });
});
