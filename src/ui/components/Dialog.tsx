import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { t } from '@/content/i18n';
import { cx } from '../cx';
import { IconButton } from './IconButton';
import { closeWithMotion, useSheetDrag } from './sheet-drag';

/** Was beim Öffnen den Fokus bekommt: das erste Bedienelement (meist „Schließen“). */
const FIRST_FOCUS =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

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
 * Auf schmalen Bildschirmen erscheint er als Blatt am unteren Rand (Daumenreichweite), wie in iOS
 * mit Griff zum Herunterziehen (D-181). Beim Schließen gleitet er weg, statt zu verschwinden.
 */
export function Dialog({ open, onClose, title, children, footer, className }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const closing = useRef<Animation | null>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open) {
      // Wieder geöffnet, während es noch wegglitt: Es bleibt einfach stehen.
      if (closing.current) {
        closing.current.cancel();
        closing.current = null;
        dialog.style.translate = '';
        delete dialog.dataset.closing;
      }
      if (!dialog.open) {
        dialog.showModal();
        // Chrome fokussiert sonst den Scrollbereich (samt Rahmen): wie Safari aufs erste Element.
        const scroller = scrollRef.current;
        if (scroller && document.activeElement === scroller) {
          scroller.querySelector<HTMLElement>(FIRST_FOCUS)?.focus();
        }
      }
      return;
    }
    if (!dialog.open || closing.current) return;
    closing.current = closeWithMotion(dialog, () => {
      closing.current = null;
    });
  }, [open]);

  useSheetDrag(ref, scrollRef, onClose);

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
      {/* Kein eigener Halt für die Tab-Taste (Chrome macht Scrollbereiche sonst dazu). */}
      <div
        ref={scrollRef}
        tabIndex={-1}
        className="max-h-[85dvh] overflow-y-auto overscroll-y-contain p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] max-sm:pt-2 sm:p-6"
      >
        <div data-sheet-handle className="max-sm:touch-none">
          {/* Griff wie an iOS-Blättern: zeigt, dass man das Blatt nach unten wegziehen kann. */}
          <div
            aria-hidden="true"
            className="mx-auto mb-3 h-[5px] w-9 rounded-full bg-fg/25 sm:hidden"
          />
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
        </div>
        {children}
        {footer ? <div className="mt-6 flex flex-wrap justify-end gap-3">{footer}</div> : null}
      </div>
    </dialog>
  );
}
