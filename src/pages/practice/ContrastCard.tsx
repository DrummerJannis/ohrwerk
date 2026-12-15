import { ArrowRight, Gauge, GitCompareArrows, Mic } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { t } from '@/content/i18n';
import type { ConfusionPair } from '@/learning/confusion';
import { buttonClasses, Card, VisuallyHidden } from '@/ui/components';
import { loadContrastPairs } from '@/ui/learn/daily-data';
import { useLabeler } from '@/ui/session/labels';

function contrastLink(pair: ConfusionPair): string {
  const query = new URLSearchParams({ ex: pair.exercise, a: pair.a, b: pair.b });
  return `/ueben/kontrast?${query.toString()}`;
}

/** Die häufigsten Verwechslungen mit Link zum Kontrast-Drill. */
export function ContrastCard() {
  const labeler = useLabeler();
  const [pairs, setPairs] = useState<ConfusionPair[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    void loadContrastPairs()
      .catch(() => [])
      .then((list) => {
        if (!cancelled) setPairs(list);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <Card title={t('contrast.title')} description={t('contrast.text')}>
      {pairs === null ? (
        <div className="min-h-12" aria-hidden="true" />
      ) : pairs.length === 0 ? (
        <p className="text-sm text-muted">{t('contrast.empty')}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {pairs.map((pair) => {
            const label = t('contrast.pair', {
              a: labeler.item(pair.a),
              b: labeler.item(pair.b),
            });
            return (
              <li key={`${pair.exercise}|${pair.a}|${pair.b}`}>
                <Link
                  to={contrastLink(pair)}
                  className="flex min-h-14 items-center gap-3 rounded-control border border-border bg-surface-2 px-4 py-2 hover:bg-surface-3"
                >
                  <GitCompareArrows aria-hidden="true" className="size-5 shrink-0 text-accent" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{label}</span>
                    <span className="block text-sm text-muted">
                      {t('contrast.count', { count: pair.count })}
                      <VisuallyHidden>{`, ${t('contrast.start')}`}</VisuallyHidden>
                    </span>
                  </span>
                  <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

/** Link zur Messung der Tonhöhen-Schwelle. */
export function ThresholdCard() {
  return (
    <Card title={t('threshold.title')} description={t('threshold.cardText')}>
      <Link to="/ueben/hoerschwelle" className={buttonClasses('secondary')}>
        <Gauge aria-hidden="true" className="size-4" />
        {t('threshold.open')}
        <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </Card>
  );
}

/** Link zum Stimmumfang-Assistenten. */
export function VoiceRangeCard() {
  return (
    <Card title={t('voiceRange.title')} description={t('voiceRange.cardText')}>
      <Link to="/ueben/stimmumfang" className={buttonClasses('secondary')}>
        <Mic aria-hidden="true" className="size-4" />
        {t('voiceRange.open')}
        <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </Card>
  );
}
