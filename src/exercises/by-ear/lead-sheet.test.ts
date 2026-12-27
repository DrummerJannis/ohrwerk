import { describe, expect, it } from 'vitest';
import { createRng } from '@/generators/rng';
import { keyScale, keySignature } from '@/theory/keys';
import { eventTicks, melodyScore, melodySound } from '@/theory/melody';
import { pitchClassOf } from '@/theory/pitch';
import { TPQ } from '@/theory/rhythm';
import type { ExerciseConfig } from '../types';
import { leadSheet, scaleNames } from './lead-sheet';
import {
  byEarMelody,
  LEAD_ITEM,
  LEAD_MINOR_ITEM,
  melodyItem,
  scaleMelodyItem,
  songItem,
} from './melody';
import { songSheet } from './song-sheet';
import { songInKey } from './songbook';
import { chordChanges, SONGS } from './songs';

const config = (items: string[], keys: number): ExerciseConfig => ({
  items,
  voices: ['piano'],
  register: 'normal',
  params: { keys },
});

/** Töne (ohne Pausen, Haltebögen zusammengefasst) mit Schreibweise, Beginn und Länge in Ticks. */
const sounding = (sheet: NonNullable<ReturnType<typeof leadSheet>>) =>
  melodySound(sheet.melody).filter((n) => n.midi !== null);

describe('Lead Sheet nach dem Prüfen (D-170)', () => {
  it('erfundene Stücke: Töne der Tonleiter, ganze Takte, Akkorde auf ihrem ersten Ton', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const q = byEarMelody.generate(config([LEAD_ITEM], 4), createRng(seed));
      const sheet = leadSheet(q);
      if (!sheet) throw new Error(`Kein Lead Sheet für Wurf ${String(seed)}`);
      const bar = q.bar ?? 4;
      const timing = q.timing ?? [];

      // Dieselben Töne, Längen und Einsätze wie beim Anhören.
      const sound = sounding(sheet);
      expect(sound.map((n) => n.midi)).toEqual(q.notes);
      expect(sound.map((n) => n.ticks)).toEqual(timing.map((t) => Math.round(t.beats * TPQ)));
      expect(sound.map((n) => n.at)).toEqual(timing.map((t) => Math.round(t.beat * TPQ)));

      // Geschrieben mit den Tönen der Tonleiter, in der Taktart der Frage, ohne Auftakt.
      const scale = keyScale(q.key);
      for (const n of sound) expect(scale).toContain(pitchClassOf(n.pitch ?? ''));
      expect(sheet.melody.meter).toBe(bar === 3 ? '3/4' : '4/4');
      expect(sheet.melody.pickup).toBe(0);
      expect(sheet.signature).toBe(keySignature(q.key));

      // Vier ganze Takte, lückenlos gefüllt.
      expect(sheet.bars).toHaveLength(4);
      for (const b of sheet.bars) expect(b.end - b.start).toBeCloseTo(bar);
      const total = sheet.melody.events.reduce((sum, e) => sum + eventTicks(e), 0);
      expect(total).toBe(Math.round(4 * bar * TPQ));

      // Jeder Akkordwechsel steht genau einmal da, der erste über dem ersten Ton.
      const changes = chordChanges({ chords: q.chords ?? [] });
      expect(sheet.chords.filter((c) => c !== null)).toEqual(changes.map((c) => c.token));
      expect(sheet.chords[0]).toBe(changes[0]?.token);

      // Das Notenbild lässt sich setzen.
      const texts = sheet.chords.map((c) => c);
      expect(() =>
        melodyScore(sheet.melody, { clef: 'treble', signature: sheet.signature, texts }),
      ).not.toThrow();
    }
  });

  it('neue Stücke in Moll: harmonisch Moll mit Leitton, Akkorde i, iv, V und VI (D-172)', () => {
    let leadingTones = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const q = byEarMelody.generate(config([LEAD_MINOR_ITEM], 4), createRng(seed));
      expect(q.key.mode).toBe('minor');
      const sheet = leadSheet(q);
      if (!sheet) throw new Error(`Kein Lead Sheet für Wurf ${String(seed)}`);
      const sound = sounding(sheet);
      expect(sound.map((n) => n.midi)).toEqual(q.notes);

      // Geschrieben in harmonisch Moll: der Leitton mit Kreuz oder Auflösungszeichen (gis in a-Moll,
      // e in f-Moll), alles andere nach der Vorzeichnung.
      const scale = keyScale(q.key, 'harmonic');
      for (const n of sound) {
        const name = pitchClassOf(n.pitch ?? '');
        expect(scale).toContain(name);
        if (name === scale[6]) leadingTones += 1;
      }
      expect(sheet.signature).toBe(keySignature(q.key));

      const changes = chordChanges({ chords: q.chords ?? [] });
      expect(sheet.chords.filter((c) => c !== null)).toEqual(changes.map((c) => c.token));
      for (const c of changes) expect(['i', 'iv', 'V', 'VI']).toContain(c.token);
      const texts = sheet.chords.map((c) => c);
      expect(() =>
        melodyScore(sheet.melody, { clef: 'treble', signature: sheet.signature, texts }),
      ).not.toThrow();
    }
    // Der Leitton kommt oft vor: Er macht Moll zu Moll mit Dominante.
    expect(leadingTones).toBeGreaterThan(100);
  });

  // Alle Liedkarten mit Akkorden, die es gibt (nicht jedes Lied gibt es in jeder Form).
  const cards = new Set(byEarMelody.allItems());
  const songCases = SONGS.flatMap((def) =>
    (['hands', 'handslong', 'songfull'] as const)
      .filter((kind) => cards.has(songItem(kind, def.id)))
      .map((kind) => ({ def, kind, name: `${def.id} (${kind})` })),
  );

  it('es gibt Liedkarten mit Akkorden in allen drei Formen', () => {
    for (const kind of ['hands', 'handslong', 'songfull']) {
      expect(songCases.filter((c) => c.kind === kind).length).toBeGreaterThan(3);
    }
  });

  it.each(songCases)('$name: derselbe Anfang wie im Liederbuch', ({ def, kind }) => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 16; seed++) {
      const q = byEarMelody.generate(config([songItem(kind, def.id)], 6), createRng(seed));
      if (seen.has(q.key.tonic)) continue;
      seen.add(q.key.tonic);
      const sheet = leadSheet(q);
      if (!sheet) throw new Error(`Kein Lead Sheet für ${def.id} in ${q.key.tonic}`);
      const book = songSheet(songInKey(def.id, q.key));

      // Töne mit derselben Schreibweise wie im Liederbuch, derselbe Auftakt, dieselbe Taktart.
      const sound = sounding(sheet);
      const bookSound = melodySound(book.melody).filter((n) => n.midi !== null);
      expect(sound.map((n) => n.midi)).toEqual(q.notes);
      expect(sound.map((n) => n.pitch)).toEqual(
        bookSound.slice(0, sound.length).map((n) => n.pitch),
      );
      expect(sound.map((n) => n.at)).toEqual(bookSound.slice(0, sound.length).map((n) => n.at));
      expect(sheet.melody.pickup).toBe(book.melody.pickup);
      expect(sheet.melody.meter).toBe(def.meter);
      expect(sheet.signature).toBe(book.signature);

      // Takte wie im Liederbuch (der letzte aufgefüllt), Akkorde an denselben Stellen.
      expect(sheet.bars.length).toBeLessThanOrEqual(book.bars.length);
      sheet.bars.forEach((b, i) => {
        expect(b.start).toBeCloseTo(book.bars[i]?.start ?? -1);
      });
      const chordAt = (s: typeof sheet) => {
        const out: [number, string][] = [];
        let at = 0;
        s.melody.events.forEach((e, i) => {
          const c = s.chords[i];
          if (c) out.push([at, c]);
          at += eventTicks(e);
        });
        return out;
      };
      const mine = chordAt(sheet);
      expect(mine.length).toBeGreaterThan(0);
      expect(mine).toEqual(chordAt(book).slice(0, mine.length));
    }
    expect(seen.size).toBeGreaterThan(2);
  });

  it('ohne Akkorde kein Lead Sheet: Melodien allein, Fünftonraum, Transponieren', () => {
    for (const item of [
      songItem('song', 'entchen'),
      melodyItem('penta', 4),
      scaleMelodyItem('major', 4),
      scaleMelodyItem('transpose', 4),
    ]) {
      const q = byEarMelody.generate(config([item], 2), createRng(3));
      expect(leadSheet(q)).toBeNull();
    }
  });

  it('passt die Frage nicht zum Lied, schreibt es mit der Tonleiter', () => {
    const q = byEarMelody.generate(config([songItem('hands', 'mary')], 1), createRng(5));
    const changed = { ...q, notes: q.notes.map((n, i) => (i === 1 ? n + 1 : n)) };
    const sheet = leadSheet(changed);
    expect(sheet).not.toBeNull();
    expect(sounding(sheet ?? songSheet(songInKey('mary', q.key))).map((n) => n.midi)).toEqual(
      changed.notes,
    );
  });

  it('Schreibweise mit der Tonleiter: Kreuze, Bs, His und Ces, Leittöne in Moll', () => {
    expect(scaleNames([61, 66, 70, 65], { tonic: 'F#', mode: 'major' })).toEqual([
      'C#4',
      'F#4',
      'A#4',
      'E#4',
    ]);
    expect(scaleNames([61, 66, 70, 59], { tonic: 'Gb', mode: 'major' })).toEqual([
      'Db4',
      'Gb4',
      'Bb4',
      'Cb4',
    ]);
    expect(scaleNames([72], { tonic: 'C#', mode: 'major' })).toEqual(['B#4']);
    expect(scaleNames([68, 66], { tonic: 'A', mode: 'minor' })).toEqual(['G#4', 'F#4']);
    // Fremde Töne wie die Vorzeichen der Tonart.
    expect(scaleNames([61], { tonic: 'C', mode: 'major' })).toEqual(['C#4']);
    expect(scaleNames([61], { tonic: 'F', mode: 'major' })).toEqual(['Db4']);
  });
});
