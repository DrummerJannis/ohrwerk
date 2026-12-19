import { useLiveQuery } from 'dexie-react-hooks';
import { ListChecks, Pencil, Play, Plus } from 'lucide-react';
import { Link } from 'react-router';
import { t } from '@/content/i18n';
import { db } from '@/data/db';
import { buttonClasses, LinkRow } from '@/ui/components';

const date = new Intl.DateTimeFormat('de-DE', {
  day: 'numeric',
  month: 'numeric',
  year: 'numeric',
});

/**
 * Gespeicherte eigene Übungen als Zeilen einer Linkliste (Starten und Bearbeiten), darunter
 * die Zeile für eine neue Übung.
 */
export function CustomExerciseRows() {
  const list = useLiveQuery(() => db.customExercises.orderBy('updatedAt').reverse().toArray(), []);
  if (!list) return <li aria-hidden="true" className="min-h-16" />;
  return (
    <>
      {list.map((item) => {
        const id = String(item.id);
        const parts =
          item.parts.length === 1
            ? t('custom.summaryOne', { questions: item.questions })
            : t('custom.summary', { parts: item.parts.length, questions: item.questions });
        const used =
          item.lastUsedAt === null
            ? t('custom.neverUsed')
            : t('custom.lastUsed', { date: date.format(new Date(item.lastUsedAt)) });
        return (
          <li key={id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-5">
            <span className="flex min-w-0 flex-1 basis-48 items-center gap-4">
              <span
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center rounded-control bg-accent-soft text-accent"
              >
                <ListChecks className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="block font-medium break-words">{item.name}</span>
                <span className="mt-0.5 block text-sm text-muted">
                  {parts} · {used}
                </span>
              </span>
            </span>
            <span className="ms-auto flex gap-2">
              <Link
                to={`/ueben/eigene/${id}`}
                className={buttonClasses('ghost', 'sm')}
                aria-label={t('custom.editLabel', { name: item.name })}
              >
                <Pencil aria-hidden="true" className="size-4" />
                {t('custom.edit')}
              </Link>
              <Link
                to={`/ueben/eigene/${id}/start`}
                className={buttonClasses('primary', 'sm')}
                aria-label={t('custom.startLabel', { name: item.name })}
              >
                <Play aria-hidden="true" className="size-4" />
                {t('custom.start')}
              </Link>
            </span>
          </li>
        );
      })}
      <LinkRow
        to="/ueben/eigene/neu"
        icon={Plus}
        title={t('custom.new')}
        description={list.length === 0 ? t('custom.empty') : t('practice.hub.customText')}
      />
    </>
  );
}
