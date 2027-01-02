import { useLiveQuery } from 'dexie-react-hooks';
import { Drum, Pencil, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { formatSize } from '@/audio/recording/files';
import {
  clampRate,
  formatClock,
  nextSectionName,
  nudgeLoop,
  RATE_MAX,
  RATE_MIN,
  RATE_PRESETS,
  RATE_STEP,
  sectionFor,
  setLoopEnd,
  setLoopStart,
  SKIP,
  sortSections,
  type LoopDraft,
  type LoopGap,
  type RecordingSection,
} from '@/audio/recording/loop';
import { decodePeaks } from '@/audio/recording/peaks';
import { SEP, t } from '@/content/i18n';
import { db, type RecordingRecord } from '@/data/db';
import {
  deleteRecording,
  markRecordingOpened,
  recordingFile,
  updateRecording,
  type RecordingChanges,
} from '@/data/recordings';
import { Button, buttonClasses, Card, Dialog, Notice, Slider, toast } from '@/ui/components';
import { TextField } from '@/ui/components/TextField';
import { cx } from '@/ui/cx';
import { useActivityHold } from '@/ui/hooks/keep-awake';
import { FocusHeader } from '@/ui/layout/FocusHeader';
import { windowTitle } from '@/ui/layout/window-title';
import { isShortcutEvent, targetHandlesActivation } from '@/ui/session/keys';
import { useLeaveFocus } from '@/ui/motion/use-navigation';
import type { KeyRef } from '@/theory';
import { savedKey } from './finder-text';
import { addTap, originalBpm, readTaps, savedBpm, TAP_MIN, TAP_RESET_MS } from './tap-tempo';
import { LoopCard } from './LoopCard';
import { loopSummary } from './loop-text';
import { TRANSCRIBE_PATH } from './paths';
import { SectionList } from './SectionList';
import { TranscribeKeyboard } from './TranscribeKeyboard';
import { TransportBar } from './TransportBar';
import { useActiveTime } from './use-active-time';
import { useRecordingPlayer } from './use-recording-player';
import { Waveform } from './Waveform';

type StoredRecording = RecordingRecord & { id: number };

/** Abspieltempo in Prozent, z. B. 75. */
const percent = (value: number) => Math.round(value * 100);

interface KeyActions {
  toggle: () => void;
  skip: (delta: number) => void;
  markStart: () => void;
  markEnd: () => void;
  loop: () => void;
  tap: (at: number) => void;
}

function newId(): string {
  return typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${String(Date.now())}-${String(Math.random()).slice(2, 10)}`;
}

/** Notizen werden kurz nach dem Tippen gespeichert, nicht bei jedem Buchstaben. */
const NOTES_DELAY = 600;

/** Kopf der Seite: Schließen, Name, Länge und Größe. */
function RecordingHeader({ title, subtitle }: { title: string; subtitle: string }) {
  const leave = useLeaveFocus(TRANSCRIBE_PATH);
  useEffect(() => {
    document.title = windowTitle(title);
  }, [title]);
  return (
    <FocusHeader
      title={title}
      subtitle={subtitle}
      closeLabel={t('transcribe.close')}
      onClose={leave}
    />
  );
}

/** Aufnahme fehlt (gelöscht oder falscher Link). */
function Missing() {
  return (
    <>
      <RecordingHeader title={t('transcribe.title')} subtitle="" />
      <div className="mt-8 flex flex-col items-start gap-4">
        <Notice tone="warning">{t('transcribe.missing')}</Notice>
        <Link to={TRANSCRIBE_PATH} className={buttonClasses('secondary', 'md')}>
          {t('transcribe.toList')}
        </Link>
      </div>
    </>
  );
}

/**
 * Heraushören (D-142): eine eigene Aufnahme langsamer und in Schleifen hören, mit Klaviatur zum
 * Töne-Suchen, gemerkten Abschnitten und Notizen.
 */
export function RecordingPage() {
  const params = useParams();
  const id = Number(params.id);
  const valid = Number.isInteger(id) && id > 0;
  const record = useLiveQuery(
    async () => (valid ? ((await db.recordings.get(id)) ?? false) : false),
    [id, valid],
  );
  if (record === undefined) {
    return <RecordingHeader title={t('transcribe.title')} subtitle={t('transcribe.loading')} />;
  }
  if (record === false || record.id === undefined) return <Missing />;
  return <RecordingView key={record.id} record={record as StoredRecording} />;
}

function RecordingView({ record }: { record: StoredRecording }) {
  const id = record.id;
  const navigate = useNavigate();

  const [blob, setBlob] = useState<Blob | null>(null);
  const [fileMissing, setFileMissing] = useState(false);
  const [name, setName] = useState(record.name);
  const [draft, setDraft] = useState<LoopDraft>({ loop: record.loop, pending: null });
  const [looping, setLooping] = useState(record.looping && record.loop !== null);
  const [gap, setGap] = useState<LoopGap>(record.gap);
  const [rate, setRate] = useState(clampRate(record.rate));
  const [sections, setSections] = useState<RecordingSection[]>(() => sortSections(record.sections));
  const [removed, setRemoved] = useState<RecordingSection | null>(null);
  const [notes, setNotes] = useState(record.notes);
  const [songKey, setSongKey] = useState<KeyRef | null>(() => savedKey(record.key));
  const [bpm, setBpm] = useState<number | null>(() => savedBpm(record.bpm));
  const [taps, setTaps] = useState<number[]>([]);
  const [peaks, setPeaks] = useState(record.peaks);
  const [announcement, setAnnouncement] = useState('');
  const [renaming, setRenaming] = useState<{ kind: 'recording' } | RecordingSection | null>(null);
  const [nameDraft, setNameDraft] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const save = useCallback(
    (changes: RecordingChanges) => {
      void updateRecording(id, changes);
    },
    [id],
  );

  // Datei laden und als geöffnet merken (für die Reihenfolge der Liste).
  useEffect(() => {
    let alive = true;
    void recordingFile(id).then((file) => {
      if (!alive) return;
      if (file) setBlob(file);
      else setFileMissing(true);
    });
    void markRecordingOpened(id);
    return () => {
      alive = false;
    };
  }, [id]);

  const player = useRecordingPlayer({
    blob,
    knownDuration: record.duration,
    initialPosition: record.position,
    settings: { loop: draft.loop, looping, gap, rate },
    title: name,
    onPause: (position) => save({ position: Math.round(position * 10) / 10 }),
  });
  const ready = player.status === 'ready';
  const duration = player.duration;

  // Länge nachtragen, wenn der Browser sie erst beim Laden kannte.
  useEffect(() => {
    if (ready && duration > 0 && Math.abs(duration - record.duration) > 0.5) save({ duration });
  }, [ready, duration, record.duration, save]);

  // Wellenbild einmal berechnen (nach dem Laden, damit die Seite sofort bedienbar ist).
  useEffect(() => {
    if (!blob || !ready || peaks !== undefined || !(duration > 0)) return;
    let alive = true;
    void decodePeaks(blob, duration).then((result) => {
      if (!alive) return;
      setPeaks(result);
      save({ peaks: result });
    });
    return () => {
      alive = false;
    };
  }, [blob, ready, peaks, duration, save]);

  useActivityHold(player.active);
  const touched = useActiveTime('transcribe', player.active);

  // Kopf oben und Bedienleiste unten verdecken sonst Elemente, zu denen man mit Tab springt
  // (WCAG 2.4.11): Der Browser lässt beim Scrollen so viel Platz frei.
  useEffect(() => {
    const root = document.documentElement;
    const previous = [root.style.scrollPaddingTop, root.style.scrollPaddingBottom] as const;
    root.style.scrollPaddingTop = '5.5rem';
    root.style.scrollPaddingBottom = 'calc(8rem + env(safe-area-inset-bottom))';
    return () => {
      [root.style.scrollPaddingTop, root.style.scrollPaddingBottom] = previous;
    };
  }, []);

  // Notizen verzögert speichern; beim Verlassen sofort.
  const notesSaved = useRef(record.notes);
  useEffect(() => {
    if (notes === notesSaved.current) return;
    const timer = window.setTimeout(() => {
      notesSaved.current = notes;
      save({ notes });
    }, NOTES_DELAY);
    return () => window.clearTimeout(timer);
  }, [notes, save]);
  const notesRef = useRef(notes);
  useLayoutEffect(() => {
    notesRef.current = notes;
  });
  useEffect(() => {
    const flush = () => {
      if (notesRef.current === notesSaved.current) return;
      notesSaved.current = notesRef.current;
      void updateRecording(id, { notes: notesRef.current });
    };
    // Am iPhone hält der Wechsel in eine andere App die Zeitgeber an, ohne dass das Feld den Fokus
    // verliert: Dann sofort speichern, falls die Seite im Hintergrund beendet wird.
    const onHidden = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    document.addEventListener('visibilitychange', onHidden);
    return () => {
      document.removeEventListener('visibilitychange', onHidden);
      flush();
    };
  }, [id]);

  // --- Schleife ---------------------------------------------------------------------------

  const applyDraft = (next: LoopDraft, message?: string) => {
    setDraft(next);
    if (next.loop !== draft.loop) save({ loop: next.loop });
    setAnnouncement(message ?? loopSummary(next));
  };

  const setLoopOn = (on: boolean) => {
    const value = on && draft.loop !== null;
    setLooping(value);
    save({ looping: value });
    if (!value) player.endGap();
  };

  const markStart = () => {
    if (!ready) return;
    applyDraft(setLoopStart(draft, player.now(), duration));
  };

  const markEnd = () => {
    if (!ready) return;
    const next = setLoopEnd(draft, player.now(), duration);
    if (!next) {
      setAnnouncement(t('transcribe.loop.tooShort'));
      return;
    }
    applyDraft(next);
    if (!looping) {
      setLooping(true);
      save({ looping: true });
    }
  };

  const nudge = (edge: 'start' | 'end', delta: number) => {
    if (!draft.loop) return;
    applyDraft({ loop: nudgeLoop(draft.loop, edge, delta, duration), pending: null });
  };

  const clearLoop = () => {
    applyDraft({ loop: null, pending: null });
    setLooping(false);
    save({ looping: false });
    player.endGap();
  };

  const chooseGap = (value: LoopGap) => {
    setGap(value);
    save({ gap: value });
  };

  const chooseRate = (value: number) => {
    const next = clampRate(value);
    setRate(next);
    save({ rate: next });
  };

  /** Ein Tipp im Takt (D-179): ab vier Tipps steht das Tempo, aufs Original zurückgerechnet. */
  const tapTempo = (at: number) => {
    touched();
    const next = addTap(taps, at);
    setTaps(next);
    const reading = readTaps(next);
    if (reading) {
      const original = originalBpm(reading.bpm, rate);
      setBpm(original);
      save({ bpm: original });
    }
  };
  // Angefangen, aber kein Tempo: Nach der Pause verfällt der Anlauf, die Anzeige zeigt wieder das Tempo.
  useEffect(() => {
    if (taps.length === 0 || taps.length >= TAP_MIN) return;
    const timer = window.setTimeout(() => {
      setTaps([]);
    }, TAP_RESET_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [taps]);
  const tapReading = readTaps(taps);
  const tempoText =
    taps.length > 0 && taps.length < TAP_MIN
      ? t('transcribe.tempo.tapMore', { count: TAP_MIN - taps.length })
      : bpm !== null
        ? [
            t('transcribe.tempo.bpm', { bpm }),
            rate < 1
              ? t('transcribe.tempo.bpmAtRate', {
                  percent: percent(rate),
                  bpm: Math.round(bpm * rate),
                })
              : null,
          ]
            .filter((part) => part !== null)
            .join(SEP)
        : null;

  // --- Abschnitte -------------------------------------------------------------------------

  const current = looping ? sectionFor(sections, draft.loop) : null;
  const saved = sectionFor(sections, draft.loop) !== null;

  const storeSections = (next: RecordingSection[]) => {
    const sorted = sortSections(next);
    setSections(sorted);
    save({ sections: sorted });
  };

  const saveSection = () => {
    const loop = draft.loop;
    if (!loop || saved) return;
    const section: RecordingSection = {
      id: newId(),
      name: nextSectionName(sections, t('transcribe.sections.base')),
      start: loop.start,
      end: loop.end,
    };
    storeSections([...sections, section]);
    setRemoved(null);
    setAnnouncement(t('transcribe.sections.saved', { name: section.name }));
  };

  const playSection = (section: RecordingSection) => {
    if (!ready) return;
    const loop = { start: section.start, end: section.end };
    setDraft({ loop, pending: null });
    setLooping(true);
    save({ loop, looping: true });
    setRemoved(null);
    player.play(section.start);
  };

  const removeSection = (section: RecordingSection) => {
    storeSections(sections.filter((s) => s.id !== section.id));
    setRemoved(section);
  };

  const undoRemove = () => {
    if (!removed) return;
    storeSections([...sections, removed]);
    setRemoved(null);
  };

  // --- Umbenennen und Löschen -------------------------------------------------------------

  const openRename = (target: { kind: 'recording' } | RecordingSection) => {
    setNameDraft('kind' in target ? name : target.name);
    setRenaming(target);
  };

  const commitRename = () => {
    const value = nameDraft.trim().slice(0, 80);
    if (!renaming || value === '') {
      setRenaming(null);
      return;
    }
    if ('kind' in renaming) {
      setName(value);
      save({ name: value });
    } else {
      storeSections(sections.map((s) => (s.id === renaming.id ? { ...s, name: value } : s)));
    }
    setRenaming(null);
  };

  const removeRecording = async () => {
    setConfirmDelete(false);
    player.pause();
    await navigate(TRANSCRIBE_PATH);
    await deleteRecording(id);
    toast({ message: t('transcribe.removed'), tone: 'success' });
  };

  const chooseKey = (key: KeyRef | null) => {
    setSongKey(key);
    save({ key });
  };

  const addToNotes = (text: string) => {
    setNotes((value) => (value.trim() === '' ? text : `${value.replace(/\s+$/, '')}\n${text}`));
  };

  // --- Tastatur ---------------------------------------------------------------------------

  const keys = useRef<KeyActions | null>(null);
  useLayoutEffect(() => {
    keys.current = {
      toggle: player.toggle,
      skip: player.skip,
      markStart,
      markEnd,
      loop: () => setLoopOn(!looping),
      tap: tapTempo,
    };
  });
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const actions = keys.current;
      if (!actions || !isShortcutEvent(event)) return;
      const target = event.target;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if (key === ' ') {
        if (targetHandlesActivation(target)) return;
        event.preventDefault();
        actions.toggle();
      } else if (key === 'ArrowLeft' || key === 'ArrowRight') {
        // Regler, Auswahl und Wellenbild bewegen sich mit den Pfeilen selbst.
        if (
          target instanceof Element &&
          target.closest('input, select, textarea, [role="slider"], [role="radiogroup"]')
        ) {
          return;
        }
        event.preventDefault();
        actions.skip(key === 'ArrowLeft' ? -SKIP : SKIP);
      } else if (key === 'a') {
        actions.markStart();
      } else if (key === 'b') {
        actions.markEnd();
      } else if (key === 'l') {
        actions.loop();
      } else if (key === 't' && !event.repeat) {
        actions.tap(event.timeStamp);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // --- Darstellung ------------------------------------------------------------------------

  const subtitle = (
    duration > 0 ? [formatClock(duration), formatSize(record.size)] : [formatSize(record.size)]
  ).join(SEP);
  return (
    <>
      <RecordingHeader title={name} subtitle={subtitle} />

      <div
        className="flex flex-col gap-8 pt-5 pb-[calc(8rem+env(safe-area-inset-bottom))]"
        data-recording=""
      >
        {fileMissing || player.status === 'error' ? (
          <Notice tone="danger">
            {fileMissing ? t('transcribe.missing') : t('transcribe.broken')}
          </Notice>
        ) : null}

        <div className="flex flex-col gap-3">
          <Waveform
            peaks={peaks ?? null}
            duration={duration}
            loop={draft.loop}
            pending={draft.pending}
            second={player.second}
            now={player.now}
            bindProgress={player.bindProgress}
            onSeek={(t) => player.seek(t)}
            onPreview={(t) => player.preview(t)}
            disabled={!ready}
          />
          {!ready && !fileMissing && player.status !== 'error' ? (
            <p className="text-sm text-muted">{t('transcribe.loading')}</p>
          ) : null}
        </div>

        <section aria-labelledby="transcribe-tempo" className="flex flex-col gap-3">
          <h2 id="transcribe-tempo" className="sr-only">
            {t('transcribe.tempo.title')}
          </h2>
          <Slider
            label={t('transcribe.tempo.label')}
            description={t('transcribe.tempo.text')}
            value={rate}
            min={RATE_MIN}
            max={RATE_MAX}
            step={RATE_STEP}
            onChange={chooseRate}
            formatValue={(v) => t('transcribe.tempo.value', { percent: percent(v) })}
          />
          <div className="flex flex-wrap gap-2">
            {RATE_PRESETS.map((preset) => {
              const on = Math.abs(rate - preset) < 0.001;
              return (
                <button
                  key={preset}
                  type="button"
                  aria-pressed={on}
                  aria-label={t('transcribe.tempo.preset', { percent: percent(preset) })}
                  onClick={() => chooseRate(preset)}
                  className={cx(
                    'min-h-11 rounded-full px-4 text-sm font-medium tabular-nums transition-colors duration-150',
                    on
                      ? 'bg-accent-soft text-accent shadow-[inset_0_0_0_1.5px_var(--accent)]'
                      : 'bg-[var(--fill)] text-fg hover:bg-[var(--fill-hover)]',
                  )}
                >
                  {t('transcribe.tempo.value', { percent: percent(preset) })}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <Button
              variant="secondary"
              icon={<Drum />}
              className="touch-manipulation"
              data-tap-tempo=""
              // Der Anschlag zählt, nicht das Loslassen; Tastatur und Screenreader lösen „click“ aus.
              onPointerDown={(event) => {
                if (event.button === 0) tapTempo(event.timeStamp);
              }}
              onClick={(event) => {
                if (event.detail === 0) tapTempo(event.timeStamp);
              }}
            >
              {t('transcribe.tempo.tap')}
            </Button>
            <p
              aria-live="polite"
              className={cx('min-w-0 flex-1 basis-56 text-sm', tempoText ? '' : 'text-muted')}
              data-bpm=""
            >
              {tempoText ?? t('transcribe.tempo.tapHint')}
            </p>
          </div>
          {tapReading && !tapReading.steady ? (
            <p className="text-sm text-muted">{t('transcribe.tempo.uneven')}</p>
          ) : null}
        </section>

        <LoopCard
          draft={draft}
          looping={looping}
          gap={gap}
          ready={ready}
          saved={saved}
          onStart={markStart}
          onEnd={markEnd}
          onNudge={nudge}
          onLooping={setLoopOn}
          onGap={chooseGap}
          onClear={clearLoop}
          onSave={saveSection}
        />

        <TranscribeKeyboard
          onPlayed={touched}
          onToNotes={addToNotes}
          songKey={songKey}
          onSongKey={chooseKey}
        />

        <SectionList
          sections={sections}
          currentId={current?.id ?? null}
          removed={removed}
          ready={ready}
          onPlay={playSection}
          onRename={openRename}
          onRemove={removeSection}
          onUndo={undoRemove}
        />

        <Card variant="open" title={t('transcribe.notes.title')}>
          <label htmlFor="transcribe-notes" className="mb-2 block text-sm font-medium">
            {t('transcribe.notes.label')}
          </label>
          <textarea
            id="transcribe-notes"
            value={notes}
            rows={5}
            maxLength={4000}
            aria-describedby="transcribe-notes-hint"
            onChange={(event) => setNotes(event.currentTarget.value)}
            onBlur={() => {
              if (notes !== notesSaved.current) {
                notesSaved.current = notes;
                save({ notes });
              }
            }}
            className="min-h-32 w-full rounded-control border border-border-strong bg-surface px-3 py-2 text-fg placeholder:text-muted"
          />
          <p id="transcribe-notes-hint" className="mt-1.5 text-sm text-muted">
            {t('transcribe.notes.hint')}
          </p>
        </Card>

        <Card variant="open" title={t('transcribe.more')}>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              icon={<Pencil />}
              onClick={() => openRename({ kind: 'recording' })}
            >
              {t('transcribe.rename')}
            </Button>
            <Button variant="ghost" icon={<Trash2 />} onClick={() => setConfirmDelete(true)}>
              {t('transcribe.remove')}
            </Button>
          </div>
          <p className="mt-4 hidden text-sm text-muted lg:block">{t('transcribe.shortcuts')}</p>
        </Card>
      </div>

      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <TransportBar
        player={player}
        bindProgress={player.bindProgress}
        looping={looping}
        canLoop={draft.loop !== null}
        onToggleLoop={() => setLoopOn(!looping)}
      />

      <Dialog
        open={renaming !== null}
        onClose={() => setRenaming(null)}
        title={
          renaming && !('kind' in renaming)
            ? t('transcribe.sections.rename', { name: renaming.name })
            : t('transcribe.renameTitle')
        }
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="ghost" onClick={() => setRenaming(null)}>
              {t('transcribe.cancel')}
            </Button>
            <Button variant="primary" onClick={commitRename} disabled={nameDraft.trim() === ''}>
              {t('transcribe.save')}
            </Button>
          </div>
        }
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            commitRename();
          }}
        >
          <TextField
            label={
              renaming && !('kind' in renaming)
                ? t('transcribe.sections.name')
                : t('transcribe.name')
            }
            value={nameDraft}
            onChange={setNameDraft}
            maxLength={80}
            autoComplete="off"
            enterKeyHint="done"
          />
        </form>
      </Dialog>

      <Dialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title={t('transcribe.removeTitle', { name })}
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
              {t('transcribe.cancel')}
            </Button>
            <Button variant="danger" icon={<Trash2 />} onClick={() => void removeRecording()}>
              {t('transcribe.remove')}
            </Button>
          </div>
        }
      >
        <p className="text-sm">{t('transcribe.removeText')}</p>
      </Dialog>
    </>
  );
}
