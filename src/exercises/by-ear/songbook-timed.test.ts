import { describe, expect, it } from 'vitest';
import { hasAccompaniment, songInKey } from './songbook';
import { chordRows, chordSlots, OTHER_CHORD, type ChordSlot } from './songbook-chords';
import {
  barLines,
  barsPerLine,
  changeSpans,
  countInBeats,
  countInClicks,
  createChordGrabber,
  evaluateTimed,
  goodWindow,
  offsetMs,
  pulseNumber,
  rowAt,
  rowCells,
  settledStatus,
  slotAt,
  suggestedTimedKey,
  spanAt,
  timedBacking,
  timedClean,
  timedCleanKeys,
  timelineLines,
  type TimedInput,
} from './songbook-timed';
import { parseSong, requireSong, SONGS, type SongDef } from './songs';

const ACCOMPANIED = SONGS.filter((def) => hasAccompaniment({ song: requireSong(def.id) }));

/** Jeder Wechsel genau auf dem Schlag, um `shift` Viertel verschoben. */
function onTime(slots: readonly ChordSlot[], shift = 0): TimedInput[] {
  return slots.map((slot) => ({ beat: slot.beat + shift, token: slot.token }));
}

describe('Liederbuch: im Takt begleiten (D-141)', () => {
  // mary: 4/4, 108 BPM, I:8 V:4 I:12 V:4 I:4 → Wechsel auf 0, 8, 12, 24, 28.
  const mary = requireSong('mary');
  const marySlots = chordSlots(mary);

  it('zählt einen Takt ein, im 6/8-Takt zwei, und hält die Eins bei Auftakten', () => {
    expect(countInBeats(mary)).toBe(4);
    expect(countInBeats(requireSong('amazing'))).toBe(3);
    expect(countInBeats(requireSong('row'))).toBe(6);
    // Ein Lied, dessen erster Akkord auf Schlag 1 eines 4/4-Takts liegt: drei Viertel mehr.
    const def: SongDef = {
      id: 'test',
      title: 'Test',
      origin: 'Test',
      mode: 'major',
      meter: '4/4',
      tempo: 100,
      melody: 'G3:1 C4:4 G3:4',
      chords: 'N:1 I:4 V:4',
      phrase: 2,
      sections: [3],
      level: 1,
    };
    expect(countInBeats(parseSong(def))).toBe(7);
    // Alle Lieder mit Begleitung: Nach dem Einzähler beginnt ein ganzer Takt.
    for (const s of ACCOMPANIED) {
      const song = requireSong(s.id);
      const first = chordSlots(song)[0]?.beat ?? 0;
      expect((countInBeats(song) + first) % song.bar, s.id).toBe(0);
    }
  });

  it('klickt im Einzähler bis zum ersten Ton der Melodie', () => {
    expect(countInClicks(mary)).toEqual([-4, -3, -2, -1]);
    // Amazing Grace beginnt mit zwei Vierteln Pause und dem Auftakt auf der Drei.
    expect(countInClicks(requireSong('amazing'))).toEqual([-3, -2, -1, 0, 1]);
    // 6/8: punktierte Viertel, zwei Takte.
    expect(countInClicks(requireSong('row'))).toEqual([-6, -4.5, -3, -1.5]);
  });

  it('zählt die Zählzeiten im Takt', () => {
    expect([-4, -3, -1, 0, 1, 3, 4].map((b) => pulseNumber(mary, b))).toEqual([
      1, 2, 4, 1, 2, 4, 1,
    ]);
    const row = requireSong('row');
    expect([-6, -4.5, 0, 1.5, 2, 3].map((b) => pulseNumber(row, b))).toEqual([1, 2, 1, 2, 2, 1]);
    const amazing = requireSong('amazing');
    expect([0, 2, 3].map((b) => pulseNumber(amazing, b))).toEqual([1, 3, 1]);
  });

  it('baut die Begleitspur: Einzähler, Melodie in der Tonart, auf Wunsch Klicks', () => {
    const sk = songInKey('mary', { tonic: 'G', mode: 'major' });
    const plain = timedBacking(sk, { click: false });
    expect(plain.length).toBe(4 + mary.length);
    const clicks = plain.notes.filter((n) => n.bus === 'metronome');
    expect(clicks.map((n) => n.beat)).toEqual([0, 1, 2, 3]);
    expect(clicks.map((n) => n.voice)).toEqual(['clickAccent', 'click', 'click', 'click']);
    const melody = plain.notes.filter((n) => n.tag === 'melody');
    expect(melody).toHaveLength(mary.notes.length);
    expect(melody[0]).toMatchObject({ beat: 4, pitch: (mary.notes[0]?.pitch ?? 0) + sk.shift });

    const withClick = timedBacking(sk, { click: true });
    const pulses = withClick.notes.filter((n) => n.bus === 'metronome');
    expect(pulses).toHaveLength(4 + mary.length);
    // Auf jeder Eins betont, sonst leise.
    for (const n of pulses) {
      expect(n.voice).toBe(n.beat % 4 === 0 ? 'clickAccent' : 'click');
    }
    // Im 6/8-Takt auf den punktierten Vierteln.
    const row = timedBacking(songInKey('row', { tonic: 'C', mode: 'major' }), { click: true });
    const rowClicks = row.notes.filter((n) => n.bus === 'metronome').map((n) => n.beat);
    expect(rowClicks.slice(0, 6)).toEqual([0, 1.5, 3, 4.5, 6, 7.5]);
  });

  it('teilt das Lied in Abschnitte je Wechsel', () => {
    expect(changeSpans(marySlots, mary.bar)).toEqual([
      { start: -2, end: 6 },
      { start: 6, end: 10 },
      { start: 10, end: 22 },
      { start: 22, end: 26 },
      { start: 26, end: Infinity },
    ]);
    // Wechsel im Abstand eines Viertels: halbe Lücke.
    const quick: ChordSlot[] = [
      { token: 'I', beat: 0, beats: 1 },
      { token: 'V7', beat: 1, beats: 1 },
    ];
    expect(changeSpans(quick, 4)).toEqual([
      { start: -2, end: 0.5 },
      { start: 0.5, end: Infinity },
    ]);
    const spans = changeSpans(marySlots, mary.bar);
    expect([-3, -2, 5.9, 6, 30].map((b) => spanAt(spans, b))).toEqual([-1, 0, 0, 1, 4]);
    expect([-1, 0, 7.9, 8, 29].map((b) => slotAt(marySlots, b))).toEqual([-1, 0, 0, 1, 4]);
  });

  it('wertet genaue Wechsel als im Takt', () => {
    const result = evaluateTimed(marySlots, onTime(marySlots), 108, mary.bar);
    expect(result).toMatchObject({
      good: 5,
      early: 0,
      late: 0,
      missed: 0,
      wrong: 0,
      slips: 0,
      meanMs: 0,
      tendency: 'steady',
    });
    // Knapp im Fenster (120 ms bei 108 BPM = 0,216 Viertel) zählt noch.
    expect(goodWindow(108)).toBeCloseTo(0.216);
    const tight = evaluateTimed(marySlots, onTime(marySlots, 0.2), 108, mary.bar);
    expect(tight.good).toBe(5);
    expect(tight.tendency).toBe('late');
    expect(tight.meanMs).toBeCloseTo(111.1, 0);
  });

  it('erkennt zu früh, zu spät, verpasst und falsche Akkorde', () => {
    const inputs: TimedInput[] = [
      { beat: -0.5, token: 'I' }, // zu früh
      { beat: 8.4, token: 'V' }, // zu spät
      // Wechsel auf 12 fehlt.
      { beat: 23.9, token: 'IV' }, // falsch
      { beat: 24, token: 'V' }, // im Takt
      { beat: 28.1, token: 'I' }, // im Takt
    ];
    const result = evaluateTimed(marySlots, inputs, 108, mary.bar);
    expect(result.changes.map((c) => c.status)).toEqual([
      'early',
      'late',
      'missed',
      'good',
      'good',
    ]);
    expect(result.changes.map((c) => c.wrong)).toEqual([0, 0, 0, 1, 0]);
    expect(result).toMatchObject({ good: 2, early: 1, late: 1, missed: 1, wrong: 1, slips: 4 });
    expect(offsetMs(result.changes[0]!, 108)).toBe(-278);
    expect(offsetMs(result.changes[2]!, 108)).toBeNull();
  });

  it('lässt Wiederholungen und den alten Akkord vor dem Wechsel gelten', () => {
    const inputs: TimedInput[] = [
      ...onTime(marySlots),
      // Derselbe Akkord im Takt noch einmal angeschlagen.
      { beat: 1, token: 'I' },
      { beat: 2, token: 'I' },
      // Der alte Akkord kurz vor dem Wechsel auf 8 (schon in dessen Abschnitt): kein Fehler.
      { beat: 7, token: 'I' },
      // Nach dem Wechsel auf 12 noch einmal der alte: falsch.
      { beat: 13, token: 'V' },
      // V⁷ statt V zählt als derselbe Akkord.
      { beat: 25, token: 'V7' },
    ];
    const result = evaluateTimed(marySlots, inputs, 108, mary.bar);
    expect(result.good).toBe(5);
    expect(result.wrong).toBe(1);
    expect(result.changes[2]?.wrong).toBe(1);
    expect(result.slips).toBe(1);
  });

  it('nimmt den ersten passenden Anschlag und übergeht den Einzähler', () => {
    const inputs: TimedInput[] = [
      { beat: -3, token: 'I' }, // vor dem ersten Abschnitt: zählt nicht
      { beat: 0.3, token: 'I' }, // zu spät, zählt
      { beat: 0.5, token: 'I' }, // Wiederholung, ändert nichts
      ...onTime(marySlots).slice(1),
    ];
    const result = evaluateTimed(marySlots, inputs, 108, mary.bar);
    expect(result.changes[0]).toMatchObject({ status: 'late', wrong: 0 });
    expect(result.changes[0]?.offset).toBeCloseTo(0.3);
    expect(result.slips).toBe(1);
    // Ein Akkord außerhalb der Auswahl ist falsch.
    const other = evaluateTimed(marySlots, [{ beat: 3, token: OTHER_CHORD }], 108, mary.bar);
    expect(other.wrong).toBe(1);
    expect(other.missed).toBe(5);
    expect(other.meanMs).toBeNull();
    expect(other.tendency).toBeNull();
  });

  it('zeigt während des Spielens nur, was schon feststeht', () => {
    const spans = changeSpans(marySlots, mary.bar);
    const result = evaluateTimed(marySlots, [{ beat: 0.05, token: 'I' }], 108, mary.bar);
    expect(settledStatus(result, spans, 0, 0.1)).toBe('good');
    expect(settledStatus(result, spans, 1, 9)).toBeNull();
    expect(settledStatus(result, spans, 1, 10)).toBe('missed');
    expect(settledStatus(result, spans, 9, 10)).toBeNull();
  });

  it('merkt sich die Tonarten, in denen es im Takt sitzt', () => {
    expect(timedClean(0)).toBe(true);
    expect(timedClean(1)).toBe(true);
    expect(timedClean(2)).toBe(false);
    expect(timedCleanKeys({ C: 1, G: 2, F: 0 })).toEqual(['C', 'F']);
    expect(timedCleanKeys(undefined)).toEqual([]);
    expect(suggestedTimedKey('major', undefined)).toEqual({ tonic: 'C', mode: 'major' });
    expect(suggestedTimedKey('major', { C: 0 })?.tonic).not.toBe('C');
  });

  it('kommt mit allen Liedern mit Begleitung zurecht', () => {
    for (const def of ACCOMPANIED) {
      const song = requireSong(def.id);
      const slots = chordSlots(song);
      const result = evaluateTimed(slots, onTime(slots), def.tempo, song.bar);
      expect(result.good, def.id).toBe(slots.length);
      expect(result.slips, def.id).toBe(0);
      // Die Abschnitte lückenlos und in der richtigen Reihenfolge.
      const spans = changeSpans(slots, song.bar);
      spans.forEach((span, i) => {
        expect(span.start, def.id).toBeLessThan(slots[i]!.beat);
        expect(span.end, def.id).toBeGreaterThan(slots[i]!.beat);
      });
      const backing = timedBacking(songInKey(def.id, { tonic: 'C', mode: def.mode }), {
        click: true,
      });
      expect(backing.length, def.id).toBe(countInBeats(song) + song.length);
    }
  });
});

describe('Gegriffene Akkorde im Takt (D-141)', () => {
  // Kleine Erkennung für C-Dur: C-E-G = I, C-F-A = IV, G-B-D = V.
  const SHAPES: Record<string, string> = { '0,4,7': 'I', '0,5,9': 'IV', '2,7,11': 'V' };
  const recognize = (notes: readonly number[]) => {
    const pcs = [...new Set(notes.map((n) => n % 12))].sort((a, b) => a - b);
    return pcs.length >= 3 ? (SHAPES[pcs.join(',')] ?? null) : null;
  };

  it('meldet einen Griff mit dem frühesten Anschlag', () => {
    const grab = createChordGrabber(recognize);
    expect(grab.press(60, 1000)).toBeNull();
    expect(grab.press(64, 1020)).toBeNull();
    expect(grab.press(67, 1040)).toEqual({ token: 'I', ms: 1000 });
    // Eine Oktave dazu im selben Anschlag: nichts Neues.
    expect(grab.press(72, 1060)).toBeNull();
  });

  it('erkennt Umgreifen mit liegendem Ton', () => {
    const grab = createChordGrabber(recognize);
    grab.press(60, 0);
    grab.press(64, 5);
    grab.press(67, 10);
    grab.release(64);
    grab.release(67);
    expect(grab.press(65, 2000)).toBeNull();
    // c¹ liegt seit dem Anfang: Er zählt nicht als Anschlag.
    expect(grab.press(69, 2030)).toEqual({ token: 'IV', ms: 2000 });
  });

  it('erkennt gebundenes Umgreifen beim Loslassen des alten Akkords', () => {
    const grab = createChordGrabber(recognize);
    grab.press(60, 0);
    grab.press(64, 0);
    grab.press(67, 0);
    expect(grab.press(65, 1000)).toBeNull();
    expect(grab.press(69, 1010)).toBeNull();
    expect(grab.release(64)).toBeNull();
    expect(grab.release(67)).toEqual({ token: 'IV', ms: 1010 });
  });

  it('zählt denselben Akkord nur frisch angeschlagen neu', () => {
    const grab = createChordGrabber(recognize);
    grab.press(48, 0);
    grab.press(64, 0);
    expect(grab.press(67, 0)).toEqual({ token: 'I', ms: 0 });
    // Bass liegt, rechte Hand schlägt neu an: zählt.
    grab.release(64);
    grab.release(67);
    grab.press(64, 500);
    expect(grab.press(67, 510)).toEqual({ token: 'I', ms: 500 });
    // Nur ein Ton neu angeschlagen: zählt nicht.
    grab.release(67);
    expect(grab.press(67, 900)).toBeNull();
    // Alles los und neu gegriffen, auch langsam: zählt.
    grab.release(48);
    grab.release(64);
    grab.release(67);
    grab.press(48, 2000);
    grab.press(64, 2300);
    expect(grab.press(67, 2600)).toEqual({ token: 'I', ms: 2600 });
  });

  it('übergeht lose Töne', () => {
    const grab = createChordGrabber(recognize);
    expect(grab.press(60, 0)).toBeNull();
    expect(grab.press(62, 0)).toBeNull();
    expect(grab.press(64, 0)).toBeNull();
    expect(grab.release(62)).toBeNull();
  });
});

describe('Zeitleiste im Takt (D-141)', () => {
  it('legt jede Zeile lückenlos aus Wechseln, Weiterklingen und Pausen', () => {
    for (const def of ACCOMPANIED) {
      const song = requireSong(def.id);
      const slots = chordSlots(song);
      const rows = chordRows(song, slots);
      const seen = new Set<number>();
      for (const row of rows) {
        const cells = rowCells(row, slots);
        expect(cells[0]?.from, def.id).toBeCloseTo(row.from);
        expect(cells.at(-1)?.to, def.id).toBeCloseTo(row.to);
        cells.forEach((cell, i) => {
          expect(cell.to, def.id).toBeGreaterThan(cell.from);
          if (i > 0) expect(cell.from, def.id).toBeCloseTo(cells[i - 1]!.to);
          if (cell.kind === 'slot') seen.add(cell.index);
        });
      }
      // Jeder Wechsel kommt genau einmal als eigenes Feld vor.
      expect(seen.size, def.id).toBe(slots.length);
    }
  });

  it('zeigt Auftakt ohne Akkord und Akkorde über die Zeilengrenze', () => {
    const song = requireSong('amazing');
    const slots = chordSlots(song);
    const rows = chordRows(song, slots);
    const first = rowCells(rows[0]!, slots);
    expect(first[0]).toEqual({ kind: 'rest', from: 2, to: 3 });
    expect(first[1]).toMatchObject({ kind: 'slot', index: 0, from: 3 });
    // Die zweite Zeile beginnt mit dem Auftakt, über dem der Akkord davor weiterklingt.
    const second = rowCells(rows[1]!, slots);
    expect(second[0]?.kind).toBe('hold');
  });

  it('setzt Taktstriche und findet die Zeile zum Schlag', () => {
    const mary = requireSong('mary');
    expect(barLines(mary, 0, 16)).toEqual([4, 8, 12]);
    expect(barLines(mary, 2, 9)).toEqual([4, 8]);
    const amazing = requireSong('amazing');
    expect(barLines(amazing, 2, 12)).toEqual([3, 6, 9]);
    const rows = chordRows(mary, chordSlots(mary));
    expect(rowAt(rows, -3)).toBe(0);
    expect(rowAt(rows, rows.at(-1)!.from + 1)).toBe(rows.length - 1);
  });
});

describe('Leadsheet-Zeilen im Takt (D-141)', () => {
  it('teilt Lieder in Zeilen zu gleich vielen Takten', () => {
    const mary = requireSong('mary');
    expect(barsPerLine(mary, false)).toBe(2);
    expect(barsPerLine(mary, true)).toBe(4);
    expect(barsPerLine(requireSong('amazing'), false)).toBe(4);
    const slots = chordSlots(mary);
    const lines = timelineLines(mary, slots, 2);
    expect(lines.map((l) => [l.from, l.to])).toEqual([
      [0, 8],
      [8, 16],
      [16, 24],
      [24, 32],
    ]);
    // I:8 V:4 I:12 V:4 I:4: Zeile 2 beginnt mit V und I, Zeile 3 hat keinen eigenen Wechsel.
    expect(lines.map((l) => [l.start, l.end])).toEqual([
      [0, 1],
      [1, 3],
      [3, 3],
      [3, 5],
    ]);
    expect(rowCells(lines[2]!, slots)).toEqual([{ kind: 'hold', index: 2, from: 16, to: 24 }]);
  });

  it('deckt jedes Lied lückenlos ab, jeden Wechsel einmal', () => {
    for (const def of ACCOMPANIED) {
      const song = requireSong(def.id);
      const slots = chordSlots(song);
      for (const wide of [false, true]) {
        const lines = timelineLines(song, slots, barsPerLine(song, wide));
        expect(lines[0]?.from, def.id).toBeLessThanOrEqual(0);
        expect(lines.at(-1)?.to, def.id).toBeCloseTo(song.length);
        expect(lines.at(-1)?.end, def.id).toBe(slots.length);
        const indices = lines.flatMap((line) =>
          rowCells(line, slots).flatMap((c) => (c.kind === 'slot' ? [c.index] : [])),
        );
        expect(indices, def.id).toEqual(slots.map((_, i) => i));
      }
    }
  });
});
