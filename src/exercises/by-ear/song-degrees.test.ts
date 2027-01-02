import { describe, expect, it } from 'vitest';
import { musicalLength } from '@/audio/plan';
import { degreeOfPitch } from '@/exercises/degrees/context';
import { DIATONIC } from '@/exercises/degrees/items';
import { createRng } from '@/generators/rng';
import type { KeyRef } from '@/theory/keys';
import {
  againTarget,
  answerPitch,
  degreeOfStep,
  degreeTally,
  FIRST_TARGET,
  isRightAnswer,
  levelDegrees,
  makeSnippet,
  melodyDegrees,
  passageMusical,
  planRound,
  questionMusical,
  resolutionOf,
  scaleStep,
  SONG_DEGREES_LEVELS,
  SONG_DEGREES_ROUND,
  songTargets,
  stepDistance,
  TARGET_HOLD,
  targetPitch,
  type DegreeSnippet,
} from './song-degrees';
import type { SongProgress } from './song-progress';
import { snippetSongWeight } from './song-snippet';
import { songbookKeys, songInKey } from './songbook';
import { requireSong, SONGS } from './songs';

const NONE = new Map<string, SongProgress>();
const D: KeyRef = { tonic: 'D', mode: 'major' };

function target(songId: string, section: number, index: number) {
  const def = requireSong(songId).def;
  const found = songTargets(def, 'all').find((t) => t.section === section && t.index === index);
  if (!found) throw new Error(`Kein Ziel ${songId} ${String(section)}/${String(index)}`);
  return found;
}

const melodyOf = (m: ReturnType<typeof questionMusical>) =>
  m.notes.filter((n) => n.tag === 'melody').sort((a, b) => a.beat - b.beat);

describe('Stufen im Lied: welche Stufen gefragt werden', () => {
  it('fragt je Auswahl Grundton, Terz, Quinte oder die ersten fünf oder alle sieben Stufen', () => {
    expect(SONG_DEGREES_LEVELS).toEqual(['triad', 'five', 'all']);
    expect(levelDegrees('triad', 'major')).toEqual(['1', '3', '5']);
    expect(levelDegrees('triad', 'minor')).toEqual(['1', 'b3', '5']);
    expect(levelDegrees('five', 'major')).toEqual(['1', '2', '3', '4', '5']);
    expect(levelDegrees('five', 'minor')).toEqual(['1', '2', 'b3', '4', '5']);
    expect(levelDegrees('all', 'major')).toEqual(DIATONIC.major);
    expect(levelDegrees('all', 'minor')).toEqual(DIATONIC.minor);
  });

  it('kennt die Stufe jedes Tons, in Moll vom Mollgrundton aus', () => {
    // Alle meine Entchen: C D E F G G A A A A G …
    expect(melodyDegrees('entchen').slice(0, 11)).toEqual([
      '1',
      '2',
      '3',
      '4',
      '5',
      '5',
      '6',
      '6',
      '6',
      '6',
      '5',
    ]);
    // Für Elise in a-Moll: E Dis E Dis E H D C A
    expect(melodyDegrees('elise').slice(0, 9)).toEqual([
      '5',
      '#4',
      '5',
      '#4',
      '5',
      '2',
      '4',
      'b3',
      '1',
    ]);
    expect(scaleStep('b3', 'minor')).toBe(2);
    expect(scaleStep('3', 'minor')).toBe(-1);
    expect(scaleStep('7', 'major')).toBe(6);
    expect(degreeOfStep(2, 'minor')).toBe('b3');
    expect(degreeOfStep(6, 'major')).toBe('7');
    expect(degreeOfStep(7, 'major')).toBeNull();
  });

  it('fragt nur leitereigene, nicht zu kurze Töne nach den ersten beiden einer Stelle', () => {
    for (const def of SONGS) {
      const song = requireSong(def.id);
      const degrees = melodyDegrees(def.id);
      for (const level of SONG_DEGREES_LEVELS) {
        const allowed = levelDegrees(level, def.mode);
        for (const t of songTargets(def, level)) {
          expect(t.index).toBeGreaterThanOrEqual(FIRST_TARGET);
          const start = def.sections.slice(0, t.section).reduce((a, b) => a + b, 0);
          expect(degrees[start + t.index]).toBe(t.degree);
          expect(song.notes[start + t.index]?.beats).toBeGreaterThanOrEqual(0.5);
          expect(allowed).toContain(t.degree);
          expect(t.step).toBe(scaleStep(t.degree, def.mode));
        }
      }
    }
    // Für Elise: weder Dis (♯4) noch Gis (die erhöhte 7) wird gefragt.
    const elise = songTargets(requireSong('elise').def, 'all').map((t) => t.degree);
    expect(elise).not.toContain('#4');
    expect(elise).not.toContain('7');
    expect(elise.length).toBeGreaterThan(0);
  });

  it('findet für jede Stufe Lieder, auch ohne Fortschritt im Liederbuch', () => {
    for (const mode of ['major', 'minor'] as const) {
      for (const degree of levelDegrees('all', mode)) {
        const songs = SONGS.filter(
          (def) => def.mode === mode && songTargets(def, 'all').some((t) => t.degree === degree),
        );
        expect(songs.length, `${mode} ${degree}`).toBeGreaterThan(0);
      }
    }
  });
});

describe('Stufen im Lied: eine Runde', () => {
  it('wählt jede Stufe gleich oft, nie zweimal dieselbe hintereinander, aus verschiedenen Liedern', () => {
    for (const level of SONG_DEGREES_LEVELS) {
      for (let seed = 1; seed <= 40; seed++) {
        const round = planRound(NONE, level, createRng(seed));
        expect(round).toHaveLength(SONG_DEGREES_ROUND);
        const steps = round.map((s) => scaleStep(s.degree, s.key.mode));
        const counts = new Map<number, number>();
        for (const step of steps) counts.set(step, (counts.get(step) ?? 0) + 1);
        const values = [...counts.values()];
        expect(
          Math.max(...values) - Math.min(...values),
          `${level} ${String(seed)}`,
        ).toBeLessThanOrEqual(1);
        steps.slice(1).forEach((step, i) => expect(step).not.toBe(steps[i]));
        expect(new Set(round.map((s) => s.songId)).size).toBe(SONG_DEGREES_ROUND);
        // Tonarten reihum: In acht Stellen kommt keine öfter als zweimal vor.
        const keys = new Map<string, number>();
        for (const s of round) {
          const id = `${s.key.tonic}-${s.key.mode}`;
          keys.set(id, (keys.get(id) ?? 0) + 1);
        }
        expect(Math.max(...keys.values())).toBeLessThanOrEqual(2);
      }
    }
  });

  it('bleibt bei „1 3 5“ bei Grundton, Terz und Quinte, auch in Moll', () => {
    for (let seed = 1; seed <= 30; seed++) {
      for (const s of planRound(NONE, 'triad', createRng(seed))) {
        expect(levelDegrees('triad', s.key.mode)).toContain(s.degree);
        expect(s.key.mode).toBe(requireSong(s.songId).def.mode);
        expect(songbookKeys(s.key.mode)).toContainEqual(s.key);
      }
    }
  });

  it('ist mit demselben Startwert gleich und bevorzugt Lieder, die man übt', () => {
    expect(planRound(NONE, 'five', createRng(7))).toEqual(planRound(NONE, 'five', createRng(7)));
    expect(snippetSongWeight(undefined)).toBe(1);
    const practised = new Map<string, SongProgress>([
      ['jingle', { foundAt: 1, best: { C: 0, G: 1 }, resume: null }],
    ]);
    expect(snippetSongWeight(practised.get('jingle'))).toBe(4);
    let jingle = 0;
    let fresh = 0;
    for (let seed = 1; seed <= 200; seed++) {
      if (planRound(practised, 'triad', createRng(seed)).some((s) => s.songId === 'jingle'))
        jingle += 1;
      if (planRound(NONE, 'triad', createRng(seed)).some((s) => s.songId === 'jingle')) fresh += 1;
    }
    expect(jingle).toBeGreaterThan(fresh);
    // 400 geplante Runden: auf GitHub gut drei Sekunden, nah an der Grenze von fünf.
  }, 15_000);

  it('bringt gefragte Töne wieder, die danebenlagen, wenn ihre Stufe dran ist (D-148)', () => {
    const [fifth] = songTargets(requireSong('entchen').def, 'triad').filter((t) => t.step === 4);
    const [third] = songTargets(requireSong('mary').def, 'triad').filter((t) => t.step === 2);
    const [fourth] = songTargets(requireSong('jakob').def, 'all').filter((t) => t.step === 3);
    if (!fifth || !third || !fourth) throw new Error('Ziele fehlen');
    const line = (t: { songId: string; section: number; index: number }) => ({
      songId: t.songId,
      section: t.section,
      note: t.index,
    });
    // Die Quarte gehört nicht zu „1 3 5“, ein Ton ohne Nummer zu keiner Stelle.
    expect(againTarget(line(fourth), 'triad')).toBeNull();
    expect(againTarget(line(fourth), 'all')).toEqual(fourth);
    expect(againTarget({ songId: 'entchen', section: 0 }, 'all')).toBeNull();
    // Mit der Tonart, in der sie danebenlagen: Sie kommen in einer anderen wieder.
    const avoided: Record<string, string> = { entchen: 'D', mary: 'F' };
    const again = [line(fourth), { ...line(fifth), key: 'D' }, { ...line(third), key: 'F' }];
    const places = new Set<number>();
    const keys = new Set<string>();
    for (let seed = 1; seed <= 40; seed++) {
      const round = planRound(NONE, 'triad', createRng(seed), SONG_DEGREES_ROUND, again);
      expect(round).toHaveLength(SONG_DEGREES_ROUND);
      expect(new Set(round.map((s) => s.songId)).size).toBe(SONG_DEGREES_ROUND);
      // Die Stufen bleiben ausgewogen und nie zweimal hintereinander.
      const steps = round.map((s) => scaleStep(s.degree, s.key.mode));
      const counts = [0, 2, 4].map((step) => steps.filter((x) => x === step).length);
      expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
      steps.slice(1).forEach((step, i) => expect(step).not.toBe(steps[i]));
      const back = round.filter((s) => s.again);
      expect(back.map((s) => [s.songId, s.section, s.target]).sort()).toEqual(
        [
          ['entchen', fifth.section, fifth.index],
          ['mary', third.section, third.index],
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
    expect(planRound(NONE, 'five', createRng(11), SONG_DEGREES_ROUND, [])).toEqual(
      planRound(NONE, 'five', createRng(11)),
    );
  });

  it('legt die Kadenz fest, damit jede Wiederholung gleich klingt', () => {
    const snippet = makeSnippet(target('entchen', 0, 4), D, createRng(3));
    expect(snippet.cadence.length).toBeGreaterThanOrEqual(3);
    expect(snippet.degree).toBe('5');
    expect(snippet.lines).toEqual([6, 5]);
    expect(questionMusical(snippet, { chords: false })).toEqual(
      questionMusical(snippet, { chords: false }),
    );
  });
});

describe('Stufen im Lied: Klang', () => {
  // Entchen in D-Dur, gefragt ist das zweite G (hier: A), Ton 6 der ersten Zeile.
  const snippet: DegreeSnippet = makeSnippet(target('entchen', 0, 5), D, createRng(5));

  it('spielt Kadenz und Stelle bis zum gefragten Ton, der liegen bleibt', () => {
    const music = questionMusical(snippet, { chords: false });
    const melody = melodyOf(music);
    expect(melody).toHaveLength(snippet.target + 1);
    const cadenceEnd = Math.max(
      ...music.notes.filter((n) => n.tag?.startsWith('c')).map((n) => n.beat + n.beats),
    );
    expect(melody[0]?.beat).toBeGreaterThan(cadenceEnd);
    const last = melody.at(-1);
    expect(last?.pitch).toBe(targetPitch(snippet));
    expect(last?.beats).toBeGreaterThanOrEqual(TARGET_HOLD);
    expect(musicalLength(music)).toBeCloseTo((last?.beat ?? 0) + (last?.beats ?? 0));
    // Ohne Kadenz (zweites Mal im Vergleich): nur die Stelle, ab Schlag 0.
    const bare = questionMusical(snippet, { chords: false, cadence: false });
    expect(bare.notes.every((n) => n.tag === 'melody')).toBe(true);
    expect(melodyOf(bare)[0]?.beat).toBe(0);
    const sk = songInKey(snippet.songId, snippet.key);
    expect(degreeOfPitch(sk.tonic, targetPitch(snippet))).toBe('5');
  });

  it('lässt die Begleitung unter dem letzten Ton mit ihm liegen und schneidet danach ab', () => {
    const music = questionMusical(snippet, { chords: true });
    const melody = melodyOf(music);
    const last = melody.at(-1);
    const end = (last?.beat ?? 0) + (last?.beats ?? 0);
    const chords = music.notes.filter((n) => n.tag === 'chord' || n.tag === 'bass');
    expect(chords.length).toBeGreaterThan(0);
    for (const n of chords) expect(n.beat + n.beats).toBeLessThanOrEqual(end + 1e-9);
    expect(chords.some((n) => Math.abs(n.beat + n.beats - end) < 1e-9)).toBe(true);
  });

  it('setzt die eigene Antwort an die Stelle des gefragten Tons, in der Lage daneben', () => {
    const sk = songInKey(snippet.songId, snippet.key);
    for (const answer of levelDegrees('all', 'major')) {
      const pitch = answerPitch(snippet, answer);
      expect(degreeOfPitch(sk.tonic, pitch)).toBe(answer);
      expect(Math.abs(pitch - targetPitch(snippet))).toBeLessThanOrEqual(6);
    }
    const yours = melodyOf(
      questionMusical(snippet, { chords: false, pitch: answerPitch(snippet, '3') }),
    );
    expect(degreeOfPitch(sk.tonic, yours.at(-1)?.pitch ?? 0)).toBe('3');
    expect(yours.slice(0, -1)).toEqual(
      melodyOf(questionMusical(snippet, { chords: false })).slice(0, -1),
    );
  });

  it('löst den gefragten Ton zum Grundton auf und spielt danach die ganze Stelle', () => {
    const sk = songInKey(snippet.songId, snippet.key);
    const resolution = resolutionOf(snippet).notes;
    expect(resolution[0]?.pitch).toBe(targetPitch(snippet));
    expect(degreeOfPitch(sk.tonic, resolution.at(-1)?.pitch ?? 0)).toBe('1');
    const passage = passageMusical(snippet, { chords: false });
    expect(passage.notes.filter((n) => n.tag === 'melody')).toHaveLength(
      snippet.range.end - snippet.range.start,
    );
    // Ohne Begleitung klingt vorher der Grundakkord.
    expect(passage.notes.some((n) => n.tag !== 'melody' && n.beat === 0)).toBe(true);
  });
});

describe('Stufen im Lied: Auswertung', () => {
  const snippet = makeSnippet(target('entchen', 0, 4), D, createRng(1));

  it('wertet nur die richtige Stufe als richtig und misst den Abstand in der Tonleiter', () => {
    expect(isRightAnswer(snippet, '5')).toBe(true);
    expect(isRightAnswer(snippet, '4')).toBe(false);
    expect(stepDistance(snippet, '4')).toBe(1);
    expect(stepDistance(snippet, '1')).toBe(3);
    expect(stepDistance({ degree: '1', key: D }, '7')).toBe(1);
    expect(stepDistance(snippet, 'b3')).toBeNull();
  });

  it('zählt Treffer je Stufe, Dur vor Moll, in der Reihenfolge der Tonleiter', () => {
    const a = makeSnippet(target('entchen', 0, 4), D, createRng(1));
    const b = makeSnippet(target('entchen', 0, 2), D, createRng(2));
    const minor = songTargets(requireSong('sailor').def, 'all').find((t) => t.degree === '5');
    if (!minor) throw new Error('Kein Ziel');
    const c = makeSnippet(minor, { tonic: 'A', mode: 'minor' }, createRng(3));
    const tally = degreeTally([a, b, a, c], ['5', '4', '1', '5']);
    expect(tally).toEqual([
      { degree: '3', mode: 'major', right: 0, total: 1 },
      { degree: '5', mode: 'major', right: 1, total: 2 },
      { degree: '5', mode: 'minor', right: 1, total: 1 },
    ]);
  });
});
