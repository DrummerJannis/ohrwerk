import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { cx } from '../cx';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
}

export interface SegmentedControlProps<T extends string> {
  label: string;
  /** Beschriftung nur für Screenreader. */
  hideLabel?: boolean;
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

/** Lage und Größe der Auswahl-Fläche in der Gruppe, in Pixeln. */
interface ThumbBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Einzelauswahl als Segmente (ARIA-Radiogruppe mit Pfeiltasten-Bedienung). Wie in iOS (D-181)
 * gleitet die Auswahl-Fläche zum neuen Segment, statt umzuspringen; wer das gewählte Segment
 * drückt, sieht es leicht einsinken, ein anderes blasst beim Drücken kurz ab.
 */
export function SegmentedControl<T extends string>({
  label,
  hideLabel = false,
  options,
  value,
  onChange,
  className,
}: SegmentedControlProps<T>) {
  const labelId = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const groupRef = useRef<HTMLDivElement>(null);
  const [thumb, setThumb] = useState<ThumbBox | null>(null);
  // Erst nach dem ersten Bild gleitet die Fläche; vorher steht sie sofort an ihrem Platz.
  const [glide, setGlide] = useState(false);
  // Grobe Breite, die alle Segmente nebeneinander brauchen (halbe rem je Zeichen plus Innenabstand).
  const fit = options.reduce((sum, o) => sum + o.label.length * 0.5 + (o.icon ? 2.75 : 1.25), 0.75);
  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );

  useLayoutEffect(() => {
    const group = groupRef.current;
    const button = refs.current[selectedIndex];
    if (!group || !button) return;
    const measure = () => {
      const next = {
        x: button.offsetLeft,
        y: button.offsetTop,
        width: button.offsetWidth,
        height: button.offsetHeight,
      };
      setThumb((prev) =>
        prev?.x === next.x &&
        prev.y === next.y &&
        prev.width === next.width &&
        prev.height === next.height
          ? prev
          : next,
      );
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    // Neue Schriftgröße, Drehen des Handys, Umbruch in zwei Reihen: Die Fläche folgt dem Segment.
    const observer = new ResizeObserver(measure);
    observer.observe(group);
    observer.observe(button);
    return () => {
      observer.disconnect();
    };
  }, [selectedIndex, options.length]);

  useEffect(() => {
    if (!thumb || glide) return;
    const frame = requestAnimationFrame(() => {
      setGlide(true);
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [thumb, glide]);

  // Ohne gemessene Fläche (erstes Bild, Tests ohne Layout) trägt das gewählte Segment sie selbst.
  const measured = thumb !== null && thumb.width > 0;

  const select = (index: number) => {
    const count = options.length;
    const next = ((index % count) + count) % count;
    const option = options[next];
    if (!option) return;
    onChange(option.value);
    refs.current[next]?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        select(index + 1);
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        select(index - 1);
        break;
      case 'Home':
        select(0);
        break;
      case 'End':
        select(options.length - 1);
        break;
      default:
        return;
    }
    event.preventDefault();
  };

  return (
    <div className={className}>
      <div id={labelId} className={cx('mb-2 text-sm font-medium', hideLabel && 'sr-only')}>
        {label}
      </div>
      <div
        ref={groupRef}
        role="radiogroup"
        aria-labelledby={labelId}
        className="relative flex w-full flex-wrap gap-1 rounded-[1.375rem] bg-[var(--fill)] p-1"
        style={{ '--seg-fit': `${String(fit)}rem` } as CSSProperties}
      >
        {measured ? (
          <span
            aria-hidden="true"
            className={cx(
              'seg-thumb pointer-events-none absolute top-0 left-0 rounded-full bg-accent',
              glide && 'seg-thumb-glide',
            )}
            style={{
              translate: `${String(thumb.x)}px ${String(thumb.y)}px`,
              width: `${String(thumb.width)}px`,
              height: `${String(thumb.height)}px`,
            }}
          />
        ) : null}
        {options.map((option, index) => {
          const checked = index === selectedIndex;
          return (
            <button
              key={option.value}
              ref={(el) => {
                refs.current[index] = el;
              }}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={checked ? 0 : -1}
              onClick={() => onChange(option.value)}
              onKeyDown={(e) => onKeyDown(e, index)}
              className={cx(
                'relative inline-flex min-h-10 seg-option items-center justify-center gap-2 rounded-full px-2.5 text-sm font-semibold whitespace-nowrap transition-[color,background-color,opacity] duration-200',
                checked
                  ? cx('text-accent-fg', !measured && 'bg-accent')
                  : 'text-fg hover:bg-[var(--fill)] active:opacity-55 active:duration-0',
              )}
            >
              {option.icon ? (
                <span aria-hidden="true" className="[&>svg]:size-4">
                  {option.icon}
                </span>
              ) : null}
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
