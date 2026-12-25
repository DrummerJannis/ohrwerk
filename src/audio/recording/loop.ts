/**
 * Heraushören (D-142): Schleife, Lücke zum Nachspielen, Tempo und Zeitangaben für eigene
 * Aufnahmen. Reine Logik ohne Browser, damit sie sich testen lässt.
 */

/** Ein Ausschnitt der Aufnahme in Sekunden; das Ende liegt immer hinter dem Anfang. */
export interface RecordingLoop {
  start: number;
  end: number;
}

/** Ein gespeicherter Abschnitt (z. B. „Refrain“). */
export interface RecordingSection extends RecordingLoop {
  id: string;
  name: string;
}

/** Was nach jedem Durchgang der Schleife passiert. */
export type LoopGap = 'none' | 'short' | 'echo';
export const LOOP_GAPS: readonly LoopGap[] = ['none', 'short', 'echo'];

/** Kürzeste Schleife: Darunter bliebe nur ein Knacksen. */
export const MIN_LOOP = 0.25;
/** „Ende“ ohne Anfang: die Sekunden davor in Schleife („Moment, noch mal!“). */
export const LOOP_BACK = 5;
/** Schritt beim Feinjustieren in Sekunden. */
export const NUDGE = 0.1;
/** Sprung zurück und vor in Sekunden. */
export const SKIP = 5;
/** Kurze Pause zwischen den Durchgängen. */
export const SHORT_GAP_MS = 2000;
/** Lücke zum Nachspielen: so lang wie der Ausschnitt, aber in diesen Grenzen. */
export const MIN_ECHO_MS = 1500;
export const MAX_ECHO_MS = 30_000;

export const RATE_MIN = 0.5;
export const RATE_MAX = 1;
export const RATE_STEP = 0.05;
/** Schnellwahl fürs Tempo. */
export const RATE_PRESETS = [0.5, 0.75, 1] as const;

/** Zeit auf die Aufnahme begrenzen. */
export function clampTime(t: number, duration: number): number {
  if (!Number.isFinite(t)) return 0;
  return Math.min(Math.max(0, t), Math.max(0, duration));
}

/** Tempo auf Fünferschritte zwischen 50 und 100 % runden. */
export function clampRate(rate: number): number {
  if (!Number.isFinite(rate)) return 1;
  const stepped = Math.round(rate / RATE_STEP) * RATE_STEP;
  return Math.round(Math.min(RATE_MAX, Math.max(RATE_MIN, stepped)) * 100) / 100;
}

/** Zehntelsekunden genügen für Schleifenpunkte (und vermeiden Rundungsreste beim Speichern). */
function tenth(t: number): number {
  return Math.round(t * 10) / 10;
}

/** Stand beim Setzen einer Schleife: fertige Schleife oder nur ein Anfang, der auf sein Ende wartet. */
export interface LoopDraft {
  loop: RecordingLoop | null;
  pending: number | null;
}

/**
 * „Anfang“ an der Stelle t. Bleibt genug Platz bis zum Ende, wird nur der Anfang verschoben.
 * Sonst wartet der neue Anfang auf ein Ende, und die alte Schleife fällt weg.
 */
export function setLoopStart(draft: LoopDraft, t: number, duration: number): LoopDraft {
  const start = tenth(clampTime(t, duration));
  if (draft.loop && start <= draft.loop.end - MIN_LOOP) {
    return { loop: { start, end: draft.loop.end }, pending: null };
  }
  return { loop: null, pending: start };
}

/**
 * „Ende“ an der Stelle t. Mit wartendem Anfang entsteht daraus die Schleife, sonst wird das Ende
 * der Schleife verschoben. Ohne Anfang davor laufen die {@link LOOP_BACK} Sekunden vor t in
 * Schleife. Liegt t zu nah hinter einem wartenden Anfang, bleibt alles, wie es ist (null).
 */
export function setLoopEnd(draft: LoopDraft, t: number, duration: number): LoopDraft | null {
  const end = tenth(clampTime(t, duration));
  let start: number;
  if (draft.pending !== null) start = draft.pending;
  else if (draft.loop && end - draft.loop.start >= MIN_LOOP - 1e-9) start = draft.loop.start;
  else start = tenth(Math.max(0, end - LOOP_BACK));
  if (end - start < MIN_LOOP - 1e-9) return null;
  return { loop: { start, end }, pending: null };
}

/** Anfang oder Ende um delta Sekunden verschieben, ohne dass die Schleife zu kurz wird. */
export function nudgeLoop(
  loop: RecordingLoop,
  edge: 'start' | 'end',
  delta: number,
  duration: number,
): RecordingLoop {
  if (edge === 'start') {
    const limit = Math.floor((loop.end - MIN_LOOP) * 10 + 1e-6) / 10;
    return { start: Math.max(0, Math.min(tenth(loop.start + delta), limit)), end: loop.end };
  }
  const limit = Math.ceil((loop.start + MIN_LOOP) * 10 - 1e-6) / 10;
  const last = Math.max(duration, limit);
  return { start: loop.start, end: Math.min(last, Math.max(tenth(loop.end + delta), limit)) };
}

/** Liegt t in der Schleife (Ende ausgenommen)? */
export function inLoop(loop: RecordingLoop, t: number): boolean {
  return t >= loop.start - 1e-6 && t < loop.end - 1e-6;
}

/** Wohin „Abspielen“ springt: in der Schleife bleibt die Stelle, sonst geht es zum Anfang. */
export function playFrom(
  position: number,
  duration: number,
  loop: RecordingLoop | null,
  looping: boolean,
): number {
  if (looping && loop && !inLoop(loop, position)) return loop.start;
  // Am Ende der Aufnahme beginnt sie von vorn.
  if (duration > 0 && position >= duration - 0.05) return 0;
  return position;
}

/** Pause nach einem Durchgang in ms: keine, kurz oder so lang wie der Ausschnitt im Tempo. */
export function gapMs(gap: LoopGap, loop: RecordingLoop, rate: number): number {
  if (gap === 'none') return 0;
  if (gap === 'short') return SHORT_GAP_MS;
  const ms = ((loop.end - loop.start) / Math.max(rate, RATE_MIN)) * 1000;
  return Math.round(Math.min(MAX_ECHO_MS, Math.max(MIN_ECHO_MS, ms)));
}

/** 83.4 → „1:23“, 3725 → „1:02:05“. */
export function formatClock(seconds: number): string {
  const total = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds + 1e-6 : 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${String(h)}:${String(m).padStart(2, '0')}:${ss}` : `${String(m)}:${ss}`;
}

/** 83.46 → „1:23,5“: Zehntel für Schleifenpunkte. */
export function formatPrecise(seconds: number): string {
  const t = Math.max(0, tenth(Number.isFinite(seconds) ? seconds : 0));
  const whole = Math.floor(t + 1e-6);
  const tenths = Math.round((t - whole) * 10) % 10;
  return `${formatClock(whole)},${String(tenths)}`;
}

/** Für Screenreader: „1 Minute, 23 Sekunden“ statt „1:23“. */
export function spokenTime(seconds: number): string {
  const total = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds + 1e-6 : 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const parts: string[] = [];
  if (h > 0) parts.push(h === 1 ? '1 Stunde' : `${String(h)} Stunden`);
  if (m > 0) parts.push(m === 1 ? '1 Minute' : `${String(m)} Minuten`);
  if (s > 0 || parts.length === 0) parts.push(s === 1 ? '1 Sekunde' : `${String(s)} Sekunden`);
  return parts.join(', ');
}

/** Nächster freier Name „Abschnitt n“. */
export function nextSectionName(sections: readonly { name: string }[], base: string): string {
  const used = new Set(sections.map((s) => s.name.trim()));
  let n = sections.length + 1;
  for (let i = 1; i <= sections.length + 1; i++) {
    if (!used.has(`${base} ${String(i)}`)) {
      n = i;
      break;
    }
  }
  return `${base} ${String(n)}`;
}

/** Abschnitte nach ihrer Stelle in der Aufnahme. */
export function sortSections<T extends RecordingLoop>(sections: readonly T[]): T[] {
  return [...sections].sort((a, b) => a.start - b.start || a.end - b.end);
}

/** Abschnitt, der genau dieser Schleife entspricht (für die Markierung in der Liste). */
export function sectionFor<T extends RecordingLoop>(
  sections: readonly T[],
  loop: RecordingLoop | null,
): T | null {
  if (!loop) return null;
  return (
    sections.find(
      (s) => Math.abs(s.start - loop.start) < 0.05 && Math.abs(s.end - loop.end) < 0.05,
    ) ?? null
  );
}
