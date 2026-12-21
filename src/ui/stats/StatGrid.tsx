import type { ReactNode } from 'react';
import { cx } from '../cx';

const COLUMNS = {
  // Bei drei Kacheln und mittlerer Breite: zwei nebeneinander, die dritte darunter in voller Breite.
  3: 'grid-cols-1 @min-[17.5rem]:grid-cols-2 @min-[17.5rem]:[&>:last-child]:col-span-2 @min-[23rem]:grid-cols-3 @min-[23rem]:[&>:last-child]:col-span-1',
  4: 'grid-cols-1 @min-[17.5rem]:grid-cols-2 @min-[36rem]:grid-cols-4',
} as const;

/**
 * Raster für Kennzahl-Kacheln (`<dl>`). Die Spaltenzahl richtet sich nach der Breite des Behälters
 * in rem und wächst deshalb mit der Textgröße: Bei großer Schrift oder auf sehr schmalen Handys
 * stehen die Kacheln untereinander, statt dass Wörter wie „abgeschlossen“ aus der Kachel ragen.
 */
export function StatGrid({
  columns = 4,
  className,
  children,
}: {
  columns?: 3 | 4;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cx('@container', className)}>
      <dl className={cx('grid gap-x-4 gap-y-5', COLUMNS[columns])}>{children}</dl>
    </div>
  );
}
