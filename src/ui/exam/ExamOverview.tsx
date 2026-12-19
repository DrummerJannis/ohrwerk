import { t } from '@/content/i18n';
import {
  examTimeLimitMs,
  maxPoints,
  partQuestions,
  type ExamConditions,
  type ExamPart,
} from '@/learning/exam';

function minutes(ms: number): number {
  return Math.max(1, Math.round(ms / 60_000));
}

/** Ablauf einer Prüfung als Tabelle: Teile, Fragen, Wiederholungen, Zeit, Punkte. */
export function ExamOverview({
  parts,
  conditions,
  caption,
}: {
  parts: readonly ExamPart[];
  conditions: ExamConditions;
  caption: string;
}) {
  return (
    <div
      role="region"
      aria-label={caption}
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      className="relative -mx-2 overflow-x-auto"
    >
      <table className="w-full text-sm tabular-nums">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-border text-muted">
            <th scope="col" className="px-1.5 py-2 text-left font-medium sm:px-2">
              {t('exam.colPart')}
            </th>
            <th
              scope="col"
              className="px-1.5 py-2 text-right font-medium whitespace-nowrap sm:px-2"
            >
              {t('exam.colQuestions')}
            </th>
            <th
              scope="col"
              className="px-1.5 py-2 text-right font-medium whitespace-nowrap sm:px-2"
            >
              {t('exam.colReplays')}
            </th>
            {conditions.timeLimit ? (
              <th
                scope="col"
                className="px-1.5 py-2 text-right font-medium whitespace-nowrap sm:px-2"
              >
                {t('exam.colTime')}
              </th>
            ) : null}
            <th
              scope="col"
              className="px-1.5 py-2 text-right font-medium whitespace-nowrap sm:px-2"
            >
              {t('exam.colPoints')}
            </th>
          </tr>
        </thead>
        <tbody>
          {parts.map((part) => (
            <tr key={part.id} className="border-b border-border">
              <th scope="row" className="px-1.5 py-2 text-left font-medium sm:px-2">
                {part.title}
              </th>
              <td className="px-1.5 py-2 text-right whitespace-nowrap sm:px-2">{part.questions}</td>
              <td className="px-1.5 py-2 text-right whitespace-nowrap sm:px-2">
                {t('exam.replaysValue', { count: part.replays + conditions.extraReplays })}
              </td>
              {conditions.timeLimit ? (
                <td className="px-1.5 py-2 text-right whitespace-nowrap sm:px-2">
                  {t('exam.minutes', { value: minutes(examTimeLimitMs([part])) })}
                </td>
              ) : null}
              <td className="px-1.5 py-2 text-right whitespace-nowrap sm:px-2">
                {part.questions * part.points}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="font-semibold">
            <th scope="row" className="px-1.5 py-2 text-left sm:px-2">
              {t('exam.total')}
            </th>
            <td className="px-1.5 py-2 text-right whitespace-nowrap sm:px-2">
              {partQuestions(parts)}
            </td>
            <td className="px-1.5 py-2 sm:px-2" />
            {conditions.timeLimit ? (
              <td className="px-1.5 py-2 text-right whitespace-nowrap sm:px-2">
                {t('exam.minutes', { value: minutes(examTimeLimitMs(parts)) })}
              </td>
            ) : null}
            <td className="px-1.5 py-2 text-right whitespace-nowrap sm:px-2">{maxPoints(parts)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
