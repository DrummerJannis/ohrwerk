import { useLiveQuery } from 'dexie-react-hooks';
import { FileAudio, FilePlus2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { formatSize, MAX_RECORDING_BYTES, RECORDING_ACCEPT } from '@/audio/recording/files';
import { formatClock } from '@/audio/recording/loop';
import { SEP, t } from '@/content/i18n';
import type { RecordingRecord } from '@/data/db';
import { recordingsByRecent } from '@/data/recordings';
import { Button, LinkList, LinkRow, ListSection, Notice } from '@/ui/components';
import { BackLink } from '@/ui/layout/BackLink';
import { useNoteNames } from '@/ui/hooks/useNoteNames';
import { PageHeader } from '@/ui/layout/PageHeader';
import { savedKey } from './finder-text';
import { savedBpm } from './tap-tempo';
import { ImportError, importRecording } from './import';
import { recordingPath } from './paths';

function problemText(error: unknown): string {
  const problem = error instanceof ImportError ? error.problem : 'unplayable';
  if (problem === 'size') {
    return t('transcribe.problems.size', { size: formatSize(MAX_RECORDING_BYTES) });
  }
  return t(`transcribe.problems.${problem}`);
}

/**
 * Heraushören (D-142): die eigenen Aufnahmen, zuletzt geöffnete zuerst, und das Hinzufügen
 * neuer. Dateien bleiben auf dem Gerät; das steht offen da, weil sie nicht in der Sicherung sind.
 */
export function TranscribePage() {
  const recordings = useLiveQuery(() => recordingsByRecent(), []);
  const navigate = useNavigate();
  const names = useNoteNames();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const add = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setProblem(null);
    try {
      const id = await importRecording(file);
      await navigate(recordingPath(id));
    } catch (error) {
      setProblem(problemText(error));
      setBusy(false);
    } finally {
      if (input.current) input.current.value = '';
    }
  };

  const list = recordings ?? [];
  const total = list.reduce((sum, r) => sum + r.size, 0);

  /** Länge und Größe, dazu die festgelegte Tonart (D-177) und das getippte Tempo (D-179). */
  const describe = (r: RecordingRecord): string => {
    // Länge unbekannt (manche iPhones melden sie erst beim Abspielen): nur die Größe.
    const base =
      r.duration > 0
        ? t('transcribe.meta', {
            duration: formatClock(r.duration),
            sep: SEP,
            size: formatSize(r.size),
          })
        : formatSize(r.size);
    const key = savedKey(r.key);
    const bpm = savedBpm(r.bpm);
    return [
      base,
      key ? names.key(key) : null,
      bpm !== null ? t('transcribe.metaBpm', { bpm }) : null,
    ]
      .filter((part) => part !== null)
      .join(SEP);
  };

  return (
    <>
      <BackLink to="/ueben" label={t('practice.title')} />
      <PageHeader title={t('transcribe.title')} intro={t('transcribe.intro')} />

      <div className="flex flex-col gap-10">
        <div className="flex flex-col items-start gap-3">
          <input
            ref={input}
            type="file"
            accept={RECORDING_ACCEPT}
            className="hidden"
            data-recording-input=""
            onChange={(event) => void add(event.currentTarget.files?.[0])}
          />
          <Button
            variant={list.length === 0 ? 'primary' : 'secondary'}
            icon={<FilePlus2 />}
            disabled={busy}
            onClick={() => input.current?.click()}
          >
            {busy
              ? t('transcribe.adding')
              : list.length === 0
                ? t('transcribe.add')
                : t('transcribe.addAnother')}
          </Button>
          <p className="text-sm text-muted">
            {t('transcribe.addHint', { size: formatSize(MAX_RECORDING_BYTES) })}
          </p>
          <div aria-live="polite" className="w-full empty:hidden">
            {problem ? <Notice tone="danger">{problem}</Notice> : null}
          </div>
        </div>

        {recordings === undefined ? null : list.length === 0 ? (
          <section
            aria-labelledby="transcribe-empty"
            className="border-t-[0.5px] border-[var(--separator)] pt-6"
          >
            <h2 id="transcribe-empty" className="text-xl font-bold tracking-[-0.01em]">
              {t('transcribe.emptyTitle')}
            </h2>
            <p className="mt-2 max-w-prose text-muted">{t('transcribe.emptyText')}</p>
          </section>
        ) : (
          <ListSection title={t('transcribe.listTitle')}>
            <LinkList>
              {list.map((r) =>
                r.id === undefined ? null : (
                  <LinkRow
                    key={r.id}
                    to={recordingPath(r.id)}
                    icon={FileAudio}
                    title={r.name}
                    description={describe(r)}
                    meta={
                      r.sections.length === 0
                        ? null
                        : r.sections.length === 1
                          ? t('transcribe.sectionsCountOne')
                          : t('transcribe.sectionsCount', { count: r.sections.length })
                    }
                  />
                ),
              )}
            </LinkList>
          </ListSection>
        )}

        {list.length > 0 ? (
          <Notice>{t('transcribe.onDevice', { size: formatSize(total) })}</Notice>
        ) : null}
      </div>
    </>
  );
}
