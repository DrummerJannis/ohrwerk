import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import type { MidiNoteEvent } from '@/audio/midi/messages';
import { isBlackKey } from '@/theory/pitch';
import { onMidiNote } from '@/ui/midi/midi-store';
import { cx } from '../cx';
import {
  COMPACT_KEY_WIDTH,
  CORE_KEY_WIDTH,
  fitsInRow,
  keyboardRows,
  ROW_KEY_WIDTH,
} from './keyboard-rows';

export type KeyMark = 'active' | 'correct' | 'wrong' | 'hint' | 'root' | 'scale' | 'chord';

export interface PianoKeyboardProps {
  /** Tiefste und höchste Taste (MIDI, inklusive). Sollten weiße Tasten sein. */
  low: number;
  high: number;
  /**
   * Kernbereich (MIDI, inklusive, weiße Tasten an den Rändern): Bräuchte die ganze Klaviatur
   * mehrere Reihen, zeigt sie nur diesen Bereich, auf dem Handy hochkant meist in einer Reihe.
   */
  core?: readonly [number, number];
  /** Beschriftung einer Taste (z. B. „fis¹“). */
  labelFor: (midi: number) => string;
  /**
   * Name für Screenreader, wenn er von der sichtbaren Beschriftung abweicht: etwa „gis¹“ in
   * a-Moll, während die C-Tasten zur Orientierung immer „c¹“ heißen (D-177).
   */
  spokenLabelFor?: (midi: number) => string;
  /** Welche Tasten beschriftet sind: keine (auch keine Oktavmarken), nur C, alle. */
  showLabels?: 'none' | 'c' | 'all';
  /** Hervorhebungen von außen (z. B. gerade klingende Töne, richtig/falsch). */
  marks?: ReadonlyMap<number, KeyMark>;
  /** Eigene Worte für Hervorhebungen im Namen der Taste (Screenreader), etwa bei Echo. */
  markLabels?: Partial<Record<KeyMark, string>>;
  /** Taste gedrückt; `from` ist gesetzt, wenn der Ton vom MIDI-Keyboard kommt. */
  onNoteOn?: (midi: number, from?: MidiNoteEvent) => void;
  onNoteOff?: (midi: number, from?: MidiNoteEvent) => void;
  /** Töne vom MIDI-Keyboard spiegeln (Standard: an). */
  midi?: boolean;
  /** Nur diese Töne vom MIDI-Keyboard annehmen (z. B. linke Hand bis zum Splitpunkt). */
  midiRange?: readonly [number, number];
  /** Name der Gruppe für Screenreader. */
  label: string;
  /** Diese Taste beim ersten Anzeigen mittig in den sichtbaren Bereich scrollen. */
  centerOn?: number;
  className?: string;
}

const MARK_LABEL: Record<KeyMark, string> = {
  active: 'klingt',
  correct: 'richtig',
  wrong: 'falsch',
  hint: 'Hinweis',
  root: 'Grundton',
  scale: 'passt fast immer',
  chord: 'Ton des Akkords',
};

const WHITE_MIN_WIDTH = 44;

/**
 * Höhe der Tasten je nach Zahl der Reihen (eine Reihe darf am größten sein). In Pixeln, nicht in
 * rem: Die Klaviatur ist eine Spielfläche für die Hand und wächst mit großer Schrift nicht mit,
 * nur ihre Beschriftung (D-161). Sonst würde sie bei 150 % ein Drittel höher und rutschte am
 * Handy unter die „Prüfen“-Leiste.
 */
const ROW_HEIGHT = ['h-[160px] sm:h-[192px]', 'h-[128px]', 'h-[112px]', 'h-[96px]'] as const;

/**
 * Bildschirmklaviatur: Maus, Touch und Multi-Touch (Akkorde, Glissando), per Tastatur mit
 * Pfeiltasten bedienbar. Passt sie nicht in die Breite (Handy hochkant), bricht sie in Reihen
 * um – oben die hohen, unten die tiefen Töne –, damit jede Taste ohne Scrollen erreichbar ist,
 * oder sie zeigt nur ihren Kernbereich, wenn es einen gibt. Nur sehr große Umfänge werden zu
 * einer Reihe, die über den Streifen oben scrollt.
 */
export function PianoKeyboard({
  low,
  high,
  core,
  labelFor,
  spokenLabelFor,
  showLabels = 'c',
  marks,
  markLabels,
  onNoteOn,
  onNoteOff,
  midi: listenMidi = true,
  midiRange,
  label,
  centerOn,
  className,
}: PianoKeyboardProps) {
  // Verfügbare Breite messen (ohne Innenabstand), um über Reihen zu entscheiden.
  const frame = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  // Wenig Höhe (Handy quer): lieber eine Reihe mit schmaleren Tasten als mehrere Reihen.
  const [short, setShort] = useState(false);
  useLayoutEffect(() => {
    const el = frame.current;
    if (!el) return;
    const measure = () => {
      const style = getComputedStyle(el);
      const padding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
      setWidth(Math.max(0, el.clientWidth - (Number.isFinite(padding) ? padding : 0)));
      setShort(window.innerHeight < 520);
    };
    measure();
    window.addEventListener('resize', measure);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(el);
    return () => {
      window.removeEventListener('resize', measure);
      observer?.disconnect();
    };
  }, []);
  const minKey = short ? COMPACT_KEY_WIDTH : ROW_KEY_WIDTH;
  // Bräuchte die ganze Klaviatur Reihen, genügt der Kernbereich: Dort bleibt höher rechts (D-157).
  const [shownLow, shownHigh] =
    core && width > 0 && keyboardRows(low, high, width, minKey).length > 1 ? core : [low, high];
  const narrowed = shownLow !== low || shownHigh !== high;
  const rowKey = narrowed ? Math.min(minKey, CORE_KEY_WIDTH) : minKey;

  const rows = useMemo(
    () =>
      keyboardRows(shownLow, shownHigh, width, rowKey).map(([rowLow, rowHigh]) => {
        const list: { midi: number; black: boolean; whiteIndex: number }[] = [];
        let whiteIndex = -1;
        for (let midi = rowLow; midi <= rowHigh; midi++) {
          const black = isBlackKey(midi);
          if (!black) whiteIndex += 1;
          list.push({ midi, black, whiteIndex });
        }
        return { list, whiteCount: whiteIndex + 1 };
      }),
    [shownLow, shownHigh, width, rowKey],
  );

  const [pressed, setPressed] = useState<ReadonlySet<number>>(new Set());
  const [focusMidi, setFocusMidi] = useState(() => clampToRange(centerOn ?? 60, low, high));
  // Die Taste für Tab: im gezeigten Bereich, auch wenn nur der Kernbereich zu sehen ist.
  const focusKey = clampToRange(focusMidi, shownLow, shownHigh);
  const pointers = useRef(new Map<number, number>());
  const keyRefs = useRef(new Map<number, HTMLButtonElement>());
  const scroller = useRef<HTMLDivElement>(null);

  // Callbacks über Refs, damit Pointer-Handler stabil bleiben.
  const callbacks = useRef({ onNoteOn, onNoteOff });
  useEffect(() => {
    callbacks.current = { onNoteOn, onNoteOff };
  });

  const press = useCallback((midi: number, from?: MidiNoteEvent) => {
    setPressed((prev) => {
      if (prev.has(midi)) return prev;
      const next = new Set(prev);
      next.add(midi);
      return next;
    });
    callbacks.current.onNoteOn?.(midi, from);
  }, []);

  const release = useCallback((midi: number, from?: MidiNoteEvent) => {
    setPressed((prev) => {
      if (!prev.has(midi)) return prev;
      const next = new Set(prev);
      next.delete(midi);
      return next;
    });
    callbacks.current.onNoteOff?.(midi, from);
  }, []);

  const midiLow = midiRange?.[0];
  const midiHigh = midiRange?.[1];
  // MIDI-Keyboard: Tasten spiegeln und wie Bildschirm-Tasten melden (mit Anschlagstärke).
  useEffect(() => {
    if (!listenMidi) return;
    const held = new Set<number>();
    const off = onMidiNote((event) => {
      if (midiLow !== undefined && (event.note < midiLow || event.note > (midiHigh ?? 127))) return;
      if (event.type === 'on') {
        held.add(event.note);
        press(event.note, event);
      } else if (held.delete(event.note)) {
        release(event.note, event);
      }
    });
    return () => {
      off();
      for (const note of held) callbacks.current.onNoteOff?.(note);
    };
  }, [listenMidi, press, release, midiLow, midiHigh]);

  // Beim Verlassen der Seite alle gehaltenen Töne loslassen.
  useEffect(() => {
    const active = pointers.current;
    return () => {
      for (const midi of active.values()) callbacks.current.onNoteOff?.(midi);
      active.clear();
    };
  }, []);

  // Mittig auf die gewünschte Taste scrollen (nur horizontal).
  useEffect(() => {
    const el = scroller.current;
    const target = keyRefs.current.get(clampToRange(centerOn ?? 60, shownLow, shownHigh));
    if (!el || !target) return;
    el.scrollLeft = target.offsetLeft + target.offsetWidth / 2 - el.clientWidth / 2;
  }, [centerOn, shownLow, shownHigh]);

  const midiAt = (x: number, y: number): number | null => {
    const el = document.elementFromPoint(x, y);
    const keyEl = el instanceof Element ? el.closest<HTMLElement>('[data-midi]') : null;
    if (!keyEl || !scroller.current?.contains(keyEl)) return null;
    const midi = Number(keyEl.dataset.midi);
    return Number.isFinite(midi) ? midi : null;
  };

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>, midi: number) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    try {
      // Auch bei der Maus: Loslassen außerhalb der Klaviatur kommt trotzdem an.
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ältere Browser ohne Pointer Capture: Glissando funktioniert trotzdem über pointermove.
    }
    e.currentTarget.focus({ preventScroll: true });
    setFocusMidi(midi);
    pointers.current.set(e.pointerId, midi);
    press(midi);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const current = pointers.current.get(e.pointerId);
    if (current === undefined) return;
    const next = midiAt(e.clientX, e.clientY);
    if (next === null || next === current) return;
    pointers.current.set(e.pointerId, next);
    release(current);
    press(next);
  };

  const endPointer = (e: PointerEvent<HTMLDivElement>) => {
    const current = pointers.current.get(e.pointerId);
    if (current === undefined) return;
    pointers.current.delete(e.pointerId);
    // Gleiche Taste noch von einem anderen Finger gehalten? Dann nicht loslassen.
    if (![...pointers.current.values()].includes(current)) release(current);
  };

  const moveFocus = (midi: number) => {
    const target = clampToRange(midi, shownLow, shownHigh);
    setFocusMidi(target);
    keyRefs.current.get(target)?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, midi: number) => {
    switch (e.key) {
      case 'ArrowRight':
        e.preventDefault();
        moveFocus(midi + 1);
        break;
      case 'ArrowLeft':
        e.preventDefault();
        moveFocus(midi - 1);
        break;
      case 'ArrowUp':
        e.preventDefault();
        moveFocus(midi + 12);
        break;
      case 'ArrowDown':
        e.preventDefault();
        moveFocus(midi - 12);
        break;
      case 'Home':
        e.preventDefault();
        moveFocus(shownLow);
        break;
      case 'End':
        e.preventDefault();
        moveFocus(shownHigh);
        break;
      case ' ':
      case 'Enter':
        e.preventDefault();
        if (!e.repeat) press(midi);
        break;
      default:
    }
  };

  const onKeyUp = (e: KeyboardEvent<HTMLButtonElement>, midi: number) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      release(midi);
    }
  };

  const multiRow = rows.length > 1;
  const widest = Math.max(...rows.map((r) => r.whiteCount));
  // Eine Reihe: passt sie in die Breite, füllt sie sie aus; sonst scrollt sie (Mindestbreite).
  // Dieselbe Regel wie bei der Reihenaufteilung, sonst scrollt eine „passende“ Reihe doch.
  const fits = fitsInRow(widest, width, rowKey);
  const singleWidth = fits ? '100%' : `max(100%, ${String(widest * WHITE_MIN_WIDTH)}px)`;
  // Der Streifen zum Wischen lohnt nur, wenn die Reihe wirklich breiter ist als der Platz.
  const scrolls = width > 0 && !fits;
  const height = ROW_HEIGHT[Math.min(rows.length, ROW_HEIGHT.length) - 1];

  const renderKey = (
    k: { midi: number; black: boolean; whiteIndex: number },
    whiteWidth: number,
    rowStart: boolean,
  ) => {
    const mark = marks?.get(k.midi);
    const isPressed = pressed.has(k.midi);
    const name = labelFor(k.midi);
    const spoken = spokenLabelFor?.(k.midi) ?? name;
    // In Reihen und im Kernbereich trägt auch die erste weiße Taste ihren Namen (Orientierung):
    // Sonst hält man die Taste ganz links leicht für ein C.
    const visibleLabel =
      showLabels === 'all' ||
      (showLabels === 'c' &&
        (k.midi % 12 === 0 || ((multiRow || narrowed) && rowStart && !k.black)))
        ? name
        : null;
    const blackWidth = whiteWidth * 0.62;
    const style = k.black
      ? {
          left: `${String((k.whiteIndex + 1) * whiteWidth - blackWidth / 2)}%`,
          width: `${String(blackWidth)}%`,
        }
      : undefined;
    return (
      <button
        key={k.midi}
        ref={(el) => {
          if (el) keyRefs.current.set(k.midi, el);
          else keyRefs.current.delete(k.midi);
        }}
        type="button"
        data-midi={k.midi}
        tabIndex={k.midi === focusKey ? 0 : -1}
        aria-label={mark ? `${spoken}, ${markLabels?.[mark] ?? MARK_LABEL[mark]}` : spoken}
        onPointerDown={(e) => {
          onPointerDown(e, k.midi);
        }}
        onKeyDown={(e) => {
          onKeyDown(e, k.midi);
        }}
        onKeyUp={(e) => {
          onKeyUp(e, k.midi);
        }}
        onBlur={() => {
          if (isPressed && ![...pointers.current.values()].includes(k.midi)) release(k.midi);
        }}
        className={cx(
          'tabular flex items-end justify-center pb-2 text-xs font-medium outline-none',
          'focus-visible:z-30 focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-accent',
          k.black
            ? 'absolute top-0 z-20 h-[62%] rounded-b-md text-[0.625rem] text-white shadow-[0_2px_3px_rgb(0_0_0/0.4)]'
            : 'relative z-0 h-full flex-1 rounded-b-lg border border-[oklch(0.75_0.005_280)] text-[oklch(0.3_0.01_280)]',
          keyColor(k.black, mark, isPressed),
        )}
        style={style}
      >
        {mark === 'chord' ? (
          // Ton des Akkords: hell wie der Tonvorrat, dazu ein Punkt, nicht nur eine Farbe.
          <span
            aria-hidden="true"
            data-key-dot=""
            className={cx(
              'pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-full',
              k.black
                ? 'bottom-2.5 size-1.5 bg-white'
                : 'bottom-8 size-2 bg-[oklch(0.38_0.09_228)]',
            )}
          />
        ) : null}
        {visibleLabel}
      </button>
    );
  };

  return (
    // `isolate`: Die Ebenen der schwarzen Tasten (z-20/z-30) bleiben in der Klaviatur und
    // schieben sich beim Scrollen nicht über feste Seitenköpfe mit gleicher Ebene.
    <div
      ref={frame}
      className={cx(
        'isolate min-w-0 rounded-card border border-border bg-surface-2 p-2',
        className,
      )}
      data-core={narrowed ? '' : undefined}
    >
      <div
        ref={scroller}
        className={cx(!multiRow && '[scrollbar-width:thin] overflow-x-auto overscroll-x-contain')}
        onPointerMove={onPointerMove}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
        onLostPointerCapture={endPointer}
      >
        {multiRow ? (
          <div
            role="group"
            aria-label={label}
            className="flex flex-col gap-3"
            data-rows={rows.length}
          >
            {/* Oben die hohen Töne, unten die tiefen – wie Zeilen von unten nach oben gelesen. */}
            {[...rows].reverse().map((row) => (
              <div
                key={row.list[0]?.midi ?? 0}
                className={cx('relative mx-auto flex touch-none select-none', height)}
                style={{ width: `${String((row.whiteCount / widest) * 100)}%` }}
              >
                {row.list.map((k, i) =>
                  renderKey(
                    k,
                    100 / row.whiteCount,
                    i === 0 || (i === 1 && row.list[0]?.black === true),
                  ),
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="relative" style={{ width: singleWidth }}>
            {/* Streifen zum Scrollen (Wischen hier scrollt, auf den Tasten wird gespielt). */}
            {scrolls ? (
              <div aria-hidden="true" className="relative h-6 touch-pan-x text-xs text-muted">
                {(rows[0]?.list ?? [])
                  .filter((k) => showLabels !== 'none' && !k.black && k.midi % 12 === 0)
                  .map((k) => (
                    <span
                      key={k.midi}
                      className="tabular absolute top-0.5 -translate-x-1/2"
                      style={{ left: `${String((k.whiteIndex + 0.5) * (100 / widest))}%` }}
                    >
                      {labelFor(k.midi)}
                    </span>
                  ))}
              </div>
            ) : null}
            <div
              role="group"
              aria-label={label}
              className={cx('relative flex touch-none select-none', height)}
            >
              {(rows[0]?.list ?? []).map((k, i) => renderKey(k, 100 / widest, i === 0))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function keyColor(black: boolean, mark: KeyMark | undefined, pressed: boolean): string {
  if (pressed || mark === 'active')
    return black ? 'bg-accent text-accent-fg' : 'bg-accent text-accent-fg';
  switch (mark) {
    // Beschriftung in der Grundfarbe: Im Dunkelmodus sind Grün und Orange hell, weiße Schrift
    // käme dort nur auf etwa 2 : 1 (D-138); so sind es in beiden Modi mindestens 5,4 : 1.
    case 'correct':
      return 'bg-success text-canvas';
    case 'wrong':
      return 'bg-danger text-canvas';
    // Weiße Tasten bleiben hell, damit die dunkle Beschriftung lesbar bleibt (auch im Dunkelmodus).
    case 'hint':
      return black ? 'bg-warning text-black' : 'bg-[oklch(0.88_0.11_85)]';
    // Vorgegebener Ton: Patina-Blau aus der Welt der Klangplatte, klar getrennt von Messing
    // (gedrückt), Grün (richtig) und Orange (falsch).
    case 'root':
      return black ? 'bg-[oklch(0.4_0.08_228)]' : 'bg-[oklch(0.85_0.07_225)]';
    // Improvisieren (D-155): Töne, die passen, leicht in Patina getönt; heller als der Grundton.
    case 'scale':
    case 'chord':
      return black ? 'bg-[oklch(0.42_0.07_228)]' : 'bg-[oklch(0.9_0.05_225)]';
    default:
      return black ? 'bg-[oklch(0.2_0.01_280)]' : 'bg-[oklch(0.98_0.003_280)]';
  }
}

function clampToRange(midi: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, Math.round(midi)));
}
