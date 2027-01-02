import { AudioLines, Play } from 'lucide-react';
import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { t } from '@/content/i18n';
import { Button } from '@/ui/components';
import { TapTick } from '@/ui/feedback/TapTick';
import { HEAD_GAP, revealBy, stickyHeadBottom } from './reveal';

/** Abspielen in der Daumenzone (D-161): dieselbe Aufgabe wie die Klangplatte oben. */
export interface BarReplay {
  label: string;
  playing: boolean;
  disabled: boolean;
  /** Im Prüfungsmodus: wie oft noch, sonst null. */
  left: number | null;
  onReplay: () => void;
}

export interface CheckBarProps {
  disabled: boolean;
  onCheck: () => void;
  /** Am Handy soll dieser Bereich (die Antwort) beim Start ganz über der Leiste stehen. */
  revealRef?: RefObject<HTMLElement | null>;
  replay?: BarReplay | null;
}

/**
 * „Prüfen“ an derselben Stelle wie später „Weiter“ (D-134). Am Handy liegt die Leiste fest in der
 * Daumenzone, und nach der Antwort gleitet dort das Rückmeldeblatt hoch; ein Platzhalter hält
 * alles darüber erreichbar. Am Desktop steht der Knopf rechts unter der Antwort, wie „Weiter“.
 *
 * Am Handy rollt die Seite beim Start einer Frage die Antwort über die Leiste, aber nie so weit,
 * dass ihr Anfang unter dem Kopf verschwindet (wie das Rückmeldeblatt). Dafür liegt links neben
 * „Prüfen“ ein Abspielknopf: Rollt die Klangplatte aus dem Bild, muss niemand zum Hören nach
 * oben und zum Spielen wieder nach unten (D-161).
 *
 * Am iPhone liegt über „Prüfen“ eine Tick-Fläche: Stimmt die Antwort, tickt es fühlbar (D-182).
 */
export function CheckBar({ disabled, onCheck, revealRef, replay }: CheckBarProps) {
  const barRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);
  const revealed = useRef(false);

  useLayoutEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const update = () => {
      setHeight(bar.offsetHeight);
    };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(bar);
    return () => {
      observer.disconnect();
    };
  }, []);

  // Einmal, sobald die Leiste steht, noch vor dem ersten Bild: Die Frage erscheint gleich an der
  // richtigen Stelle, ohne Ruck. Nur am Handy, wo die Leiste fest unten liegt.
  useLayoutEffect(() => {
    const bar = barRef.current;
    if (revealed.current || height === 0 || !bar) return;
    revealed.current = true;
    if (getComputedStyle(bar).position !== 'fixed') return;
    const target = revealRef?.current;
    if (!target) return;
    const box = target.getBoundingClientRect();
    // Eine Antwort kann festlegen, ab wo sie im Bild bleiben muss (`data-reveal-keep`, beim
    // Melodiediktat das Notenblatt): Was darüber steht, darf unter den Kopf rollen.
    const keep = target.querySelector('[data-reveal-keep]') ?? target;
    const by = revealBy({
      bottom: box.bottom,
      viewport: window.innerHeight,
      cover: height,
      keepTop: keep.getBoundingClientRect().top,
      margin: stickyHeadBottom() + HEAD_GAP,
    });
    if (by > 0) window.scrollBy({ top: by, behavior: 'instant' });
  }, [height, revealRef]);

  return (
    <>
      <div aria-hidden="true" className="sm:hidden" style={{ height }} />
      <div ref={barRef} className="z-20 max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0">
        <div className="flex items-center justify-end gap-3 max-sm:rounded-t-[1.75rem] max-sm:bg-surface max-sm:px-5 max-sm:pt-4 max-sm:pb-[calc(env(safe-area-inset-bottom)+1rem)] max-sm:shadow-[inset_0_1px_0_oklch(1_0_0/0.07),0_-12px_32px_-14px_var(--floor)] max-sm:short:pt-2 max-sm:short:pb-[calc(env(safe-area-inset-bottom)+0.5rem)]">
          {replay ? (
            <button
              type="button"
              onClick={replay.onReplay}
              disabled={replay.disabled}
              aria-label={replay.label}
              data-bar-replay=""
              className="relative flex size-14 shrink-0 key-travel items-center justify-center rounded-full bg-[var(--fill)] text-fg select-none hover:bg-[var(--fill-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-[var(--fill)] sm:hidden"
            >
              {replay.playing ? (
                <AudioLines aria-hidden="true" className="size-6" />
              ) : (
                <Play aria-hidden="true" className="ml-0.5 size-6" />
              )}
              {replay.left !== null ? (
                <span
                  aria-hidden="true"
                  className="absolute -top-1 -right-1 flex size-6 items-center justify-center rounded-full bg-surface-3 text-xs font-semibold tabular-nums shadow-[0_0_0_2px_var(--canvas)]"
                >
                  {replay.left}
                </span>
              ) : null}
            </button>
          ) : null}
          <Button
            variant="primary"
            size="lg"
            disabled={disabled}
            onClick={onCheck}
            aria-keyshortcuts="Enter"
            className="relative w-full min-w-0 sm:w-auto sm:min-w-44"
          >
            {t('session.check')}
            {/* Am iPhone tickt eine richtige Antwort beim Antippen (D-182). */}
            <TapTick />
          </Button>
        </div>
      </div>
    </>
  );
}
