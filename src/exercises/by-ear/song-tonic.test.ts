import { describe, expect, it } from 'vitest';
import { musicalLength } from '@/audio/plan';
import { degreeOfPitch } from '@/exercises/degrees/context';
import { createRng } from '@/generators/rng';
import { melodyDegrees } from './song-degrees';
import type { SongProgress } from './song-progress';
import { snippetRange, snippetStarts } from './song-snippet';
import {
  confirmMusical,
  isRightAnswer,
  makeSnippet,
  optionDegrees,
  optionPitches,
  passageMusical,
  planRound,
  questionMusical,
  SONG_TONIC_ROUND,
  tonicLineFits,
  tonicTally,
  TRY_HOLD,
  tryMusical,
  tryStart,
  type TonicSnippet,
} from './song-tonic';
import { songInKey } from './songbook';
import { requireSong, SONGS } from './songs';

const G = { tonic: 'G', mode: 'major' } as const;
const E_MINOR = { tonic: 'E', mode: 'minor' } as const;

describe('Grundton im Lied (D-146)', () => {
  it('stellt neben den Grundton die Töne, die sich am ehesten wie zu Hause anfühlen', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const three = optionDegrees('three', 'major', createRng(seed));
      expect(three.slice(0, 2)).toEqual(['1', '5']);
      expect(['4', '6']).toContain(three[2]);
    }
    expect(optionDegrees('three', 'minor', createRng(1))).toEqual(['1', 'b3', '5']);
    expect(optionDegrees('five', 'major', createRng(1))).toEqual(['1', '3', '4', '5', '6']);
    expect(optionDegrees('five', 'minor', createRng(1))).toEqual(['1', 'b3', '4', '5', 'b7']);
  });

  it('legt die Töne in eine Oktave um die Melodie, der Grundton mal tief, mal hoch', () => {
    const places = new Set<number>();
    for (let seed = 1; seed <= 60; seed++) {
      const rng = createRng(seed);
      const pitches = optionPitches(67, ['1', '5', '6'], 70, rng);
      expect(Math.max(...pitches) - Math.min(...pitches)).toBeLessThan(12);
      expect(pitches.map((p) => degreeOfPitch(67, p))).toEqual(['1', '5', '6']);
      for (const p of pitches) expect(Math.abs(p - 70)).toBeLessThanOrEqual(8);
      places.add([...pitches].sort((a, b) => a - b).indexOf(pitches[0] ?? 0));
    }
    expect(places).toEqual(new Set([0, 1, 2]));
  });

  it('kennt Stelle, Schluss und Grundton der Auswahl', () => {
    const snippet = makeSnippet('entchen', 3, G, 'three', createRng(4));
    const sk = songInKey('entchen', G);
    expect(snippet.range).toEqual(snippetRange(sk.song.def, 3).range);
    // Die letzte Stelle von „Alle meine Entchen“ endet auf dem Grundton.
    expect(snippet.endsOnTonic).toBe(true);
    expect(makeSnippet('entchen', 0, G, 'three', createRng(4)).endsOnTonic).toBe(false);
    expect([...snippet.options].sort((a, b) => a - b)).toEqual(snippet.options);
    expect(snippet.options.map((p) => degreeOfPitch(sk.tonic, p))).toEqual(snippet.degrees);
    expect(snippet.degrees[snippet.answer]).toBe('1');
    // Die Töne liegen um den letzten Ton der Stelle: Jeder schließt glatt an.
    const last = sk.notes[snippet.range.end - 1] ?? 0;
    for (const p of snippet.options) expect(Math.abs(p - last)).toBeLessThanOrEqual(8);
    expect(isRightAnswer(snippet, snippet.answer)).toBe(true);
    expect(isRightAnswer(snippet, (snippet.answer + 1) % 3)).toBe(false);
    const minor = makeSnippet('greensleeves', 0, E_MINOR, 'five', createRng(2));
    expect(minor.options).toHaveLength(5);
    expect(new Set(minor.degrees)).toEqual(new Set(['1', 'b3', '4', '5', 'b7']));
  });

  it('mischt Stellen mit und ohne Grundton am Schluss, aus verschiedenen Liedern', () => {
    for (let seed = 1; seed <= 40; seed++) {
      for (const level of ['three', 'five'] as const) {
        const round = planRound(new Map(), level, createRng(seed));
        expect(round).toHaveLength(SONG_TONIC_ROUND);
        expect(new Set(round.map((s) => s.songId)).size).toBe(SONG_TONIC_ROUND);
        expect(round.filter((s) => s.endsOnTonic)).toHaveLength(SONG_TONIC_ROUND / 2);
        for (const s of round) {
          expect(s.options).toHaveLength(level === 'three' ? 3 : 5);
          expect(melodyDegrees(s.songId)[s.range.end - 1] === '1').toBe(s.endsOnTonic);
        }
        const keys = new Map<string, number>();
        for (const s of round) {
          const id = `${s.key.tonic}-${s.key.mode}`;
          keys.set(id, (keys.get(id) ?? 0) + 1);
        }
        expect(Math.max(...keys.values())).toBeLessThanOrEqual(2);
      }
    }
  });

  it('ist mit demselben Startwert gleich und bevorzugt Lieder, die man übt', () => {
    expect(planRound(new Map(), 'three', createRng(9))).toEqual(
      planRound(new Map(), 'three', createRng(9)),
    );
    const practised = new Map<string, SongProgress>(
      SONGS.filter((s) => s.id !== 'jingle').map((s) => [
        s.id,
        { foundAt: null, best: {}, resume: null },
      ]),
    );
    practised.set('jingle', { foundAt: 1, best: { C: 0, G: 1 }, resume: null });
    let jingle = 0;
    let first = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const round = planRound(practised, 'three', createRng(seed));
      if (round.some((s) => s.songId === 'jingle')) jingle += 1;
      if (round[0]?.songId === 'jingle') first += 1;
    }
    expect(jingle).toBeGreaterThan(150);
    // Als erste Stelle viel öfter als ein Lied unter 22 (etwa 9 von 200).
    expect(first).toBeGreaterThan(20);
  });

  it('bringt Stellen wieder, die danebenlagen, mit demselben Schluss (D-148)', () => {
    // Je eine Stelle, die auf dem Grundton endet, und eine, die es nicht tut.
    const ends = (songId: string, onTonic: boolean) => {
      const def = requireSong(songId).def;
      const section = snippetStarts(def).find(
        (s) => (melodyDegrees(songId)[snippetRange(def, s).range.end - 1] === '1') === onTonic,
      );
      if (section === undefined) throw new Error(`${songId}: keine passende Stelle`);
      return { songId, section };
    };
    // Mit der Tonart, in der sie danebenlagen: Sie kommen in einer anderen wieder.
    const home = { ...ends('entchen', true), key: 'C' };
    const away = { ...ends('mary', false), key: 'G' };
    expect(tonicLineFits(home)).toBe(true);
    expect(tonicLineFits({ songId: 'mary', section: 99 })).toBe(false);
    const places = new Set<number>();
    const keys = new Set<string>();
    for (let seed = 1; seed <= 40; seed++) {
      const round = planRound(new Map(), 'five', createRng(seed), SONG_TONIC_ROUND, [
        { songId: 'mary', section: 99 },
        home,
        away,
      ]);
      expect(round).toHaveLength(SONG_TONIC_ROUND);
      expect(new Set(round.map((s) => s.songId)).size).toBe(SONG_TONIC_ROUND);
      expect(round.filter((s) => s.endsOnTonic)).toHaveLength(SONG_TONIC_ROUND / 2);
      const back = round.filter((s) => s.again);
      expect(back.map((s) => [s.songId, s.section, s.endsOnTonic]).sort()).toEqual([
        ['entchen', home.section, true],
        ['mary', away.section, false],
      ]);
      for (const s of back) {
        expect(s.key.tonic).not.toBe(s.songId === 'entchen' ? home.key : away.key);
        keys.add(s.key.tonic);
      }
      round.forEach((s, i) => {
        if (s.again) places.add(i);
      });
    }
    expect(places.size).toBeGreaterThan(3);
    expect(keys.size).toBeGreaterThan(3);
    expect(planRound(new Map(), 'three', createRng(4), SONG_TONIC_ROUND, [])).toEqual(
      planRound(new Map(), 'three', createRng(4)),
    );
  });

  it('spielt die Stelle ohne Kadenz und ohne Grundakkord, auf Wunsch begleitet', () => {
    const snippet = makeSnippet('jingle', 1, G, 'three', createRng(3));
    const sk = songInKey('jingle', G);
    const count = snippet.range.end - snippet.range.start;
    const bare = questionMusical(snippet, { chords: false });
    expect(bare.notes.every((n) => n.tag === 'melody')).toBe(true);
    expect(bare.notes).toHaveLength(count);
    expect(bare.notes[0]?.beat).toBe(0);
    expect(bare.notes[0]?.pitch).toBe(sk.notes[snippet.range.start]);
    const full = questionMusical(snippet, { chords: true });
    expect(full.notes.filter((n) => n.tag === 'melody')).toHaveLength(count);
    expect(full.notes.some((n) => n.tag === 'bass' || n.tag === 'chord')).toBe(true);
    expect(Math.min(...full.notes.map((n) => n.beat))).toBe(0);
  });

  it('probiert einen Ton als Schluss nach dem Ende der Stelle aus', () => {
    expect(tryStart({ lines: [6, 5] })).toBe(6);
    expect(tryStart({ lines: [8, 3] })).toBe(0);
    expect(tryStart({ lines: [5, 3, 2] })).toBe(5);
    const snippet = makeSnippet('haenschen', 0, G, 'three', createRng(5));
    for (let choice = 0; choice < snippet.options.length; choice++) {
      const music = tryMusical(snippet, choice, { chords: false });
      const last = music.notes.at(-1);
      expect(last?.tag).toBe('try');
      expect(last?.pitch).toBe(snippet.options[choice]);
      expect(last?.beats).toBe(TRY_HOLD);
      expect(musicalLength(music)).toBe((last?.beat ?? 0) + TRY_HOLD);
      expect(music.notes.filter((n) => n.tag === 'melody')).toHaveLength(
        snippet.range.end - snippet.range.start - tryStart(snippet),
      );
    }
  });

  it('bestätigt die Tonart mit Kadenz und Grundton und spielt die ganze Stelle', () => {
    const snippet = makeSnippet('ode', 2, G, 'three', createRng(6));
    const confirm = confirmMusical(snippet);
    const last = confirm.notes.at(-1);
    expect(last?.pitch).toBe(snippet.options[snippet.answer]);
    expect(confirm.notes.filter((n) => n.tag?.startsWith('c')).length).toBeGreaterThan(6);
    const sk = songInKey('ode', G);
    const bare = passageMusical(snippet, { chords: false });
    // Ohne Begleitung klingt vorher der Grundakkord, dann die Stelle.
    expect(bare.notes.filter((n) => n.tag !== 'melody').map((n) => n.pitch)).toContain(sk.tonic);
    expect(passageMusical(snippet, { chords: true }).notes[0]?.beat).toBe(0);
  });

  it('zählt Treffer nach Schluss der Stelle, in Moll und die Verwechslungen', () => {
    const at = (mode: 'major' | 'minor', degrees: string[], answer: number, endsOnTonic: boolean) =>
      ({
        songId: 'entchen',
        key: { tonic: 'C', mode },
        degrees,
        answer,
        endsOnTonic,
      }) as unknown as TonicSnippet;
    const snippets = [
      at('minor', ['1', 'b3', '5'], 0, false),
      at('major', ['5', '1', '6'], 1, true),
      at('major', ['1', '4', '5'], 0, true),
      at('major', ['4', '5', '1'], 2, false),
      at('minor', ['5', '1', 'b3'], 1, true),
    ];
    const tally = tonicTally(snippets, [1, 1, 2, 1, 0]);
    expect(tally.home).toEqual({ right: 1, total: 3 });
    expect(tally.away).toEqual({ right: 0, total: 2 });
    expect(tally.minor).toEqual({ right: 0, total: 2 });
    expect(tally.mistakes).toEqual([
      { degree: '5', mode: 'major', count: 2 },
      { degree: 'b3', mode: 'minor', count: 1 },
      { degree: '5', mode: 'minor', count: 1 },
    ]);
  });
});
