/**
 * Was gerade klingt oder gesungen wird (D-184). Eine Web-App verstummt, sobald das iPhone den
 * Bildschirm sperrt: Begleitung, liegender Ton und Mikrofon brechen dann ab. Deshalb meldet die
 * Engine jeden Klangbeginn, das Mikrofon jeden gehörten Ton, und „Nebenbei hören“ oder der
 * Aufnahmespieler halten fest, solange sie laufen. Die Oberfläche hält danach den Bildschirm an
 * (`keep-awake.ts`).
 */

type Listener = () => void;

/** So lange nach dem letzten gehörten Ton zählt das Mikrofon noch, als würde gesungen. */
export const VOICE_GRACE_MS = 20_000;

const listeners = new Set<Listener>();
let holds = 0;
let lastVoice = Number.NEGATIVE_INFINITY;
let lastVoiceNotice = Number.NEGATIVE_INFINITY;

function notify(): void {
  for (const listener of [...listeners]) listener();
}

/** Ein Klang beginnt (Abspielplan, Taste, liegender Ton, Metronom, Vergleich). */
export function markSound(): void {
  notify();
}

/**
 * Das Mikrofon hört einen Ton: Jemand singt oder spielt. Ein offenes Mikrofon allein zählt nicht,
 * die Live-Anzeige ist auf Gesangsseiten immer offen.
 */
export function markVoice(now = Date.now()): void {
  lastVoice = now;
  // Die Tonhöhe kommt etwa 60-mal pro Sekunde: höchstens einmal pro Sekunde melden.
  if (now - lastVoiceNotice < 1000) return;
  lastVoiceNotice = now;
  notify();
}

/** Hat das Mikrofon gerade eben noch einen Ton gehört? */
export function voiceHeard(now = Date.now()): boolean {
  return now - lastVoice < VOICE_GRACE_MS;
}

/** Hält fest, dass gerade etwas läuft („Nebenbei hören“, Aufnahme), bis die Rückgabe kommt. */
export function holdActivity(): () => void {
  holds += 1;
  notify();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    holds -= 1;
    notify();
  };
}

/** Läuft gerade etwas, das festgehalten wird? */
export function activityHeld(): boolean {
  return holds > 0;
}

/** Benachrichtigt bei jedem Klangbeginn und wenn etwas zu laufen beginnt oder aufhört. */
export function onActivity(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
