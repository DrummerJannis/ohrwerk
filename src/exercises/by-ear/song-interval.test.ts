import { describe, expect, it } from 'vitest';
import { musicalLength } from '@/audio/plan';
import { createRng } from '@/generators/rng';
import { intervalDef, type IntervalId } from '@/theory/intervals';
import type { KeyRef } from '@/theory/keys';
import {
  againTarget,
  answerPitch,
  FIRST_TARGET,
  intervalTally,
  isRightAnswer,
  levelIntervals,
  makeSnippet,
  passageMusical,
  planRound,
  questionMusical,
  sizeDifference,
  snippetSteps,
  SONG_INTERVAL_LEVELS,
  SONG_INTERVAL_ROUND,
  songTargets,
  stepBetween,
  stepMusical,
  stepPitches,
  TARGET_HOLD,
  type IntervalSnippet,
} from './song-interval';
import type { SongProgress } from './song-progress';
import { songbookKeys, songInKey } from './songbook';
import { requireSong, SONGS } from './songs';

const NONE = new Map<string, SongProgress>();
const D: KeyRef = { tonic: 'D', mode: 'major' };
const semis = (id: IntervalId) => intervalDef(id).semitones;

function target(songId: string, section: number, index: number) {
  const def = requireSong(songId).def;
  const found = songTargets(def, 'octave').find((t) => t.section === section && t.index === index);
  if (!found) throw new Error(`Kein Schritt ${songId} ${String(section)}/${String(index)}`);
  return found;
}

const melodyOf = (m: ReturnType<typeof questionMusical>) =>
  m.notes.filter((n) => n.tag === 'melody').sort((a, b) => a.beat - b.beat);

/** Platz eines Intervalls in der Runde: Die großen Sprünge teilen sich zwei Plätze. */
const slotOf = (id: IntervalId) =>
  id === 'k6' || id === 'g6' ? 'sexte' : id === 'k7' || id === 'r8' ? 'weit' : id;

describe('Intervall im Lied: welche Schritte gefragt werden', () => {
  it('fragt je Auswahl bis zur Terz, bis zur Quinte oder bis zur Oktave', () => {
    expect(SONG_INTERVAL_LEVELS).toEqual(['third', 'fifth', 'octave']);
    expect(levelIntervals('third')).toEqual(['k2', 'g2', 'k3', 'g3']);
    expect(levelIntervals('fifth')).toEqual(['k2', 'g2', 'k3', 'g3', 'r4', 'r5']);
    expect(levelIntervals('octave')).toEqual([
      'k2',
      'g2',
      'k3',
      'g3',
      'r4',
      'r5',
      'k6',
      'g6',
      'k7',
      'r8',
    ]);
  });

  it('kennt Größe und Richtung eines Schritts', () => {
    expect(stepBetween(64, 67)).toEqual({ interval: 'k3', direction: 'up' });
    expect(stepBetween(67, 64)).toEqual({ interval: 'k3', direction: 'down' });
    expect(stepBetween(60, 72)).toEqual({ interval: 'r8', direction: 'up' });
    expect(stepBetween(60, 60)).toEqual({ interval: 'r1', direction: null });
    expect(stepBetween(60, 85)).toBeNull();
  });

  it('fragt nur echte Schritte zu nicht zu kurzen Tönen, nicht ganz am Anfang einer Stelle', () => {
    for (const def of SONGS) {
      const song = requireSong(def.id);
      for (const level of SONG_INTERVAL_LEVELS) {
        const allowed = levelIntervals(level);
        for (const t of songTargets(def, level)) {
          expect(t.index).toBeGreaterThanOrEqual(FIRST_TARGET);
          const start = def.sections.slice(0, t.section).reduce((a, b) => a + b, 0);
          const from = song.notes[start + t.index - 1];
          const to = song.notes[start + t.index];
          if (!from || !to) throw new Error('Ton fehlt');
          expect(to.beats).toBeGreaterThanOrEqual(0.5);
          expect(Math.abs(to.pitch - from.pitch)).toBe(semis(t.interval));
          expect(t.direction).toBe(to.pitch > from.pitch ? 'up' : 'down');
          expect(allowed).toContain(t.interval);
        }
      }
    }
    // Alle meine Entchen: C D E F G G A A A A G. Der wiederholte Ton ist kein Schritt.
    expect(target('entchen', 0, 3)).toMatchObject({ interval: 'k2', direction: 'up' });
    expect(target('entchen', 0, 10)).toMatchObject({ interval: 'g2', direction: 'down' });
    const entchen = songTargets(requireSong('entchen').def, 'third').filter((t) => t.section === 0);
    expect(entchen.map((t) => t.index)).toEqual([2, 3, 4, 6, 10]);
    // Hänschen klein: G E E F D … Der erste Schritt ist zu früh, F D eine kleine Terz abwärts.
    expect(target('haenschen', 0, 4)).toMatchObject({ interval: 'k3', direction: 'down' });
    // Die Oktave bei „Zum Geburtstag“ und die kleine Septime in „Stille Nacht“.
    expect(target('geburtstag', 1, 8)).toMatchObject({ interval: 'r8', direction: 'up' });
    expect(target('stille-nacht', 0, 8)).toMatchObject({ interval: 'k7', direction: 'up' });
  });

  it('findet jedes Intervall der Auswahl in Liedern, die häufigen in vielen', () => {
    for (const id of levelIntervals('octave')) {
      const songs = SONGS.filter((def) =>
        songTargets(def, 'octave').some((t) => t.interval === id),
      );
      expect(songs.length, id).toBeGreaterThan(0);
      if (semis(id) <= 7) expect(songs.length, id).toBeGreaterThanOrEqual(10);
    }
  });
});

describe('Intervall im Lied: eine Runde', () => {
  it('wählt die Plätze gleich oft, nie zweimal denselben hintereinander, aus verschiedenen Liedern', () => {
    for (const level of SONG_INTERVAL_LEVELS) {
      let repeated = 0;
      for (let seed = 1; seed <= 40; seed++) {
        const round = planRound(NONE, level, createRng(seed));
        expect(round).toHaveLength(SONG_INTERVAL_ROUND);
        const slots = round.map((s) => slotOf(s.interval));
        const counts = new Map<string, number>();
        for (const slot of slots) counts.set(slot, (counts.get(slot) ?? 0) + 1);
        const values = [...counts.values()];
        expect(
          Math.max(...values) - Math.min(...values),
          `${level} ${String(seed)}`,
        ).toBeLessThanOrEqual(1);
        expect(counts.size).toBe(new Set(levelIntervals(level).map(slotOf)).size);
        slots.slice(1).forEach((slot, i) => expect(slot).not.toBe(slots[i]));
        for (const s of round) {
          expect(levelIntervals(level)).toContain(s.interval);
          expect(s.key.mode).toBe(requireSong(s.songId).def.mode);
          expect(songbookKeys(s.key.mode)).toContainEqual(s.key);
        }
        const songs = new Set(round.map((s) => s.songId)).size;
        // Die kleine Septime gibt es nur in einem Lied: Selten kommt ein Lied zweimal.
        if (level === 'octave') expect(songs).toBeGreaterThanOrEqual(SONG_INTERVAL_ROUND - 1);
        else expect(songs).toBe(SONG_INTERVAL_ROUND);
        if (songs < SONG_INTERVAL_ROUND) repeated += 1;
        // Tonarten reihum: In acht Stellen kommt keine öfter als zweimal vor.
        const keys = new Map<string, number>();
        for (const s of round) {
          const id = `${s.key.tonic}-${s.key.mode}`;
          keys.set(id, (keys.get(id) ?? 0) + 1);
        }
        expect(Math.max(...keys.values())).toBeLessThanOrEqual(2);
      }
      expect(repeated).toBeLessThanOrEqual(2);
    }
  });

  it('wechselt bei einem Intervall zwischen aufwärts und abwärts', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const round = planRound(NONE, 'third', createRng(seed));
      for (const id of levelIntervals('third')) {
        const directions = round.filter((s) => s.interval === id).map((s) => s.direction);
        expect(directions, `${id} ${String(seed)}`).toHaveLength(2);
        expect(new Set(directions).size).toBe(2);
      }
    }
  });

  it('ist mit demselben Startwert gleich und bevorzugt Lieder, die man übt', () => {
    expect(planRound(NONE, 'fifth', createRng(7))).toEqual(planRound(NONE, 'fifth', createRng(7)));
    const practised = new Map<string, SongProgress>([
      ['jingle', { foundAt: 1, best: { C: 0, G: 1 }, resume: null }],
    ]);
    let jingle = 0;
    let fresh = 0;
    for (let seed = 1; seed <= 200; seed++) {
      if (planRound(practised, 'third', createRng(seed)).some((s) => s.songId === 'jingle'))
        jingle += 1;
      if (planRound(NONE, 'third', createRng(seed)).some((s) => s.songId === 'jingle')) fresh += 1;
    }
    expect(jingle).toBeGreaterThan(fresh);
  });

  it('bringt Schritte wieder, die danebenlagen, wenn ihr Platz dran ist (D-148)', () => {
    const third = target('haenschen', 0, 4);
    const second = target('entchen', 0, 3);
    const octave = target('geburtstag', 1, 8);
    const line = (t: { songId: string; section: number; index: number }) => ({
      songId: t.songId,
      section: t.section,
      note: t.index,
    });
    // Die Oktave gehört nicht zu „bis Terz“, eine Stelle ohne Ton zu keinem Schritt.
    expect(againTarget(line(octave), 'third')).toBeNull();
    expect(againTarget(line(octave), 'octave')).toEqual(octave);
    expect(againTarget({ songId: 'entchen', section: 0 }, 'octave')).toBeNull();
    expect(againTarget({ songId: 'entchen', section: 0, note: 5 }, 'octave')).toBeNull();
    // Mit der Tonart, in der sie danebenlagen: Sie kommen in einer anderen wieder.
    const avoided: Record<string, string> = { haenschen: 'D', entchen: 'F' };
    const again = [line(octave), { ...line(third), key: 'D' }, { ...line(second), key: 'F' }];
    const places = new Set<number>();
    const keys = new Set<string>();
    for (let seed = 1; seed <= 40; seed++) {
      const round = planRound(NONE, 'third', createRng(seed), SONG_INTERVAL_ROUND, again);
      expect(round).toHaveLength(SONG_INTERVAL_ROUND);
      expect(new Set(round.map((s) => s.songId)).size).toBe(SONG_INTERVAL_ROUND);
      // Die Intervalle bleiben ausgewogen und nie zweimal hintereinander.
      const ids = round.map((s) => s.interval);
      const counts = levelIntervals('third').map((id) => ids.filter((x) => x === id).length);
      expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
      ids.slice(1).forEach((id, i) => expect(id).not.toBe(ids[i]));
      const back = round.filter((s) => s.again);
      expect(back.map((s) => [s.songId, s.section, s.target]).sort()).toEqual(
        [
          ['haenschen', third.section, third.index],
          ['entchen', second.section, second.index],
        ].sort(),
      );
      for (const s of back) {
        expect(s.key.tonic).not.toBe(avoided[s.songId]);
        keys.add(s.key.tonic);
      }
      round.forEach((s, i) => {
        if (s.again) places.add(i);
      });
    }
    expect(places.size).toBeGreaterThan(3);
    expect(keys.size).toBeGreaterThan(3);
    expect(planRound(NONE, 'fifth', createRng(11), SONG_INTERVAL_ROUND, [])).toEqual(
      planRound(NONE, 'fifth', createRng(11)),
    );
  });
});

describe('Intervall im Lied: Klang', () => {
  // Hänschen klein in D-Dur: A Fis Fis G E …, gefragt ist G E (kleine Terz abwärts).
  const snippet: IntervalSnippet = makeSnippet(target('haenschen', 0, 4), D);

  it('spielt die Stelle bis zum zweiten Ton des Schritts, der liegen bleibt', () => {
    expect(stepPitches(snippet)).toEqual([67, 64]);
    const music = questionMusical(snippet, { chords: false });
    const melody = melodyOf(music);
    expect(melody).toHaveLength(snippet.target + 1);
    expect(melody[0]?.beat).toBe(0);
    expect(melody.at(-2)?.pitch).toBe(67);
    const last = melody.at(-1);
    expect(last?.pitch).toBe(64);
    expect(last?.beats).toBeGreaterThanOrEqual(TARGET_HOLD);
    expect(musicalLength(music)).toBeCloseTo((last?.beat ?? 0) + (last?.beats ?? 0));
  });

  it('lässt die Begleitung unter dem letzten Ton mit ihm liegen und schneidet danach ab', () => {
    const music = questionMusical(snippet, { chords: true });
    const last = melodyOf(music).at(-1);
    const end = (last?.beat ?? 0) + (last?.beats ?? 0);
    const chords = music.notes.filter((n) => n.tag !== 'melody');
    expect(chords.length).toBeGreaterThan(0);
    for (const n of chords) expect(n.beat + n.beats).toBeLessThanOrEqual(end + 1e-9);
    expect(chords.some((n) => Math.abs(n.beat + n.beats - end) < 1e-9)).toBe(true);
  });

  it('setzt die eigene Antwort als Schritt in dieselbe Richtung ein', () => {
    const [from] = stepPitches(snippet);
    for (const answer of levelIntervals('octave')) {
      expect(answerPitch(snippet, answer)).toBe(from - semis(answer));
    }
    const up = makeSnippet(target('entchen', 0, 3), D);
    expect(answerPitch(up, 'g3')).toBe(stepPitches(up)[0] + 4);
    const yours = melodyOf(
      questionMusical(snippet, { chords: false, pitch: answerPitch(snippet, 'g3') }),
    );
    expect(yours.at(-1)?.pitch).toBe(63);
    expect(yours.slice(0, -1)).toEqual(
      melodyOf(questionMusical(snippet, { chords: false })).slice(0, -1),
    );
  });

  it('spielt die zwei Töne für sich und danach die ganze Stelle', () => {
    const step = stepMusical(snippet);
    expect(step.notes.map((n) => n.pitch)).toEqual([67, 64]);
    expect(step.notes.every((n) => n.tag === 'melody')).toBe(true);
    expect(step.notes[1]?.beats).toBeGreaterThanOrEqual(TARGET_HOLD);
    expect(stepMusical(snippet, { pitch: 63 }).notes.map((n) => n.pitch)).toEqual([67, 63]);
    const passage = passageMusical(snippet, { chords: false });
    expect(passage.notes).toHaveLength(snippet.range.end - snippet.range.start);
    expect(passageMusical(snippet, { chords: true }).notes.length).toBeGreaterThan(
      passage.notes.length,
    );
  });

  it('kennt den Schritt in jeden Ton der Stelle', () => {
    const steps = snippetSteps(snippet);
    expect(steps).toHaveLength(snippet.range.end - snippet.range.start);
    expect(steps[0]).toBeNull();
    expect(steps[1]).toEqual({ interval: 'k3', direction: 'down' });
    expect(steps[2]).toEqual({ interval: 'r1', direction: null });
    expect(steps[snippet.target]).toEqual({ interval: 'k3', direction: 'down' });
    const sk = songInKey(snippet.songId, snippet.key);
    const pitches = sk.notes.slice(snippet.range.start, snippet.range.end);
    steps.forEach((step, i) => {
      if (i === 0) return;
      expect(step).toEqual(stepBetween(pitches[i - 1] ?? 0, pitches[i] ?? 0));
    });
  });
});

describe('Intervall im Lied: Auswertung', () => {
  const snippet = makeSnippet(target('haenschen', 0, 4), D);

  it('wertet nur das richtige Intervall als richtig und misst den Abstand in Halbtönen', () => {
    expect(isRightAnswer(snippet, 'k3')).toBe(true);
    expect(isRightAnswer(snippet, 'g3')).toBe(false);
    expect(sizeDifference(snippet, 'g3')).toBe(1);
    expect(sizeDifference(snippet, 'g2')).toBe(-1);
    expect(sizeDifference(snippet, 'r5')).toBe(4);
  });

  it('zählt Treffer je Intervall, nach Größe', () => {
    const a = makeSnippet(target('haenschen', 0, 4), D);
    const b = makeSnippet(target('entchen', 0, 3), D);
    const c = makeSnippet(target('geburtstag', 1, 8), D);
    const tally = intervalTally([c, a, b, a], ['r8', 'k3', 'g2', 'g3']);
    expect(tally).toEqual([
      { interval: 'k2', right: 0, total: 1 },
      { interval: 'k3', right: 1, total: 2 },
      { interval: 'r8', right: 1, total: 1 },
    ]);
  });
});
