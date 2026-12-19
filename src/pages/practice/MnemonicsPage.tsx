import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronLeft, CircleStop, Pencil, Play, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { t } from '@/content/i18n';
import { db, type MnemonicRecord } from '@/data/db';
import { addMnemonic, deleteMnemonic, restoreMnemonicSeeds, updateMnemonic } from '@/data/repos';
import { STEP_IDS } from '@/exercises/intervals/items';
import type { IntervalId } from '@/theory/intervals';
import { Button, Dialog, IconButton, Notice, SegmentedControl, toast } from '@/ui/components';
import { TextField } from '@/ui/components/TextField';
import { useNoteNames } from '@/ui/hooks/useNoteNames';
import { PageHeader } from '@/ui/layout/PageHeader';
import { useSongPlayer } from '@/ui/learn/use-song-player';
import { wordBasis } from '@/ui/text-fit';

type Direction = 'up' | 'down';

interface EditState {
  id: number | null;
  interval: IntervalId;
  direction: Direction;
  title: string;
  note: string;
}

function EditDialog({ editing, onClose }: { editing: EditState | null; onClose: () => void }) {
  const names = useNoteNames();
  const [draft, setDraft] = useState<EditState | null>(editing);
  const [lastEditing, setLastEditing] = useState(editing);
  if (editing !== lastEditing) {
    setLastEditing(editing);
    setDraft(editing);
  }
  const current = draft ?? editing;
  const valid = (current?.title.trim().length ?? 0) > 0;

  const save = async () => {
    if (!current || !valid) return;
    if (current.id === null) {
      await addMnemonic({
        interval: current.interval,
        direction: current.direction,
        title: current.title,
        note: current.note,
      });
    } else {
      await updateMnemonic(current.id, { title: current.title, note: current.note });
    }
    toast({ message: t('mnemonics.saved'), tone: 'success' });
    onClose();
  };

  return (
    <Dialog
      open={editing !== null}
      onClose={onClose}
      title={
        current
          ? `${current.id === null ? t('mnemonics.newTitle') : t('mnemonics.editTitle')}: ${names.intervalLong(current.interval)} ${t(`directions.${current.direction}`)}`
          : ''
      }
      footer={
        <>
          <Button onClick={onClose}>{t('mnemonics.cancel')}</Button>
          <Button variant="primary" disabled={!valid} onClick={() => void save()}>
            {t('mnemonics.save')}
          </Button>
        </>
      }
    >
      {current ? (
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <TextField
            label={t('mnemonics.songTitle')}
            value={current.title}
            maxLength={120}
            required
            onChange={(title) => setDraft({ ...current, title })}
          />
          <TextField
            label={t('mnemonics.note')}
            value={current.note}
            maxLength={200}
            placeholder={t('mnemonics.notePlaceholder')}
            onChange={(note) => setDraft({ ...current, note })}
          />
          <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
        </form>
      ) : null}
    </Dialog>
  );
}

function IntervalSection({
  interval,
  direction,
  entries,
  onAdd,
  onEdit,
}: {
  interval: IntervalId;
  direction: Direction;
  entries: readonly MnemonicRecord[];
  onAdd: () => void;
  onEdit: (m: MnemonicRecord) => void;
}) {
  const names = useNoteNames();
  const songs = useSongPlayer();
  const headingId = `mn-${interval}-${direction}`;
  const label = `${names.intervalLong(interval)} ${t(`directions.${direction}`)}`;

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-card border border-border bg-surface p-4 sm:p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id={headingId} className="font-semibold">
          {label}
        </h2>
        <IconButton
          label={t('mnemonics.addFor', { interval: label })}
          icon={<Plus />}
          size="sm"
          onClick={onAdd}
        />
      </div>
      {entries.length === 0 ? (
        <p className="mt-2 text-sm text-muted">{t('mnemonics.empty')}</p>
      ) : (
        <ul className="mt-2 divide-y divide-border">
          {entries.map((m) => (
            <li key={m.id} className="flex min-h-12 flex-wrap items-center gap-x-2 gap-y-1 py-1.5">
              <span
                className="min-w-0 flex-1"
                style={{
                  flexBasis: wordBasis(`${m.title} ${m.note} ${t('mnemonics.preinstalled')}`),
                }}
              >
                <span className="block hyphenate">{m.title}</span>
                <span className="block text-sm text-muted">
                  {[m.note, m.preinstalled ? t('mnemonics.preinstalled') : '']
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </span>
              <span className="ms-auto flex shrink-0 items-center gap-2">
                {m.song ? (
                  <IconButton
                    label={t('mnemonics.listen', { title: m.title })}
                    icon={songs.playingId === m.song ? <CircleStop /> : <Play />}
                    size="sm"
                    onClick={() => songs.play(m.song ?? '')}
                  />
                ) : null}
                <IconButton
                  label={`${t('mnemonics.edit')}: ${m.title}`}
                  icon={<Pencil />}
                  size="sm"
                  variant="ghost"
                  onClick={() => onEdit(m)}
                />
                <IconButton
                  label={`${t('mnemonics.delete')}: ${m.title}`}
                  icon={<Trash2 />}
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    if (m.id === undefined) return;
                    const removed = m;
                    void deleteMnemonic(m.id).then(() =>
                      toast({
                        message: t('mnemonics.deleted'),
                        action: {
                          label: t('mnemonics.undo'),
                          onAction: () => void db.mnemonics.put(removed),
                        },
                      }),
                    );
                  }}
                />
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Eselsbrücken: Liedanfänge zu Intervallen, bearbeitbar und erweiterbar. */
export function MnemonicsPage() {
  const [direction, setDirection] = useState<Direction>('up');
  const [editing, setEditing] = useState<EditState | null>(null);
  const all = useLiveQuery(() => db.mnemonics.toArray(), []);

  return (
    <>
      <Link
        to="/ueben"
        className="mb-3 inline-flex min-h-11 items-center gap-1 text-sm text-muted hover:text-fg"
      >
        <ChevronLeft aria-hidden="true" className="size-4" />
        {t('practice.title')}
      </Link>
      <PageHeader title={t('mnemonics.title')} intro={t('mnemonics.intro')} />
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <SegmentedControl<Direction>
          label={t('mnemonics.filter')}
          options={[
            { value: 'up', label: t('directions.up') },
            { value: 'down', label: t('directions.down') },
          ]}
          value={direction}
          onChange={setDirection}
          className="w-full sm:w-72"
        />
        <Button
          size="sm"
          variant="ghost"
          icon={<RotateCcw />}
          onClick={() =>
            void restoreMnemonicSeeds().then((count) =>
              toast(
                count > 0
                  ? { message: t('mnemonics.restored', { count }), tone: 'success' }
                  : t('mnemonics.restoredNone'),
              ),
            )
          }
        >
          {t('mnemonics.restore')}
        </Button>
      </div>
      {all ? (
        <div className="flex flex-col gap-3">
          {STEP_IDS.map((interval) => (
            <IntervalSection
              key={`${interval}-${direction}`}
              interval={interval}
              direction={direction}
              entries={all
                .filter((m) => m.interval === interval && m.direction === direction)
                .sort(
                  (a, b) =>
                    Number(b.preinstalled) - Number(a.preinstalled) || a.createdAt - b.createdAt,
                )}
              onAdd={() => setEditing({ id: null, interval, direction, title: '', note: '' })}
              onEdit={(m) =>
                setEditing({
                  id: m.id ?? null,
                  interval: m.interval,
                  direction: m.direction,
                  title: m.title,
                  note: m.note,
                })
              }
            />
          ))}
        </div>
      ) : null}
      <Notice tone="info" className="mt-6">
        {t('mnemonics.license')}
      </Notice>
      <EditDialog editing={editing} onClose={() => setEditing(null)} />
    </>
  );
}
