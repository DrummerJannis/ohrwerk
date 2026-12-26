/**
 * Daneben kommt wieder (D-148): die ruhigen Hinweise der vier Werkzeuge ohne Klavier. Am Start
 * steht, wie viele gemerkte Stellen in dieser Runde wiederkommen, in der Frage, dass diese beim
 * letzten Mal danebenlag, am Ende, was jetzt sitzt. Das Zeichen ist dasselbe wie beim Auffrischen
 * der Lieder (D-143): Etwas kommt wieder dran.
 */

import { History } from 'lucide-react';
import { t } from '@/content/i18n';

/** Stellen (Falscher Ton, Stufen, Grundton) oder Zeilen (Rhythmus). */
export type AgainUnit = 'spots' | 'lines';

/** Am Start: wie viele gemerkte Stellen in dieser Runde wiederkommen. */
export function AgainStart({ count, unit }: { count: number; unit: AgainUnit }) {
  if (count === 0) return null;
  return (
    <p className="flex items-start gap-2 text-sm text-muted" data-song-again-start={count}>
      <History aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span className="text-pretty">
        {count === 1
          ? t(`songbook.again.start.${unit}One`)
          : t(`songbook.again.start.${unit}`, { count })}
      </span>
    </p>
  );
}

/** In der Frage, unter Titel und Abschnitt: Diese Stelle lag beim letzten Mal daneben. */
export function AgainMarker() {
  return (
    <p className="flex items-center justify-center gap-1.5 text-sm text-muted" data-song-again="">
      <History aria-hidden="true" className="size-3.5 shrink-0" />
      {t('songbook.again.marker')}
    </p>
  );
}

/** Am Ende der Runde: was von früher jetzt sitzt, und dass Danebenliegendes wiederkommt. */
export function AgainDone({
  settled,
  missed,
  unit,
}: {
  settled: number;
  missed: number;
  unit: AgainUnit;
}) {
  if (settled === 0 && missed === 0) return null;
  const text = [
    settled === 0
      ? null
      : settled === 1
        ? t(`songbook.again.settled.${unit}One`)
        : t(`songbook.again.settled.${unit}`, { count: settled }),
    missed > 0 ? t('songbook.again.missed') : null,
  ]
    .filter(Boolean)
    .join(' ');
  // Der Abschluss steht mittig: Das Zeichen läuft im Text mit, statt eine Spalte aufzumachen.
  return (
    <p
      className="max-w-[48ch] text-sm text-pretty text-muted"
      data-song-again-done=""
      data-settled={settled}
    >
      <History aria-hidden="true" className="mr-1.5 inline size-4 align-[-0.1875em]" />
      {text}
    </p>
  );
}
