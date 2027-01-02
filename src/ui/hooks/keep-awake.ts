import { useEffect, useRef } from 'react';
import { activityHeld, holdActivity, onActivity, voiceHeard } from '@/audio/activity';
import { getEngine } from '@/state/audio-store';

/**
 * Bildschirm an, solange geübt wird (D-184). Sperrt das iPhone den Bildschirm, verstummt eine
 * Web-App: Begleitung, liegender Ton und Mikrofon brechen ab. Deshalb bleibt er an,
 * - solange etwas klingt oder gesungen wird, auf jeder Seite (Metronom, Stimmumfang, Aufnahme),
 * - in Übungen (Lektion, Tagestraining, Lied-Werkzeuge, Improvisieren, Echo, Heraushören) bis drei
 *   Minuten nach der letzten Berührung oder dem letzten Klang.
 * Danach sperrt das iPhone wieder nach seiner eigenen Einstellung: Apple rät, den Bildschirm nur so
 * lange anzuhalten, wie es wirklich nötig ist.
 */

/** So lange bleibt der Bildschirm in einer Übung ohne Berührung und ohne Klang an. */
export const IDLE_MS = 3 * 60_000;
/** So oft sieht die App nach, ob noch etwas klingt. */
export const POLL_MS = 15_000;

export interface KeepAwakeDeps {
  /** Screen Wake Lock, oder null, wo es ihn nicht gibt. */
  readonly wakeLock: Pick<WakeLock, 'request'> | null;
  /** Klingt gerade etwas, oder wird gesungen? */
  readonly busy: () => boolean;
  readonly now?: () => number;
  readonly visible?: () => boolean;
}

export interface KeepAwake {
  /** In einer Übung (Fokus-Seite) oder nicht. */
  setFocus(focus: boolean): void;
  /** Berührung, Taste oder Klangbeginn. */
  touch(): void;
  /** Neu entscheiden: App wieder sichtbar, etwas beginnt oder endet. */
  update(): void;
  /** Hält die App den Bildschirm gerade an? */
  readonly holding: boolean;
  dispose(): void;
}

export function createKeepAwake(deps: KeepAwakeDeps): KeepAwake {
  const now = deps.now ?? (() => Date.now());
  const visible = deps.visible ?? (() => document.visibilityState === 'visible');
  let focus = false;
  let lastActive = Number.NEGATIVE_INFINITY;
  let lock: WakeLockSentinel | null = null;
  let requesting = false;
  let disposed = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const wanted = (t: number, busy: boolean): boolean =>
    !disposed && visible() && (busy || (focus && t - lastActive < IDLE_MS));

  function release(): void {
    const held = lock;
    lock = null;
    if (held) void held.release().catch(() => undefined);
  }

  function acquire(): void {
    if (lock || requesting || !deps.wakeLock) return;
    requesting = true;
    deps.wakeLock.request('screen').then(
      (sentinel) => {
        requesting = false;
        // Inzwischen nicht mehr nötig (Übung verlassen, App im Hintergrund).
        if (!wanted(now(), deps.busy())) {
          void sentinel.release().catch(() => undefined);
          return;
        }
        lock = sentinel;
        sentinel.addEventListener('release', () => {
          if (lock === sentinel) lock = null;
        });
      },
      () => {
        // Abgelehnt (etwa im Stromsparmodus): Die nächste Berührung versucht es wieder.
        requesting = false;
      },
    );
  }

  function update(): void {
    clearTimeout(timer);
    timer = undefined;
    if (disposed) return;
    const t = now();
    const busy = deps.busy();
    // Was klingt oder gesungen wird, zählt wie eine Berührung: Die drei Minuten beginnen danach.
    if (busy) lastActive = t;
    if (!wanted(t, busy)) {
      release();
      return;
    }
    acquire();
    timer = setTimeout(update, busy ? POLL_MS : lastActive + IDLE_MS - t);
  }

  return {
    setFocus(next) {
      // Eine Übung zu öffnen, zählt selbst als Berührung.
      if (next && !focus) lastActive = now();
      focus = next;
      update();
    },
    touch() {
      lastActive = now();
      // Läuft schon: Der Zeitgeber sieht die neue Zeit beim nächsten Mal.
      if (!lock || timer === undefined) update();
    },
    update,
    get holding() {
      return lock !== null;
    },
    dispose() {
      disposed = true;
      clearTimeout(timer);
      timer = undefined;
      release();
    },
  };
}

/** Einmal im Layout: hält den Bildschirm an, solange geübt wird. */
export function useKeepAwake(focus: boolean): void {
  const keeper = useRef<KeepAwake | null>(null);

  useEffect(() => {
    const current = createKeepAwake({
      wakeLock: 'wakeLock' in navigator ? navigator.wakeLock : null,
      busy: () => activityHeld() || voiceHeard() || (getEngine()?.isSounding() ?? false),
    });
    keeper.current = current;
    const onInput = () => {
      current.touch();
    };
    const onVisibility = () => {
      current.update();
    };
    const options = { capture: true, passive: true } as const;
    window.addEventListener('pointerdown', onInput, options);
    window.addEventListener('keydown', onInput, options);
    document.addEventListener('visibilitychange', onVisibility);
    const stopActivity = onActivity(onInput);
    return () => {
      stopActivity();
      window.removeEventListener('pointerdown', onInput, options);
      window.removeEventListener('keydown', onInput, options);
      document.removeEventListener('visibilitychange', onVisibility);
      current.dispose();
      keeper.current = null;
    };
  }, []);

  useEffect(() => {
    keeper.current?.setFocus(focus);
  }, [focus]);
}

/** Hält den Bildschirm an, solange `active` wahr ist (etwa während „Nebenbei hören“ läuft). */
export function useActivityHold(active: boolean): void {
  useEffect(() => (active ? holdActivity() : undefined), [active]);
}
