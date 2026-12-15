import {
  useCallback,
  useEffect,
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

export type KeyMark = 'active' | 'correct' | 'wrong' | 'hint' | 'root';

export interface PianoKeyboardProps {
  /** Tiefste und höchste Taste (MIDI, inklusive). Sollten weiße Tasten sein. */
  low: number;
  high: number;
  /** Beschriftung einer Taste (z. B. „fis¹“). */
  labelFor: (midi: number) => string;
  /** Welche Tasten beschriftet sind: keine (auch keine Oktavmarken), nur C, alle. */
  showLabels?: 'none' | 'c' | 'all';
  /** Hervorhebungen von außen (z. B. gerade klingende Töne, richtig/falsch). */
  marks?: ReadonlyMap<number, KeyMark>;
  /** Taste gedrückt; `from` ist gesetzt, wenn der Ton vom MIDI-Keyboard kommt. */
  onNoteOn?: (midi: number, from?: MidiNoteEvent) => void;
  onNoteOff?: (midi: number, from?: MidiNoteEvent) => void;
  /** Töne vom MIDI-Keyboard spiegeln (Standard: an). */
  midi?: boolean;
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
};

const WHITE_MIN_WIDTH = 44;

/**
 * Bildschirmklaviatur: Maus, Touch und Multi-Touch (Akkorde, Glissando), per Tastatur mit
 * Pfeiltasten bedienbar. Horizontal scrollbar über den Streifen oberhalb der Tasten.
 */
export function PianoKeyboard({
  low,
  high,
  labelFor,
  showLabels = 'c',
  marks,
  onNoteOn,
  onNoteOff,
  midi: listenMidi = true,
  label,
  centerOn,
  className,
}: PianoKeyboardProps) {
  const keys = useMemo(() => {
    const list: { midi: number; black: boolean; whiteIndex: number }[] = [];
    let whiteIndex = -1;
    for (let midi = low; midi <= high; midi++) {
      const black = isBlackKey(midi);
      if (!black) whiteIndex += 1;
      list.push({ midi, black, whiteIndex });
    }
    return { list, whiteCount: whiteIndex + 1 };
  }, [low, high]);

  const [pressed, setPressed] = useState<ReadonlySet<number>>(new Set());
  const [focusMidi, setFocusMidi] = useState(() => clampToRange(centerOn ?? 60, low, high));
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

  // MIDI-Keyboard: Tasten spiegeln und wie Bildschirm-Tasten melden (mit Anschlagstärke).
  useEffect(() => {
    if (!listenMidi) return;
    const held = new Set<number>();
    const off = onMidiNote((event) => {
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
  }, [listenMidi, press, release]);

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
    const target = keyRefs.current.get(clampToRange(centerOn ?? 60, low, high));
    if (!el || !target) return;
    el.scrollLeft = target.offsetLeft + target.offsetWidth / 2 - el.clientWidth / 2;
  }, [centerOn, low, high]);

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
    const target = clampToRange(midi, low, high);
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
        moveFocus(low);
        break;
      case 'End':
        e.preventDefault();
        moveFocus(high);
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

  const { list, whiteCount } = keys;
  const whiteWidth = 100 / whiteCount;
  const blackWidth = whiteWidth * 0.62;

  return (
    <div className={cx('rounded-card border border-border bg-surface-2 p-2', className)}>
      <div
        ref={scroller}
        className="[scrollbar-width:thin] overflow-x-auto overscroll-x-contain"
        onPointerMove={onPointerMove}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
        onLostPointerCapture={endPointer}
      >
        <div
          className="relative"
          style={{ width: `max(100%, ${String(whiteCount * WHITE_MIN_WIDTH)}px)` }}
        >
          {/* Streifen zum Scrollen (Wischen hier scrollt, auf den Tasten wird gespielt). */}
          <div aria-hidden="true" className="relative h-6 touch-pan-x text-xs text-muted">
            {list
              .filter((k) => showLabels !== 'none' && !k.black && k.midi % 12 === 0)
              .map((k) => (
                <span
                  key={k.midi}
                  className="tabular absolute top-0.5 -translate-x-1/2"
                  style={{ left: `${String((k.whiteIndex + 0.5) * whiteWidth)}%` }}
                >
                  {labelFor(k.midi)}
                </span>
              ))}
          </div>

          <div
            role="group"
            aria-label={label}
            className="relative flex h-40 touch-none select-none sm:h-48"
          >
            {list.map((k) => {
              const mark = marks?.get(k.midi);
              const isPressed = pressed.has(k.midi);
              const name = labelFor(k.midi);
              const visibleLabel =
                showLabels === 'all' || (showLabels === 'c' && k.midi % 12 === 0) ? name : null;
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
                  tabIndex={k.midi === focusMidi ? 0 : -1}
                  aria-label={mark ? `${name}, ${MARK_LABEL[mark]}` : name}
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
                    if (isPressed && ![...pointers.current.values()].includes(k.midi))
                      release(k.midi);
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
                  {visibleLabel}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function keyColor(black: boolean, mark: KeyMark | undefined, pressed: boolean): string {
  if (pressed || mark === 'active')
    return black ? 'bg-accent text-accent-fg' : 'bg-accent text-accent-fg';
  switch (mark) {
    case 'correct':
      return 'bg-success text-white';
    case 'wrong':
      return 'bg-danger text-white';
    // Weiße Tasten bleiben hell, damit die dunkle Beschriftung lesbar bleibt (auch im Dunkelmodus).
    case 'hint':
      return black ? 'bg-warning text-black' : 'bg-[oklch(0.88_0.11_85)]';
    case 'root':
      return black ? 'bg-[oklch(0.35_0.08_287)]' : 'bg-[oklch(0.86_0.07_287)]';
    default:
      return black ? 'bg-[oklch(0.2_0.01_280)]' : 'bg-[oklch(0.98_0.003_280)]';
  }
}

function clampToRange(midi: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, Math.round(midi)));
}
