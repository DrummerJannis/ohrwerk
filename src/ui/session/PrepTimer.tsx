import { useEffect, useState } from 'react';
import { t } from '@/content/i18n';
import { Figures, Notice } from '@/ui/components';

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.ceil(totalSeconds));
  return `${String(Math.floor(s / 60))}:${String(s % 60).padStart(2, '0')}`;
}

/** Vorbereitungszeit beim Vom-Blatt-Singen: Noten ansehen, dann selbst starten. */
export function PrepTimer({ seconds }: { seconds: number }) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    const start = Date.now();
    const timer = window.setInterval(() => {
      const rest = Math.max(0, seconds - (Date.now() - start) / 1000);
      setLeft(rest);
      if (rest <= 0) window.clearInterval(timer);
    }, 250);
    return () => window.clearInterval(timer);
  }, [seconds]);

  if (left <= 0) {
    return (
      <Notice tone="warning" title={t('exam.prepOverTitle')}>
        {t('exam.prepOver')}
      </Notice>
    );
  }
  return (
    <Notice tone="info" title={t('exam.prepTitle')}>
      <span aria-hidden="true" className="font-semibold">
        <Figures>{formatClock(left)}</Figures>
      </span>{' '}
      {t('exam.prep', { seconds })}
    </Notice>
  );
}
