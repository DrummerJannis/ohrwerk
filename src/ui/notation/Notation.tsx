import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { t } from '@/content/i18n';
import type { Score } from '@/theory/notation';
import { cx } from '@/ui/cx';
import { scoreFrame } from './layout';

export interface NotationProps {
  score: Score;
  /**
   * Beschreibung für Screenreader (das Bild selbst ist nur eine Grafik). Ohne Beschreibung ist
   * das Notenbild reine Zierde, z. B. auf einem Knopf, der selbst schon benannt ist.
   */
  label?: string;
  /** Verkleinerung, z. B. 0,7 für Bausteine auf Knöpfen. */
  scale?: number;
  /** Feste Breite in Pixeln (sonst die Breite des Containers). */
  width?: number;
  className?: string;
}

/** Notenbild. VexFlow wird erst beim ersten Notenbild nachgeladen. */
export function Notation({ score, label, scale = 1, width: fixedWidth, className }: NotationProps) {
  const box = useRef<HTMLDivElement>(null);
  const target = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState(0);
  const [failed, setFailed] = useState(false);
  const width = fixedWidth ?? measured;

  // Vor dem ersten Bild messen: Dann steht der freigehaltene Platz schon, wenn die Frage einrollt.
  useLayoutEffect(() => {
    if (fixedWidth !== undefined) return;
    const element = box.current;
    if (!element) return;
    setMeasured(Math.floor(element.clientWidth));
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      setMeasured(Math.floor(element.clientWidth));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [fixedWidth]);

  useEffect(() => {
    if (width <= 0) return;
    let cancelled = false;
    import('./vexflow-renderer')
      .then(async (mod) => {
        await mod.whenFontsReady();
        const element = target.current;
        if (cancelled || !element) return;
        const styles = getComputedStyle(element);
        mod.renderScore(
          element,
          score,
          width,
          {
            fg: 'currentColor',
            right: styles.getPropertyValue('--success').trim() || 'currentColor',
            wrong: styles.getPropertyValue('--danger').trim() || 'currentColor',
          },
          scale,
        );
        setFailed(false);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [score, width, scale]);

  // Platz für das Bild, bis VexFlow geladen ist und gezeichnet hat (D-162): genau so hoch wie das
  // Bild, damit danach nichts mehr verrutscht.
  const reserved = useMemo(
    () => (width > 0 ? scoreFrame(score, width, scale).height : 0),
    [score, width, scale],
  );

  return (
    <div
      ref={box}
      {...(label === undefined ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label })}
      className={cx('text-fg', className)}
      style={fixedWidth !== undefined ? { width: fixedWidth } : undefined}
    >
      {failed ? (
        <p className="text-sm text-muted">{t('notation.failed')}</p>
      ) : (
        <div
          ref={target}
          aria-hidden="true"
          className="flex justify-center"
          style={reserved > 0 ? { minHeight: reserved } : undefined}
        />
      )}
    </div>
  );
}
