import { Headphones, Mic } from 'lucide-react';
import type { ReactNode } from 'react';
import { t } from '@/content/i18n';
import { Button, Notice } from '@/ui/components';
import { requestMic, useMicStore } from './mic-store';

/**
 * Zeigt den Inhalt erst, wenn das Mikrofon offen ist. Davor: Kopfhörer-Hinweis und Knopf zum
 * Einschalten (der Browser fragt dann nach der Erlaubnis), bei Problemen eine klare Meldung.
 */
export function MicGate({
  children,
  strongHeadphones = false,
}: {
  children: ReactNode;
  strongHeadphones?: boolean;
}) {
  const status = useMicStore((s) => s.status);
  const error = useMicStore((s) => s.error);

  if (status === 'ready') return <>{children}</>;

  return (
    <div className="flex flex-col items-center gap-4 text-center" data-mic-gate={status}>
      <Notice
        tone={strongHeadphones ? 'warning' : 'info'}
        title={t('sing.headphonesTitle')}
        className="w-full text-left"
      >
        <span className="inline-flex items-start gap-2">
          <Headphones aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {strongHeadphones ? t('sing.headphonesStrong') : t('sing.headphones')}
        </span>
      </Notice>
      {status === 'error' && error ? (
        <Notice tone="danger" title={t('sing.micErrorTitle')} className="w-full text-left">
          {t(`sing.micErrors.${error}`)}
        </Notice>
      ) : null}
      {error === 'unsupported' ? null : (
        <Button
          variant="primary"
          size="lg"
          icon={<Mic />}
          disabled={status === 'asking'}
          onClick={() => void requestMic()}
        >
          {status === 'asking'
            ? t('sing.micAsking')
            : status === 'error'
              ? t('sing.micRetry')
              : t('sing.micStart')}
        </Button>
      )}
      <p className="text-sm text-muted">{t('sing.micPrivacy')}</p>
    </div>
  );
}
