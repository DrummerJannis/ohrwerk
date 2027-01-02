import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { IconButton, KeepNumber } from '../components';
import { PAGE_TITLE_ID } from './PageHeader';

/**
 * Kopf der Fokus-Seiten (Lektion, Liedtrainer, Anhören, Aufnahme): Schließen, Titel und eine
 * Zeile Stand, rechts Platz für Zähler oder Uhr. Titel und Stand dürfen zwei Zeilen nehmen
 * (im schmalen Kopf drei), damit sie bei großer Schrift nicht nach drei Wörtern abbrechen; nur
 * wenn der Bildschirm sehr niedrig ist (Handy quer), bleibt es bei einer Zeile.
 *
 * Wird der Kopf schmal (große Schrift auf dem Handy), rückt die Uhr rechts neben den Stand und
 * der Titel bekommt die ganze Breite, statt sich zwischen Schließen und Uhr in eine Spalte von
 * vier Buchstaben zu quetschen. Dort trennen Titel und Stand lange Wörter mit Strich
 * („Dominant-septakkord“), und der Titel bricht der Reihe nach um: Ausgeglichene Zeilen
 * trennten sonst auch Wörter, die gar nicht trennen müssten. Eine Nummer bleibt am Wort davor
 * („Kennenlernen 2“, siehe `KeepNumber`).
 *
 * Der Kopf wächst mit der Schrift nur begrenzt mit (Titel bis 20 px, Stand und Uhr bis 17 px,
 * wie die Titelleiste am iPhone), damit er, der beim Scrollen stehen bleibt, nicht den halben
 * Bildschirm braucht; der Inhalt darunter wächst voll mit.
 */
export function FocusHeader({
  title,
  subtitle,
  closeLabel,
  onClose,
  children,
  below,
}: {
  title: string;
  subtitle?: ReactNode;
  closeLabel: string;
  onClose: () => void;
  /** Rechts im Kopf, etwa der Stand „3/8“ oder die Uhr. */
  children?: ReactNode;
  /** Eine Zeile unter dem Kopf, etwa der Fortschrittsbalken der Lektion. */
  below?: ReactNode;
}) {
  return (
    <header
      data-focus-header=""
      className="@container sticky top-[env(safe-area-inset-top)] z-20 -mx-[20px] -mt-4 border-b-[0.5px] border-[var(--separator)] bg-[var(--veil)] px-[20px] py-3 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:-mx-10 lg:-mt-8 lg:px-10 short:py-1.5"
    >
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 [grid-template-areas:'close_title_side'_'close_sub_side'] @max-[20rem]:[grid-template-areas:'close_title_title'_'close_sub_side']">
        <IconButton
          label={closeLabel}
          icon={<X />}
          variant="ghost"
          onClick={onClose}
          className="[grid-area:close]"
        />
        <h1
          id={PAGE_TITLE_ID}
          tabIndex={-1}
          className="line-clamp-2 text-[length:min(1rem,20px)] font-semibold text-balance outline-none [grid-area:title] @max-[20rem]:line-clamp-3 @max-[20rem]:text-wrap @max-[20rem]:hyphenate short:line-clamp-1"
        >
          <KeepNumber>{title}</KeepNumber>
        </h1>
        {subtitle ? (
          <p className="line-clamp-2 text-[length:min(0.875rem,17px)] text-muted [grid-area:sub] @max-[20rem]:line-clamp-3 @max-[20rem]:hyphenate short:line-clamp-1">
            {subtitle}
          </p>
        ) : null}
        {children ? (
          <div className="flex items-center justify-self-end [grid-area:side] *:text-[length:min(0.875rem,17px)]!">
            {children}
          </div>
        ) : null}
      </div>
      {below}
    </header>
  );
}
