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
 */
export const IOS_TICKS: Record<HapticKind, readonly number[]> = {
  select: [0],
  right: [0],
  wrong: [0, 110],
  streak: [0, 80, 160],
  done: [0, 90, 180, 300],
};

let ticker: HTMLLabelElement | null = null;

/** Unsichtbarer Schalter für die Ticks auf iOS (einmal angelegt, danach wiederverwendet). */
function iosTicker(): HTMLLabelElement {
  if (ticker?.isConnected) return ticker;
  const label = document.createElement('label');
  label.setAttribute('aria-hidden', 'true');
  label.style.display = 'none';
  const input = document.createElement('input');
  input.type = 'checkbox';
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
 * Kurze fühlbare Rückmeldung am Handy: Vibration API, wo es sie gibt, sonst der Schalter-Tick auf
 * iOS. Am Computer passiert nichts. Abschaltbar in den Einstellungen („Vibration“).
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
    for (const delay of IOS_TICKS[kind]) {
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
