import { t } from '@/content/i18n';
import type { LessonState } from '@/learning/courses/progress';
import { cx } from '@/ui/cx';

/** Kleine Leiste: je Lektion ein Strich (bestanden grün, offen violett), daneben die Zahl. */
export function LessonDots({
  lessons,
  className,
}: {
  lessons: readonly LessonState[];
  className?: string;
}) {
  const passed = lessons.filter((l) => l.status === 'passed').length;
  return (
    <span className={cx('flex flex-wrap items-center gap-x-2 gap-y-1', className)}>
      <span aria-hidden="true" className="flex gap-1">
        {lessons.map((lesson) => (
          <span
            key={lesson.id}
            className={cx(
              'h-1.5 w-4 rounded-full',
              lesson.status === 'passed'
                ? 'bg-success'
                : lesson.status === 'open'
                  ? 'bg-accent'
                  : 'bg-surface-3',
            )}
          />
        ))}
      </span>
      <span className="text-xs text-muted tabular-nums">
        {t('learn.lessonCount', { done: passed, total: lessons.length })}
      </span>
    </span>
  );
}
