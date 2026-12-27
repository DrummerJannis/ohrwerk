import { describe, expect, it } from 'vitest';
import { keyScale } from '@/theory/keys';
import { eventTicks, melodyScore, melodySound } from '@/theory/melody';
import { noteTicks, TPQ } from '@/theory/rhythm';
import { chromaOf, parseNote } from '@/theory/pitch';
import { sheetBarAt, songSheet, spellInKey } from './song-sheet';
import { songbookKeys, songInKey } from './songbook';
import { chordChanges, melodyTokens, parseSong, SONGS } from './songs';

describe('Schreibweise in der Tonart (D-169)', () => {
  it('Dur: dieselbe Stufe in der neuen Tonart, auch über die Oktavgrenze', () => {
    expect(spellInKey('F4', 'major', { tonic: 'D', mode: 'major' }, 2)).toBe('G4');
    expect(spellInKey('B3', 'major', { tonic: 'D', mode: 'major' }, 2)).toBe('C#4');
    expect(spellInKey('E4', 'major', { tonic: 'Eb', mode: 'major' }, 3)).toBe('G4');
    expect(spellInKey('F4', 'major', { tonic: 'Eb', mode: 'major' }, 3)).toBe('Ab4');
    expect(spellInKey('B4', 'major', { tonic: 'Eb', mode: 'major' }, 3)).toBe('D5');
    expect(spellInKey('C4', 'major', { tonic: 'C', mode: 'major' }, 0)).toBe('C4');
  });

  it('Moll: erhöhte Stufen bleiben erhöht (Gis in a-Moll ist in e-Moll Dis, in f-Moll E)', () => {
    expect(spellInKey('G#4', 'minor', { tonic: 'E', mode: 'minor' }, -5)).toBe('D#4');
    expect(spellInKey('G#4', 'minor', { tonic: 'F', mode: 'minor' }, -4)).toBe('E4');
    expect(spellInKey('D#5', 'minor', { tonic: 'F#', mode: 'minor' }, -3)).toBe('B#4');
    expect(spellInKey('F#4', 'minor', { tonic: 'C', mode: 'minor' }, 3)).toBe('A4');
    expect(spellInKey('C5', 'minor', { tonic: 'G', mode: 'minor' }, -2)).toBe('Bb4');
  });
});

describe('Lied als Noten (D-169)', () => {
  const cases = SONGS.flatMap((def) =>
    songbookKeys(def.mode).map((key) => ({ def, key, name: `${def.id} in ${key.tonic}` })),
  );

  it.each(cases)('$name: Töne, Längen, Takte und Akkorde stimmen', ({ def, key }) => {
    const sk = songInKey(def.id, key);
    const sheet = songSheet(sk);
    const { song } = sk;
    const lead = sheet.bars[0]?.start ?? 0;

    // Dieselben Töne in derselben Länge wie beim Anhören (Haltebögen zusammengefasst).
    const sound = melodySound(sheet.melody).filter((n) => n.midi !== null);
    expect(sound.map((n) => n.midi)).toEqual(sk.notes);
    expect(sound.map((n) => n.ticks)).toEqual(song.notes.map((n) => Math.round(n.beats * TPQ)));
    expect(sound.map((n) => n.at)).toEqual(
      song.notes.map((n) => Math.round((n.beat - lead) * TPQ)),
    );

    // Takte lückenlos bis zum Ende; nur der Auftakt ist kürzer.
    expect(sheet.bars.at(-1)?.end).toBeCloseTo(song.length);
    sheet.bars.forEach((b, i) => {
      if (i > 0) expect(b.start).toBeCloseTo(sheet.bars[i - 1]?.end ?? -1);
      if (i > 0 || lead === 0) expect(b.end - b.start).toBeCloseTo(song.bar);
    });
    expect(sheet.melody.pickup).toBe(Math.round(((song.bar - lead) % song.bar) * TPQ));

    // Jedes Akkordsymbol steht über dem Ton (oder der Pause), mit dem sein Akkord beginnt.
    const starts: number[] = [];
    let at = 0;
    for (const e of sheet.melody.events) {
      starts.push(at);
      at += eventTicks(e);
    }
    expect(at).toBe(Math.round((song.length - lead) * TPQ));
    const placed = sheet.chords.flatMap((token, i) => (token ? [[starts[i], token]] : []));
    const expected = chordChanges(song).map((c) => [
      Math.round((Math.max(c.beat, lead) - lead) * TPQ),
      c.token,
    ]);
    expect(placed).toEqual(expected);

    // Kein Ton über einen Taktstrich: Das Notenbild teilt nichts mehr, und jeder Takt ist voll.
    const score = melodyScore(sheet.melody, {
      clef: 'treble',
      signature: sheet.signature,
      texts: sheet.chords,
    });
    expect(score.bars).toHaveLength(sheet.bars.length);
    expect(score.bars.flatMap((b) => b.notes)).toHaveLength(sheet.melody.events.length);
    score.bars.forEach((b, i) => {
      const bar = sheet.bars[i];
      const ticks = b.notes.reduce((sum, n) => sum + noteTicks(n), 0);
      expect(ticks).toBe(Math.round(((bar?.end ?? 0) - (bar?.start ?? 0)) * TPQ));
    });
    expect(score.bars.flatMap((b) => b.notes).filter((n) => n.text)).toHaveLength(expected.length);

    // Stammtöne des Liedes stehen als Töne der Tonleiter da (Vorzeichen wie in der Vorzeichnung).
    const scale = keyScale(key);
    const names = sheet.melody.events.flatMap((e) => (e.pitch ? [e.pitch] : []));
    const plain = melodyTokens(def)
      .filter((t) => t.name !== null)
      .map((t) => parseNote(t.name ?? 'C4').alt === 0);
    const sounding = melodySound(sheet.melody).filter((n) => n.pitch !== null);
    sounding.forEach((n, i) => {
      if (plain[i]) expect(scale).toContain(parseNote(n.pitch ?? 'C4').pc);
    });
    expect(names.every((n) => chromaOf(n) >= 0)).toBe(true);
  });

  it('Auftakt: Zum Geburtstag beginnt mit einer Viertel Auftakt, der Akkord auf der Eins', () => {
    const sheet = songSheet(songInKey('geburtstag', { tonic: 'C', mode: 'major' }));
    expect(sheet.melody.pickup).toBe(TPQ);
    expect(sheet.bars[0]).toEqual({ start: 2, end: 3 });
    expect(sheet.bars[1]).toEqual({ start: 3, end: 6 });
    expect(sheet.melody.events.slice(0, 3)).toEqual([
      { pitch: 'G3', value: 8, dots: 1, tie: false },
      { pitch: 'G3', value: 16, dots: 0, tie: false },
      { pitch: 'A3', value: 4, dots: 0, tie: false },
    ]);
    expect(sheet.chords.slice(0, 3)).toEqual([null, null, 'I']);
    expect(sheet.signature).toBe(0);
  });

  it('Ohne Auftakt: Alle meine Entchen in D-Dur mit zwei Kreuzen, ganze Takte', () => {
    const sheet = songSheet(songInKey('entchen', { tonic: 'D', mode: 'major' }));
    expect(sheet.melody.pickup).toBe(0);
    expect(sheet.signature).toBe(2);
    expect(sheet.bars[0]).toEqual({ start: 0, end: 4 });
    expect(sheet.melody.events.map((e) => e.pitch).slice(0, 4)).toEqual(['D4', 'E4', 'F#4', 'G4']);
    expect(sheet.chords[0]).toBe('I');
  });

  it('Ton über einen Akkordwechsel: geteilt und gebunden, das Symbol auf dem zweiten Teil', () => {
    // In den Liedern fällt jeder Wechsel auf einen Toneinsatz; ein ausgedachtes Lied prüft den Fall.
    const base = SONGS.find((s) => s.id === 'entchen');
    if (!base) throw new Error('entchen fehlt');
    const song = parseSong({ ...base, melody: 'C4:4 E4:2 R:2', chords: 'I:2 IV:2 I:2 V:2' });
    const sheet = songSheet({
      song,
      key: { tonic: 'C', mode: 'major' },
      shift: 0,
      tonic: 60,
      notes: [60, 64],
    });
    expect(sheet.melody.events).toEqual([
      { pitch: 'C4', value: 2, dots: 0, tie: true },
      { pitch: 'C4', value: 2, dots: 0, tie: false },
      { pitch: 'E4', value: 2, dots: 0, tie: false },
      { pitch: null, value: 2, dots: 0, tie: false },
    ]);
    expect(sheet.chords).toEqual(['I', 'IV', 'I', 'V']);
  });

  it('Takt zur Liedzeit: Auftakt ist Takt 0, vor und nach dem Lied keiner', () => {
    const sheet = songSheet(songInKey('geburtstag', { tonic: 'C', mode: 'major' }));
    expect(sheetBarAt(sheet, 1.5)).toBeNull();
    expect(sheetBarAt(sheet, 2)).toBe(0);
    expect(sheetBarAt(sheet, 2.9)).toBe(0);
    expect(sheetBarAt(sheet, 3)).toBe(1);
    expect(sheetBarAt(sheet, 26.99)).toBe(sheet.bars.length - 1);
    expect(sheetBarAt(sheet, 27)).toBeNull();
  });
});
