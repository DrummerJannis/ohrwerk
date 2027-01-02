import { ChevronLeft } from 'lucide-react';
import type { Ref } from 'react';
import { BACK_LINK_ATTR, COMPACT_TITLE_ID } from './compact-title';

/**
 * Kleiner Titel oben beim Scrollen (D-181), wie die Navigationsleiste in iOS: Solange die große
 * Überschrift zu sehen ist, bleibt der Rand unter der Statusleiste frei. Ist sie nach oben aus dem
 * Blick gescrollt, blendet dort mattes Glas ein, mit dem Seitentitel klein in der Mitte und auf
 * Unterseiten dem Zurück-Winkel. Antippen scrollt nach oben. Nur am Handy und Tablet, und nur für
 * Finger und Maus: Screenreader und Tastatur haben Überschrift und Zurück-Link schon.
 */
export function CompactTitle({ ref }: { ref: Ref<HTMLDivElement> }) {
  const toTop = () => {
    const reduced = document.documentElement.dataset.motion === 'reduced';
    window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' });
  };
  const back = () => {
    document.querySelector<HTMLElement>(`[${BACK_LINK_ATTR}]`)?.click();
  };
  return (
    <div ref={ref} id={COMPACT_TITLE_ID} aria-hidden="true" className="compact-title lg:hidden">
      <div className="relative flex h-11 items-center justify-center px-[20px]">
        <button
          type="button"
          tabIndex={-1}
          onClick={toTop}
          className="absolute inset-0 cursor-default"
        />
        <span
          data-compact-label
          className="compact-title-label pointer-events-none relative truncate text-[1.0625rem] leading-tight font-semibold"
        />
        <button
          type="button"
          tabIndex={-1}
          onClick={back}
          data-compact-back
          className="compact-title-back absolute inset-y-0 left-[calc(20px-0.375rem)] items-center gap-0.5 text-accent active:opacity-55"
        >
          <ChevronLeft aria-hidden="true" className="size-[1.375rem] shrink-0" strokeWidth={2.5} />
          <span data-compact-back-label className="min-w-0 truncate" />
        </button>
      </div>
    </div>
  );
}
