import { describe, expect, it } from 'vitest';
import {
  ECHO_HIGH,
  ECHO_LOW,
  echoAttempt,
  echoBeat,
  echoCallNotes,
  echoCloseKind,
  echoDue,
  echoJudge,
  echoMarks,
  echoPhraseAt,
  echoPhrases,
  echoPool,
  echoReplay,
  echoRole,
  echoSounding,
  echoSummary,
  echoTip,
  echoTones,
  echoWindow,
  editDistance,
  type EchoPhrase,
  type EchoVerdict,
} from './echo';
import { ECHO_LEVELS } from './echo-options';
import { jamPlan, type JamNote } from './jam';
import { JAM_KEYS, JAM_STYLES } from './jam-options';

const chroma = (midi: number) => ((midi % 12) + 12) % 12;

describe('Ablauf', () => {
  it('wechselt Vorspielen und Nachspielen, jede Phrase zweimal', () => {
    const bars = [0, 1, 2, 3, 4, 5, 6, 7];
    expect(bars.map(echoRole)).toEqual([
      'call',
      'response',
      'call',
      'response',
      'call',
      'response',
      'call',
      'response',
    ]);
    expect(bars.map(echoPhraseAt)).toEqual([0, 0, 0, 0, 1, 1, 1, 1]);
    expect(bars.map(echoAttempt)).toEqual([1, 1, 2, 2, 1, 1, 2, 2]);
  });

  it('zählt die eigenen Töne ab einem Viertelschlag vor dem Takt bis kurz vor den nächsten', () => {
    expect(echoWindow(1)).toEqual([3.75, 7.75]);
    expect(echoWindow(13)).toEqual([51.75, 55.75]);
  });

  it('bewertet einen Nachspiel-Takt, sobald sein Fenster vorbei ist', () => {
    expect(echoDue(1, 7.7)).toEqual([]);
    expect(echoDue(1, 7.75)).toEqual([1]);
    expect(echoDue(1, 16)).toEqual([1, 3]);
    expect(echoDue(3, 24)).toEqual([3, 5]);
    // Ein Vorspiel-Takt als Anfang zählt ab dem Nachspiel-Takt danach.
    expect(echoDue(2, 16)).toEqual([3]);
  });
});

describe('Phrasen', () => {
  it('nehmen ihre Töne aus dem Tonvorrat, beim Blues erst bei „Schwer“ mit der verminderten Quinte', () => {
    // e¹ bis f²: neun weiße Tasten, am Handy hochkant in einer Reihe.
    expect(echoPool(jamPlan('pop', 'C', 'medium'), 'easy')).toEqual([64, 67, 69, 72, 74, 76]);
    expect(echoPool(jamPlan('blues', 'C', 'medium'), 'medium')).toEqual([65, 67, 70, 72, 75, 77]);
    expect(echoPool(jamPlan('blues', 'C', 'medium'), 'hard')).toEqual([65, 66, 67, 70, 72, 75, 77]);
  });

  it('passen in jeder Folge, Tonart und Stufe zu Rhythmus, Lage und Akkord', () => {
    const counts = { easy: [2, 3], medium: [3, 4], hard: [4, 5] } as const;
    const maxStep = { easy: 1, medium: 2, hard: 3 } as const;
    for (const style of JAM_STYLES) {
      for (const key of JAM_KEYS) {
        const plan = jamPlan(style, key, 'medium');
        for (const level of ECHO_LEVELS) {
          const pool = echoPool(plan, level);
          const phrase = echoPhrases(plan, level, 7);
          let landed = 0;
          for (let i = 0; i < 60; i++) {
            const { notes } = phrase(i);
            const where = `${style} ${key} ${level} #${String(i)}`;
            expect(notes.length, where).toBeGreaterThanOrEqual(counts[level][0]);
            expect(notes.length, where).toBeLessThanOrEqual(counts[level][1]);
            const chord = plan.chords[(i * 4) % plan.chords.length];
            const first = notes[0];
            expect(first && chord?.tones.includes(chroma(first.pitch)), where).toBe(true);
            expect(first?.pitch, where).toBeGreaterThanOrEqual(64);
            expect(first?.pitch, where).toBeLessThanOrEqual(74);
            const last = notes.at(-1);
            if (last && chord?.tones.includes(chroma(last.pitch))) landed++;
            expect(new Set(notes.map((n) => n.pitch)).size, where).toBeGreaterThanOrEqual(2);
            notes.forEach((n, j) => {
              expect(pool, where).toContain(n.pitch);
              expect(n.pitch).toBeGreaterThanOrEqual(ECHO_LOW);
              expect(n.pitch).toBeLessThanOrEqual(ECHO_HIGH);
              expect(n.beat, where).toBeLessThanOrEqual(3);
              expect(n.beat + n.beats, where).toBeLessThanOrEqual(4);
              const prev = notes[j - 1];
              if (!prev) return;
              expect(n.beat, where).toBeGreaterThanOrEqual(prev.beat + prev.beats);
              const step = Math.abs(pool.indexOf(n.pitch) - pool.indexOf(prev.pitch));
              expect(step, where).toBeLessThanOrEqual(maxStep[level]);
              if (level === 'easy') expect(step, where).toBeGreaterThan(0);
            });
            const next = phrase(i + 1);
            expect(
              JSON.stringify(next.notes) === JSON.stringify(notes),
              `${where}: zweimal dieselbe Phrase`,
            ).toBe(false);
          }
          // Fast immer endet eine Phrase auf einem Ton des Akkords, über dem sie zuerst erklingt,
          // auch am Rand des Tonvorrats, wo ein Ton nur einen Nachbarn hat (D-157).
          expect(landed, `${style} ${key} ${level}`).toBeGreaterThanOrEqual(54);
        }
      }
    }
  });

  it('sind mit gleichem Seed gleich, mit anderem verschieden, auch in anderer Reihenfolge abgefragt', () => {
    const plan = jamPlan('pop', 'G', 'calm');
    const a = echoPhrases(plan, 'medium', 3);
    const b = echoPhrases(plan, 'medium', 3);
    const late = b(9);
    expect(a(9)).toEqual(late);
    expect([0, 1, 2].map((i) => a(i))).toEqual([0, 1, 2].map((i) => b(i)));
    const other = echoPhrases(plan, 'medium', 4);
    expect([0, 1, 2, 3].map((i) => other(i))).not.toEqual([0, 1, 2, 3].map((i) => a(i)));
  });
});

describe('Klaviatur', () => {
  it('tönt den Tonvorrat der Phrasen und lässt bei „Tasten“ den klingenden Ton leuchten', () => {
    const blues = jamPlan('blues', 'C', 'medium');
    // Ohne die verminderte Quinte (fis), außer bei „Schwer“.
    expect(echoTones(blues, 'easy')).toEqual([0, 3, 5, 7, 10]);
    expect(echoTones(blues, 'hard')).toEqual([0, 3, 5, 6, 7, 10]);
    const keys = echoMarks(blues, 'easy', 'keys', 67, 60, 72);
    expect([...keys.entries()].sort((a, b) => a[0] - b[0])).toEqual([
      [60, 'scale'],
      [63, 'scale'],
      [65, 'scale'],
      [67, 'active'],
      [70, 'scale'],
      [72, 'scale'],
    ]);
    expect(echoMarks(blues, 'easy', 'scale', 67, 60, 72).get(67)).toBe('scale');
    expect(echoMarks(blues, 'easy', 'none', 67, 60, 72).size).toBe(0);
  });

  it('weiß, welcher Ton der Vorlage gerade klingt, beim Shuffle mit den späten Achteln', () => {
    const blues = jamPlan('blues', 'C', 'medium');
    const phrase: EchoPhrase = {
      notes: [
        { beat: 0, beats: 0.5, pitch: 67 },
        { beat: 0.5, beats: 0.5, pitch: 70 },
        { beat: 2, beats: 2, pitch: 72 },
      ],
    };
    expect(echoSounding(blues, phrase, 0.1)).toBe(67);
    expect(echoSounding(blues, phrase, 0.62)).toBeNull();
    expect(echoSounding(blues, phrase, 0.7)).toBe(70);
    expect(echoSounding(blues, phrase, 1.5)).toBeNull();
    expect(echoSounding(blues, phrase, 3.5)).toBe(72);
    expect(echoSounding(blues, phrase, 3.9)).toBeNull();
  });
});

describe('Vorlage', () => {
  it('lässt sich nach der Runde mit ihrem Takt der Band nachhören', () => {
    const plan = jamPlan('pop', 'C', 'medium');
    const phrase = echoPhrases(plan, 'easy', 1)(1);
    const replay = echoReplay(plan, 1, phrase, 'epiano');
    expect(replay.length).toBe(4);
    const calls = replay.notes.filter((n) => n.tag === 'call');
    expect(calls.map((n) => n.pitch)).toEqual(phrase.notes.map((n) => n.pitch));
    // Phrase 1 beginnt in Takt 4, wieder über dem ersten Akkord (C): ohne Schlagzeug.
    const chord = replay.notes.filter((n) => n.tag === 'chord').map((n) => chroma(n.pitch));
    expect(new Set(chord)).toEqual(new Set([0, 4, 7]));
    expect(replay.notes.some((n) => n.tag === 'drum')).toBe(false);
  });

  it('klingt beim Blues im Shuffle, sonst gerade, in der Klangfarbe der Klaviatur', () => {
    const pop = jamPlan('pop', 'C', 'medium');
    const blues = jamPlan('blues', 'C', 'medium');
    expect([0, 0.5, 1, 2.5].map((b) => echoBeat(pop, b))).toEqual([0, 0.5, 1, 2.5]);
    expect([0, 0.5, 1, 2.5].map((b) => echoBeat(blues, b))).toEqual([0, 2 / 3, 1, 2 + 2 / 3]);
    const phrase: EchoPhrase = {
      notes: [
        { beat: 0, beats: 0.5, pitch: 67 },
        { beat: 0.5, beats: 0.5, pitch: 70 },
        { beat: 1, beats: 1, pitch: 72 },
      ],
    };
    const notes = echoCallNotes(blues, phrase, 'piano');
    expect(notes.map((n) => n.beat)).toEqual([0, 2 / 3, 1]);
    expect(notes.every((n) => n.voice === 'piano' && n.tag === 'call')).toBe(true);
    expect(notes[0]?.beats).toBeCloseTo((2 / 3) * 0.9);
  });
});

describe('Bewertung', () => {
  const plan = jamPlan('pop', 'C', 'medium');
  const phrase: EchoPhrase = {
    notes: [
      { beat: 0, beats: 1, pitch: 64 },
      { beat: 1, beats: 1, pitch: 67 },
      { beat: 2, beats: 2, pitch: 69 },
    ],
  };
  /** Töne im Nachspiel-Takt 1 (Schläge ab dessen Anfang). */
  const at = (...notes: [beat: number, pitch: number][]): JamNote[] =>
    notes.map(([beat, pitch]) => ({ beat: 4 + beat, pitch }));

  it('misst, wie viele Töne anders sind', () => {
    expect(editDistance([1, 2, 3], [1, 2, 3])).toBe(0);
    expect(editDistance([1, 9, 3], [1, 2, 3])).toBe(1);
    expect(editDistance([1, 3], [1, 2, 3])).toBe(1);
    expect(editDistance([1, 2, 2, 3], [1, 2, 3])).toBe(1);
    expect(editDistance([], [1, 2])).toBe(2);
  });

  it('genau, auch eine Oktave tiefer, und im Rhythmus', () => {
    const exact = echoJudge(plan, phrase, 1, at([0.05, 64], [1.1, 67], [1.9, 69]));
    expect(exact).toEqual({
      bar: 1,
      phrase: 0,
      attempt: 1,
      result: 'exact',
      inTime: true,
      firstRight: true,
      played: [64, 67, 69],
      wanted: 3,
    });
    const octave = echoJudge(plan, phrase, 1, at([0, 52], [1, 55], [2, 57]));
    expect(octave.result).toBe('exact');
    // Richtige Töne, aber einen halben Schlag zu spät: genau, nicht im Rhythmus.
    expect(echoJudge(plan, phrase, 1, at([0.5, 64], [1.5, 67], [2.5, 69])).inTime).toBe(false);
  });

  it('fast, daneben und still, mit dem, was anders war', () => {
    const changed = echoJudge(plan, phrase, 1, at([0, 64], [1, 69], [2, 69]));
    expect(changed.result).toBe('close');
    expect(echoCloseKind(changed)).toBe('changed');
    const missing = echoJudge(plan, phrase, 1, at([0, 64], [2, 69]));
    expect(missing.result).toBe('close');
    expect(echoCloseKind(missing)).toBe('missing');
    const extra = echoJudge(plan, phrase, 1, at([0, 64], [0.5, 64], [1, 67], [2, 69]));
    expect(extra.result).toBe('close');
    expect(echoCloseKind(extra)).toBe('extra');
    const miss = echoJudge(plan, phrase, 1, at([0, 62], [1, 69], [2, 72]));
    expect(miss.result).toBe('miss');
    expect(miss.firstRight).toBe(false);
    // Der Anfang stimmte (eine Oktave höher), der Rest nicht.
    const start = echoJudge(plan, phrase, 1, at([0, 76], [1, 72], [2, 74]));
    expect(start).toMatchObject({ result: 'miss', firstRight: true });
    expect(echoJudge(plan, phrase, 1, [])).toMatchObject({ result: 'silent', firstRight: false });
    const two: EchoPhrase = {
      notes: [
        { beat: 0, beats: 2, pitch: 64 },
        { beat: 2, beats: 2, pitch: 67 },
      ],
    };
    // Bei zwei Tönen ist einer anders schon daneben.
    expect(echoJudge(plan, two, 1, at([0, 64], [2, 69])).result).toBe('miss');
  });

  it('zählt nur die Töne im eigenen Takt, sortiert nach der Zeit', () => {
    const mixed: JamNote[] = [
      { beat: 1, pitch: 72 }, // während der Vorlage
      { beat: 5, pitch: 67 },
      { beat: 3.8, pitch: 64 }, // knapp vor dem Takt: zählt schon
      { beat: 6, pitch: 69 },
      { beat: 7.8, pitch: 60 }, // knapp vor dem nächsten Takt: zählt nicht mehr
    ];
    const verdict = echoJudge(plan, phrase, 1, mixed);
    expect(verdict.played).toEqual([64, 67, 69]);
    expect(verdict.result).toBe('exact');
  });

  it('vergleicht beim Shuffle mit den späten Achteln', () => {
    const blues = jamPlan('blues', 'C', 'medium');
    const swung: EchoPhrase = {
      notes: [
        { beat: 0, beats: 0.5, pitch: 67 },
        { beat: 0.5, beats: 0.5, pitch: 70 },
        { beat: 1, beats: 1, pitch: 72 },
      ],
    };
    expect(echoJudge(blues, swung, 1, at([0, 67], [0.67, 70], [1, 72])).inTime).toBe(true);
    expect(echoJudge(blues, swung, 1, at([0, 67], [0.3, 70], [1, 72])).inTime).toBe(false);
  });
});

describe('Auswertung', () => {
  const verdict = (result: EchoVerdict['result'], inTime = false): EchoVerdict => ({
    bar: 1,
    phrase: 0,
    attempt: 1,
    result,
    inTime,
    firstRight: false,
    played: [],
    wanted: 3,
  });

  it('zählt die Nachspiel-Takte', () => {
    const summary = echoSummary([
      verdict('exact', true),
      verdict('exact'),
      verdict('close'),
      verdict('miss'),
      verdict('silent'),
    ]);
    expect(summary).toEqual({ responses: 5, played: 4, exact: 2, close: 1, inTime: 1 });
  });

  it('schlägt genau einen nächsten Schritt vor', () => {
    const s = (played: number, exact: number, inTime = exact) => ({
      responses: played,
      played,
      exact,
      close: 0,
      inTime,
    });
    expect(echoTip(s(3, 3), 'easy', 'keys', 'medium')).toBe('more');
    expect(echoTip(s(10, 2), 'medium', 'keys', 'medium')).toBe('easier');
    expect(echoTip(s(10, 2), 'easy', 'scale', 'medium')).toBe('showKeys');
    expect(echoTip(s(10, 2), 'easy', 'keys', 'medium')).toBe('slower');
    expect(echoTip(s(10, 2), 'easy', 'keys', 'calm')).toBe('firstNote');
    expect(echoTip(s(10, 6), 'easy', 'keys', 'medium')).toBe('keep');
    expect(echoTip(s(10, 9, 3), 'easy', 'keys', 'medium')).toBe('rhythm');
    expect(echoTip(s(10, 9), 'easy', 'keys', 'medium')).toBe('lessHelp');
    expect(echoTip(s(10, 9), 'easy', 'scale', 'medium')).toBe('lessHelp');
    expect(echoTip(s(10, 9), 'easy', 'none', 'medium')).toBe('harder');
    expect(echoTip(s(10, 9), 'hard', 'none', 'medium')).toBe('improvise');
  });
});
