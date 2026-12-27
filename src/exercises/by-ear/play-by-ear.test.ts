import { describe, expect, it } from 'vitest';
import { createRng } from '@/generators/rng';
import { keysUpTo } from '@/theory/keys';
import type { ExerciseConfig } from '../types';
import type { Musical } from '@/audio/plan';
import {
  accompaniment,
  chordMatches,
  chordShape,
  chroma,
  shiftTo,
  songAccompaniment,
} from './accompany';
import { BASS_SETS, bassItem, byEarBass, parseBassItem } from './bass';
import {
  PLAY_TEMPLATES,
  byEarChords,
  chordGrip,
  chordShapes,
  chordsProgItem,
  chordsSongItem,
  parseChordsItem,
} from './chords';
import {
  HANDS_BARS,
  LEAD_ITEM,
  byEarMelody,
  isHandsAnswer,
  parseMelodyItem,
  scaleMelodyItem,
  songItem,
  type HandsAnswer,
} from './melody';
import { SONGS, accompaniedSongs, chordChanges, parseSong, requireSong } from './songs';

const config = (items: string[], keys = 2): ExerciseConfig => ({
  items,
  voices: ['piano'],
  register: 'normal',
  params: { keys },
});

const C_MAJOR = { tonic: 'C', mode: 'major' } as const;
const A_MINOR = { tonic: 'A', mode: 'minor' } as const;

describe('Liedsammlung', () => {
  it('alle Lieder sind sauber notiert: Takte voll, Akkorde so lang wie die Melodie', () => {
    for (const def of SONGS) {
      const song = parseSong(def);
      expect(song.length % song.bar, def.id).toBe(0);
      expect(song.notes.length, def.id).toBeGreaterThan(def.phrase);
      expect(def.phrase, def.id).toBeGreaterThanOrEqual(8);
      // Lieder in C-Dur bzw. a-Moll, bequeme Lage, Schluss auf dem Grundton.
      const pitches = song.notes.map((n) => n.pitch);
      expect(Math.min(...pitches), def.id).toBeGreaterThanOrEqual(55);
      expect(Math.max(...pitches), def.id).toBeLessThanOrEqual(77);
      expect(chroma(song.notes.at(-1)?.pitch ?? 0), def.id).toBe(chroma(song.tonic));
      if (def.chords) {
        const end = song.chords.at(-1);
        expect(end ? end.beat + end.beats : 0, def.id).toBe(song.length);
        expect(end?.token, def.id).toBe(def.mode === 'major' ? 'I' : 'i');
      }
    }
  });

  it('die Begleitung passt zur Melodie: betonte Töne gehören meist zum Akkord', () => {
    for (const def of accompaniedSongs()) {
      const song = requireSong(def.id);
      const key = def.mode === 'major' ? C_MAJOR : A_MINOR;
      let fits = 0;
      let total = 0;
      song.notes.forEach((note, i) => {
        if (Math.abs(note.beat % 1) > 1e-9 || note.beat % song.bar !== 0) return;
        const chord = song.chords.find((c) => c.beat <= note.beat && note.beat < c.beat + c.beats);
        if (!chord?.token) return;
        total += 1;
        const tones = chordShape(key, chord.token).tones;
        // Vorhalt: Der betonte Ton löst sich schrittweise in einen Akkordton auf.
        const next = song.notes[i + 1];
        const resolves =
          next !== undefined &&
          Math.abs(next.pitch - note.pitch) <= 2 &&
          tones.includes(chroma(next.pitch));
        if (tones.includes(chroma(note.pitch)) || resolves) fits += 1;
      });
      expect(fits / total, def.id).toBeGreaterThanOrEqual(0.75);
    }
  });

  it('Liederbuch: Abschnitte decken das Lied, die erste Phrase endet an einer Grenze', () => {
    for (const def of SONGS) {
      const song = parseSong(def);
      const total = def.sections.reduce((a, b) => a + b, 0);
      expect(total, def.id).toBe(song.notes.length);
      for (const size of def.sections) {
        expect(size, def.id).toBeGreaterThanOrEqual(3);
        expect(size, def.id).toBeLessThanOrEqual(12);
      }
      const bounds = def.sections.map((_, i) =>
        def.sections.slice(0, i + 1).reduce((a, b) => a + b, 0),
      );
      expect(bounds, def.id).toContain(def.phrase);
    }
  });

  it('Liederbuch: leichte Lieder bleiben in der Tonleiter, jede Stufe hat Lieder', () => {
    const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11];
    for (const def of SONGS.filter((s) => s.level === 1)) {
      expect(def.mode, def.id).toBe('major');
      for (const note of parseSong(def).notes) {
        expect(MAJOR_SCALE, def.id).toContain(chroma(note.pitch - 60));
      }
    }
    for (const level of [1, 2, 3] as const) {
      expect(SONGS.filter((s) => s.level === level).length).toBeGreaterThanOrEqual(3);
    }
    expect(new Set(SONGS.map((s) => s.id)).size).toBe(SONGS.length);
  });

  it('fasst Akkordwechsel zusammen und kennt Lieder mit Begleitung', () => {
    const entchen = requireSong('entchen');
    expect(chordChanges(entchen).map((c) => c.token)).toEqual([
      'I',
      'IV',
      'I',
      'IV',
      'I',
      'IV',
      'I',
      'V',
      'I',
    ]);
    const ids = accompaniedSongs().map((s) => s.id);
    expect(ids).toContain('haenschen');
    expect(ids).not.toContain('jakob');
    // Auch die Moll-Lieder haben Begleitung, mit III, VI, VII und v (D-167).
    expect(ids).toContain('greensleeves');
    expect(ids).toContain('sailor');
  });
});

describe('Begleitung und Akkorde', () => {
  it('transponiert in die Nähe der Originallage', () => {
    expect(shiftTo(60, { tonic: 'G', mode: 'major' })).toBe(-5);
    expect(shiftTo(60, { tonic: 'F#', mode: 'major' })).toBe(6);
    expect(shiftTo(57, { tonic: 'D', mode: 'minor' })).toBe(5);
  });

  it('Dreiklänge: genau die drei Töne, Lage egal', () => {
    const shape = chordShape(C_MAJOR, 'IV');
    expect(chordMatches(shape, [53, 57, 60])).toBe(true);
    expect(chordMatches(shape, [45, 60, 65, 69])).toBe(true);
    expect(chordMatches(shape, [53, 57])).toBe(false);
    expect(chordMatches(shape, [53, 57, 60, 62])).toBe(false);
    expect(chordMatches(shape, [])).toBe(false);
  });

  it('Vierklänge: Terz und Septime genügen, None und Tredezime erlaubt', () => {
    const dm7 = chordShape(C_MAJOR, 'ii7');
    expect(chordMatches(dm7, [65, 72])).toBe(true); // f c (ohne Grundton)
    expect(chordMatches(dm7, [50, 53, 57, 60, 64])).toBe(true); // mit None
    expect(chordMatches(dm7, [50, 57, 60])).toBe(false); // Terz fehlt
    const g7 = chordShape(C_MAJOR, 'V7');
    expect(chordMatches(g7, [59, 65, 64])).toBe(true); // h f e (Tredezime)
    expect(chordMatches(g7, [59, 65, 63])).toBe(false); // es gehört nicht dazu
    const half = chordShape({ tonic: 'A', mode: 'minor' }, 'iih7');
    expect(chordMatches(half, [62, 69])).toBe(false); // ohne verminderte Quinte
    expect(chordMatches(half, [59, 62, 65, 69])).toBe(true);
  });
});

describe('Begleitung im Takt (D-168)', () => {
  const C = { tonic: 'C', mode: 'major' } as const;
  const hits = (music: Musical, tag: string) => [
    ...new Set(
      music.notes
        .filter((n) => n.tag === tag)
        .map((n) => `${String(n.pitch)}@${String(n.beat)}+${String(n.beats)}`),
    ),
  ];
  const starts = (music: Musical, tag: string) => [
    ...new Set(music.notes.filter((n) => n.tag === tag).map((n) => n.beat)),
  ];

  it('4/4: Bass auf 1 und 3, Akkord auf 2 und 4, gehalten wie mit Pedal', () => {
    const music = songAccompaniment(
      { chords: [{ token: 'I', beat: 0, beats: 8 }], bar: 4 },
      '4/4',
      C,
      60,
    );
    expect(hits(music, 'bass')).toEqual(['48@0+2', '48@2+2', '48@4+2', '48@6+2']);
    expect(starts(music, 'chord')).toEqual([1, 3, 5, 7]);
    const chordAt1 = music.notes.filter((n) => n.beat === 1).map((n) => n.pitch);
    expect(chordAt1.sort((a, b) => a - b)).toEqual([52, 55, 60]);
    expect(music.notes.filter((n) => n.beat === 1).every((n) => n.beats === 2)).toBe(true);
    expect(music.notes.filter((n) => n.beat === 7).every((n) => n.beats === 1)).toBe(true);
    // Der Griff aus Grundton und Dreiklang wird verteilt: jeder Ton mit dem Pegel 1/√4.
    expect(music.notes.every((n) => n.gain === 0.5)).toBe(true);
  });

  it('3/4 als Walzer, 6/8 in zwei Schritten', () => {
    const song = { chords: [{ token: 'I', beat: 0, beats: 6 }], bar: 3 };
    const waltz = songAccompaniment(song, '3/4', C, 60);
    expect(hits(waltz, 'bass')).toEqual(['48@0+3', '48@3+3']);
    expect(starts(waltz, 'chord')).toEqual([1, 2, 4, 5]);
    const six = songAccompaniment(song, '6/8', C, 60);
    expect(hits(six, 'bass')).toEqual(['48@0+3', '48@3+3']);
    expect(starts(six, 'chord')).toEqual([1.5, 4.5]);
    expect(six.notes.filter((n) => n.beat === 1.5).every((n) => n.beats === 3)).toBe(true);
  });

  it('Wechsel auf einem Akkordschlag oder dazwischen beginnen mit Bass und Akkord', () => {
    const music = songAccompaniment(
      {
        chords: [
          { token: 'I', beat: 0, beats: 1 },
          { token: 'V', beat: 1, beats: 2.5 },
          { token: 'IV', beat: 3.5, beats: 0.5 },
          { token: null, beat: 4, beats: 4 },
        ],
        bar: 4,
      },
      '4/4',
      C,
      60,
    );
    // Der kurze I-Akkord fällt auf einen Bassschlag und klingt trotzdem ganz.
    expect(hits(music, 'bass')).toEqual(['48@0+1', '43@1+1', '43@2+1.5', '41@3.5+0.5']);
    expect(starts(music, 'chord')).toEqual([0, 1, 3, 3.5]);
    expect(music.notes.every((n) => n.beat + n.beats <= 4)).toBe(true);
  });

  it('alle Lieder: dieselben Töne wie je Takt, Bass ohne Lücke, nichts über den Wechsel', () => {
    for (const def of accompaniedSongs()) {
      const song = requireSong(def.id);
      const key = { tonic: def.mode === 'major' ? 'C' : 'A', mode: def.mode };
      const music = songAccompaniment(song, def.meter, key, song.tonic);
      const block = accompaniment(song, key, song.tonic);
      const pitches = (m: Musical, tag: string) =>
        [...new Set(m.notes.filter((n) => n.tag === tag).map((n) => n.pitch))].sort();
      expect(pitches(music, 'bass'), def.id).toEqual(pitches(block, 'bass'));
      expect(pitches(music, 'chord'), def.id).toEqual(pitches(block, 'chord'));
      for (const chord of song.chords) {
        const end = chord.beat + chord.beats;
        const inside = music.notes.filter(
          (n) => n.beat >= chord.beat - 1e-9 && n.beat < end - 1e-9,
        );
        if (chord.token === null) {
          expect(inside, def.id).toEqual([]);
          continue;
        }
        const bass = inside.filter((n) => n.tag === 'bass');
        expect(bass[0]?.beat, def.id).toBeCloseTo(chord.beat, 9);
        expect(
          bass.reduce((sum, n) => sum + n.beats, 0),
          def.id,
        ).toBeCloseTo(chord.beats, 9);
        expect(
          inside.some((n) => n.tag === 'chord'),
          def.id,
        ).toBe(true);
        expect(
          inside.every((n) => n.beat + n.beats <= end + 1e-9),
          def.id,
        ).toBe(true);
      }
    }
  });
});

describe('byEar.melody: Lieder, Dur und Moll, Transponieren, zwei Hände', () => {
  it('alle Karten lassen sich lesen', () => {
    expect(parseMelodyItem(scaleMelodyItem('minor', 4))).toEqual({ kind: 'minor', bars: 4 });
    expect(parseMelodyItem(songItem('song', 'entchen'))).toEqual({ kind: 'song', song: 'entchen' });
    expect(parseMelodyItem('bymel:song:gibtsnicht')).toBeNull();
    expect(parseMelodyItem('bymel:hands:jakob')).toBeNull();
    expect(parseMelodyItem('bymel:songfull:greensleeves')).toEqual({
      kind: 'songfull',
      song: 'greensleeves',
    });
    expect(parseMelodyItem('bymel:handslong:jakob')).toBeNull();
    expect(parseMelodyItem('bymel:lead:8')).toBeNull();
  });

  it('Liedanfang: die erste Phrase, transponiert in eine erlaubte Tonart', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const id = SONGS[seed % SONGS.length]?.id ?? 'entchen';
      const song = requireSong(id);
      const q = byEarMelody.generate(config([songItem('song', id)]), createRng(seed));
      expect(keysUpTo(2, song.def.mode).map((k) => k.tonic)).toContain(q.key.tonic);
      expect(q.notes).toHaveLength(song.def.phrase);
      const shift = q.tonic - song.tonic;
      expect(q.notes).toEqual(song.notes.slice(0, song.def.phrase).map((n) => n.pitch + shift));
      expect(byEarMelody.answerModeFor?.(q)).toBe('melody');
      expect(byEarMelody.evaluate(q, byEarMelody.solution(q)).correct).toBe(true);
    }
  });

  it('ganzes Lied: alle Töne, mit Begleitung im Bass und in der Mitte', () => {
    const q = byEarMelody.example(songItem('songfull', 'haenschen'));
    expect(q.notes).toHaveLength(requireSong('haenschen').notes.length);
    const main = byEarMelody.playback(q).main;
    const melody = main.notes.filter((n) => n.tag === 'melody');
    expect(melody.map((n) => n.pitch)).toEqual(q.notes);
    expect(main.notes.some((n) => n.tag === 'bass' && n.pitch < q.tonic - 7)).toBe(true);
    expect(main.length).toBe(requireSong('haenschen').length);
    // Begleitung im Takt des Liedes: im 6/8 der Bass auf der ersten, der Akkord auf der zweiten
    // punktierten Viertel (D-168).
    const row = byEarMelody.playback(byEarMelody.example(songItem('songfull', 'row'))).main;
    const offsets = (tag: string) => [
      ...new Set(row.notes.filter((n) => n.tag === tag).map((n) => n.beat % 3)),
    ];
    expect(offsets('bass')).toEqual([0]);
    expect(offsets('chord')).toEqual([1.5]);
  });

  it('Dur und Moll: ganze Tonleiter, Sprünge höchstens eine Quinte', () => {
    for (const kind of ['major', 'minor'] as const) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = byEarMelody.generate(config([scaleMelodyItem(kind, 2)]), createRng(seed));
        expect(q.key.mode).toBe(kind);
        expect(q.notes.length).toBeGreaterThanOrEqual(5);
        for (let i = 1; i < q.notes.length; i++) {
          expect(Math.abs((q.notes[i] ?? 0) - (q.notes[i - 1] ?? 0))).toBeLessThanOrEqual(7);
        }
        expect(q.timing).toHaveLength(q.notes.length);
      }
    }
  });

  it('Transponieren: gehört in einer Tonart, gespielt in einer anderen', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = byEarMelody.generate(config([scaleMelodyItem('transpose', 2)]), createRng(seed));
      expect(q.heard).toBeDefined();
      expect(q.heard?.key.tonic).not.toBe(q.key.tonic);
      const shift = q.tonic - (q.heard?.tonic ?? 0);
      expect(q.notes).toEqual(q.heard?.notes.map((n) => n + shift));
      const playback = byEarMelody.playback(q);
      expect(playback.main.notes.map((n) => n.pitch)).toEqual(q.heard?.notes);
      expect(playback.solution?.notes.map((n) => n.pitch)).toEqual(q.notes);
    }
  });

  it('zwei Hände: Melodie exakt, Grundtöne in jeder Oktave', () => {
    const q = byEarMelody.example(songItem('hands', 'entchen'));
    expect(byEarMelody.answerModeFor?.(q)).toBe('hands');
    const song = requireSong('entchen');
    expect(q.notes.length).toBe(song.notes.filter((n) => n.beat < HANDS_BARS * song.bar).length);
    const bass = q.bass ?? [];
    expect(bass.map(chroma)).toEqual([0, 5, 0, 5, 0, 5, 0].slice(0, bass.length));
    const solution = byEarMelody.solution(q);
    expect(isHandsAnswer(solution)).toBe(true);
    const right = solution as HandsAnswer;
    expect(byEarMelody.evaluate(q, right)).toEqual({ correct: true, score: 1 });
    const octave = { melody: right.melody, bass: right.bass.map((b) => b + 12) };
    expect(byEarMelody.evaluate(q, octave).correct).toBe(true);
    const wrongBass = { melody: right.melody, bass: right.bass.map((b) => b + 2) };
    const evaluation = byEarMelody.evaluate(q, wrongBass);
    expect(evaluation.correct).toBe(false);
    expect(evaluation.score).toBeCloseTo(
      right.melody.length / (right.melody.length + right.bass.length),
    );
    expect(byEarMelody.evaluate(q, right.melody).correct).toBe(false);
    const yours = byEarMelody.answerPlayback(q, right);
    expect(yours?.notes.length).toBe(q.notes.length + (q.bass?.length ?? 0));
  });

  it('neues Stück: Melodie mit Harmonie aus I, IV, V und vi', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const q = byEarMelody.generate(config([LEAD_ITEM]), createRng(seed));
      expect(q.bass?.length).toBeGreaterThanOrEqual(2);
      expect(q.chords?.every((c) => ['I', 'IV', 'V', 'vi'].includes(c.token ?? ''))).toBe(true);
      expect(byEarMelody.evaluate(q, byEarMelody.solution(q)).correct).toBe(true);
    }
  });
});

describe('byEar.bass', () => {
  it('Karten und Grundtöne aus dem Vorrat', () => {
    expect(parseBassItem(bassItem('tsd', 8))).toEqual({ set: 'tsd', length: 8 });
    expect(parseBassItem('bybass:tsd:5')).toBeNull();
    expect(byEarBass.allItems()).toHaveLength(6);
    for (let seed = 1; seed <= 40; seed++) {
      const q = byEarBass.generate(
        config([bassItem('tsd', 4), bassItem('pop', 8)]),
        createRng(seed),
      );
      const set = parseBassItem(q.item)?.set ?? 'tsd';
      expect(q.tokens[0]).toBe('I');
      expect(q.tokens.every((t) => (BASS_SETS[set] as readonly string[]).includes(t))).toBe(true);
      expect(q.bass).toHaveLength(q.tokens.length);
      expect(Math.max(...q.bass)).toBeLessThan(q.tonic - 7);
      expect(byEarBass.evaluate(q, byEarBass.solution(q)).correct).toBe(true);
      expect(
        byEarBass.evaluate(
          q,
          byEarBass.solution(q).map((b) => b - 12),
        ).correct,
      ).toBe(true);
    }
  });

  it('die Begleitung hebt den Bass hervor', () => {
    const q = byEarBass.example(bassItem('tsd', 4));
    const bass = byEarBass.playback(q).main.notes.filter((n) => n.tag === 'bass');
    expect(bass.map((n) => n.pitch)).toEqual(q.bass);
    expect(bass.every((n) => (n.vel ?? 0) > 0.6)).toBe(true);
    expect(byEarBass.answerPlayback(q, q.bass.slice(1))?.notes).toHaveLength(q.bass.length);
  });
});

describe('byEar.chords', () => {
  it('Karten: Lieder mit Begleitung und Folgen', () => {
    expect(parseChordsItem(chordsSongItem('mary'))).toEqual({ kind: 'song', song: 'mary' });
    expect(parseChordsItem('bychords:song:jakob')).toBeNull();
    expect(parseChordsItem('bychords:prog:blues')).toBeNull();
    expect(byEarChords.allItems()).toHaveLength(accompaniedSongs().length + PLAY_TEMPLATES.length);
  });

  it('die Lösung greift jeden Akkord bequem und wird als richtig gewertet', () => {
    const items = byEarChords.allItems();
    for (let seed = 1; seed <= 60; seed++) {
      const q = byEarChords.generate(config(items), createRng(seed));
      const grips = byEarChords.solution(q);
      expect(grips).toHaveLength(q.tokens.length);
      for (const grip of grips) {
        expect(Math.min(...grip)).toBeGreaterThanOrEqual(q.tonic - 7);
        expect(Math.max(...grip)).toBeLessThanOrEqual(q.tonic + 19);
      }
      expect(byEarChords.evaluate(q, grips)).toEqual({ correct: true, score: 1 });
      const shifted = grips.map((g, i) => (i === 0 ? g.map((n) => n + 1) : g));
      const evaluation = byEarChords.evaluate(q, shifted);
      expect(evaluation.correct).toBe(false);
      expect(evaluation.score).toBeCloseTo((grips.length - 1) / grips.length);
    }
  });

  it('Pop-Folge I–V–vi–IV und ii–V–I', () => {
    const axis = byEarChords.example(chordsProgItem('axis'));
    expect(axis.tokens).toEqual(['I', 'V', 'vi', 'IV']);
    expect(chordShapes(axis).map((s) => s.tones[0])).toEqual([0, 7, 9, 5]);
    const jazz = byEarChords.example(chordsProgItem('two-five-one'));
    expect(chordGrip(chordShapes(jazz)[0] ?? { type: 'm7', tones: [] }, jazz.tonic)).toHaveLength(
      4,
    );
    // Jazz-Griff ohne Grundton: f c e (Dm9 ohne d und a) zählt.
    expect(
      byEarChords.evaluate(jazz, [
        [65, 72, 76],
        [59, 65, 69],
        [64, 71, 74],
      ]).correct,
    ).toBe(true);
  });

  it('ein Lied: die Akkordwechsel des Liedes', () => {
    const q = byEarChords.example(chordsSongItem('morgen'));
    expect(q.tokens).toEqual(chordChanges(requireSong('morgen')).map((c) => c.token));
    expect(q.music.notes.some((n) => n.tag === 'melody')).toBe(true);
  });
});
