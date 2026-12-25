import { formatPrecise, type LoopDraft } from '@/audio/recording/loop';
import { SEP, t } from '@/content/i18n';

/** „6,4 s“ */
export function loopLength(start: number, end: number): string {
  const seconds = (Math.round((end - start) * 10) / 10).toFixed(1).replace('.', ',');
  return t('transcribe.loop.length', { seconds });
}

/** Zeile unter den Knöpfen: was gerade gilt (auch für Screenreader, deshalb als Live-Region). */
export function loopSummary(draft: LoopDraft): string {
  if (draft.loop) {
    return t('transcribe.loop.summary', {
      start: formatPrecise(draft.loop.start),
      end: formatPrecise(draft.loop.end),
      sep: SEP,
      length: loopLength(draft.loop.start, draft.loop.end),
    });
  }
  if (draft.pending !== null) {
    return t('transcribe.loop.pending', { start: formatPrecise(draft.pending) });
  }
  return t('transcribe.loop.none');
}
