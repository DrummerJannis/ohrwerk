import { GitCompareArrows } from 'lucide-react';
import { useEffect, useState } from 'react';
import { t } from '@/content/i18n';
import type { ConfusionPair } from '@/learning/confusion';
import { LinkRow, VisuallyHidden } from '@/ui/components';
import { loadContrastPairs } from '@/ui/learn/daily-data';
import { useLabeler } from '@/ui/session/labels';

function contrastLink(pair: ConfusionPair): string {
  const query = new URLSearchParams({ ex: pair.exercise, a: pair.a, b: pair.b });
  return `/ueben/kontrast?${query.toString()}`;
}

/** „3× verwechselt“, mit Schwanken (D-137) „3× verwechselt, 2× geschwankt“. */
function contrastMeta(pair: ConfusionPair): string {
  const parts: string[] = [];
  if (pair.count > 0) parts.push(t('contrast.count', { count: pair.count }));
  if (pair.wavers > 0) parts.push(t('contrast.wavers', { count: pair.wavers }));
  return parts.join(', ');
}

/**
 * Die häufigsten Verwechslungen als Zeilen einer Linkliste, jede startet den Kontrast-Drill.
 * Ohne Verwechslungen eine ruhige Zeile, die erklärt, was hier erscheinen wird.
 */
export function ContrastRows() {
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

  if (pairs === null) return <li aria-hidden="true" className="min-h-16" />;
  if (pairs.length === 0) {
    return (
      <li className="flex min-h-16 items-center gap-4 px-4 py-3 sm:px-5">
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-control bg-surface-2 text-muted"
        >
          <GitCompareArrows className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium hyphenate">{t('contrast.title')}</span>
          <span className="mt-0.5 block text-sm text-muted">{t('contrast.empty')}</span>
        </span>
      </li>
    );
  }
  return (
    <>
      {pairs.map((pair) => (
        <LinkRow
          key={`${pair.exercise}|${pair.a}|${pair.b}`}
          to={contrastLink(pair)}
          icon={GitCompareArrows}
          title={t('contrast.pair', { a: labeler.item(pair.a), b: labeler.item(pair.b) })}
          description={
            <>
              {t('contrast.title')} · {contrastMeta(pair)}
              <VisuallyHidden>{`, ${t('contrast.start')}`}</VisuallyHidden>
            </>
          }
        />
      ))}
    </>
  );
}
