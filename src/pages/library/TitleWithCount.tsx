import { t } from '@/content/i18n';

/** Titel mit der Zahl der Klänge dahinter (leise, damit der Name führt). */
export function TitleWithCount({ title, count }: { title: string; count: number }) {
  return (
    <>
      {title}
      <span className="ml-2 text-sm font-normal text-muted">{t('library.count', { count })}</span>
    </>
  );
}
