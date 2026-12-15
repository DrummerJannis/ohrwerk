/** Was die Umrechnung vom AudioContext braucht (testbar ohne echten Kontext). */
export interface ClockSource {
  readonly currentTime: number;
  readonly baseLatency?: number;
  readonly outputLatency?: number;
  getOutputTimestamp?: () => AudioTimestamp;
}

/**
 * Audio-Zeit dessen, was beim Ereignis gerade aus dem Lautsprecher kam.
 * `eventMs` ist die Zeit des Ereignisses (z. B. `event.timeStamp`), `nowMs` = `performance.now()`.
 *
 * Bevorzugt `getOutputTimestamp()`: Es nennt Audio-Zeit und Uhrzeit desselben hörbaren
 * Moments, die Ausgabelatenz steckt also schon drin. Ohne (oder bevor die Ausgabe läuft):
 * aktuelle Audio-Zeit minus gemeldete Latenz minus die Zeit seit dem Ereignis.
 */
export function heardAudioTime(ctx: ClockSource, eventMs: number, nowMs: number): number {
  const stamp = ctx.getOutputTimestamp?.();
  if (
    stamp?.contextTime !== undefined &&
    stamp.performanceTime !== undefined &&
    stamp.performanceTime > 0 &&
    stamp.contextTime > 0
  ) {
    return stamp.contextTime + (eventMs - stamp.performanceTime) / 1000;
  }
  const latency = (ctx.outputLatency ?? 0) || (ctx.baseLatency ?? 0);
  return ctx.currentTime - latency - (nowMs - eventMs) / 1000;
}

/**
 * Umkehrung von `heardAudioTime`: Zu welcher Ereigniszeit (`performance.now()`-Zeit) ein Tipp
 * kommen muss, damit er bei `audioTime` gehört wird. Für Tests, die genau im Takt tippen.
 */
export function eventTimeFor(ctx: ClockSource, audioTime: number, nowMs: number): number {
  const stamp = ctx.getOutputTimestamp?.();
  if (
    stamp?.contextTime !== undefined &&
    stamp.performanceTime !== undefined &&
    stamp.performanceTime > 0 &&
    stamp.contextTime > 0
  ) {
    return stamp.performanceTime + (audioTime - stamp.contextTime) * 1000;
  }
  const latency = (ctx.outputLatency ?? 0) || (ctx.baseLatency ?? 0);
  return nowMs - (ctx.currentTime - latency - audioTime) * 1000;
}
