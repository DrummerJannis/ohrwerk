import { cx } from '@/ui/cx';

/**
 * Ein Punkt je Meilenstein: herausgehört, auswendig, in mehreren Tonarten, bei Liedern mit
 * Begleitung auch „Begleitung sitzt“. Rein zur Zierde, der Text daneben sagt dasselbe;
 * erreichte Punkte sind gefüllt, nicht nur farbig.
 */
export function StagePips({
  reached,
  className,
}: {
  reached: readonly boolean[];
  className?: string;
}) {
  return (
    <span aria-hidden="true" className={cx('flex items-center gap-1', className)}>
      {reached.map((on, i) => (
        <span
          key={i}
          className={cx(
            'size-2 rounded-full',
            on ? 'bg-accent' : 'shadow-[inset_0_0_0_1.5px_var(--color-border-strong)]',
          )}
        />
      ))}
    </span>
  );
}
