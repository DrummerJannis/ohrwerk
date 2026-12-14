import { isEditableTarget } from '@/ui/hooks/useHotkey';

/**
 * Tasten für Antworten: obere Reihe 1–0, darunter Q–P. Gemessen wird die Position der Taste
 * (`KeyboardEvent.code`), beschriftet wird nach deutschem Layout (dort liegt Z, wo im
 * englischen Layout Y liegt).
 */
export const ANSWER_KEYS: readonly { code: string; label: string }[] = [
  ...['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((d) => ({
    code: `Digit${d}`,
    label: d,
  })),
  ...['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'].map((k) => ({
    code: `Key${k}`,
    label: k === 'Y' ? 'Z' : k,
  })),
];

export function answerIndexForCode(code: string): number {
  return ANSWER_KEYS.findIndex((k) => k.code === code);
}

export function answerKeyLabel(index: number): string | null {
  return ANSWER_KEYS[index]?.label ?? null;
}

/** Ob ein Tastendruck als Kürzel gilt (keine Modifikatoren, nicht in Textfeldern, kein Dialog offen). */
export function isShortcutEvent(event: KeyboardEvent): boolean {
  if (event.defaultPrevented || event.repeat) return false;
  if (event.ctrlKey || event.metaKey || event.altKey) return false;
  if (isEditableTarget(event.target)) return false;
  if (document.querySelector('dialog[open]')) return false;
  return true;
}

/**
 * Leertaste und Enter lösen auf fokussierten Bedienelementen deren eigene Aktion aus.
 * Dann übernimmt der Browser, nicht das globale Kürzel.
 */
export function targetHandlesActivation(target: EventTarget | null): boolean {
  return (
    target instanceof Element &&
    target.closest('button, a[href], [role="button"], input, select, summary') !== null
  );
}

/** Debug-Schalter für Tests: `localStorage['ohrwerk.debug'] = '1'` markiert richtige Antworten. */
export function isDebug(): boolean {
  try {
    return localStorage.getItem('ohrwerk.debug') === '1';
  } catch {
    return false;
  }
}
