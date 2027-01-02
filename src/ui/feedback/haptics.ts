import { useSettings } from '@/state/settings-store';

/** Anlässe für eine fühlbare Rückmeldung. `select`: ein leiser Tick beim Umschalten (D-181). */
export type HapticKind = 'select' | 'right' | 'wrong' | 'streak' | 'done';

/**
 * Muster für die Vibration API (Android): an, aus, an … in Millisekunden. Kurz und weich, damit
 * es sich wie ein Antippen anfühlt und nicht wie ein Anruf.
 */
export const VIBRATION: Record<HapticKind, number | readonly number[]> = {
  select: 8,
  right: 12,
  wrong: [22, 70, 22],
  streak: [10, 50, 10, 50, 18],
  done: [12, 60, 12, 60, 12, 90, 30],
};

/**
 * iPhone und iPad: Safari kennt keine Vibration API. Ein Schalter (`<input type="checkbox"
 * switch>`, ab iOS 18) gibt aber beim Umschalten einen fühlbaren Tick. Abstände der Ticks in ms.
 * Per Skript umgeschaltet tickt er nur bis iOS 26.4; seit 26.5 nur noch, wenn ein Finger ihn
 * umschaltet (siehe Tick-Flächen unten).
 */
export const IOS_TICKS: Record<HapticKind, readonly number[]> = {
  select: [0],
  right: [0],
  wrong: [0, 110],
  streak: [0, 80, 160],
  done: [0, 90, 180, 300],
};

/**
 * Was beim Antippen einer Tick-Fläche durch den Finger tickt (D-182): ein einzelner Tick, wenn
 * etwas einrastet. Falsch tickt so nie; ab iOS 26.5 sagen es Farbe, Symbol, Text und Klang.
 */
export const TAP_TICKS: Record<HapticKind, boolean> = {
  select: true,
  right: true,
  wrong: false,
  streak: true,
  done: true,
};

/** Kennung des unsichtbaren Schalters, auf den Tick-Flächen zeigen. */
export const TICKER_ID = 'ohrwerk-tick';

let ticker: HTMLLabelElement | null = null;

/** Unsichtbarer Schalter für die Ticks auf iOS (einmal angelegt, danach wiederverwendet). */
function iosTicker(): HTMLLabelElement {
  if (ticker?.isConnected) return ticker;
  const label = document.createElement('label');
  label.setAttribute('aria-hidden', 'true');
  label.style.display = 'none';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.id = TICKER_ID;
  input.tabIndex = -1;
  input.setAttribute('switch', '');
  label.append(input);
  // Der Klick gehört nur dem Schalter und erreicht keine anderen Klick-Abhörer der Seite.
  label.addEventListener('click', (event) => {
    event.stopPropagation();
  });
  document.body.append(label);
  ticker = label;
  return label;
}

/** iPhone, iPod oder iPad (iPadOS meldet sich als Mac mit Touchscreen). */
export function isAppleTouch(userAgent: string, maxTouchPoints: number): boolean {
  return (
    /iPhone|iPad|iPod/.test(userAgent) || (userAgent.includes('Macintosh') && maxTouchPoints > 1)
  );
}

/**
 * Fühlbares nur über Schalter wie auf iPhone und iPad: keine Vibration API, aber der Schalter von
 * Safari tickt. Dann tickt ein Ein/Aus-Schalter der App von selbst (Switch), und Knöpfe brauchen
 * eine Tick-Fläche (TapTick).
 */
export function ticksBySwitch(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof (navigator as Partial<Navigator>).vibrate !== 'function' &&
    isAppleTouch(navigator.userAgent, navigator.maxTouchPoints)
  );
}

/** Tick-Fläche unter dem Finger, solange ein echtes Antippen läuft. */
let tapSurface: HTMLLabelElement | null = null;
let listening = false;

/**
 * Beim echten Antippen einer Tick-Fläche (`label[data-tap-tick]`): Sie zeigt noch auf keinen
 * Schalter, tippen allein tickt also nicht. Kommt während dieses Antippens eine Rückmeldung, die
 * einrasten soll, richtet `haptic` die Fläche auf den Schalter aus; nach dem Klick schaltet der
 * Browser ihn dann um, ausgelöst vom Finger, und es tickt. Danach zeigt sie wieder ins Leere.
 */
function onTap(event: MouseEvent): void {
  const target = event.target;
  const surface =
    target instanceof Element ? target.closest<HTMLLabelElement>('label[data-tap-tick]') : null;
  if (!surface) return;
  tapSurface = surface;
  const keeper = keepInPage(surface);
  window.setTimeout(() => {
    if (tapSurface === surface) tapSurface = null;
    keeper?.disconnect();
    surface.removeAttribute('for');
    if (surface.hasAttribute(KEPT)) surface.remove();
  }, 0);
}

/** Merkmal einer Tick-Fläche, die nur noch bis zum Ende des Klicks in der Seite hängt. */
const KEPT = 'data-tap-tick-kept';

/**
 * Nach einer Antwort baut React schon während des Klicks um: zwischen den Abhörern, bevor der
 * Browser den Klick an den Schalter weiterreicht. Fliegt die Fläche dabei aus der Seite (der
 * Knopf weicht der Rückmeldung), fände sie ihren Schalter nicht mehr, denn ein Label ohne Seite
 * zeigt ins Leere. Dann hängt sie sich unsichtbar an den Body, bis der Klick vorbei ist.
 */
export function keepInPage(surface: HTMLLabelElement): MutationObserver | null {
  if (typeof MutationObserver === 'undefined') return null;
  const keeper = new MutationObserver(() => {
    if (surface.isConnected) return;
    surface.hidden = true;
    surface.setAttribute(KEPT, '');
    document.body.append(surface);
  });
  keeper.observe(document.body, { childList: true, subtree: true });
  return keeper;
}

/** Einmal anmelden, in der Einfangphase, damit kein anderer Abhörer vorher dran ist. */
export function listenForTapTicks(): void {
  if (listening || typeof window === 'undefined') return;
  listening = true;
  window.addEventListener('click', onTap, { capture: true });
}

/**
 * Kurze fühlbare Rückmeldung am Handy: Vibration API, wo es sie gibt, sonst der Schalter-Tick auf
 * iOS (ab 26.5 nur beim Antippen einer Tick-Fläche). Am Computer passiert nichts. Abschaltbar in
 * den Einstellungen („Vibration“).
 */
export function haptic(kind: HapticKind): void {
  if (typeof window === 'undefined' || !useSettings.getState().haptics) return;
  try {
    if (typeof (navigator as Partial<Navigator>).vibrate === 'function') {
      const pattern = VIBRATION[kind];
      if (typeof pattern === 'number') navigator.vibrate(pattern);
      else navigator.vibrate([...pattern]);
      return;
    }
    if (!isAppleTouch(navigator.userAgent, navigator.maxTouchPoints)) return;
    const label = iosTicker();
    // Mitten im Antippen einer Tick-Fläche: Der Finger schaltet den Schalter um, so tickt es auch
    // ab iOS 26.5, einmal und nur, wenn es einrasten soll. Diesen ersten Tick übernimmt dann die
    // Fläche; die übrigen des Musters (bei falsch alle) gehen weiter per Skript: Bis iOS 26.4
    // ticken sie wie bisher, danach bleiben sie still.
    const byFinger = tapSurface !== null && TAP_TICKS[kind];
    if (tapSurface && byFinger) tapSurface.htmlFor = TICKER_ID;
    for (const delay of IOS_TICKS[kind]) {
      if (delay === 0 && byFinger) continue;
      if (delay === 0) label.click();
      else
        window.setTimeout(() => {
          label.click();
        }, delay);
    }
  } catch {
    // Fühlbare Rückmeldung ist Beiwerk: Ein Fehler darf die Lektion nicht stören.
  }
}
