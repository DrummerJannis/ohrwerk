import { describe, expect, it } from 'vitest';
import { tokenChord } from '@/generators/progression';
import { hasAccompaniment, songbookKeys, songInKey } from './songbook';
import {
  CHORD_REVEAL_AFTER,
  chordCleanKeys,
  chordFromNotes,
  OTHER_CHORD,
  chordGripIn,
  chordKeyboardRange,
  chordPalette,
  chordRows,
  chordSlots,
  chordStage,
  chordTrainerProgress,
  nextChordRow,
  pickChord,
  revealChord,
  sameChord,
  startChordTrainer,
  suggestedChordKey,
  windowMusical,
  type ChordTrainerState,
  soundsLikeChord,
} from './songbook-chords';
import { requireSong, SONGS } from './songs';

const ACCOMPANIED = SONGS.filter((def) => hasAccompaniment({ song: requireSong(def.id) }));

function trainer(id: string, mode: 'find' | 'play'): ChordTrainerState {
  const song = requireSong(id);
  const slots = chordSlots(song);
  return startChordTrainer(mode, slots, chordRows(song, slots));
}

function pick(state: ChordTrainerState, token: string) {
  return pickChord(state, token);
}

describe('Liederbuch: Begleiten (D-140)', () => {
  it('19 Lieder lassen sich begleiten, nur Melodien (Kanon, Moll-Lieder ohne Akkorde) nicht', () => {
    expect(ACCOMPANIED).toHaveLength(19);
    const without = SONGS.filter((def) => !ACCOMPANIED.includes(def)).map((def) => def.id);
    expect(without.sort()).toEqual(['greensleeves', 'jakob', 'sailor']);
  });

  it('Zeilen decken alle Wechsel lückenlos, jede mit mindestens zwei Akkorden', () => {
    for (const def of ACCOMPANIED) {
      const song = requireSong(def.id);
      const slots = chordSlots(song);
      const rows = chordRows(song, slots);
      expect(rows.length, def.id).toBeGreaterThan(0);
      expect(rows[0]?.start, def.id).toBe(0);
      expect(rows.at(-1)?.end, def.id).toBe(slots.length);
      expect(rows.at(-1)?.to, def.id).toBe(song.length);
      rows.forEach((row, i) => {
        expect(row.end - row.start, `${def.id} Zeile ${String(i + 1)}`).toBeGreaterThanOrEqual(2);
        const next = rows[i + 1];
        if (next) {
          expect(next.start, def.id).toBe(row.end);
          expect(next.from, def.id).toBe(row.to);
        }
        // Jeder Wechsel beginnt in seiner Zeile, und die Zeile hat Melodie.
        for (const slot of slots.slice(row.start, row.end)) {
          expect(slot.beat, def.id).toBeGreaterThanOrEqual(row.from - 1e-9);
          expect(slot.beat, def.id).toBeLessThan(row.to);
        }
        expect(song.notes.some((n) => n.beat < row.to && n.beat + n.beats > row.from)).toBe(true);
      });
      // Gleiche Akkorde hintereinander nur nach einer Pause der Begleitung (V und V⁷ als einer).
      slots.slice(1).forEach((slot, i) => {
        const before = slots[i];
        if (before && sameChord(slot.token, before.token)) {
          expect(before.beat + before.beats, def.id).toBeLessThan(slot.beat);
        }
      });
    }
  });

  it('Auswahl: die Hauptakkorde und die des Liedes, nach Stufen; V⁷ nur ohne einfaches V', () => {
    const palette = (id: string) =>
      chordPalette(requireSong(id).def.mode, chordSlots(requireSong(id))).map((p) => p.display);
    expect(palette('mary')).toEqual(['I', 'IV', 'V']);
    expect(palette('fuchs')).toEqual(['I', 'IV', 'V7']);
    expect(palette('schlaf')).toEqual(['I', 'IV', 'V']);
    expect(palette('merry')).toEqual(['I', 'ii', 'iii', 'IV', 'V', 'vi']);
    expect(palette('amazing')).toEqual(['I', 'IV', 'V', 'vi']);
    expect(palette('elise')).toEqual(['i', 'iv', 'V']);
    // Jeder Wechsel lässt sich auswählen, in jeder Tonart benennen und greifen.
    for (const def of ACCOMPANIED) {
      const slots = chordSlots(requireSong(def.id));
      const tokens = chordPalette(def.mode, slots).map((p) => p.token);
      for (const slot of slots) expect(tokens.some((t) => sameChord(t, slot.token))).toBe(true);
      for (const key of songbookKeys(def.mode)) {
        const sk = songInKey(def.id, key);
        const range = chordKeyboardRange(sk.tonic);
        for (const slot of slots) {
          expect(() => tokenChord(key, slot.token)).not.toThrow();
          for (const pitch of chordGripIn(key, slot.token, sk.tonic)) {
            expect(pitch, `${def.id} ${key.tonic} ${slot.token}`).toBeGreaterThanOrEqual(range.low);
            expect(pitch, `${def.id} ${key.tonic} ${slot.token}`).toBeLessThanOrEqual(range.high);
          }
        }
      }
    }
  });

  it('erkennt gegriffene Akkorde in jeder Lage, die Dominante auch mit Septime', () => {
    const c = { tonic: 'C', mode: 'major' } as const;
    const palette = chordPalette('major', chordSlots(requireSong('fuchs')));
    expect(chordFromNotes(c, palette, [60, 64, 67])).toBe('I');
    expect(chordFromNotes(c, palette, [57, 60, 65])).toBe('IV');
    expect(chordFromNotes(c, palette, [55, 59, 62])).toBe('V');
    expect(chordFromNotes(c, palette, [55, 59, 62, 65])).toBe('V');
    expect(chordFromNotes(c, palette, [59, 65, 67])).toBe('V');
    // Zu wenig Töne oder kein Akkord der Auswahl.
    expect(chordFromNotes(c, palette, [60, 64])).toBeNull();
    expect(chordFromNotes(c, palette, [60, 72, 84])).toBeNull();
    expect(chordFromNotes(c, palette, [57, 60, 64])).toBeNull();
    const a = { tonic: 'A', mode: 'minor' } as const;
    const minor = chordPalette('minor', chordSlots(requireSong('elise')));
    expect(chordFromNotes(a, minor, [57, 60, 64])).toBe('i');
    expect(chordFromNotes(a, minor, [56, 59, 64])).toBe('V');
    expect(chordFromNotes(a, minor, [62, 65, 69])).toBe('iv');
  });

  it('ein Akkord außerhalb der Auswahl zählt als Antwort, lose Töne und Cluster nicht', () => {
    // Dreiklänge und Septakkorde in jeder Umkehrung, auch ohne Quinte.
    for (const notes of [
      [57, 60, 64],
      [64, 67, 72],
      [60, 63, 66],
      [60, 64, 68],
      [60, 65, 67],
      [55, 59, 62, 65],
      [57, 60, 64, 67],
      [55, 59, 65],
    ]) {
      expect(soundsLikeChord(notes), notes.join(' ')).toBe(true);
    }
    for (const notes of [
      [60, 64],
      [60, 62, 64],
      [60, 61, 62],
      [60, 72, 84],
      [60, 62, 64, 65, 67],
    ]) {
      expect(soundsLikeChord(notes), notes.join(' ')).toBe(false);
    }
    // Als Antwort ist er falsch.
    const r = pickChord(trainer('mary', 'find'), OTHER_CHORD);
    expect(r.outcome).toEqual({ kind: 'wrong', revealed: false });
  });

  it('Griff in Grundstellung um den Grundton', () => {
    const c = { tonic: 'C', mode: 'major' } as const;
    expect(chordGripIn(c, 'I', 60)).toEqual([60, 64, 67]);
    expect(chordGripIn(c, 'IV', 60)).toEqual([65, 69, 72]);
    expect(chordGripIn(c, 'V7', 60)).toEqual([55, 59, 62, 65]);
  });

  it('Heraushören: falsche Akkorde zählen, nach jeder Zeile eine Pause, V⁷ gilt als V', () => {
    // Mary: Zeile 1 I V I, Zeile 2 V I.
    let s = trainer('mary', 'find');
    expect(chordTrainerProgress(s)).toEqual({ done: 0, total: 5 });
    let r = pick(s, 'IV');
    expect(r.outcome).toEqual({ kind: 'wrong', revealed: false });
    s = r.state;
    expect(s.mistakes).toBe(1);
    for (const token of ['I', 'V']) s = pick(s, token).state;
    r = pick(s, 'I');
    expect(r.outcome.kind).toBe('right');
    s = r.state;
    expect(s.phase).toBe('row-done');
    expect(pick(s, 'V').outcome.kind).toBe('ignored');
    s = nextChordRow(s);
    expect(s).toMatchObject({ phase: 'play', row: 1, pos: 3 });
    s = pick(s, 'V7').state;
    s = pick(s, 'I').state;
    expect(s).toMatchObject({ phase: 'done', mistakes: 1, hints: 0 });
    expect(chordTrainerProgress(s)).toEqual({ done: 5, total: 5 });
  });

  it('Heraushören ohne Aufdecken; die Hilfe zeigt den Akkord einmal je Wechsel', () => {
    let s = trainer('mary', 'find');
    for (let i = 0; i < 4; i++) s = pick(s, 'IV').state;
    expect(s).toMatchObject({ mistakes: 4, hints: 0, shown: false });
    s = revealChord(s);
    s = revealChord(s);
    expect(s).toMatchObject({ hints: 1, shown: true });
    s = pick(s, 'I').state;
    expect(s.shown).toBe(false);
  });

  it('Aus dem Kopf: ohne Pausen, nach zwei Fehlversuchen ist der Akkord markiert', () => {
    let s = trainer('mary', 'play');
    s = pick(s, 'V').state;
    const r = pick(s, 'IV');
    expect(CHORD_REVEAL_AFTER).toBe(2);
    expect(r.outcome).toEqual({ kind: 'wrong', revealed: true });
    s = pick(r.state, 'V').state;
    expect(s).toMatchObject({ mistakes: 3, hints: 1, shown: true });
    for (const token of ['I', 'V', 'I']) s = pick(s, token).state;
    // Am Ende von Zeile 1 geht es ohne Pause weiter.
    expect(s).toMatchObject({ phase: 'play', row: 1, pos: 3 });
    for (const token of ['V', 'I']) s = pick(s, token).state;
    expect(s).toMatchObject({ phase: 'done', mistakes: 3, hints: 1 });
  });

  it('Zeitfenster: Melodie und Begleitung ab Schlag 0, auf das Fenster gekürzt', () => {
    const sk = songInKey('mary', { tonic: 'G', mode: 'major' });
    const music = windowMusical(sk, 24, 32, true);
    expect(music.length).toBe(8);
    const melody = music.notes.filter((n) => n.tag === 'melody');
    expect(melody[0]?.beat).toBe(0);
    expect(melody.map((n) => n.pitch - sk.shift)).toEqual([62, 62, 64, 62, 60]);
    expect(music.notes.every((n) => n.beat >= 0 && n.beat + n.beats <= 8 + 1e-9)).toBe(true);
    expect(music.notes.some((n) => n.tag === 'bass')).toBe(true);
    expect(windowMusical(sk, 24, 32, false).notes.every((n) => n.tag === 'melody')).toBe(true);
  });

  it('Stufen: herausgehört, sitzt (höchstens ein Fehler), nächste Tonart', () => {
    expect(chordStage(undefined)).toBe('new');
    expect(chordStage({ chordsFoundAt: null })).toBe('new');
    expect(chordStage({ chordsFoundAt: 5 })).toBe('found');
    expect(chordStage({ chordsBest: { C: 3 } })).toBe('found');
    expect(chordStage({ chordsBest: { C: 1 } })).toBe('memorized');
    expect(chordCleanKeys({ chordsBest: { C: 0, G: 2 } })).toEqual(['C']);
    expect(suggestedChordKey('major', undefined)).toEqual({ tonic: 'C', mode: 'major' });
    expect(suggestedChordKey('major', { chordsBest: { C: 0 } })).toEqual({
      tonic: 'G',
      mode: 'major',
    });
    expect(suggestedChordKey('minor', { chordsBest: { A: 0 } })).toEqual({
      tonic: 'E',
      mode: 'minor',
    });
  });
});
