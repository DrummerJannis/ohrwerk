import { Play, RotateCcw, Volume2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { t } from '@/content/i18n';
import { soundTrait } from '@/content/sound-traits';
import { exerciseLogic } from '@/exercises/registry';
import type { ExerciseId, ItemKey } from '@/exercises/types';
import { useEngine } from '@/ui/audio/use-audio';
import { Button } from '@/ui/components';
import { cx } from '@/ui/cx';
import { isShortcutEvent, targetHandlesActivation } from './keys';
import { useLabeler } from './labels';
import { usePlayer } from './use-player';

export interface HearingPhaseProps {
  exercise: ExerciseId;
  /** Karten in Abspielreihenfolge (Kontrastpaare wiederholen sich). */
  items: readonly ItemKey[];
  onDone: () => void;
}

const GAP_MS = 700;

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

/** Hörphase: neue Klänge mit Namen vorspielen, bevor gefragt wird. */
export function HearingPhase({ exercise, items, onDone }: HearingPhaseProps) {
  const logic = exerciseLogic(exercise);
  const labeler = useLabeler();
  const engine = useEngine();
  const player = usePlayer();
  const [current, setCurrent] = useState<ItemKey | null>(null);
  const [started, setStarted] = useState(false);
  const run = useRef(0);

  const unique = useMemo(() => [...new Set(items)], [items]);
  // Hörmerkmale zum gerade klingenden Namen: Klang, Name und Beschreibung prägen sich zusammen ein.
  const traits = useMemo(() => new Map(unique.map((item) => [item, soundTrait(item)])), [unique]);
  const hasTraits = [...traits.values()].some((trait) => trait !== null);
  const currentTrait = current ? (traits.get(current) ?? null) : null;
  const examples = useMemo(
    () => new Map(unique.map((item) => [item, logic.example(item)])),
    [unique, logic],
  );

  const playItem = useCallback(
    (item: ItemKey) => {
      const q = examples.get(item);
      if (!q) return null;
      const playback = logic.playback(q);
      setCurrent(item);
      return player.play(playback.main, { voice: q.voice, tempo: playback.tempo });
    },
    [examples, logic, player],
  );

  const playAll = useCallback(async () => {
    const token = ++run.current;
    setStarted(true);
    for (const item of items) {
      if (run.current !== token) return;
      const handle = playItem(item);
      if (!handle) return;
      const reason = await handle.finished;
      if (reason === 'cancelled' || run.current !== token) return;
      await wait(GAP_MS);
    }
    if (run.current === token) setCurrent(null);
  }, [items, playItem]);

  // Automatisch einmal alles vorspielen, sobald Ton verfügbar ist.
  useEffect(() => {
    if (!engine || started) return;
    const timer = window.setTimeout(() => void playAll(), 400);
    return () => window.clearTimeout(timer);
  }, [engine, started, playAll]);

  useEffect(
    () => () => {
      run.current += 1;
    },
    [],
  );

  const finish = useCallback(() => {
    run.current += 1;
    player.stop();
    onDone();
  }, [player, onDone]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isShortcutEvent(event) || targetHandlesActivation(event.target)) return;
      if (event.key === 'Enter') {
        event.preventDefault();
        finish();
      } else if (event.code === 'Space') {
        event.preventDefault();
        void playAll();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finish, playAll]);

  return (
    <section aria-labelledby="hearing-title" className="flex flex-col gap-6">
      <div className="text-center">
        <h2 id="hearing-title" className="text-xl font-semibold">
          {t('session.hearing.title')}
        </h2>
        <p className="mx-auto mt-2 max-w-md text-muted">{t('session.hearing.intro')}</p>
      </div>
      <div
        className={cx('text-center', hasTraits ? 'min-h-24 sm:min-h-20' : 'min-h-7')}
        aria-live="polite"
      >
        {current ? (
          <>
            <p className="text-lg font-medium">
              {t('session.hearing.now', { name: labeler.item(current) })}
            </p>
            {currentTrait ? (
              <p className="mx-auto mt-1 max-w-md text-sm text-pretty text-muted">{currentTrait}</p>
            ) : null}
          </>
        ) : null}
      </div>
      {/* Eine Spalte, die nie breiter wird als der Bildschirm: Lange Namen („Dominantseptnon-
          akkord“) brechen dann im Knopf um, statt ihn über den Rand zu schieben. */}
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {unique.map((item) => (
          <li key={item}>
            <button
              type="button"
              onClick={() => {
                run.current += 1;
                playItem(item);
              }}
              className={cx(
                'flex min-h-14 w-full items-center gap-3 rounded-control border px-4 text-left font-medium transition-colors duration-150',
                current === item
                  ? 'border-accent bg-accent-soft text-accent'
                  : 'border-border bg-surface-2 hover:bg-surface-3',
              )}
            >
              <Volume2 aria-hidden="true" className="size-5 shrink-0" />
              <span className="min-w-0 hyphenate">{labeler.item(item)}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="flex flex-col-reverse justify-center gap-2 sm:flex-row">
        <Button icon={<RotateCcw />} onClick={() => void playAll()}>
          {t('session.hearing.again')}
        </Button>
        <Button variant="primary" icon={<Play />} onClick={finish}>
          {t('session.hearing.go')}
        </Button>
      </div>
    </section>
  );
}
