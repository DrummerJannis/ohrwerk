import { useLayoutEffect, useRef, useState } from 'react';
import { t } from '@/content/i18n';
import { Button } from '@/ui/components';

export interface CheckBarProps {
  disabled: boolean;
  onCheck: () => void;
}

/**
 * „Prüfen“ an derselben Stelle wie später „Weiter“ (D-134). Am Handy liegt die Leiste fest in der
 * Daumenzone, und nach der Antwort gleitet dort das Rückmeldeblatt hoch; ein Platzhalter hält
 * alles darüber erreichbar. Am Desktop steht der Knopf rechts unter der Antwort, wie „Weiter“.
 */
export function CheckBar({ disabled, onCheck }: CheckBarProps) {
  const barRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);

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

  return (
    <>
      <div aria-hidden="true" className="sm:hidden" style={{ height }} />
      <div ref={barRef} className="z-20 max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0">
        <div className="flex justify-end max-sm:rounded-t-[1.75rem] max-sm:bg-surface max-sm:px-5 max-sm:pt-4 max-sm:pb-[calc(env(safe-area-inset-bottom)+1rem)] max-sm:shadow-[inset_0_1px_0_oklch(1_0_0/0.07),0_-12px_32px_-14px_var(--floor)] max-sm:short:pt-2 max-sm:short:pb-[calc(env(safe-area-inset-bottom)+0.5rem)]">
          <Button
            variant="primary"
            size="lg"
            disabled={disabled}
            onClick={onCheck}
            aria-keyshortcuts="Enter"
            className="w-full sm:w-auto sm:min-w-44"
          >
            {t('session.check')}
          </Button>
        </div>
      </div>
    </>
  );
}
