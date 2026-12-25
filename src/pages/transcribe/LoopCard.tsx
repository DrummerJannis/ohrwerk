import { BookmarkPlus, ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  formatPrecise,
  LOOP_GAPS,
  NUDGE,
  type LoopDraft,
  type LoopGap,
} from '@/audio/recording/loop';
import { t } from '@/content/i18n';
import {
  Button,
  buttonClasses,
  Card,
  IconButton,
  Kbd,
  SegmentedControl,
  Switch,
} from '@/ui/components';
import { cx } from '@/ui/cx';
import { loopSummary } from './loop-text';

function Edge({
  edge,
  value,
  disabled,
  canNudge,
  onSet,
  onNudge,
}: {
  edge: 'start' | 'end';
  value: number | null;
  disabled: boolean;
  canNudge: boolean;
  onSet: () => void;
  onNudge: (delta: number) => void;
}) {
  const name = edge === 'start' ? t('transcribe.loop.start') : t('transcribe.loop.end');
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <button
        type="button"
        disabled={disabled}
        onClick={onSet}
        aria-keyshortcuts={edge === 'start' ? 'A' : 'B'}
        data-loop-set={edge}
        className={cx(buttonClasses('secondary', 'md', true), 'gap-2')}
      >
        {edge === 'start' ? t('transcribe.loop.setStart') : t('transcribe.loop.setEnd')}
        <span aria-hidden="true" className="hidden lg:inline-flex">
          <Kbd>{edge === 'start' ? 'A' : 'B'}</Kbd>
        </span>
      </button>
      <div role="group" aria-label={name} className="flex items-center justify-center gap-1">
        <IconButton
          size="sm"
          label={t('transcribe.loop.earlier', { edge: name })}
          icon={<ChevronLeft />}
          disabled={!canNudge}
          onClick={() => onNudge(-NUDGE)}
        />
        <span
          className={cx(
            'min-w-16 text-center text-sm tabular-nums',
            value === null ? 'text-muted' : 'font-medium',
          )}
          data-loop-value={edge}
        >
          {value === null ? '–' : formatPrecise(value)}
        </span>
        <IconButton
          size="sm"
          label={t('transcribe.loop.later', { edge: name })}
          icon={<ChevronRight />}
          disabled={!canNudge}
          onClick={() => onNudge(NUDGE)}
        />
      </div>
    </div>
  );
}

/**
 * Die Schleife (D-142): Anfang und Ende an der laufenden Stelle setzen, um Zehntel verschieben,
 * wiederholen lassen, eine Pause zum Nachspielen und das Merken als Abschnitt.
 */
export function LoopCard({
  draft,
  looping,
  gap,
  ready,
  saved,
  onStart,
  onEnd,
  onNudge,
  onLooping,
  onGap,
  onClear,
  onSave,
}: {
  draft: LoopDraft;
  looping: boolean;
  gap: LoopGap;
  ready: boolean;
  /** Diese Schleife ist schon als Abschnitt gemerkt. */
  saved: boolean;
  onStart: () => void;
  onEnd: () => void;
  onNudge: (edge: 'start' | 'end', delta: number) => void;
  onLooping: (on: boolean) => void;
  onGap: (gap: LoopGap) => void;
  onClear: () => void;
  onSave: () => void;
}) {
  const loop = draft.loop;
  return (
    <Card title={t('transcribe.loop.title')} description={t('transcribe.loop.text')}>
      {/* Nebeneinander nur, wenn beide Feinregler Platz haben (große Schrift: untereinander). */}
      <div className="@container">
        <div className="grid gap-3 @min-[19rem]:grid-cols-2">
          <Edge
            edge="start"
            value={loop ? loop.start : draft.pending}
            disabled={!ready}
            canNudge={ready && loop !== null}
            onSet={onStart}
            onNudge={(delta) => onNudge('start', delta)}
          />
          <Edge
            edge="end"
            value={loop ? loop.end : null}
            disabled={!ready}
            canNudge={ready && loop !== null}
            onSet={onEnd}
            onNudge={(delta) => onNudge('end', delta)}
          />
        </div>
      </div>
      <p aria-live="polite" className="mt-3 text-center text-sm text-muted" data-loop-summary="">
        {loopSummary(draft)}
      </p>

      <Switch
        className="mt-5"
        label={t('transcribe.loop.repeat')}
        description={t('transcribe.loop.repeatText')}
        checked={looping && loop !== null}
        disabled={loop === null}
        onChange={onLooping}
      />

      <SegmentedControl
        className="mt-5"
        label={t('transcribe.loop.gap')}
        options={LOOP_GAPS.map((value) => ({ value, label: t(`transcribe.loop.gaps.${value}`) }))}
        value={gap}
        onChange={onGap}
      />
      <p className="mt-2 text-sm text-muted">{t(`transcribe.loop.gapTexts.${gap}`)}</p>

      <div className="mt-5 flex flex-wrap gap-2">
        <Button
          variant="secondary"
          size="sm"
          icon={<BookmarkPlus />}
          disabled={loop === null || saved}
          onClick={onSave}
        >
          {t('transcribe.sections.save')}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          icon={<X />}
          disabled={loop === null && draft.pending === null}
          onClick={onClear}
        >
          {t('transcribe.loop.clear')}
        </Button>
      </div>
    </Card>
  );
}
