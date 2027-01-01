import { cx } from '@/ui/cx';
import { NodalFigure } from '@/ui/figures/NodalFigure';
import { courseMode } from './course-icons';

export interface CourseBadgeProps {
  courseId: string;
  done?: boolean;
  size?: 'md' | 'lg';
  className?: string;
}

/**
 * Die Platte eines Kurses mit seiner eigenen Klangfigur (D-180), so wie jede Einheit auf dem
 * Pfad ihre Figur hat. Ein abgeschlossener Kurs zeigt sie in Blaugrün. Rein visuell
 * (aria-hidden): Name und Fortschritt stehen immer als Text daneben.
 */
export function CourseBadge({ courseId, done = false, size = 'md', className }: CourseBadgeProps) {
  const large = size === 'lg';
  return (
    <span
      aria-hidden="true"
      className={cx(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-plate shadow-[inset_0_0_0_1px_var(--plate-edge)]',
        large ? 'size-16' : 'size-12',
        done ? 'text-success' : 'text-sand',
        className,
      )}
    >
      <NodalFigure mode={courseMode(courseId)} grain className={large ? 'size-13' : 'size-9'} />
    </span>
  );
}
