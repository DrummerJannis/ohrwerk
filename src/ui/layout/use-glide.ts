import { useLayoutEffect, useRef, type RefObject } from 'react';

const GLIDE: KeyframeAnimationOptions = { duration: 420, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' };

/**
 * Lässt die Markierung des aktiven Navigationspunkts vom vorigen zum neuen Punkt gleiten
 * (FLIP: beide Plätze messen, den Abstand als Bewegung zurückspielen). Bei reduzierter
 * Bewegung springt sie einfach.
 */
export function useGlide(
  active: number,
  slots: RefObject<(HTMLElement | null)[]>,
  marker: RefObject<HTMLElement | null>,
): void {
  const previous = useRef(active);
  useLayoutEffect(() => {
    const from = previous.current;
    previous.current = active;
    if (from === active || from < 0 || active < 0) return;
    if (document.documentElement.dataset.motion === 'reduced') return;
    const a = slots.current[from]?.getBoundingClientRect();
    const b = slots.current[active]?.getBoundingClientRect();
    const el = marker.current;
    if (!a || !b || !el || typeof el.animate !== 'function') return;
    el.animate(
      [
        { transform: `translate(${String(a.left - b.left)}px, ${String(a.top - b.top)}px)` },
        { transform: 'none' },
      ],
      GLIDE,
    );
  }, [active, slots, marker]);
}
