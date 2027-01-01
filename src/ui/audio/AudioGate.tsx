import { Volume2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { t } from '@/content/i18n';
import { useAudio } from '@/state/audio-store';
import { Button, Notice } from '@/ui/components';

/**
 * Hülle für Bereiche, die Ton brauchen. Solange Audio gesperrt oder unterbrochen ist,
 * liegt darüber ein Hinweis mit großem Start-Knopf; der Inhalt darunter ist inaktiv.
 */
export function AudioGate({ children }: { children: ReactNode }) {
  const status = useAudio((s) => s.status);
  const unlock = useAudio((s) => s.unlock);
  const resume = useAudio((s) => s.resume);

  if (status === 'unsupported') {
    return (
      <>
        <Notice tone="danger">{t('audio.unsupported')}</Notice>
        <div inert className="mt-6 opacity-50">
          {children}
        </div>
      </>
    );
  }

  const blocked = status !== 'running';
  const interrupted = status === 'interrupted';

  return (
    <div className="relative">
      <div
        inert={blocked}
        className={blocked ? 'pointer-events-none opacity-40 blur-[1px] select-none' : undefined}
      >
        {children}
      </div>
      {blocked ? (
        <div className="absolute inset-0 z-10 flex justify-center">
          {/* Bei großer Schrift auf dem Handy (die Abfrage rechnet in rem) wird der Rand schmaler,
              damit „Tippe zum Starten“ nicht Wort für Wort untereinander steht. */}
          <div
            role="dialog"
            aria-labelledby="audio-gate-title"
            className="@container sticky top-24 h-fit w-full max-w-md rounded-card border-[0.5px] border-[var(--glass-edge)] bg-surface sand text-center shadow-card sm:top-32"
          >
            <div className="p-6 @max-[18rem]:px-4">
              <span className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-accent-soft text-accent">
                <Volume2 aria-hidden="true" />
              </span>
              <h2 id="audio-gate-title" className="text-xl font-semibold">
                {interrupted ? t('audio.interruptedTitle') : t('audio.startTitle')}
              </h2>
              <p className="mt-2 text-muted">
                {interrupted ? t('audio.interruptedText') : t('audio.startText')}
              </p>
              {status === 'error' ? (
                <Notice tone="danger" className="mt-4 text-left">
                  {t('audio.error')}
                </Notice>
              ) : null}
              <Button
                variant="primary"
                size="lg"
                fullWidth
                className="mt-5 @max-[18rem]:px-3"
                onClick={() => {
                  if (interrupted) resume();
                  else unlock();
                }}
              >
                {interrupted ? t('audio.resume') : t('audio.start')}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
