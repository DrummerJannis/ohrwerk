import { describe, expect, it } from 'vitest';
import { musicalLength } from '@/audio/plan';
import { createRng } from '@/generators/rng';
import type { KeyRef } from '@/theory/keys';
import type { SongProgress } from './song-progress';
import {
  againFits,
  choiceSnippet,
  DIFFERENCE_GAP,
  differenceMusical,
  isRightAnswer,
  makeSnippet,
  passageMusical,
  pickChoices,
  PITCHES_TEMPO,
  placeStarts,
  planRound,
  questionMusical,
  questionTempo,
  retimed,
  rhythmPitch,
  wholeSongMusical,
  roundScore,
  SONG_WHICH_PLACES,
  SONG_WHICH_ROUND,
  SONG_WHICH_SOUNDS,
  WHICH_CHOICES,
  whichSong,
  type WhichSnippet,
} from './song-which';
import { songInKey, songMusical } from './songbook';
import { requireSong, SONGS } from './songs';

const NONE = new Map<string, SongProgress>();
const G: KeyRef = { tonic: 'G', mode: 'major' };
const even = () => 1;

const melodyOf = (m: ReturnType<typeof questionMusical>) =>
  m.notes.filter((n) => n.tag === 'melody').sort((a, b) => a.beat - b.beat);

describe('Welches Lied?: Stellen und Lieder zur Wahl', () => {
  it('kennt drei Klänge und zwei Orte im Lied', () => {
    expect(SONG_WHICH_SOUNDS).toEqual(['melody', 'pitches', 'rhythm']);
    expect(SONG_WHICH_PLACES).toEqual(['start', 'middle']);
  });

  it('beginnt am Anfang mit dem ersten Abschnitt, mittendrin mit einem späteren', () => {
    for (const def of SONGS) {
      expect(placeStarts(def, 'start')).toEqual([0]);
      const middle = placeStarts(def, 'middle');
      // Jedes Lied lässt sich auch mittendrin fragen, und danach folgt noch ein Abschnitt.
      expect(middle.length).toBeGreaterThan(0);
      for (const section of middle) {
        expect(section).toBeGreaterThan(0);
        expect(section + 1).toBeLessThan(def.sections.length);
      }
    }
    // Zwei Abschnitte je Stelle, ein Abschnitt je Zeile: Bruder Jakob (8, 6, 6, 6, 6).
    const start = makeSnippet('jakob', 0, G, []);
    expect(start.range).toEqual({ start: 0, end: 14 });
    expect(start.lines).toEqual([8, 6]);
    expect(makeSnippet('jakob', 2, G, []).range).toEqual({ start: 14, end: 26 });
  });

  it('stellt vier verschiedene Lieder zur Wahl, das richtige an wechselnden Plätzen', () => {
    const target = requireSong('entchen').def;
    const places = new Set<number>();
    for (let seed = 1; seed <= 40; seed++) {
      for (const sound of SONG_WHICH_SOUNDS) {
        const choices = pickChoices(target, sound, even, createRng(seed));
        expect(choices).toHaveLength(WHICH_CHOICES);
        expect(new Set(choices).size).toBe(WHICH_CHOICES);
        expect(choices).toContain('entchen');
        places.add(choices.indexOf('entchen'));
      }
    }
    expect(places.size).toBe(WHICH_CHOICES);
  });

  it('wählt andere Lieder, die dem richtigen gleichen, wo man es hört', () => {
    const def = (id: string) => requireSong(id).def;
    for (let seed = 1; seed <= 30; seed++) {
      // Nur Rhythmus: derselbe Takt (der 3/4-Takt hat genug Lieder).
      const rhythm = pickChoices(def('kuckuck'), 'rhythm', even, createRng(seed));
      expect(rhythm.every((id) => def(id).meter === '3/4')).toBe(true);
      // Nur Töne: dasselbe Tongeschlecht; Moll gibt es nur dreimal, dann kommt ein Dur-Lied dazu.
      const pitches = pickChoices(def('greensleeves'), 'pitches', even, createRng(seed));
      expect(pitches.filter((id) => def(id).mode === 'minor').sort()).toEqual(
        ['elise', 'greensleeves', 'sailor'].sort(),
      );
      const major = pickChoices(def('jingle'), 'pitches', even, createRng(seed));
      expect(major.every((id) => def(id).mode === 'major')).toBe(true);
      // Melodie: erst Takt und Tongeschlecht, dann das Tongeschlecht, dann der Takt.
      const melody = pickChoices(def('greensleeves'), 'melody', even, createRng(seed));
      expect(melody).toEqual(expect.arrayContaining(['greensleeves', 'elise', 'sailor']));
      const fourth = melody.find((id) => !['greensleeves', 'elise', 'sailor'].includes(id));
      expect(fourth && def(fourth).meter).toBe('3/4');
    }
  });

  it('nimmt als andere Lieder lieber solche, die man übt', () => {
    const target = requireSong('entchen').def;
    const weight = (id: string) => (id === 'jingle' ? 4 : 1);
    let practised = 0;
    let fresh = 0;
    for (let seed = 1; seed <= 300; seed++) {
      if (pickChoices(target, 'melody', weight, createRng(seed)).includes('jingle')) practised += 1;
      if (pickChoices(target, 'melody', even, createRng(seed)).includes('jingle')) fresh += 1;
    }
    expect(practised).toBeGreaterThan(fresh);
  });
});

describe('Welches Lied?: Runde', () => {
  it('fragt jedes Lied höchstens einmal, mit Auswahl und wechselnden Tonarten', () => {
    for (let seed = 1; seed <= 30; seed++) {
      for (const place of SONG_WHICH_PLACES) {
        const round = planRound(NONE, 'melody', place, createRng(seed));
        expect(round).toHaveLength(SONG_WHICH_ROUND);
        expect(new Set(round.map((s) => s.songId)).size).toBe(SONG_WHICH_ROUND);
        for (const s of round) {
          expect(s.choices).toHaveLength(WHICH_CHOICES);
          expect(s.choices).toContain(s.songId);
          expect(s.key.mode).toBe(whichSong(s.songId).mode);
          expect(placeStarts(whichSong(s.songId), place)).toContain(s.section);
          expect(s.again).toBeUndefined();
        }
      }
    }
    const keys = new Set(
      planRound(NONE, 'melody', 'start', createRng(3))
        .filter((s) => s.key.mode === 'major')
        .map((s) => s.key.tonic),
    );
    expect(keys.size).toBeGreaterThan(3);
  });

  it('ist mit demselben Startwert gleich und bevorzugt Lieder, die man übt', () => {
    expect(planRound(NONE, 'rhythm', 'middle', createRng(7))).toEqual(
      planRound(NONE, 'rhythm', 'middle', createRng(7)),
    );
    const practised = new Map<string, SongProgress>([
      ['yankee', { foundAt: 1, best: { C: 0, G: 1 }, resume: null }],
    ]);
    let yankee = 0;
    let fresh = 0;
    for (let seed = 1; seed <= 200; seed++) {
      if (
        planRound(practised, 'melody', 'start', createRng(seed)).some((s) => s.songId === 'yankee')
      )
        yankee += 1;
      if (planRound(NONE, 'melody', 'start', createRng(seed)).some((s) => s.songId === 'yankee'))
        fresh += 1;
    }
    expect(yankee).toBeGreaterThan(fresh);
  });

  it('bringt Stellen wieder, die danebenlagen, in einer anderen Tonart (D-148)', () => {
    // Der Anfang passt nur zu „Anfang“, ein späterer Abschnitt nur zu „mittendrin“.
    expect(againFits({ songId: 'jakob', section: 0 }, 'start')).toBe(true);
    expect(againFits({ songId: 'jakob', section: 0 }, 'middle')).toBe(false);
    expect(againFits({ songId: 'jakob', section: 2 }, 'middle')).toBe(true);
    expect(againFits({ songId: 'jakob', section: 4 }, 'middle')).toBe(false);
    expect(againFits({ songId: 'gibt-es-nicht', section: 0 }, 'start')).toBe(false);
    const again = [
      { songId: 'jakob', section: 2, key: 'G' },
      { songId: 'ode', section: 0, key: 'D' },
      { songId: 'merry', section: 1, key: 'F' },
      { songId: 'auld', section: 2, key: 'C' },
    ];
    const avoided: Record<string, string> = { jakob: 'G', merry: 'F', auld: 'C' };
    const places = new Set<number>();
    for (let seed = 1; seed <= 40; seed++) {
      const round = planRound(NONE, 'pitches', 'middle', createRng(seed), SONG_WHICH_ROUND, again);
      expect(round).toHaveLength(SONG_WHICH_ROUND);
      expect(new Set(round.map((s) => s.songId)).size).toBe(SONG_WHICH_ROUND);
      // Höchstens zwei, die ältesten zuerst; der Anfang von „Ode“ wartet auf eine Anfangsrunde.
      const back = round.filter((s) => s.again);
      expect(back.map((s) => [s.songId, s.section]).sort()).toEqual(
        [
          ['jakob', 2],
          ['merry', 1],
        ].sort(),
      );
      for (const s of back) {
        expect(s.key.tonic).not.toBe(avoided[s.songId]);
        expect(s.choices).toContain(s.songId);
      }
      round.forEach((s, i) => {
        if (s.again) places.add(i);
      });
    }
    expect(places.size).toBeGreaterThan(3);
    expect(planRound(NONE, 'melody', 'start', createRng(11), SONG_WHICH_ROUND, [])).toEqual(
      planRound(NONE, 'melody', 'start', createRng(11)),
    );
  });

  it('wertet nur das richtige Lied als richtig und zählt die erkannten Stellen', () => {
    const a = makeSnippet('entchen', 0, G, ['entchen', 'mary', 'jakob', 'london']);
    const b = makeSnippet('jakob', 0, G, ['entchen', 'mary', 'jakob', 'london']);
    expect(isRightAnswer(a, 'entchen')).toBe(true);
    expect(isRightAnswer(a, 'mary')).toBe(false);
    expect(roundScore([a, b], ['entchen', 'mary'])).toBe(1);
    expect(roundScore([a, b], ['entchen'])).toBe(1);
    expect(roundScore([a, b], ['entchen', 'jakob'])).toBe(2);
  });
});

describe('Welches Lied?: Klang', () => {
  // Alle meine Entchen in G-Dur, nah am Original: g a h c¹ d¹ d¹ e¹ e¹ e¹ e¹ d¹ (zwei Abschnitte).
  const snippet: WhichSnippet = makeSnippet('entchen', 0, G, []);
  const sk = songInKey('entchen', G);

  it('spielt die Melodie wie im Lied, ohne Begleitung und im Liedtempo', () => {
    const melody = questionMusical(snippet, 'melody');
    expect(melody).toEqual(songMusical(sk, snippet.range, false));
    expect(melody.notes.every((n) => n.tag === 'melody')).toBe(true);
    expect(melody.notes.map((n) => n.pitch)).toEqual([55, 57, 59, 60, 62, 62, 64, 64, 64, 64, 62]);
    expect(questionTempo(snippet, 'melody')).toBe(104);
    expect(questionTempo(snippet, 'rhythm')).toBe(104);
  });

  it('spielt nur die Töne gleich lang und ohne Pausen, gleichmäßig im eigenen Tempo', () => {
    const notes = melodyOf(questionMusical(snippet, 'pitches'));
    expect(notes.map((n) => n.pitch)).toEqual([55, 57, 59, 60, 62, 62, 64, 64, 64, 64, 62]);
    expect(notes.map((n) => n.beat)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(notes.every((n) => n.beats === 1)).toBe(true);
    expect(musicalLength(questionMusical(snippet, 'pitches'))).toBe(11);
    expect(questionTempo(snippet, 'pitches')).toBe(PITCHES_TEMPO);
    // Amazing Grace beginnt mit einem Auftakt nach einer Pause: Die Pause fällt weg.
    const amazing = makeSnippet('amazing', 0, { tonic: 'C', mode: 'major' }, []);
    expect(melodyOf(questionMusical(amazing, 'pitches'))[0]?.beat).toBe(0);
  });

  it('spielt nur den Rhythmus auf einem Ton, die Eins jedes Taktes lauter', () => {
    const melody = melodyOf(questionMusical(snippet, 'melody'));
    const rhythm = melodyOf(questionMusical(snippet, 'rhythm'));
    expect(rhythm.map((n) => [n.beat, n.beats])).toEqual(melody.map((n) => [n.beat, n.beats]));
    // Ein Ton aus der Mitte der Stelle: d¹.
    expect(rhythmPitch(sk, snippet.range)).toBe(62);
    expect(new Set(rhythm.map((n) => n.pitch))).toEqual(new Set([62]));
    // 4/4: Töne auf Schlag 0, 4, 8 und 12 sind betont, die übrigen leiser.
    const loud = rhythm.filter((n) => (n.vel ?? 0) > 0.8).map((n) => n.beat);
    expect(loud).toEqual([0, 4, 8, 12]);
    // Amazing Grace: Der Auftakt liegt auf der Drei, die nächste Eins kommt nach ihm.
    const amazing = makeSnippet('amazing', 0, { tonic: 'C', mode: 'major' }, []);
    const pickup = melodyOf(questionMusical(amazing, 'rhythm'));
    expect(pickup[0]?.vel).toBeLessThan(0.8);
    expect(pickup[1]?.vel).toBeGreaterThan(0.8);
  });

  it('spielt nach dem Prüfen die Stelle wie im Lied, mit Begleitung, wo es eine gibt', () => {
    const whole = passageMusical(snippet);
    expect(whole.notes.some((n) => n.tag !== 'melody')).toBe(true);
    expect(melodyOf(whole).map((n) => n.pitch)).toEqual(
      melodyOf(questionMusical(snippet, 'melody')).map((n) => n.pitch),
    );
    // Bruder Jakob bleibt ein Kanon ohne Begleitung, Greensleeves hat seit D-167 eine.
    const jakob = makeSnippet('jakob', 0, { tonic: 'F', mode: 'major' }, []);
    expect(passageMusical(jakob).notes.every((n) => n.tag === 'melody')).toBe(true);
    const sleeves = makeSnippet('greensleeves', 0, { tonic: 'E', mode: 'minor' }, []);
    expect(passageMusical(sleeves).notes.some((n) => n.tag !== 'melody')).toBe(true);
  });

  it('spielt zum Vergleich den Anfang des gewählten Liedes mit demselben Grundton', () => {
    const mary = choiceSnippet(snippet, 'mary');
    expect(mary.songId).toBe('mary');
    expect(mary.section).toBe(0);
    expect(mary.key).toEqual(G);
    // Ein Moll-Lied bleibt Moll: Für Elise in g-Moll.
    const elise = choiceSnippet(snippet, 'elise');
    expect(elise.key).toEqual({ tonic: 'G', mode: 'minor' });
    expect(elise.range.start).toBe(0);
  });

  it('spielt nach dem Prüfen auf Wunsch das ganze Lied, in dem die Stelle an ihrem Platz klingt', () => {
    // Ode an die Freude, Abschnitt 3 und 4: Das ganze Lied hat Begleitung, Bruder Jakob nicht.
    const middle = makeSnippet('ode', 2, { tonic: 'G', mode: 'major' }, []);
    const song = wholeSongMusical(middle);
    const melody = melodyOf(song);
    expect(melody).toHaveLength(songInKey('ode', middle.key).notes.length);
    // Die Töne der Stelle sind die des ganzen Liedes ab ihrem Anfang.
    const passage = melodyOf(passageMusical(middle));
    expect(melody.slice(middle.range.start, middle.range.end).map((n) => n.pitch)).toEqual(
      passage.map((n) => n.pitch),
    );
    expect(song.notes.some((n) => n.tag !== 'melody')).toBe(true);
    const jakob = wholeSongMusical(makeSnippet('jakob', 0, { tonic: 'A', mode: 'major' }, []));
    expect(jakob.notes.every((n) => n.tag === 'melody')).toBe(true);
  });

  it('spielt beim Unterschied erst die Wahl, dann die Stelle, jedes in seinem Tempo', () => {
    // Doppelt so schnell notiert, damit es bei halbem Tempo gleich klingt.
    const slow = retimed({ notes: [{ beat: 1, beats: 2, pitch: 60 }], length: 4 }, 60, 120);
    expect(slow).toEqual({ notes: [{ beat: 2, beats: 4, pitch: 60 }], length: 8 });
    // Entchen (104) gegen die Wahl „Yankee Doodle“ (120): Yankee kommt in Entchens Tempo umgerechnet.
    const { musical, tempo, first } = differenceMusical(snippet, 'yankee');
    const yankee = choiceSnippet(snippet, 'yankee');
    expect(tempo).toBe(104);
    expect(first).toBe(yankee.range.end - yankee.range.start);
    const melody = melodyOf(musical);
    expect(melody).toHaveLength(first + 11);
    const yankeeLength = musicalLength(passageMusical(yankee)) * (104 / 120);
    // Die Stelle beginnt nach der Wahl und der Pause, mit dem ersten Ton der Entchen.
    expect(melody[first]?.beat).toBeCloseTo(yankeeLength + DIFFERENCE_GAP);
    expect(melody[first]?.pitch).toBe(55);
    expect(musicalLength(musical)).toBeCloseTo(
      yankeeLength + DIFFERENCE_GAP + musicalLength(passageMusical(snippet)),
    );
  });
});
