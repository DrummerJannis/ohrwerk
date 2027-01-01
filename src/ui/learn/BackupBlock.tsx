import { CircleCheck, Clock, DatabaseBackup, Download } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { t } from '@/content/i18n';
import { snoozeBackup } from '@/data/backup-reminder';
import { requestPersistentStorage } from '@/data/repos';
import { Button, toast } from '@/ui/components';
import { cx } from '@/ui/cx';
import { useBackupReminder } from '@/ui/hooks/useBackupReminder';
import { saveBackup } from '@/ui/save-backup';
import { relativeDay } from '@/ui/stats/format';

type Phase = 'due' | 'saved' | 'snoozed';

/**
 * Fortschritt sichern (D-149): eine ruhige Erinnerung am Ende der Startseite, sobald seit dem
 * letzten Backup genug geübt wurde. Gespeichert wird direkt hier, „Später“ schweigt zwei Wochen.
 * Danach steht bis zum nächsten Besuch eine Zeile da, die sagt, wie es weitergeht.
 */
export function BackupBlock() {
  const reminder = useBackupReminder();
  const [phase, setPhase] = useState<Phase>('due');
  const [busy, setBusy] = useState(false);
  const doneRef = useRef<HTMLParagraphElement>(null);

  // Die Knöpfe verschwinden: Der Fokus geht auf die Zeile, die an ihre Stelle tritt.
  useEffect(() => {
    if (phase !== 'due') doneRef.current?.focus();
  }, [phase]);

  if (phase === 'due' && !reminder) return null;

  const save = async () => {
    setBusy(true);
    try {
      await saveBackup();
      setPhase('saved');
      void requestPersistentStorage();
    } catch {
      toast({ message: t('start.backup.failed'), tone: 'warning' });
    } finally {
      setBusy(false);
    }
  };

  const later = () => {
    snoozeBackup(Date.now());
    setPhase('snoozed');
  };

  const Icon = phase === 'saved' ? CircleCheck : phase === 'snoozed' ? Clock : DatabaseBackup;

  return (
    <section
      aria-labelledby="backup-title"
      className="border-t-[0.5px] border-[var(--separator)] py-5 sm:py-6"
      data-backup-reminder={phase}
    >
      <div className="flex gap-4">
        <span
          aria-hidden="true"
          className={cx(
            'flex size-12 shrink-0 items-center justify-center rounded-full bg-plate shadow-[inset_0_0_0_1px_var(--plate-edge)]',
            phase === 'saved' ? 'text-success' : 'text-muted',
          )}
        >
          <Icon className="size-5" />
        </span>
        <div className="min-w-0">
          <h2 id="backup-title" className="text-xl leading-snug font-bold tracking-tight">
            {t('start.backup.title')}
          </h2>
          {phase === 'due' && reminder ? (
            <>
              <p id="backup-due" className="mt-1 text-sm text-pretty text-muted">
                {reminder.lastBackup === null
                  ? t('start.backup.never', { count: reminder.unsavedDays })
                  : t('start.backup.since', {
                      when: relativeDay(
                        Math.min(reminder.lastBackup, reminder.today),
                        reminder.today,
                      ),
                      count: reminder.unsavedDays,
                    })}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  icon={<Download className="text-accent" />}
                  disabled={busy}
                  aria-describedby="backup-due"
                  onClick={() => void save()}
                >
                  {t('start.backup.save')}
                </Button>
                <Button variant="ghost" disabled={busy} onClick={later}>
                  {t('start.backup.later')}
                </Button>
              </div>
            </>
          ) : (
            <p ref={doneRef} tabIndex={-1} className="mt-1 text-sm text-pretty outline-none">
              {phase === 'saved' ? t('start.backup.saved') : t('start.backup.snoozed')}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
