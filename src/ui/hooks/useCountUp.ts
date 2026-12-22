import { useEffect, useState } from 'react';

function reduced(): boolean {
  return document.documentElement.dataset.motion === 'reduced';
}

/**
 * Zählt beim Erscheinen von 0 auf `target` hoch (schnell beginnend, sanft auslaufend), im Takt
 * der Skala um die Platte. Nur für die Anzeige: Den echten Wert gibt es immer zusätzlich als
 * Text für Screenreader. Bei reduzierter Bewegung steht sofort der Endwert da.
 */
export function useCountUp(target: number, duration: number): number {
  const still = reduced();
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (still) return;
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const u = Math.min(1, (now - start) / duration);
      setValue(Math.round(target * (1 - (1 - u) * (1 - u))));
      if (u < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, duration, still]);
  return still ? target : value;
}
