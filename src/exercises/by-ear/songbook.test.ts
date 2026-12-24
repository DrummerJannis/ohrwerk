import { describe, expect, it } from 'vitest';
import { SONGS } from '@/exercises/by-ear/songs';
import {
  cleanKeys,
  hasAccompaniment,
  songKeyboardRange,
  songMusical,
  keyFromSlug,
  keySlug,
  listenRange,
  nextSection,
  PLAY_REVEAL_AFTER,
  pressKey,
  revealNext,
  songbookKeys,
  songInKey,
  songSections,
  songsOfLevel,
  songStage,
  stageMilestones,
  startTrainer,
  suggestedKey,
  trainerProgress,
  type SongProgress,
  type TrainerState,
} from './songbook';

const NOTES = [60, 62, 64, 65, 67, 67, 69, 69];
const SECTIONS = [
  { start: 0, end: 4 },
  { start: 4, end: 8 },
];

/** Spielt die nächsten `count` Töne richtig. */
function playRight(state: TrainerState, count: number): TrainerState {
  let s = state;
  for (let i = 0; i < count; i++) s = pressKey(s, s.notes[s.pos] ?? -1).state;
  return s;
}

describe('Liederbuch: Tonarten und Abschnitte', () => {
  it('Original zuerst, dann nach Vorzeichen; Schlüssel ohne Kreuz-Zeichen', () => {
    expect(songbookKeys('major').map(keySlug)).toEqual(['C', 'G', 'F', 'D', 'Bb', 'A', 'Eb']);
    expect(songbookKeys('minor').map(keySlug)).toEqual(['A', 'E', 'D', 'B', 'G', 'Fs', 'C']);
    expect(keyFromSlug('Fs', 'minor')).toEqual({ tonic: 'F#', mode: 'minor' });
    expect(keyFromSlug('Xy', 'major')).toEqual({ tonic: 'C', mode: 'major' });
    expect(keyFromSlug(null, 'minor')).toEqual({ tonic: 'A', mode: 'minor' });
  });

  it('Abschnitte decken jedes Lied lückenlos ab', () => {
    for (const def of SONGS) {
      const sections = songSections(def);
      expect(sections[0]?.start, def.id).toBe(0);
      sections.forEach((s, i) => {
        if (i > 0) expect(s.start).toBe(sections[i - 1]?.end);
      });
      expect(sections.at(-1)?.end, def.id).toBe(
        songInKey(def.id, keyFromSlug(null, def.mode)).notes.length,
      );
    }
  });

  it('transponiert in die Nähe der Originallage', () => {
    const c = songInKey('entchen', { tonic: 'C', mode: 'major' });
    const g = songInKey('entchen', { tonic: 'G', mode: 'major' });
    expect(c.notes.slice(0, 3)).toEqual([60, 62, 64]);
    expect(g.shift).toBe(-5);
    expect(g.notes[0]).toBe(55);
    expect(g.tonic).toBe(55);
  });

  it('spielt Ausschnitte ab dem ersten Ton, mit passender Begleitung', () => {
    const sk = songInKey('entchen', { tonic: 'G', mode: 'major' });
    const second = songSections(sk.song.def)[1];
    if (!second) throw new Error('Abschnitt fehlt');
    const musical = songMusical(sk, second, true);
    const melody = musical.notes.filter((n) => n.tag === 'melody');
    expect(melody.map((n) => n.pitch)).toEqual(sk.notes.slice(second.start, second.end));
    expect(melody[0]?.beat).toBe(0);
    const chords = musical.notes.filter((n) => n.tag !== 'melody');
    expect(chords.length).toBeGreaterThan(0);
    expect(chords.every((n) => n.beat >= 0 && n.beat + n.beats <= (musical.length ?? 0))).toBe(
      true,
    );
    expect(songMusical(sk, second, false).notes.every((n) => n.tag === 'melody')).toBe(true);
    expect(hasAccompaniment(sk)).toBe(true);
  });

  it('Klaviatur: alle Töne und der Grundton, an weißen Tasten, mindestens gut eine Oktave', () => {
    for (const def of SONGS) {
      for (const key of songbookKeys(def.mode)) {
        const sk = songInKey(def.id, key);
        const { low, high } = songKeyboardRange(sk);
        for (const n of [...sk.notes, sk.tonic]) {
          expect(n, `${def.id} ${key.tonic}`).toBeGreaterThanOrEqual(low);
          expect(n, `${def.id} ${key.tonic}`).toBeLessThanOrEqual(high);
        }
        expect(high - low).toBeGreaterThanOrEqual(17);
        expect([low % 12, high % 12].some((pc) => [1, 3, 6, 8, 10].includes(pc))).toBe(false);
      }
    }
  });

  it('jede Stufe hat Lieder', () => {
    expect(songsOfLevel(1).length).toBeGreaterThanOrEqual(3);
    expect(songsOfLevel(2).length).toBeGreaterThanOrEqual(3);
    expect(songsOfLevel(3).length).toBeGreaterThanOrEqual(3);
  });
});

describe('Liederbuch: Trainer', () => {
  it('Heraushören: der erste Ton ist vorgegeben, nach jedem Abschnitt eine Pause', () => {
    let s = startTrainer('find', NOTES, SECTIONS);
    expect(s.pos).toBe(1);
    expect(trainerProgress(s)).toEqual({ done: 1, total: 8 });
    s = playRight(s, 3);
    expect(s.phase).toBe('section-done');
    expect(s.section).toBe(0);
    // Tasten zählen in der Pause nicht.
    expect(pressKey(s, 67).outcome.kind).toBe('ignored');
    s = nextSection(s);
    expect(s).toMatchObject({ phase: 'play', section: 1, pos: 4 });
    s = playRight(s, 4);
    expect(s.phase).toBe('done');
    expect(s.mistakes).toBe(0);
  });

  it('falsche Taste: zählt und zeigt beim Heraushören sofort die Richtung', () => {
    const s = startTrainer('find', NOTES, SECTIONS);
    const low = pressKey(s, 59);
    expect(low.outcome).toEqual({
      kind: 'wrong',
      direction: 'up',
      showDirection: true,
      revealed: false,
    });
    const high = pressKey(low.state, 70);
    expect(high.outcome).toMatchObject({ direction: 'down' });
    expect(high.state.mistakes).toBe(2);
    expect(high.state.pos).toBe(1);
    // Die Oktave zählt: d² statt d¹ ist falsch.
    expect(pressKey(s, 74).outcome.kind).toBe('wrong');
  });

  it('Heraushören: der letzte bekannte Ton darf ohne Fehler noch einmal klingen', () => {
    let s = startTrainer('find', NOTES, SECTIONS);
    expect(pressKey(s, 60)).toEqual({ state: s, outcome: { kind: 'anchor' } });
    s = playRight(s, 3);
    s = nextSection(s);
    // Im zweiten Abschnitt ist f¹ der Anker; „Anhören“ beginnt mit ihm.
    expect(pressKey(s, 65).outcome.kind).toBe('anchor');
    expect(listenRange(s)).toEqual({ start: 3, end: 8 });
    expect(listenRange(startTrainer('find', NOTES, SECTIONS))).toEqual({ start: 0, end: 4 });
    // Ein wiederholter Ton ist der gesuchte: g¹ g¹ zählt als richtig.
    s = playRight(s, 1);
    expect(pressKey(s, 67).outcome.kind).toBe('right');
    // Am Stück zählt jede falsche Taste, auch der Ton davor.
    expect(pressKey(startTrainer('play', NOTES, SECTIONS), 60).outcome.kind).toBe('wrong');
  });

  it('am Stück: Richtung erst nach Fehlversuchen, dann die Taste; keine Pausen', () => {
    let s = startTrainer('play', NOTES, SECTIONS);
    const first = pressKey(s, 50);
    expect(first.outcome).toMatchObject({ showDirection: false, revealed: false });
    s = first.state;
    expect(pressKey(s, 50).outcome).toMatchObject({ showDirection: true, revealed: false });
    for (let i = 1; i < PLAY_REVEAL_AFTER; i++) s = pressKey(s, 50).state;
    expect(s.shown).toBe(true);
    expect(s.hints).toBe(1);
    expect(s.mistakes).toBe(PLAY_REVEAL_AFTER);
    // Weitere Fehlversuche decken nicht noch einmal auf.
    s = pressKey(s, 50).state;
    expect(s.hints).toBe(1);
    s = playRight(s, 3);
    expect(s).toMatchObject({ phase: 'play', section: 1, pos: 4, shown: false, missesHere: 0 });
    s = playRight(s, 4);
    expect(s.phase).toBe('done');
  });

  it('Hilfe „Nächster Ton“ zählt einmal je Ton', () => {
    let s = startTrainer('find', NOTES, SECTIONS);
    s = revealNext(revealNext(s));
    expect(s).toMatchObject({ shown: true, hints: 1 });
    s = playRight(s, 1);
    expect(s.shown).toBe(false);
    s = revealNext(s);
    expect(s.hints).toBe(2);
  });

  it('Weitermachen ab einem späteren Abschnitt', () => {
    const s = startTrainer('find', NOTES, SECTIONS, 1);
    expect(s).toMatchObject({ pos: 4, section: 1 });
    expect(startTrainer('find', NOTES, SECTIONS, 9).section).toBe(1);
  });
});

describe('Liederbuch: Fortschritt', () => {
  const progress = (p: Partial<SongProgress>): SongProgress => ({
    foundAt: null,
    best: {},
    resume: null,
    ...p,
  });

  it('Stufen: neu, angefangen, herausgehört, auswendig, mehrere Tonarten', () => {
    expect(songStage(undefined)).toBe('new');
    expect(songStage(progress({}))).toBe('new');
    expect(songStage(progress({ resume: { key: 'C', section: 2 } }))).toBe('started');
    expect(songStage(progress({ best: { C: 5 } }))).toBe('started');
    expect(songStage(progress({ foundAt: 1 }))).toBe('found');
    expect(songStage(progress({ foundAt: 1, best: { C: 1 } }))).toBe('memorized');
    expect(songStage(progress({ best: { C: 0, G: 1 } }))).toBe('keys');
    expect(stageMilestones('keys')).toBe(3);
    expect(stageMilestones('started')).toBe(0);
  });

  it('schlägt eine neue Tonart vor, sobald eine sitzt', () => {
    expect(suggestedKey('major', undefined)).toEqual({ tonic: 'C', mode: 'major' });
    expect(suggestedKey('major', progress({ best: { C: 0 } }))).toEqual({
      tonic: 'G',
      mode: 'major',
    });
    expect(cleanKeys(progress({ best: { C: 0, G: 3 } }))).toEqual(['C']);
  });
});
