import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { t } from '@/content/i18n';
import { cx } from '../cx';
import { IconButton } from './IconButton';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  className?: string;
}

/**
 * Modaler Dialog auf Basis von <dialog>: Fokusfalle, Esc und inerter Hintergrund kommen vom Browser.
 * Auf schmalen Bildschirmen erscheint er als Sheet am unteren Rand (Daumenreichweite).
 */
export function Dialog({ open, onClose, title, children, footer, className }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    // Klick auf die Abdunklung schließt. Tastatur: Esc (onCancel) und der Schließen-Knopf.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className={cx(
        'ohrwerk-dialog m-auto w-[min(32rem,calc(100%-2rem))] max-w-none overflow-visible rounded-card border-[0.5px] border-[var(--glass-edge)] bg-surface p-0 text-fg shadow-card',
        'max-sm:mb-0 max-sm:w-full max-sm:rounded-b-none max-sm:border-b-0',
        className,
      )}
    >
      <div className="max-h-[85dvh] overflow-y-auto p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id={titleId} className="pt-1.5 text-lg leading-snug font-semibold">
            {title}
          </h2>
          <IconButton
            label={t('common.close')}
            icon={<X />}
            onClick={onClose}
            className="-mt-1 -mr-2"
          />
        </div>
        {children}
        {footer ? <div className="mt-6 flex flex-wrap justify-end gap-3">{footer}</div> : null}
      </div>
    </dialog>
  );
}
