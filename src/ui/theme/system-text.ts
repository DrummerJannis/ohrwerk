import { useSyncExternalStore } from 'react';
import { FONT_SCALE, useSettings } from '@/state/settings-store';
import { isAppleTouch } from '@/ui/feedback/haptics';

/**
 * Textgröße des iPhones (D-183). Die Apps von Apple folgen der Textgröße aus den Einstellungen
 * (Anzeige & Helligkeit → Textgröße, Bedienungshilfen → Größerer Text). Safari verrät sie über die
 * Systemschrift `-apple-system-body`: 17 px bei der Standardgröße, größer, wenn man größeren Text
 * eingestellt hat. Ohrwerk nimmt diesen Faktor mit, zusätzlich zur eigenen Einstellung „Textgröße“,
 * und bleibt dabei zwischen 100 und 150 %, dem geprüften Bereich. Kleiner als 100 % wird es nie.
 *
 * Nur auf iPhone und iPad: Am Mac ist die Systemschrift kleiner (13 px) und meint etwas anderes;
 * andere Browser kennen sie nicht. index.html wiederholt die Rechnung vor dem ersten Zeichnen.
 */

/** Grundschrift von iOS bei der Standard-Textgröße („Groß“). */
export const SYSTEM_BODY_PX = 17;

/** Kennzeichen der unsichtbaren Sonde, an der die App die Systemschrift misst. */
export const PROBE_ATTRIBUTE = 'data-system-text';

/** Kann dieses Gerät die Textgröße des Systems melden? */
export function hasSystemText(): boolean {
  return (
    typeof window !== 'undefined' &&
    isAppleTouch(navigator.userAgent, navigator.maxTouchPoints) &&
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('font', '-apple-system-body')
  );
}

let probe: HTMLSpanElement | null = null;

/** Unsichtbares Zeichen in der Systemschrift; bleibt in der Seite, damit Änderungen auffallen. */
function probeElement(): HTMLSpanElement {
  if (probe?.isConnected) return probe;
  const span = document.createElement('span');
  span.setAttribute(PROBE_ATTRIBUTE, '');
  span.setAttribute('aria-hidden', 'true');
  span.textContent = 'M';
  span.style.cssText =
    'position:fixed;top:0;left:-100px;visibility:hidden;pointer-events:none;white-space:nowrap;font:-apple-system-body';
  document.body.append(span);
  probe = span;
  return span;
}

/** Faktor aus der gemessenen Schriftgröße: 17 px = 1. Null, wenn die Messung nichts taugt. */
export function scaleFromPx(px: number): number | null {
  if (!Number.isFinite(px) || px <= 0) return null;
  return Math.round((px / SYSTEM_BODY_PX) * 1000) / 1000;
}

/** Misst die Textgröße des iPhones als Faktor (1 = Standard) oder null, wo es sie nicht gibt. */
export function readSystemTextScale(): number | null {
  if (!hasSystemText()) return null;
  return scaleFromPx(Number.parseFloat(getComputedStyle(probeElement()).fontSize));
}

/**
 * Wirksame Textgröße der App: die eigene Einstellung mal die Textgröße des iPhones (nie unter 1),
 * zusammen höchstens 150 %.
 */
export function effectiveFontScale(own: number, system: number | null): number {
  const base = Number.isFinite(own) ? own : 1;
  const device =
    system === null || !Number.isFinite(system) ? 1 : Math.min(FONT_SCALE.max, Math.max(1, system));
  const scale = Math.round(base * device * 1000) / 1000;
  return Math.min(FONT_SCALE.max, Math.max(FONT_SCALE.min, scale));
}

let current: number | null = null;
let measured = false;
const listeners = new Set<() => void>();

function snapshot(): number | null {
  if (!measured) {
    measured = true;
    current = readSystemTextScale();
  }
  return current;
}

/** Misst neu (zurück in der App, Schrift geändert) und meldet eine Änderung. */
export function refreshSystemText(): void {
  measured = true;
  const next = readSystemTextScale();
  if (next === current) return;
  current = next;
  for (const listener of listeners) listener();
}

/**
 * Hält die Messung aktuell: wenn die App wieder sichtbar wird und wenn die Sonde ihre Größe ändert
 * (Safari passt die Systemschrift an, sobald man die Textgröße umstellt).
 */
export function watchSystemText(): () => void {
  if (!hasSystemText()) return () => undefined;
  const onVisible = () => {
    if (document.visibilityState === 'visible') refreshSystemText();
  };
  document.addEventListener('visibilitychange', onVisible);
  let observer: ResizeObserver | null = null;
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(() => {
      refreshSystemText();
    });
    observer.observe(probeElement());
  }
  return () => {
    document.removeEventListener('visibilitychange', onVisible);
    observer?.disconnect();
  };
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Textgröße des iPhones als Faktor, oder null (Mac, Android, andere Browser). */
export function useSystemTextScale(): number | null {
  return useSyncExternalStore(subscribe, snapshot, () => null);
}

/** Wirksame Textgröße für alles, was selbst rechnet (etwa Akkordsymbole im Notenbild). */
export function useFontScale(): number {
  const own = useSettings((s) => s.fontScale);
  return effectiveFontScale(own, useSystemTextScale());
}

/** Nur für Tests: vergisst Messung und Sonde. */
export function resetSystemTextForTests(): void {
  probe?.remove();
  probe = null;
  current = null;
  measured = false;
  listeners.clear();
}
