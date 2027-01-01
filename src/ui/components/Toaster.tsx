import { CircleCheck, Info, TriangleAlert, X } from 'lucide-react';
import { useEffect } from 'react';
import { t } from '@/content/i18n';
import { cx } from '../cx';
import { Button } from './Button';
import { IconButton } from './IconButton';
import { useToasts, type Toast, type ToastTone } from './toast-store';

const DEFAULT_DURATION = 6000;

const icons: Record<ToastTone, typeof Info> = {
  info: Info,
  success: CircleCheck,
  warning: TriangleAlert,
};

const iconColors: Record<ToastTone, string> = {
  info: 'text-accent',
  success: 'text-success',
  warning: 'text-warning',
};

function ToastItem({ toast }: { toast: Toast }) {
  const dismiss = useToasts((s) => s.dismiss);
  const tone = toast.tone ?? 'info';
  const Icon = icons[tone];
  const duration = toast.duration === undefined ? DEFAULT_DURATION : toast.duration;

  useEffect(() => {
    if (duration === null) return;
    const timer = window.setTimeout(() => dismiss(toast.id), duration);
    return () => window.clearTimeout(timer);
  }, [dismiss, duration, toast.id]);

  return (
    <li className="ohrwerk-toast pointer-events-auto flex w-full items-center gap-3 rounded-[1.375rem] border-[0.5px] border-[var(--glass-edge)] bg-[var(--glass)] py-1.5 pr-1.5 pl-4 shadow-[var(--glass-shadow)] backdrop-blur-2xl backdrop-saturate-150">
      <Icon aria-hidden="true" className={cx('size-5 shrink-0', iconColors[tone])} />
      <p className="min-w-0 flex-1 py-1.5 text-sm">{toast.message}</p>
      {toast.action ? (
        <Button
          size="sm"
          variant="primary"
          onClick={() => {
            toast.action?.onAction();
            dismiss(toast.id);
          }}
        >
          {toast.action.label}
        </Button>
      ) : null}
      <IconButton
        label={t('common.dismiss')}
        icon={<X />}
        size="sm"
        onClick={() => dismiss(toast.id)}
      />
    </li>
  );
}

/**
 * Ausgabebereich für Hinweise. Einmal im Layout einbinden. `focus` (Lektion, ohne Tab-Leiste):
 * Hinweise warten, bis die Lektion vorbei ist, damit sie keine Knöpfe verdecken.
 */
export function Toaster({ focus = false }: { focus?: boolean }) {
  const toasts = useToasts((s) => s.toasts);
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={t('common.notifications')}
      className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] z-50 flex justify-center px-4 lg:inset-x-auto lg:right-6 lg:bottom-6 lg:px-0"
    >
      <ul className="flex w-full max-w-md flex-col gap-2">
        {focus ? null : toasts.map((item) => <ToastItem key={item.id} toast={item} />)}
      </ul>
    </div>
  );
}
