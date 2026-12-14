import { describe, expect, it } from 'vitest';
import {
  barFits,
  barTicks,
  CELLS,
  cellTicks,
  meterDef,
  meterPulses,
  meterSlots,
  noteTicks,
  parseRhythm,
  RHYTHM_METERS,
  rhythmTicks,
  sameSound,
  slotAgreement,
  soundEvents,
  SLOT_TICKS,
  TPQ,
} from './rhythm';
import { noteScore, rhythmScore, slotTicks } from './notation';

describe('Notenwerte in Ticks', () => {
  it('rechnet Grundwerte, Punkte und N-tolen ganzzahlig', () => {
    const plain = { dots: 0 as const, tuplet: null };
    expect(noteTicks({ value: 4, ...plain })).toBe(TPQ);
    expect(noteTicks({ value: 1, ...plain })).toBe(4 * TPQ);
    expect(noteTicks({ value: 8, dots: 1, tuplet: null })).toBe((TPQ * 3) / 4);
    expect(noteTicks({ value: 8, dots: 0, tuplet: { num: 3, space: 2 } })).toBe(280);
    expect(noteTicks({ value: 16, dots: 0, tuplet: { num: 5, space: 4 } })).toBe(168);
    expect(noteTicks({ value: 16, dots: 0, tuplet: { num: 7, space: 4 } })).toBe(120);
    expect(noteTicks({ value: 16, dots: 0, tuplet: { num: 6, space: 4 } })).toBe(140);
  });

  it('liest die Kurzschreibweise mit Pausen, Bögen und Triolen', () => {
    const notes = parseRhythm('8. 16r {3:2 8 8~ 8} q');
    expect(notes.map((n) => n.value)).toEqual([8, 16, 8, 8, 8, 4]);
    expect(notes[0]?.dots).toBe(1);
    expect(notes[1]?.rest).toBe(true);
    expect(notes[3]?.tie).toBe(true);
    expect(notes[2]?.tuplet).toEqual({ num: 3, space: 2 });
    expect(notes[2]?.group).toBe(0);
    expect(notes[5]?.tuplet).toBeNull();
    expect(rhythmTicks(notes)).toBe(TPQ * 3);
  });

  it('lehnt kaputte Schreibweisen ab', () => {
    expect(() => parseRhythm('x')).toThrow();
    expect(() => parseRhythm('{3:2 8 8 8')).toThrow();
    expect(() => parseRhythm('8 }')).toThrow();
  });
});

describe('Bausteine und Taktarten', () => {
  it('jeder Baustein füllt genau seine Plätze', () => {
    for (const cell of CELLS) {
      expect(rhythmTicks(parseRhythm(cell.spec)), cell.id).toBe(SLOT_TICKS[cell.slot] * cell.span);
      expect(cellTicks(cell.id)).toBe(SLOT_TICKS[cell.slot] * cell.span);
    }
  });

  it('Kennungen sind eindeutig', () => {
    expect(new Set(CELLS.map((c) => c.id)).size).toBe(CELLS.length);
  });

  it('Plätze ergeben die Taktlänge, Gruppen stimmen mit dem Zähler überein', () => {
    for (const meter of RHYTHM_METERS) {
      const sum = meterSlots(meter).reduce((s, k) => s + SLOT_TICKS[k], 0);
      expect(sum, meter.id).toBe(barTicks(meter));
      expect(
        meter.groups.reduce((a, b) => a + b, 0),
        meter.id,
      ).toBe(meter.num);
    }
    expect(meterSlots(meterDef('7/8'))).toEqual(['simple', 'simple', 'compound']);
    expect(meterSlots(meterDef('6/8'))).toEqual(['compound', 'compound']);
    expect(slotTicks('3/4')).toEqual([TPQ, TPQ, TPQ]);
  });

  it('Zählzeiten zum Mitklopfen', () => {
    expect(meterPulses(meterDef('4/4')).map((p) => p.kind)).toEqual([
      'accent',
      'beat',
      'beat',
      'beat',
    ]);
    expect(meterPulses(meterDef('5/4')).map((p) => p.kind)).toEqual([
      'accent',
      'beat',
      'beat',
      'group',
      'beat',
    ]);
    expect(meterPulses(meterDef('7/8:322')).map((p) => p.at)).toEqual([0, 1260, 2100]);
  });

  it('prüft, ob Bausteine auf die Plätze passen', () => {
    const fourFour = meterDef('4/4');
    expect(barFits(fourFour, ['q', 'h', '88'])).toBe(true);
    expect(barFits(fourFour, ['q', 'h'])).toBe(false);
    expect(barFits(fourFour, ['c.q.', 'q', 'q', 'q'])).toBe(false);
    expect(barFits(meterDef('7/8'), ['88', 'q', 'c.888'])).toBe(true);
    expect(barFits(meterDef('7/8'), ['c.888', '88', 'q'])).toBe(false);
  });
});

describe('Hörbarer Verlauf', () => {
  it('fasst Bindebögen zusammen und lässt Pausen weg', () => {
    const events = soundEvents({ meter: '4/4', bars: [['q~', 'q', '8r8', 'qr']] });
    expect(events).toEqual([
      { at: 0, dur: 2 * TPQ },
      { at: 2 * TPQ + TPQ / 2, dur: TPQ / 2 },
    ]);
  });

  it('Bindebogen über den Taktstrich', () => {
    const events = soundEvents({
      meter: '2/4',
      bars: [
        ['q', '88~'],
        ['q', 'q'],
      ],
    });
    expect(events.map((e) => [e.at, e.dur])).toEqual([
      [0, TPQ],
      [TPQ, TPQ / 2],
      [TPQ * 1.5, TPQ * 1.5],
      [TPQ * 3, TPQ],
    ]);
  });

  it('gleich klingende Schreibweisen sind gleich', () => {
    expect(
      sameSound(
        { meter: '4/4', bars: [['h', 'q', 'q']] },
        { meter: '4/4', bars: [['q~', 'q', 'q', 'q']] },
      ),
    ).toBe(true);
    expect(
      sameSound(
        { meter: '4/4', bars: [['h', 'q', 'q']] },
        { meter: '4/4', bars: [['q', 'q', 'q', 'q']] },
      ),
    ).toBe(false);
    expect(
      sameSound(
        { meter: '4/4', bars: [['q', 'q', 'q', 'q']] },
        { meter: '4/4', bars: [['q', 'q', 'q', 'qr']] },
      ),
    ).toBe(false);
  });

  it('Teilbewertung je Zählzeit unterscheidet neuen Einsatz und Weiterklingen', () => {
    const target = { meter: '4/4', bars: [['h', '88', 'q']] };
    expect(slotAgreement(target, target)).toBe(1);
    // Halbe statt zwei Viertel: zweite Zählzeit klingt weiter statt neu einzusetzen.
    expect(slotAgreement(target, { meter: '4/4', bars: [['q', 'q', '88', 'q']] })).toBe(0.75);
    expect(slotAgreement(target, { meter: '4/4', bars: [['h', 'q', 'q']] })).toBe(0.75);
    expect(slotAgreement(target, { meter: '3/4', bars: [['q', 'q', 'q']] })).toBe(0);
  });
});

describe('Notenbild', () => {
  it('Balken je Baustein, Pausen ohne Balken, Triolen als Gruppe', () => {
    const score = rhythmScore({ meter: '4/4', bars: [['88', '8r8', 't888', 'q']] });
    expect(score.time).toBe('4/4');
    const notes = score.bars[0]?.notes ?? [];
    expect(notes.map((n) => n.beam)).toEqual([0, 0, null, 1, 2, 2, 2, null]);
    expect(notes.slice(4, 7).map((n) => n.tupletGroup)).toEqual([1, 1, 1]);
  });

  it('Markierungen je Baustein', () => {
    const score = rhythmScore(
      { meter: '2/4', bars: [['88', 'q']] },
      { marks: [['right', 'wrong']] },
    );
    expect(score.bars[0]?.notes.map((n) => n.mark)).toEqual(['right', 'right', 'wrong']);
  });

  it('Einzelnote mit Schlüssel', () => {
    const score = noteScore('bass', 43);
    expect(score.clef).toBe('bass');
    expect(score.bars[0]?.notes[0]?.pitches).toEqual([43]);
  });
});
