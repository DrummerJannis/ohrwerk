import { stageMilestones, type SongStage } from '@/exercises/by-ear/songbook';
import { cx } from '@/ui/cx';

/**
 * Drei Punkte für die drei Meilensteine: herausgehört, auswendig, in mehreren Tonarten. Rein
 * zur Zierde, der Text daneben sagt dasselbe; erreichte Punkte sind gefüllt, nicht nur farbig.
 */
export function StagePips({ stage, className }: { stage: SongStage; className?: string }) {
  const reached = stageMilestones(stage);
  return (
    <span aria-hidden="true" className={cx('flex items-center gap-1', className)}>
      {[1, 2, 3].map((i) => (
        <span
          key={i}
          className={cx(
            'size-2 rounded-full',
            i <= reached ? 'bg-accent' : 'shadow-[inset_0_0_0_1.5px_var(--color-border-strong)]',
          )}
        />
      ))}
    </span>
  );
}
