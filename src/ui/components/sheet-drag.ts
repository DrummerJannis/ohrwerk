import { useEffect, useRef, type RefObject } from 'react';

/** Unterhalb dieser Breite erscheint ein Dialog als Blatt am unteren Rand (wie `max-sm`). */
export const SHEET_QUERY = '(width < 40rem)';

/** Die Bewegungskurve von iOS: schnell los, lange weich auslaufend (wie `--ease-ios`). */
export const EASE_IOS = 'cubic-bezier(0.32, 0.72, 0, 1)';

/** Reduzierte Bewegung (Einstellung oder System, siehe src/ui/theme): CSS deckt das ab, die
 * Web Animations API nicht. */
function reducedMotion(): boolean {
  return document.documentElement.dataset.motion === 'reduced';
}

/**
 * Widerstand beim Ziehen über den Anschlag hinaus, wie beim Nachfedern in iOS: Das Blatt folgt
 * dem Finger immer zögerlicher und nie weiter als `dimension`.
 */
export function rubberBand(distance: number, dimension: number): number {
  if (distance <= 0 || dimension <= 0) return 0;
  return (1 - 1 / ((distance * 0.55) / dimension + 1)) * dimension;
}

/**
 * Geht das Blatt beim Loslassen weg? Wie in iOS zählt, wo es mit seinem Schwung zur Ruhe käme:
 * weit genug unten oder kräftig nach unten geschnippt. Nach oben geschoben, kaum bewegt oder
 * am Ende zurückgeholt bleibt es. `velocity` in Pixeln je Millisekunde, positiv nach unten.
 */
export function shouldDismiss(offset: number, height: number, velocity: number): boolean {
  if (offset <= 12 || height <= 0 || velocity < -0.1) return false;
  if (velocity > 0.5) return true;
  return offset + Math.max(0, velocity) * 180 > height * 0.45;
}

interface Drag {
  startX: number;
  startY: number;
  /** Wo das Blatt beim Aufsetzen stand (mitten im Zurückfedern gegriffen: nicht bei 0). */
  base: number;
  lastY: number;
  lastTime: number;
  velocity: number;
  offset: number;
  height: number;
  fromHandle: boolean;
  /** null: noch nicht entschieden, ob der Finger das Blatt zieht oder den Inhalt scrollt. */
  active: boolean | null;
}

/**
 * Blätter am Handy mit dem Finger nach unten wegziehen (D-181), wie in iOS: am Griff und Titel
 * jederzeit, im Inhalt, wenn er ganz oben steht und der Finger nach unten zieht. Weit genug oder
 * mit Schwung gezogen, schließt es (`onDismiss`, das Schließen gleitet von dort weiter), sonst
 * federt es zurück; auch dabei lässt es sich wieder greifen. Nach oben gibt es nur mit Widerstand
 * nach. Auf der Abdunklung scrollt dabei nichts im Hintergrund mit.
 */
export function useSheetDrag(
  dialogRef: RefObject<HTMLDialogElement | null>,
  scrollRef: RefObject<HTMLElement | null>,
  onDismiss: () => void,
): void {
  const dismiss = useRef(onDismiss);
  useEffect(() => {
    dismiss.current = onDismiss;
  }, [onDismiss]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    let drag: Drag | null = null;
    let settling: Animation | null = null;

    const place = (offset: number, height: number) => {
      dialog.style.translate = `0 ${offset.toFixed(1)}px`;
      dialog.style.setProperty('--sheet-drag', String(Math.min(1, Math.max(0, offset / height))));
    };

    /** Zurück an seinen Platz, mit Federweg von dort, wo der Finger es ließ. */
    const springBack = () => {
      const from = dialog.style.translate;
      dialog.style.translate = '';
      dialog.style.removeProperty('--sheet-drag');
      // Bei reduzierter Bewegung steht es sofort wieder an seinem Platz.
      if (from && typeof dialog.animate === 'function' && !reducedMotion()) {
        settling = dialog.animate([{ translate: from }, { translate: '0 0' }], {
          duration: 420,
          easing: EASE_IOS,
        });
        settling.onfinish = () => {
          settling = null;
        };
      }
    };

    /** Federt es gerade zurück, bleibt es unter dem Finger stehen; gibt zurück, wo. */
    const catchSettling = (): number => {
      if (!settling) return 0;
      const y = Number.parseFloat(getComputedStyle(dialog).translate.split(' ')[1] ?? '0');
      settling.cancel();
      settling = null;
      const offset = Number.isFinite(y) ? y : 0;
      if (offset !== 0) dialog.style.translate = `0 ${offset.toFixed(1)}px`;
      return offset;
    };

    const onTouchStart = (event: TouchEvent) => {
      drag = null;
      const touch = event.touches[0];
      const target = event.target instanceof Element ? event.target : null;
      if (event.touches.length !== 1 || !touch || !target || target === dialog) return;
      if (!window.matchMedia(SHEET_QUERY).matches || dialog.dataset.closing !== undefined) return;
      // Regler, Felder und alles mit eigener Geste behalten ihren Finger.
      if (target.closest('input, textarea, select, [role="slider"], [data-own-gesture]')) return;
      const base = catchSettling();
      drag = {
        startX: touch.clientX,
        startY: touch.clientY,
        base,
        lastY: touch.clientY,
        lastTime: event.timeStamp,
        velocity: 0,
        offset: base,
        height: dialog.getBoundingClientRect().height,
        // Mitten im Zurückfedern gegriffen: Der Finger hält das Blatt, nicht den Inhalt.
        fromHandle: base > 0 || target.closest('[data-sheet-handle]') !== null,
        active: null,
      };
    };

    const onTouchMove = (event: TouchEvent) => {
      // Auf der Abdunklung: Der Hintergrund ist gesperrt, er soll auch nicht scrollen.
      if (event.target === dialog) {
        if (event.cancelable) event.preventDefault();
        return;
      }
      const touch = event.touches[0];
      if (!drag || !touch) return;
      const dy = touch.clientY - drag.startY;
      const dx = touch.clientX - drag.startX;
      if (drag.active === null) {
        // Die erste Bewegung entscheidet: Was der Browser einmal scrollt, gibt er nicht mehr her.
        if (drag.fromHandle && Math.abs(dy) < 3 && Math.abs(dx) < 3) return;
        const scroller = scrollRef.current;
        const atTop = !scroller || scroller.scrollTop <= 0;
        const vertical = Math.abs(dy) >= Math.abs(dx);
        drag.active = vertical && (drag.fromHandle || (atTop && dy > 0)) && event.cancelable;
      }
      if (!drag.active) return;
      event.preventDefault();
      dialog.dataset.dragging = '';
      const raw = drag.base + dy;
      drag.offset = raw >= 0 ? raw : -rubberBand(-raw, drag.height);
      place(drag.offset, drag.height);
      const dt = event.timeStamp - drag.lastTime;
      if (dt > 0) {
        drag.velocity = 0.8 * ((touch.clientY - drag.lastY) / dt) + 0.2 * drag.velocity;
      }
      drag.lastY = touch.clientY;
      drag.lastTime = event.timeStamp;
    };

    const onTouchEnd = (event: TouchEvent) => {
      const current = drag;
      drag = null;
      if (!current) return;
      if (!current.active) {
        // Nur angetippt, während es zurückfederte: von dort weiter an seinen Platz.
        if (current.base !== 0) springBack();
        return;
      }
      delete dialog.dataset.dragging;
      // Lange still gehalten, bevor losgelassen wurde: kein Schwung mehr.
      const velocity = event.timeStamp - current.lastTime > 80 ? 0 : current.velocity;
      if (event.type === 'touchend' && shouldDismiss(current.offset, current.height, velocity)) {
        dismiss.current();
        // Will der Dialog gerade nicht zu (etwa während etwas läuft), federt er zurück.
        window.setTimeout(() => {
          if (dialog.open && dialog.dataset.closing === undefined) springBack();
        }, 160);
        return;
      }
      springBack();
    };

    dialog.addEventListener('touchstart', onTouchStart, { passive: true });
    dialog.addEventListener('touchmove', onTouchMove, { passive: false });
    dialog.addEventListener('touchend', onTouchEnd);
    dialog.addEventListener('touchcancel', onTouchEnd);
    return () => {
      settling?.cancel();
      dialog.removeEventListener('touchstart', onTouchStart);
      dialog.removeEventListener('touchmove', onTouchMove);
      dialog.removeEventListener('touchend', onTouchEnd);
      dialog.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [dialogRef, scrollRef]);
}

/**
 * Schließt einen Dialog mit Bewegung: Das Blatt am Handy gleitet von seiner Stelle (auch mitten
 * aus dem Ziehen) nach unten weg, am großen Bildschirm blendet er kurz aus. Die Abdunklung geht
 * mit (`data-closing`). Bei reduzierter Bewegung und ohne Web Animations sofort.
 */
export function closeWithMotion(dialog: HTMLDialogElement, done: () => void): Animation | null {
  const finish = () => {
    dialog.close();
    dialog.style.translate = '';
    dialog.style.removeProperty('--sheet-drag');
    delete dialog.dataset.closing;
    done();
  };
  if (reducedMotion() || typeof dialog.animate !== 'function') {
    finish();
    return null;
  }
  const sheet = window.matchMedia(SHEET_QUERY).matches;
  const from = dialog.style.translate || '0 0';
  dialog.dataset.closing = '';
  const animation = dialog.animate(
    sheet
      ? [{ translate: from }, { translate: '0 100%' }]
      : [
          { opacity: 1, translate: '0 0' },
          { opacity: 0, translate: '0 0.5rem' },
        ],
    sheet
      ? { duration: 320, easing: EASE_IOS, fill: 'forwards' }
      : { duration: 140, easing: 'ease-in', fill: 'forwards' },
  );
  animation.onfinish = () => {
    finish();
    animation.cancel();
  };
  return animation;
}
