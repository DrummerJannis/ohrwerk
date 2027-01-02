import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { t } from '@/content/i18n';
import type { Score } from '@/theory/notation';
import { cx } from '@/ui/cx';
import { useFontScale } from '@/ui/theme/system-text';
import { SCORE_TEXT_SIZE, scoreFrame } from './layout';

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Tasten, mit denen man selbst scrollt: Dann hört das Mitscrollen auf. */
const SCROLL_KEYS = new Set(['PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown']);

/** Zahl aus einem SVG-Attribut (fehlt es, 0). */
function attr(element: Element, name: string): number {
  return Number(element.getAttribute(name) ?? 0);
}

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
  /**
   * Mitlesen (D-169): Mit Angabe bekommt jeder Takt eine Fläche, die beim angegebenen Takt
   * aufleuchtet (null = keiner).
   */
  activeBar?: number | null;
  /**
   * Den leuchtenden Takt samt der nächsten Zeile im Blick halten (scrollt nur, wenn nötig). Scrollt
   * man selbst, folgt das Bild bis zum nächsten Einschalten nicht mehr.
   */
  follow?: boolean;
}

/** Notenbild. VexFlow wird erst beim ersten Notenbild nachgeladen. */
export function Notation({
  score,
  label,
  scale = 1,
  width: fixedWidth,
  className,
  activeBar,
  follow = false,
}: NotationProps) {
  const box = useRef<HTMLDivElement>(null);
  const target = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState(0);
  const [failed, setFailed] = useState(false);
  // Zählt fertige Bilder: Nach jedem neuen Bild wird der leuchtende Takt neu gesetzt.
  const [drawn, setDrawn] = useState(0);
  const width = fixedWidth ?? measured;
  // Akkordsymbole wachsen mit der Textgröße (D-151), am iPhone auch mit der des Systems (D-183).
  const fontScale = useFontScale();
  const textSize = Math.round(SCORE_TEXT_SIZE * fontScale);
  const highlight = activeBar !== undefined;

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
        const rendered = mod.renderScore(
          element,
          score,
          width,
          {
            fg: 'currentColor',
            right: styles.getPropertyValue('--success').trim() || 'currentColor',
            wrong: styles.getPropertyValue('--danger').trim() || 'currentColor',
          },
          scale,
          { font: styles.fontFamily || 'sans-serif', size: textSize },
        );
        const svg = element.querySelector('svg');
        if (highlight && svg) {
          // Hinter allem anderen, damit Noten und Symbole lesbar bleiben.
          rendered.bars.forEach((bar, i) => {
            const rect = document.createElementNS(SVG_NS, 'rect');
            rect.setAttribute('class', 'score-bar');
            rect.setAttribute('data-bar', String(i));
            rect.setAttribute('x', bar.x.toFixed(1));
            rect.setAttribute('y', bar.y.toFixed(1));
            rect.setAttribute('width', bar.width.toFixed(1));
            rect.setAttribute('height', bar.height.toFixed(1));
            rect.setAttribute('rx', '6');
            svg.insertBefore(rect, svg.firstChild);
          });
          // Unsichtbares Ziel fürs Mitscrollen: leuchtender Takt bis zur nächsten Zeile.
          const ahead = document.createElementNS(SVG_NS, 'rect');
          ahead.setAttribute('class', 'score-follow');
          ahead.setAttribute('fill', 'none');
          ahead.setAttribute('stroke', 'none');
          svg.append(ahead);
        }
        setFailed(false);
        setDrawn((n) => n + 1);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [score, width, scale, textSize, highlight]);

  // Wer selbst scrollt, etwa zum Anhalten nach oben, wird nicht zurückgeholt.
  const userScrolled = useRef(false);
  useEffect(() => {
    if (!follow) return;
    userScrolled.current = false;
    const stop = () => {
      userScrolled.current = true;
    };
    const key = (event: KeyboardEvent) => {
      if (SCROLL_KEYS.has(event.key)) stop();
    };
    window.addEventListener('wheel', stop, { passive: true });
    window.addEventListener('touchmove', stop, { passive: true });
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('wheel', stop);
      window.removeEventListener('touchmove', stop);
      window.removeEventListener('keydown', key);
    };
  }, [follow]);

  // Der klingende Takt leuchtet; ohne neues Bild, nur die Fläche wechselt.
  useEffect(() => {
    const element = target.current;
    if (!element || drawn === 0) return;
    const rects = new Map<number, Element>();
    for (const rect of element.querySelectorAll('.score-bar')) {
      const index = attr(rect, 'data-bar');
      rects.set(index, rect);
      if (index === activeBar) rect.setAttribute('data-active', '');
      else rect.removeAttribute('data-active');
    }
    const lit = activeBar == null ? undefined : rects.get(activeBar);
    const ahead = element.querySelector('.score-follow');
    if (!follow || !lit || !ahead || userScrolled.current) return;
    // Bis zum Ende der nächsten Zeile: So sieht man beim Mitlesen, was kommt.
    const top = attr(lit, 'y');
    let bottom = top + attr(lit, 'height');
    for (let i = (activeBar ?? 0) + 1; rects.has(i); i++) {
      const next = rects.get(i);
      if (next && attr(next, 'y') > top + 1) {
        bottom = attr(next, 'y') + attr(next, 'height');
        break;
      }
    }
    ahead.setAttribute('x', String(attr(lit, 'x')));
    ahead.setAttribute('y', String(top));
    ahead.setAttribute('width', String(attr(lit, 'width')));
    ahead.setAttribute('height', String(bottom - top));
    const reduced = document.documentElement.dataset.motion === 'reduced';
    ahead.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
  }, [activeBar, drawn, follow]);

  // Platz für das Bild, bis VexFlow geladen ist und gezeichnet hat (D-162): genau so hoch wie das
  // Bild, damit danach nichts mehr verrutscht.
  const reserved = useMemo(
    () => (width > 0 ? scoreFrame(score, width, scale, textSize).height : 0),
    [score, width, scale, textSize],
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
