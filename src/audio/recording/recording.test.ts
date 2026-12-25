import { describe, expect, it } from 'vitest';
import { cleanName, fileProblem, formatSize, MAX_RECORDING_BYTES, recordingName } from './files';
import {
  clampRate,
  clampTime,
  formatClock,
  formatPrecise,
  gapMs,
  inLoop,
  LOOP_BACK,
  MAX_ECHO_MS,
  MIN_ECHO_MS,
  MIN_LOOP,
  nextSectionName,
  nudgeLoop,
  playFrom,
  sectionFor,
  setLoopEnd,
  setLoopStart,
  SHORT_GAP_MS,
  sortSections,
  spokenTime,
  type LoopDraft,
} from './loop';
import { computePeaks, rebucket, validPeaks } from './peaks';

const EMPTY: LoopDraft = { loop: null, pending: null };

describe('Heraushören: Schleife setzen', () => {
  it('Anfang, dann Ende: daraus wird die Schleife (auf Zehntel gerundet)', () => {
    const a = setLoopStart(EMPTY, 12.34, 100);
    expect(a).toEqual({ loop: null, pending: 12.3 });
    expect(setLoopEnd(a, 17.06, 100)).toEqual({ loop: { start: 12.3, end: 17.1 }, pending: null });
  });

  it('Ende zu nah am wartenden Anfang ändert nichts', () => {
    const a = setLoopStart(EMPTY, 10, 100);
    expect(setLoopEnd(a, 10.1, 100)).toBeNull();
    expect(setLoopEnd(a, 9, 100)).toBeNull();
  });

  it('Ende ohne Anfang: die Sekunden davor in Schleife', () => {
    expect(setLoopEnd(EMPTY, 42, 100)?.loop).toEqual({ start: 42 - LOOP_BACK, end: 42 });
    // Am Anfang der Aufnahme beginnt die Schleife bei 0.
    expect(setLoopEnd(EMPTY, 2, 100)?.loop).toEqual({ start: 0, end: 2 });
    expect(setLoopEnd(EMPTY, 0.1, 100)).toBeNull();
  });

  it('bei bestehender Schleife verschieben Anfang und Ende nur ihre Kante', () => {
    const draft: LoopDraft = { loop: { start: 10, end: 20 }, pending: null };
    expect(setLoopStart(draft, 15, 100)).toEqual({ loop: { start: 15, end: 20 }, pending: null });
    expect(setLoopEnd(draft, 25, 100)?.loop).toEqual({ start: 10, end: 25 });
  });

  it('Anfang hinter dem Ende: neue Schleife wartet auf ihr Ende', () => {
    const draft: LoopDraft = { loop: { start: 10, end: 20 }, pending: null };
    expect(setLoopStart(draft, 30, 100)).toEqual({ loop: null, pending: 30 });
    // Ende vor einer bestehenden Schleife: die Sekunden davor statt eines Fehlers.
    expect(setLoopEnd(draft, 8, 100)?.loop).toEqual({ start: 3, end: 8 });
  });

  it('bleibt in der Aufnahme', () => {
    expect(setLoopEnd({ loop: null, pending: 95 }, 140, 100)?.loop).toEqual({
      start: 95,
      end: 100,
    });
    expect(setLoopStart(EMPTY, -3, 100).pending).toBe(0);
  });

  it('Feinjustieren hält die Mindestlänge und die Grenzen ein', () => {
    const loop = { start: 10, end: 10.5 };
    expect(nudgeLoop(loop, 'start', 0.1, 60)).toEqual({ start: 10.1, end: 10.5 });
    const tight = nudgeLoop(nudgeLoop(loop, 'start', 0.1, 60), 'start', 0.1, 60);
    expect(tight.end - tight.start).toBeGreaterThanOrEqual(MIN_LOOP - 1e-9);
    expect(nudgeLoop({ start: 0, end: 4 }, 'start', -0.1, 60).start).toBe(0);
    expect(nudgeLoop({ start: 50, end: 59.95 }, 'end', 0.1, 60).end).toBe(60);
    const shrunk = nudgeLoop({ start: 10, end: 10.4 }, 'end', -0.1, 60);
    expect(shrunk.end - shrunk.start).toBeGreaterThanOrEqual(MIN_LOOP - 1e-9);
  });
});

describe('Heraushören: Abspielen und Lücke', () => {
  it('Abspielen springt in die Schleife oder vom Ende an den Anfang', () => {
    const loop = { start: 10, end: 20 };
    expect(inLoop(loop, 10)).toBe(true);
    expect(inLoop(loop, 20)).toBe(false);
    expect(playFrom(15, 100, loop, true)).toBe(15);
    expect(playFrom(25, 100, loop, true)).toBe(10);
    expect(playFrom(25, 100, loop, false)).toBe(25);
    expect(playFrom(100, 100, null, false)).toBe(0);
  });

  it('Lücke: keine, kurz oder so lang wie der Ausschnitt im Tempo', () => {
    const loop = { start: 10, end: 14 };
    expect(gapMs('none', loop, 1)).toBe(0);
    expect(gapMs('short', loop, 1)).toBe(SHORT_GAP_MS);
    expect(gapMs('echo', loop, 1)).toBe(4000);
    // Langsamer gehört, langsamer nachgespielt.
    expect(gapMs('echo', loop, 0.5)).toBe(8000);
    expect(gapMs('echo', { start: 0, end: 0.5 }, 1)).toBe(MIN_ECHO_MS);
    expect(gapMs('echo', { start: 0, end: 90 }, 1)).toBe(MAX_ECHO_MS);
  });

  it('Tempo in Fünferschritten zwischen 50 und 100 %', () => {
    expect(clampRate(0.73)).toBe(0.75);
    expect(clampRate(0.2)).toBe(0.5);
    expect(clampRate(1.4)).toBe(1);
    expect(clampRate(Number.NaN)).toBe(1);
    expect(clampTime(-1, 10)).toBe(0);
    expect(clampTime(12, 10)).toBe(10);
  });
});

describe('Heraushören: Zeiten und Namen', () => {
  it('zeigt Zeiten wie ein Player, Schleifenpunkte mit Zehnteln', () => {
    expect(formatClock(0)).toBe('0:00');
    expect(formatClock(83.9)).toBe('1:23');
    expect(formatClock(3725)).toBe('1:02:05');
    expect(formatPrecise(83.46)).toBe('1:23,5');
    expect(formatPrecise(59.96)).toBe('1:00,0');
    expect(formatPrecise(4)).toBe('0:04,0');
  });

  it('sagt Zeiten für Screenreader in Worten', () => {
    expect(spokenTime(0)).toBe('0 Sekunden');
    expect(spokenTime(61)).toBe('1 Minute, 1 Sekunde');
    expect(spokenTime(125)).toBe('2 Minuten, 5 Sekunden');
    expect(spokenTime(3600)).toBe('1 Stunde');
  });

  it('nummeriert Abschnitte mit dem nächsten freien Namen und sortiert sie nach der Stelle', () => {
    expect(nextSectionName([], 'Abschnitt')).toBe('Abschnitt 1');
    expect(nextSectionName([{ name: 'Abschnitt 1' }, { name: 'Refrain' }], 'Abschnitt')).toBe(
      'Abschnitt 2',
    );
    expect(nextSectionName([{ name: 'Abschnitt 2' }], 'Abschnitt')).toBe('Abschnitt 1');
    const sections = [
      { id: 'b', name: 'B', start: 30, end: 40 },
      { id: 'a', name: 'A', start: 5, end: 9 },
    ];
    expect(sortSections(sections).map((s) => s.id)).toEqual(['a', 'b']);
    expect(sectionFor(sections, { start: 5, end: 9 })?.id).toBe('a');
    expect(sectionFor(sections, { start: 5, end: 9.5 })).toBeNull();
    expect(sectionFor(sections, null)).toBeNull();
  });

  it('nimmt Audio und Videos an, prüft Größe und Endung', () => {
    expect(fileProblem({ name: 'lied.mp3', type: 'audio/mpeg', size: 1000 })).toBeNull();
    expect(fileProblem({ name: 'probe.mov', type: 'video/quicktime', size: 1000 })).toBeNull();
    // Unbekannter Typ, aber passende Endung (manche Browser melden keinen Typ).
    expect(fileProblem({ name: 'memo.m4a', type: '', size: 1000 })).toBeNull();
    expect(fileProblem({ name: 'noten.pdf', type: 'application/pdf', size: 1000 })).toBe('type');
    expect(fileProblem({ name: 'leer.mp3', type: 'audio/mpeg', size: 0 })).toBe('empty');
    expect(
      fileProblem({ name: 'gross.wav', type: 'audio/wav', size: MAX_RECORDING_BYTES + 1 }),
    ).toBe('size');
  });

  it('macht aus dem Dateinamen einen lesbaren Namen', () => {
    expect(recordingName('02_Mein-Lied (live).m4a', 'Aufnahme')).toBe('02 Mein-Lied (live)');
    expect(recordingName('.mp3', 'Aufnahme')).toBe('.mp3');
    expect(recordingName('   .m4a', 'Aufnahme')).toBe('Aufnahme');
    expect(recordingName(`${'x'.repeat(120)}.mp3`, 'Aufnahme')).toHaveLength(80);
    expect(cleanName('  Neuer   Name ', 'Alt')).toBe('Neuer Name');
    expect(cleanName('   ', 'Alt')).toBe('Alt');
    expect(formatSize(12_345_678)).toBe('12 MB');
    expect(formatSize(3_500_000)).toBe('3,3 MB');
    expect(formatSize(20_000)).toBe('20 KB');
  });
});

describe('Heraushören: Wellenform', () => {
  it('berechnet Spitzen je Abschnitt über alle Kanäle, normiert auf 0–1', () => {
    const left = new Float32Array([0, 0.5, 0, 0, 0.1, 0, 0, 0]);
    const right = new Float32Array([0, 0, 0, -0.25, 0, 0, 0, 0]);
    const peaks = computePeaks([left, right], 4);
    expect(peaks).toHaveLength(4);
    expect(peaks[0]).toBe(1);
    expect(peaks[1]).toBeCloseTo(0.5 ** 0.7, 3);
    expect(peaks[2]).toBeCloseTo(0.2 ** 0.7, 3);
    expect(peaks[3]).toBe(0);
    expect(computePeaks([new Float32Array(4)], 2)).toEqual([0, 0]);
    expect(computePeaks([], 10)).toEqual([]);
    // Nie mehr Abschnitte als Werte.
    expect(computePeaks([new Float32Array([0.2, 0.4])], 10)).toHaveLength(2);
  });

  it('fasst für die Anzeige zusammen und erkennt beschädigte Werte', () => {
    expect(rebucket([0.1, 0.9, 0.3, 0.2], 2)).toEqual([0.9, 0.3]);
    expect(rebucket([0.1, 0.2], 5)).toEqual([0.1, 0.2]);
    expect(rebucket([], 5)).toEqual([]);
    expect(validPeaks([0, 0.5, 1])).toBe(true);
    expect(validPeaks([])).toBe(false);
    expect(validPeaks([0.5, 2])).toBe(false);
    expect(validPeaks('x')).toBe(false);
  });
});
