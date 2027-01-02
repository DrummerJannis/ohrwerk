import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { calloutLeft, columnAt, Scrub, SCRUB_HOLD_MS, SCRUB_SLOP_PX } from './chart-scrub';

describe('columnAt', () => {
  it('findet die Säule unter dem Finger und klemmt neben dem Diagramm auf den Rand', () => {
    // Sieben Säulen auf 350 px ab x = 20: je 50 px breit.
    expect(columnAt(20, 20, 350, 7)).toBe(0);
    expect(columnAt(69, 20, 350, 7)).toBe(0);
    expect(columnAt(70, 20, 350, 7)).toBe(1);
    expect(columnAt(369, 20, 350, 7)).toBe(6);
    expect(columnAt(-40, 20, 350, 7)).toBe(0);
    expect(columnAt(900, 20, 350, 7)).toBe(6);
  });

  it('ohne Breite oder Säulen die erste', () => {
    expect(columnAt(50, 0, 0, 7)).toBe(0);
    expect(columnAt(50, 0, 300, 0)).toBe(0);
  });
});

describe('calloutLeft', () => {
  it('steht mittig über ihrer Säule', () => {
    // Säule 3 von 7 auf 350 px: Mitte bei 175, Anzeige 100 px breit.
    expect(calloutLeft(3, 7, 350, 100)).toBe(125);
  });

  it('bleibt an beiden Rändern ganz im Diagramm', () => {
    expect(calloutLeft(0, 7, 350, 100)).toBe(0);
    expect(calloutLeft(6, 7, 350, 100)).toBe(250);
  });

  it('breiter als das Diagramm beginnt sie an seinem linken Rand', () => {
    expect(calloutLeft(6, 7, 200, 260)).toBe(0);
  });
});

describe('Scrub', () => {
  let selected: number | null;
  let picks: (number | null)[];
  let scrub: Scrub;

  beforeEach(() => {
    vi.useFakeTimers();
    selected = null;
    picks = [];
    // 7 Säulen à 50 px ab x = 0.
    scrub = new Scrub({
      columnAt: (x) => columnAt(x, 0, 350, 7),
      selected: () => selected,
      select: (column) => {
        selected = column;
        picks.push(column);
      },
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('Antippen wählt die Säule, noch einmal Antippen hebt die Wahl auf', () => {
    scrub.down(1, 120, 40);
    expect(picks).toEqual([]);
    scrub.up(1);
    expect(selected).toBe(2);
    scrub.down(1, 125, 44);
    scrub.up(1);
    expect(selected).toBeNull();
  });

  it('eine andere Säule angetippt wechselt die Wahl', () => {
    scrub.down(1, 20, 40);
    scrub.up(1);
    scrub.down(2, 320, 40);
    scrub.up(2);
    expect(selected).toBe(6);
  });

  it('ein wenig Zittern bleibt Antippen', () => {
    scrub.down(1, 120, 40);
    scrub.move(1, 120 + SCRUB_SLOP_PX, 40 - SCRUB_SLOP_PX);
    scrub.up(1);
    expect(selected).toBe(2);
  });

  it('liegen gelassen zeigt die Säule ihren Wert schon vor dem Loslassen und bleibt gewählt', () => {
    scrub.down(1, 220, 40);
    vi.advanceTimersByTime(SCRUB_HOLD_MS - 1);
    expect(picks).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(selected).toBe(4);
    expect(scrub.scrubbing).toBe(true);
    scrub.up(1);
    // Loslassen nach dem Halten wählt nicht wieder ab.
    expect(selected).toBe(4);
    expect(scrub.scrubbing).toBe(false);
  });

  it('seitlich entlang wandert die Wahl von Säule zu Säule und bleibt nach dem Loslassen', () => {
    scrub.down(1, 10, 40);
    scrub.move(1, 30, 42);
    expect(selected).toBe(0);
    expect(scrub.scrubbing).toBe(true);
    scrub.move(1, 130, 60);
    expect(selected).toBe(2);
    // Über den Rand hinaus bleibt es bei der letzten Säule.
    scrub.move(1, 500, 80);
    expect(selected).toBe(6);
    scrub.up(1);
    expect(selected).toBe(6);
    // Kein spätes Halten mehr nach dem Loslassen.
    vi.advanceTimersByTime(SCRUB_HOLD_MS * 2);
    expect(picks.at(-1)).toBe(6);
  });

  it('seitlich entlang über eine schon gewählte Säule hebt die Wahl nicht auf', () => {
    selected = 2;
    scrub.down(1, 120, 40);
    scrub.move(1, 150, 40);
    scrub.up(1);
    expect(selected).toBe(3);
  });

  it('senkrecht gewischt scrollt die Seite: nichts wird gewählt, auch nicht später', () => {
    selected = 1;
    scrub.down(1, 120, 40);
    scrub.move(1, 124, 40 + SCRUB_SLOP_PX + 1);
    expect(scrub.scrubbing).toBe(false);
    vi.advanceTimersByTime(SCRUB_HOLD_MS * 2);
    scrub.up(1);
    expect(picks).toEqual([]);
    expect(selected).toBe(1);
  });

  it('übernimmt der Browser den Finger, bleibt die Wahl, wie sie war', () => {
    scrub.down(1, 120, 40);
    scrub.cancel(1);
    vi.advanceTimersByTime(SCRUB_HOLD_MS * 2);
    scrub.up(1);
    expect(picks).toEqual([]);
  });

  it('andere Finger zählen nicht', () => {
    scrub.down(1, 120, 40);
    scrub.move(2, 300, 40);
    scrub.up(2);
    expect(picks).toEqual([]);
    scrub.up(1);
    expect(selected).toBe(2);
  });

  it('end() hält ein laufendes Halten an', () => {
    scrub.down(1, 120, 40);
    scrub.end();
    vi.advanceTimersByTime(SCRUB_HOLD_MS * 2);
    expect(picks).toEqual([]);
  });
});
