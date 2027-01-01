import { Pencil, Play, Repeat, Trash2 } from 'lucide-react';
import { formatPrecise, type RecordingSection } from '@/audio/recording/loop';
import { SEP, t } from '@/content/i18n';
import { Button, Card, IconButton, VisuallyHidden } from '@/ui/components';
import { loopLength } from './loop-text';

/**
 * Gemerkte Abschnitte (D-142): Antippen übt den Abschnitt in Schleife. Gelöschte lassen sich
 * gleich zurückholen; Hinweise am Rand gibt es auf dieser Seite nicht (Konzentrationsmodus).
 */
export function SectionList({
  sections,
  currentId,
  removed,
  ready,
  onPlay,
  onRename,
  onRemove,
  onUndo,
}: {
  sections: readonly RecordingSection[];
  /** Abschnitt, der gerade als Schleife läuft. */
  currentId: string | null;
  /** Zuletzt gelöschter Abschnitt (zum Zurückholen). */
  removed: RecordingSection | null;
  ready: boolean;
  onPlay: (section: RecordingSection) => void;
  onRename: (section: RecordingSection) => void;
  onRemove: (section: RecordingSection) => void;
  onUndo: () => void;
}) {
  return (
    <Card
      variant="open"
      title={t('transcribe.sections.title')}
      description={t('transcribe.sections.text')}
    >
      {sections.length === 0 ? (
        <p className="text-sm text-muted">{t('transcribe.sections.none')}</p>
      ) : (
        <ul
          className="divide-y-[0.5px] divide-[var(--separator)] border-y-[0.5px] border-[var(--separator)]"
          data-sections=""
        >
          {sections.map((section) => {
            const current = section.id === currentId;
            return (
              <li key={section.id} className="flex items-center gap-1 py-1.5">
                <button
                  type="button"
                  disabled={!ready}
                  onClick={() => onPlay(section)}
                  aria-current={current || undefined}
                  className="group flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-control px-2 text-left transition-colors duration-150 hover:bg-surface focus-visible:-outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span
                    aria-hidden="true"
                    className="flex size-10 shrink-0 items-center justify-center rounded-full bg-plate text-accent shadow-[inset_0_0_0_1px_var(--plate-edge)]"
                  >
                    {current ? <Repeat className="size-4" /> : <Play className="size-4" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">
                      {section.name}
                      <VisuallyHidden>
                        {SEP}
                        {current ? t('transcribe.sections.current') : t('transcribe.play')}
                      </VisuallyHidden>
                    </span>
                    <span className="block text-sm text-muted tabular-nums">
                      {t('transcribe.loop.range', {
                        start: formatPrecise(section.start),
                        end: formatPrecise(section.end),
                      })}
                      {SEP}
                      {loopLength(section.start, section.end)}
                    </span>
                  </span>
                  {current ? (
                    <span
                      aria-hidden="true"
                      className="hidden shrink-0 text-sm font-medium text-fg sm:inline"
                    >
                      {t('transcribe.sections.current')}
                    </span>
                  ) : null}
                </button>
                <IconButton
                  label={t('transcribe.sections.rename', { name: section.name })}
                  icon={<Pencil />}
                  onClick={() => onRename(section)}
                />
                <IconButton
                  label={t('transcribe.sections.remove', { name: section.name })}
                  icon={<Trash2 />}
                  onClick={() => onRemove(section)}
                />
              </li>
            );
          })}
        </ul>
      )}
      <div aria-live="polite">
        {removed ? (
          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span>{t('transcribe.sections.removed', { name: removed.name })}</span>
            <Button variant="ghost" size="sm" onClick={onUndo}>
              {t('transcribe.undo')}
            </Button>
          </p>
        ) : null}
      </div>
    </Card>
  );
}
