import { CircleCheck, CircleX, Info, TriangleAlert } from 'lucide-react';
import { type ReactNode } from 'react';
import { cx } from '../cx';

export type NoticeTone = 'info' | 'success' | 'danger' | 'warning';

const styles: Record<NoticeTone, { icon: typeof Info; box: string; text: string }> = {
  info: { icon: Info, box: 'bg-accent-soft border-accent/30', text: 'text-accent' },
  success: { icon: CircleCheck, box: 'bg-success-soft border-success/30', text: 'text-success' },
  danger: { icon: CircleX, box: 'bg-danger-soft border-danger/30', text: 'text-danger' },
  warning: { icon: TriangleAlert, box: 'bg-warning-soft border-warning/30', text: 'text-warning' },
};

export interface NoticeProps {
  tone?: NoticeTone;
  /** Kurzer, fett gesetzter Titel (z. B. „Richtig“). Wird nie nur über Farbe vermittelt. */
  title?: ReactNode;
  children?: ReactNode;
  className?: string;
}

/** Hinweis mit Symbol + Text, damit die Bedeutung nicht nur an der Farbe hängt. */
export function Notice({ tone = 'info', title, children, className }: NoticeProps) {
  const { icon: Icon, box, text } = styles[tone];
  return (
    <div className={cx('flex gap-3 rounded-control border p-4', box, className)}>
      <Icon aria-hidden="true" className={cx('mt-0.5 size-5 shrink-0', text)} />
      <div className="min-w-0 text-sm">
        {title ? <p className={cx('font-semibold', text)}>{title}</p> : null}
        {children ? <div className={cx(title ? 'mt-0.5' : null, 'text-fg')}>{children}</div> : null}
      </div>
    </div>
  );
}
