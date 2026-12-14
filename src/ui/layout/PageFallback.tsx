import { t } from '@/content/i18n';

/** Platzhalter, solange eine Seite beim ersten Aufruf noch nachgeladen wird. */
export function PageFallback() {
  return (
    <p role="status" className="py-16 text-center text-sm text-muted">
      {t('common.loading')}
    </p>
  );
}
