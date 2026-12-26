import { Download, FileSpreadsheet, Upload } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { exerciseTitle } from '@/content/exercise-titles';
import { t } from '@/content/i18n';
import { BackupError, parseBackup, restoreBackup, type ParsedBackup } from '@/data/backup';
import { attemptsCsv, csvFileName } from '@/data/csv';
import { db } from '@/data/db';
import { noteRestoredBackup, readLastBackup } from '@/data/last-backup';
import { mergeBackup } from '@/data/merge';
import { requestPersistentStorage } from '@/data/repos';
import { useSettings } from '@/state/settings-store';
import { Button, Card, Dialog, Notice, SegmentedControl, toast } from '@/ui/components';
import { downloadFile } from '@/ui/download';
import { useDayKey } from '@/ui/hooks/useDayKey';
import { courseById } from '@/ui/learn/catalog';
import { saveBackup } from '@/ui/save-backup';
import { useLabeler } from '@/ui/session/labels';
import { dateOf, relativeDay } from '@/ui/stats/format';

type ImportMode = 'merge' | 'replace';

function reasonOf(error: unknown): string {
  return error instanceof BackupError || error instanceof Error ? error.message : String(error);
}

/** Backup speichern, laden (zusammenführen oder ersetzen) und alle Versuche als CSV. */
export function DataCard() {
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [pending, setPending] = useState<ParsedBackup | null>(null);
  const [mode, setMode] = useState<ImportMode>('merge');
  const [busy, setBusy] = useState(false);
  const [lastBackup, setLastBackup] = useState(readLastBackup);
  // Mittag des heutigen Tages: genügt für den Abstand in Kalendertagen.
  const today = dateOf(useDayKey()).getTime();
  const fileInput = useRef<HTMLInputElement>(null);
  const replaceAll = useSettings((s) => s.replaceAll);
  const labeler = useLabeler();

  useEffect(() => {
    let active = true;
    const check = async () => {
      const ok =
        typeof navigator !== 'undefined' && 'storage' in navigator
          ? await navigator.storage.persisted().catch(() => false)
          : false;
      if (active) setPersisted(ok);
    };
    void check();
    return () => {
      active = false;
    };
  }, []);

  const exportBackup = async () => {
    setBusy(true);
    try {
      setLastBackup(await saveBackup());
      toast({ message: t('settings.exportDone'), tone: 'success' });
      const ok = await requestPersistentStorage();
      setPersisted(ok);
    } finally {
      setBusy(false);
    }
  };

  const exportCsv = async () => {
    setBusy(true);
    try {
      const [attempts, sessions] = await Promise.all([
        db.attempts.toArray(),
        db.sessions.toArray(),
      ]);
      if (attempts.length === 0) {
        toast({ message: t('settings.exportCsvEmpty'), tone: 'info' });
        return;
      }
      const csv = attemptsCsv(attempts, sessions, {
        exercise: exerciseTitle,
        item: (item) => labeler.item(item),
        course: (id) => courseById(id)?.title ?? id,
      });
      downloadFile(csvFileName(new Date()), csv, 'text/csv;charset=utf-8');
      toast({ message: t('settings.exportCsvDone'), tone: 'success' });
    } finally {
      setBusy(false);
    }
  };

  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    try {
      setMode('merge');
      setPending(parseBackup(await file.text()));
    } catch (error) {
      toast({ message: t('settings.importError', { reason: reasonOf(error) }), tone: 'warning' });
    }
  };

  const confirmImport = async () => {
    if (!pending) return;
    setBusy(true);
    try {
      if (mode === 'merge') {
        const report = await mergeBackup(pending);
        toast({
          message: t('settings.mergeDone', {
            attempts: report.added.attempts,
            lessons: report.added.lessonResults,
            cards: report.added.cards + report.updated.cards,
          }),
          tone: 'success',
        });
      } else {
        await restoreBackup(pending);
        if (pending.settings !== undefined && pending.settings !== null) {
          replaceAll(pending.settings);
        }
        // Jetzt ist hier alles so gesichert wie im Backup (D-149).
        setLastBackup(noteRestoredBackup(pending.exportedAt, Date.now()));
        toast({ message: t('settings.importDone'), tone: 'success' });
      }
      setPending(null);
    } catch (error) {
      toast({ message: t('settings.importError', { reason: reasonOf(error) }), tone: 'warning' });
    } finally {
      setBusy(false);
    }
  };

  const exportedAt = pending?.exportedAt ? new Date(pending.exportedAt) : null;
  const dateText =
    exportedAt && !Number.isNaN(exportedAt.getTime())
      ? exportedAt.toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' })
      : '?';

  return (
    <Card title={t('settings.data')} description={t('settings.dataIntro')}>
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          <Button
            variant="primary"
            icon={<Download />}
            disabled={busy}
            onClick={() => void exportBackup()}
          >
            {t('settings.exportBackup')}
          </Button>
          <Button icon={<Upload />} disabled={busy} onClick={() => fileInput.current?.click()}>
            {t('settings.importBackup')}
          </Button>
          <Button
            variant="ghost"
            icon={<FileSpreadsheet />}
            disabled={busy}
            onClick={() => void exportCsv()}
          >
            {t('settings.exportCsv')}
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            className="hidden"
            tabIndex={-1}
            aria-hidden="true"
            data-testid="backup-file"
            onChange={(e) => void onFile(e)}
          />
        </div>
        {/* Alles liegt nur hier: ohne Mahnung zeigen, wie alt die letzte Sicherung ist (D-138). */}
        <p className="text-sm text-muted">
          {lastBackup === null
            ? t('settings.lastBackupNever')
            : t('settings.lastBackup', { when: relativeDay(Math.min(lastBackup, today), today) })}
        </p>
        <p className="text-sm text-muted">{t('settings.csvHint')}</p>
        {persisted === null ? null : (
          <Notice tone={persisted ? 'success' : 'warning'}>
            {persisted ? t('settings.persisted') : t('settings.notPersisted')}
          </Notice>
        )}
      </div>
      <Dialog
        open={pending !== null}
        onClose={() => setPending(null)}
        title={t('settings.importConfirmTitle')}
        footer={
          <>
            <Button onClick={() => setPending(null)}>{t('settings.cancel')}</Button>
            <Button
              variant={mode === 'merge' ? 'primary' : 'danger'}
              disabled={busy}
              onClick={() => void confirmImport()}
            >
              {mode === 'merge' ? t('settings.importMerge') : t('settings.importConfirm')}
            </Button>
          </>
        }
      >
        {pending ? (
          <div className="flex flex-col gap-4">
            <p>
              {t('settings.importSummary', {
                date: dateText,
                attempts: pending.data.attempts.length,
                lessons: pending.data.lessonResults.length,
                cards: pending.data.cards.length,
              })}
            </p>
            {pending.dropped > 0 ? (
              <Notice tone="warning">
                {t('settings.importDropped', { count: pending.dropped })}
              </Notice>
            ) : null}
            <SegmentedControl
              label={t('settings.importMode')}
              value={mode}
              onChange={setMode}
              options={[
                { value: 'merge', label: t('settings.importMerge') },
                { value: 'replace', label: t('settings.importReplace') },
              ]}
            />
            <p className="text-sm text-muted" aria-live="polite">
              {mode === 'merge'
                ? t('settings.importMergeText')
                : t('settings.importConfirmText', { date: dateText })}
            </p>
          </div>
        ) : null}
      </Dialog>
    </Card>
  );
}
