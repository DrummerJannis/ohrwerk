import { useLiveQuery } from 'dexie-react-hooks';
import { Pencil, Play, Plus } from 'lucide-react';
import { Link } from 'react-router';
import { t } from '@/content/i18n';
import { db } from '@/data/db';
import { buttonClasses, Card } from '@/ui/components';

const date = new Intl.DateTimeFormat('de-DE', {
  day: 'numeric',
  month: 'numeric',
  year: 'numeric',
});

/** Liste der gespeicherten eigenen Übungen mit Starten und Bearbeiten. */
export function CustomExercisesCard() {
  const list = useLiveQuery(() => db.customExercises.orderBy('updatedAt').reverse().toArray(), []);
  return (
    <Card
      title={t('custom.cardTitle')}
      description={t('custom.cardText')}
      actions={
        <Link to="/ueben/eigene/neu" className={buttonClasses('secondary', 'sm')}>
          <Plus aria-hidden="true" className="size-4" />
          {t('custom.new')}
        </Link>
      }
    >
      {list && list.length > 0 ? (
        <ul className="-my-3 divide-y divide-border">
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
              <li key={id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
                <span className="min-w-0 flex-1 basis-48">
                  <span className="block font-medium break-words">{item.name}</span>
                  <span className="block text-sm text-muted">
                    {parts} · {used}
                  </span>
                </span>
                <span className="flex gap-2">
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
        </ul>
      ) : list ? (
        <p className="text-sm text-muted">{t('custom.empty')}</p>
      ) : null}
    </Card>
  );
}
