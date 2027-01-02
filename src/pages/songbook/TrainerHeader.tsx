import type { ReactNode } from 'react';
import { t } from '@/content/i18n';
import { FocusHeader } from '@/ui/layout/FocusHeader';
import { useLeaveFocus } from '@/ui/motion/use-navigation';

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
  const leave = useLeaveFocus(back);
  return (
    <FocusHeader
      title={title}
      subtitle={subtitle}
      closeLabel={t('songbook.trainer.close')}
      onClose={leave}
    >
      {children}
    </FocusHeader>
  );
}
