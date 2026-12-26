import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { t } from '@/content/i18n';
import { FocusHeader } from '@/ui/layout/FocusHeader';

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
    <FocusHeader
      title={title}
      subtitle={subtitle}
      closeLabel={t('songbook.trainer.close')}
      onClose={() => void navigate(back)}
    >
      {children}
    </FocusHeader>
  );
}
