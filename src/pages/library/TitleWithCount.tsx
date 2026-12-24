import { t } from '@/content/i18n';

/**
 * Titel mit der Zahl der Klänge dahinter (leise, damit der Name führt). Zahl und Wort bleiben
 * zusammen und rutschen bei großer Schrift gemeinsam in die nächste Zeile (D-138).
 */
export function TitleWithCount({ title, count }: { title: string; count: number }) {
  return (
    <>
      {title}
      <span className="ml-2 text-sm font-normal whitespace-nowrap text-muted">
        {t('library.count', { count })}
      </span>
    </>
  );
}
