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
      <li className="group/row flex min-h-14 items-stretch gap-3.5 pl-4">
        <GitCompareArrows aria-hidden="true" className="mt-3 size-[1.375rem] shrink-0 text-muted" />
        <span className="min-w-0 flex-1 border-t-[0.5px] border-[var(--separator)] py-3 pr-4 group-first/row:border-t-0">
          <span className="block font-semibold hyphenate">{t('contrast.title')}</span>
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
