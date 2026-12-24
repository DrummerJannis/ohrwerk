import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { t } from '@/content/i18n';
import { IconButton } from '@/ui/components';
import { PAGE_TITLE_ID } from '@/ui/layout/PageHeader';

/** Kopf der Liederbuch-Trainer: Schließen, Titel, Lied und Tonart, rechts der Stand. */
export function TrainerHeader({
  title,
  subtitle,
  back,
  children,
}: {
  title: string;
  subtitle: string;
  back: string;
  children?: ReactNode;
}) {
  const navigate = useNavigate();
  return (
    <header className="sticky top-[env(safe-area-inset-top)] z-20 -mx-4 -mt-4 border-b border-border bg-canvas/95 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 lg:-mx-10 lg:-mt-8 lg:px-10 short:py-1.5">
      <div className="flex items-center gap-3">
        <IconButton
          label={t('songbook.trainer.close')}
          icon={<X />}
          variant="ghost"
          onClick={() => void navigate(back)}
        />
        <div className="min-w-0 flex-1">
          <h1
            id={PAGE_TITLE_ID}
            tabIndex={-1}
            className="truncate text-base font-semibold outline-none"
          >
            {title}
          </h1>
          <p className="truncate text-sm text-muted">{subtitle}</p>
        </div>
        {children}
      </div>
    </header>
  );
}
