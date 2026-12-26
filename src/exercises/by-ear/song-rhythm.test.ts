import { describe, expect, it } from 'vitest';
import { beatSeconds } from '@/exercises/rhythm/tapping';
import type { TapAnswer } from '@/exercises/types';
import { createRng } from '@/generators/rng';
import type { SongProgress } from './song-progress';
import {
  countInPulses,
  countInStart,
  gradeRhythm,
  makeSnippet,
  pairLeftovers,
  planRound,
  questionMusical,
  RHYTHM_SLIPS,
  rhythmTally,
  rhythmTapTask,
  rhythmTempo,
  rhythmTolerance,
  rhythmVariety,
  snippetRhythm,
  snippetSpan,
  snippetTargets,
  yoursMusical,
  type RhythmSnippet,
} from './song-rhythm';
import { songSections } from './songbook';
import { requireSong, SONGS } from './songs';

const C = { tonic: 'C', mode: 'major' } as const;
const A_MINOR = { tonic: 'A', mode: 'minor' } as const;

/** Tipps genau auf den Einsätzen, einzelne verschoben (Sekunden), ausgelassen oder zusätzlich. */
function taps(
  snippet: RhythmSnippet,
  options: { shift?: Record<number, number>; skip?: number[]; extra?: number[] } = {},
): TapAnswer {
  const sec = beatSeconds(rhythmTempo(snippet, 'song'));
  const times = snippetTargets(snippet)
    .map((b, i) => (options.skip?.includes(i) ? null : b * sec + (options.shift?.[i] ?? 0)))
    .filter((x): x is number => x !== null)
    .concat(options.extra ?? [])
    .sort((a, b) => a - b);
  return { taps: times, hands: times.map(() => 0), input: 'touch', latencyMs: 0 };
}

describe('Rhythmus im Lied (D-147)', () => {
  it('zählt einen ganzen Takt ein, bei Auftakten weiter bis zum ersten Ton', () => {
    // Auf der Eins: ein Takt Einzähler, dann der erste Ton.
    expect(countInStart(8, 4)).toBe(4);
    expect(countInStart(0, 4)).toBe(-4);
    // Auftakt auf „4“: „1 2 3 4, 1 2 3“ und dann der Ton.
    expect(countInStart(3, 4)).toBe(-4);
    // Halber Schlag vor dem Taktstrich im 3/4-Takt.
    expect(countInStart(7.5, 3)).toBe(3);

    const auld = makeSnippet('auld', 0, C);
    expect(snippetTargets(auld)[0]).toBe(7);
    const birthday = makeSnippet('geburtstag', 0, C);
    // „1 2 3, 1 2“ und auf „3“ das „Hap-py“.
    expect(snippetTargets(birthday).slice(0, 2)).toEqual([5, 5.75]);
    const elise = makeSnippet('elise', 1, A_MINOR);
    expect(snippetTargets(elise)[0]).toBe(4.5);
    // Jeder Ton liegt mindestens einen Takt nach dem Beginn des Einzählers.
    for (const def of SONGS) {
      const song = requireSong(def.id);
      songSections(def).forEach((_, section) => {
        const first = snippetTargets(makeSnippet(def.id, section, C))[0] ?? 0;
        expect(first).toBeGreaterThanOrEqual(song.bar);
        expect(first).toBeLessThan(2 * song.bar);
      });
    }
  });

  it('klopft mit Einzähler und leisem Puls, auf Wunsch mit Melodie', () => {
    const snippet = makeSnippet('entchen', 1, C);
    expect(snippetTargets(snippet)).toEqual([4, 5, 6, 7, 8]);
    const task = rhythmTapTask(snippet, { sound: 'pulse', tempo: 'song' });
    expect(task.tempo).toBe(104);
    expect(task.countIn).toBe(4);
    expect(task.from).toBe(3.5);
    expect(task.until).toBe(9);
    expect(task.backing.length).toBe(9);
    const pulses = task.backing.notes.filter((n) => n.tag === 'pulse');
    // Ein Takt Einzähler (die Eins betont), dann leiser Puls bis zum letzten Einsatz.
    expect(pulses.map((n) => n.beat)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect(pulses[0]?.voice).toBe('clickAccent');
    expect(pulses[4]?.vel ?? 1).toBeLessThan(pulses[1]?.vel ?? 0);
    expect(task.backing.notes.some((n) => n.tag === 'melody')).toBe(false);

    const along = rhythmTapTask(snippet, { sound: 'melody', tempo: 'slower' });
    expect(along.tempo).toBe(78);
    expect(along.backing.notes.filter((n) => n.tag === 'melody').map((n) => n.beat)).toEqual([
      4, 5, 6, 7, 8,
    ]);
    // 3/4 zählt drei Viertel ein, 6/8 zwei punktierte Viertel.
    expect(countInPulses(requireSong('geburtstag').def)).toBe(3);
    expect(countInPulses(requireSong('stille-nacht').def)).toBe(2);
    expect(task.countStep).toBeUndefined();
    const night = rhythmTapTask(makeSnippet('stille-nacht', 0, C), {
      sound: 'pulse',
      tempo: 'song',
    });
    expect(night.countIn).toBe(2);
    expect(night.countStep).toBe(1.5);
  });

  it('spielt zum Hören die Stelle über Einzähler und Puls bis zum Ende des letzten Tons', () => {
    const snippet = makeSnippet('entchen', 1, C);
    const musical = questionMusical(snippet);
    const melody = musical.notes.filter((n) => n.tag === 'melody');
    expect(melody.map((n) => n.beat)).toEqual([4, 5, 6, 7, 8]);
    expect(musical.length).toBe(12);
    expect(musical.notes.filter((n) => n.tag === 'pulse').length).toBe(12);
    // Das Bild reicht von der Zählzeit des ersten Tons bis zum Taktende nach dem letzten.
    expect(snippetSpan(snippet)).toEqual({ from: 4, to: 12, bar: 4, pulse: 1 });
    expect(snippetSpan(makeSnippet('auld', 0, C))).toEqual({ from: 7, to: 16, bar: 4, pulse: 1 });
    const night = snippetSpan(makeSnippet('stille-nacht', 0, C));
    expect(night.pulse).toBe(1.5);
    expect(night.from % 1.5).toBe(0);
    expect(night.to % 3).toBe(0);
    // Jeder Ton reicht höchstens bis zum nächsten Einsatz.
    const rhythm = snippetRhythm(snippet);
    expect(rhythm.map((n) => n.start)).toEqual([4, 5, 6, 7, 8]);
    expect(rhythm.slice(0, 4).map((n) => n.end)).toEqual([5, 6, 7, 8]);
    expect(rhythm.at(-1)?.end).toBe(12);
  });

  it('richtet die Toleranz nach dem kürzesten Abstand', () => {
    const quarters = makeSnippet('entchen', 1, C);
    expect(rhythmTolerance(quarters, 104)).toBe(0.12);
    const dotted = makeSnippet('geburtstag', 0, C);
    expect(rhythmTolerance(dotted, 100)).toBe(0.06);
    const eighths = makeSnippet('fuchs', 0, C);
    expect(rhythmTolerance(eighths, 96)).toBeCloseTo((0.5 * 60) / 96 / 3, 6);
  });

  it('bewertet Treffer, Abweichungen, fehlende und zusätzliche Tipps', () => {
    const snippet = makeSnippet('morgen', 0, C);
    const total = snippetTargets(snippet).length;
    expect(total).toBe(7);

    const perfect = gradeRhythm(snippet, taps(snippet), 'song');
    expect(perfect.passed).toBe(true);
    expect(perfect.score).toBe(1);
    expect(perfect.marks.every((m) => m === 'hit')).toBe(true);
    expect(perfect.review.lanes).toHaveLength(1);

    // Ein Ton knapp zu spät, einer knapp zu früh: noch zugeordnet, aber außerhalb der Toleranz.
    const off = gradeRhythm(snippet, taps(snippet, { shift: { 2: 0.16, 5: -0.16 } }), 'song');
    expect(off.marks[2]).toBe('late');
    expect(off.marks[5]).toBe('early');
    expect(off.offsets[2]).toBeCloseTo(0.16, 6);
    expect(off.score).toBeCloseTo(5 / 7, 6);
    expect(off.passed).toBe(false);

    expect(off.slips).toBe(2);

    // Ein Ausrutscher ist noch geschafft, zwei nicht.
    expect(RHYTHM_SLIPS).toBe(1);
    const slip = gradeRhythm(snippet, taps(snippet, { shift: { 3: 0.15 } }), 'song');
    expect(slip.slips).toBe(1);
    expect(slip.passed).toBe(true);
    const missing = gradeRhythm(snippet, taps(snippet, { skip: [1, 4] }), 'song');
    expect(missing.marks.filter((m) => m === 'missed')).toHaveLength(2);
    expect(missing.passed).toBe(false);
    // Auch bei kurzen Zeilen: Ein Ausrutscher in vier Tönen ist noch geschafft.
    const short = makeSnippet('london', 3, C);
    expect(snippetTargets(short)).toHaveLength(4);
    expect(gradeRhythm(short, taps(short, { skip: [2] }), 'song').passed).toBe(true);

    // Ein zusätzlicher Tipp mitten zwischen zwei Tönen zählt gegen dich.
    const sec = beatSeconds(rhythmTempo(snippet, 'song'));
    const between = ((snippetTargets(snippet)[0] ?? 0) + 0.5) * sec;
    const extra = gradeRhythm(snippet, taps(snippet, { extra: [between] }), 'song');
    expect(extra.grade.extra).toBe(1);
    expect(extra.score).toBeCloseTo(7 / 8, 6);
    expect(extra.slips).toBe(1);
    expect(extra.passed).toBe(true);
  });

  it('ordnet einen Tipp neben einem Ton mit weiten Nachbarn noch diesem Ton zu', () => {
    // Im Geburtstagslied liegen zwei Töne eine Sechzehntel auseinander: Das gemeinsame Fenster ist
    // eng. Der vierte Ton hat aber eine Viertel Platz nach beiden Seiten.
    const snippet = makeSnippet('geburtstag', 0, C);
    const sec = beatSeconds(rhythmTempo(snippet, 'song'));
    const targets = snippetTargets(snippet);
    expect((targets[2] ?? 0) - (targets[1] ?? 0)).toBeCloseTo(0.25, 6);
    expect((targets[3] ?? 0) - (targets[2] ?? 0)).toBe(1);
    expect(0.12).toBeGreaterThan(0.45 * 0.25 * sec);

    const late = gradeRhythm(snippet, taps(snippet, { shift: { 3: 0.12 } }), 'song');
    expect(late.marks[3]).toBe('late');
    expect(late.offsets[3]).toBeCloseTo(0.12, 6);
    expect(late.grade.extra).toBe(0);
    expect(late.slips).toBe(1);
    expect(late.passed).toBe(true);
    expect(late.review.lanes[0]?.alignment.pairs).toHaveLength(targets.length);

    // Weit weg (mehr als 250 ms) bleibt es bei „fehlt“ und einem Tipp zu viel.
    const far = gradeRhythm(snippet, taps(snippet, { shift: { 3: 0.3 } }), 'song');
    expect(far.marks[3]).toBe('missed');
    expect(far.grade.extra).toBe(1);
    expect(far.passed).toBe(false);

    // Die Reihenfolge bleibt: Ein Tipp hinter dem Tipp des nächsten Tons gehört nicht zurück.
    const crossed = pairLeftovers([1, 2, 3], [0.6, 2, 1.2], {
      pairs: [{ targetIndex: 1, tapIndex: 1, target: 2, tap: 2, offset: 0 }],
      missed: [0, 2],
      extra: [0, 2],
    });
    expect(crossed.pairs.map((p) => p.targetIndex)).toEqual([1]);
    expect(crossed.missed).toEqual([0, 2]);
    // Ohne Kreuzung: Der frühe Tipp gehört dem ersten Ton (Fenster 0,25 s reicht nicht für 0,4 s).
    const near = pairLeftovers([1, 2, 3], [0.8, 2, 3.2], {
      pairs: [{ targetIndex: 1, tapIndex: 1, target: 2, tap: 2, offset: 0 }],
      missed: [0, 2],
      extra: [0, 2],
    });
    expect(near.pairs.map((p) => [p.targetIndex, p.tapIndex])).toEqual([
      [0, 0],
      [1, 1],
      [2, 2],
    ]);
    expect(near.pairs[0]?.offset).toBeCloseTo(-0.2, 6);
    expect(near.missed).toEqual([]);
    expect(near.extra).toEqual([]);
  });

  it('spielt deine Fassung mit den Tönen der Melodie an deinen Tipps', () => {
    const snippet = makeSnippet('entchen', 1, C);
    const result = gradeRhythm(snippet, taps(snippet, { shift: { 2: 0.1 }, skip: [4] }), 'song');
    const yours = yoursMusical(snippet, result, 'song');
    const melody = yours.notes.filter((n) => n.tag === 'melody');
    expect(melody).toHaveLength(4);
    const sec = beatSeconds(104);
    expect(melody[2]?.beat).toBeCloseTo(6 + 0.1 / sec, 6);
    // Kein Ton klingt in den nächsten hinein.
    for (let i = 1; i < melody.length; i++) {
      const prev = melody[i - 1];
      const note = melody[i];
      if (!prev || !note) continue;
      expect(prev.beat + prev.beats).toBeLessThanOrEqual(note.beat + 1e-9);
    }
    expect(yours.length).toBe(questionMusical(snippet).length);
  });

  it('plant Stellen aus verschiedenen Liedern, abwechslungsreiche Abschnitte öfter', () => {
    const empty = new Map<string, SongProgress>();
    const round = planRound(empty, createRng(7));
    expect(round).toHaveLength(6);
    expect(new Set(round.map((s) => s.songId)).size).toBe(6);
    expect(planRound(empty, createRng(7))).toEqual(round);

    // Lauter Viertel (Bruder Jakob, Anfang) gegen wechselnde Notenwerte.
    const jakob = requireSong('jakob');
    const parts = songSections(jakob.def);
    expect(rhythmVariety(jakob, parts[0] ?? { start: 0, end: 0 })).toBe(1);
    expect(rhythmVariety(jakob, parts[2] ?? { start: 0, end: 0 })).toBeGreaterThan(1);
    let plain = 0;
    let varied = 0;
    for (let seed = 1; seed <= 300; seed++) {
      for (const s of planRound(empty, createRng(seed))) {
        if (s.songId !== 'jakob') continue;
        if (s.section === 0) plain += 1;
        if (s.section === 2) varied += 1;
      }
    }
    expect(varied).toBeGreaterThan(plain);

    // Geübte Lieder kommen öfter.
    const practised = new Map<string, SongProgress>([
      ['jingle', { foundAt: 1, best: { C: 0, G: 1 }, resume: null }],
    ]);
    let jingle = 0;
    for (let seed = 1; seed <= 200; seed++) {
      if (planRound(practised, createRng(seed)).some((s) => s.songId === 'jingle')) jingle += 1;
    }
    let jingleNew = 0;
    for (let seed = 1; seed <= 200; seed++) {
      if (planRound(empty, createRng(seed)).some((s) => s.songId === 'jingle')) jingleNew += 1;
    }
    expect(jingle).toBeGreaterThan(jingleNew);
  });

  it('bringt bis zu zwei Stellen wieder, die danebenlagen (D-148)', () => {
    const empty = new Map<string, SongProgress>();
    // Mit der Tonart, in der sie danebenlagen: Sie kommen in einer anderen wieder.
    const again = [
      { songId: 'mary', section: 1, key: 'A' },
      { songId: 'mary', section: 0 },
      { songId: 'ode', section: 99 },
      { songId: 'jakob', section: 2, key: 'Eb' },
      { songId: 'entchen', section: 0 },
    ];
    const avoided: Record<string, string> = { mary: 'A', jakob: 'Eb' };
    const places = new Set<number>();
    const keys = new Set<string>();
    for (let seed = 1; seed <= 40; seed++) {
      const round = planRound(empty, createRng(seed), 6, again);
      expect(round).toHaveLength(6);
      expect(new Set(round.map((s) => s.songId)).size).toBe(6);
      // Die ältesten passenden, je Lied eine: Mary ab Abschnitt 2 und Bruder Jakob ab Abschnitt 3.
      const back = round.filter((s) => s.again);
      expect(back.map((s) => [s.songId, s.section])).toEqual(
        expect.arrayContaining([
          ['mary', 1],
          ['jakob', 2],
        ]),
      );
      expect(back).toHaveLength(2);
      for (const s of back) {
        expect(s.key.tonic).not.toBe(avoided[s.songId]);
        keys.add(s.key.tonic);
      }
      expect(round.filter((s) => !s.again).every((s) => s.again === undefined)).toBe(true);
      round.forEach((s, i) => {
        if (s.again) places.add(i);
      });
    }
    // Sie stehen mal hier, mal dort in der Runde, und in wechselnden Tonarten.
    expect(places.size).toBeGreaterThan(3);
    expect(keys.size).toBeGreaterThan(3);
    // Unpassendes kommt nicht, und ohne gemerkte Stellen bleibt die Runde, wie sie war.
    expect(planRound(empty, createRng(5), 6, [{ songId: 'gibtsnicht', section: 0 }])).toEqual(
      planRound(empty, createRng(5)),
    );
  });

  it('zieht Bilanz: geschaffte Stellen, Töne im Takt, Tendenz', () => {
    const a = makeSnippet('morgen', 0, C);
    const b = makeSnippet('entchen', 1, C);
    const early = gradeRhythm(a, taps(a, { shift: { 0: -0.05, 1: -0.05, 2: -0.05 } }), 'song');
    const late = gradeRhythm(b, taps(b, { skip: [0, 1] }), 'song');
    const tally = rhythmTally([early, late]);
    expect(tally.passed).toBe(1);
    expect(tally.total).toBe(2);
    expect(tally.notes).toEqual({ hit: 7 + 3, total: 7 + 5 });
    expect(tally.timing?.meanMs ?? 0).toBeLessThan(0);
    expect(rhythmTally([]).timing).toBeNull();
  });
});
