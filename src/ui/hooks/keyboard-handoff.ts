import { isAppleTouch } from '@/ui/feedback/haptics';

/**
 * Die Tastatur gleich beim Antippen der Lupe (D-186). iOS öffnet die Bildschirmtastatur nur, wenn
 * ein Feld noch im selben Antippen den Fokus bekommt. Das Suchfeld steht aber erst nach dem
 * Seitenwechsel. Deshalb nimmt ein unsichtbares Feld den Fokus sofort: Die Tastatur fährt mit dem
 * Seitenwechsel hoch, und das Suchfeld übernimmt, sobald es steht. Ist die Tastatur schon offen,
 * darf der Fokus per Skript von Feld zu Feld wandern. Mit echter Tastatur (Mac) braucht es das nicht.
 */

/** So lange wartet das Feld auf die Seite, die übernimmt; danach geht die Tastatur wieder zu. */
export const HANDOFF_MS = 1500;

let proxy: HTMLInputElement | null = null;
let timer: number | undefined;

/** Im Klick auf die Lupe: die Tastatur schon öffnen, die nächste Seite übernimmt sie. */
export function holdKeyboard(): void {
  if (!isAppleTouch(navigator.userAgent, navigator.maxTouchPoints)) return;
  releaseKeyboard();
  const input = document.createElement('input');
  // Dieselbe Tastatur wie im Suchfeld, damit beim Übergeben nichts umspringt.
  input.type = 'search';
  input.enterKeyHint = 'search';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.setAttribute('autocorrect', 'off');
  input.tabIndex = -1;
  input.setAttribute('aria-hidden', 'true');
  input.dataset.keyboardHandoff = '';
  // 16 px, sonst zoomt Safari heran; fest oben und unsichtbar, damit nichts scrollt oder blinkt.
  input.style.cssText =
    'position:fixed;top:0;left:0;width:1px;height:1px;margin:0;padding:0;border:0;opacity:0;font-size:16px;pointer-events:none';
  document.body.append(input);
  input.focus({ preventScroll: true });
  proxy = input;
  timer = window.setTimeout(releaseKeyboard, HANDOFF_MS);
}

/** Hält gerade ein Feld die Tastatur für die nächste Seite? Dann bleibt der Fokus, wo er ist. */
export function keyboardHeld(): boolean {
  return proxy !== null;
}

/**
 * Das Feld der neuen Seite bekommt den Fokus und damit die Tastatur, falls sie schon offen ist.
 * Was bis dahin getippt war, kommt mit: eingesetzt wie getippt, damit React es mitbekommt.
 */
export function takeKeyboard(target: HTMLInputElement): void {
  const typed = proxy?.value ?? '';
  target.focus({ preventScroll: true });
  releaseKeyboard();
  if (typed === '') return;
  const end = target.value.length;
  target.setRangeText(typed, end, end, 'end');
  target.dispatchEvent(new Event('input', { bubbles: true }));
}

function releaseKeyboard(): void {
  window.clearTimeout(timer);
  timer = undefined;
  proxy?.remove();
  proxy = null;
}
