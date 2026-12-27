import { useMemo, type Ref } from 'react';
import { t } from '@/content/i18n';
import type { MelodyQuestion } from '@/exercises/by-ear/melody';
import type { SongSheet } from '@/exercises/by-ear/song-sheet';
import { songById } from '@/exercises/by-ear/songs';
import { useSettings } from '@/state/settings-store';
import { melodyScore } from '@/theory/melody';
import { useChordLabels } from '@/ui/hooks/useChordLabels';
import { useNoteNames } from '@/ui/hooks/useNoteNames';
import { Notation } from '@/ui/notation/Notation';

export interface LeadSheetReviewProps {
  q: MelodyQuestion;
  /** Das Lead Sheet zur Frage (`leadSheet`). */
  sheet: SongSheet;
  ref?: Ref<HTMLElement>;
}

/**
 * Nach dem Prüfen (D-170): So schreibt man das eben Gespielte auf, die Melodie in Noten und
 * darüber die Akkorde, als Namen oder Stufen wie beim Mitlesen im Liederbuch.
 */
export function LeadSheetReview({ q, sheet, ref }: LeadSheetReviewProps) {
  const names = useNoteNames();
  const labels = useChordLabels(q.key);
  const degrees = useSettings((s) => s.songSheetDegrees);
  const score = useMemo(
    () =>
      melodyScore(sheet.melody, {
        clef: 'treble',
        signature: sheet.signature,
        even: true,
        texts: sheet.chords.map((c) =>
          c ? (degrees ? labels.degree(c) : labels.symbol(c)) : null,
        ),
      }),
    [sheet, degrees, labels],
  );
  // Der Auftakt ist ein angefangener Takt und zählt wie in Noten nicht mit.
  const pickup = sheet.melody.pickup > 0;
  const length = t(pickup ? 'songbook.song.sheetBarsPickup' : 'songbook.song.sheetBars', {
    bars: sheet.bars.length - (pickup ? 1 : 0),
  });
  const title = q.song ? songById(q.song)?.def.title : undefined;
  const values = { key: names.key(q.key), length, meter: sheet.melody.meter };
  const label = title
    ? t('session.leadSheetLabelSong', { ...values, title })
    : t('session.leadSheetLabel', values);

  return (
    <figure ref={ref} data-lead-sheet="" className="flex flex-col gap-1">
      <figcaption className="text-sm font-medium text-muted">{t('session.leadSheet')}</figcaption>
      <Notation score={score} label={label} />
    </figure>
  );
}
