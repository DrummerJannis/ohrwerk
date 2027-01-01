import { SEP, t } from '@/content/i18n';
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

function questions(count: number): string {
  return count === 1 ? t('exam.listQuestion') : t('exam.listQuestions', { count });
}

function points(count: number): string {
  return count === 1 ? t('exam.listPoint') : t('exam.listPoints', { count });
}

/**
 * Ablauf einer Prüfung: auf breiten Flächen als Tabelle (Teile, Fragen, Wiederholungen, Zeit,
 * Punkte), in schmalen (Handy, große Schrift) als Liste – dort passt keine fünfspaltige Tabelle.
 */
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
    <div className="@container">
      <ul
        aria-label={caption}
        className="border-t-[0.5px] border-[var(--separator)] text-sm @[24rem]:hidden"
      >
        {parts.map((part) => (
          <li
            key={part.id}
            className="flex items-start justify-between gap-3 border-b-[0.5px] border-[var(--separator)] py-2.5"
          >
            <span className="min-w-0">
              <span className="block font-medium hyphenate">{part.title}</span>
              <span className="block text-muted">
                {[
                  questions(part.questions),
                  t('exam.listReplays', { count: part.replays + conditions.extraReplays }),
                  conditions.timeLimit
                    ? t('exam.minutes', { value: minutes(examTimeLimitMs([part])) })
                    : null,
                ]
                  .filter((x) => x !== null)
                  .join(SEP)}
              </span>
            </span>
            <span className="shrink-0 font-medium">{points(part.questions * part.points)}</span>
          </li>
        ))}
        <li className="flex items-start justify-between gap-3 py-2.5 font-semibold">
          <span className="min-w-0">
            <span className="block">{t('exam.total')}</span>
            <span className="block font-normal text-muted">
              {[
                questions(partQuestions(parts)),
                conditions.timeLimit
                  ? t('exam.minutes', { value: minutes(examTimeLimitMs(parts)) })
                  : null,
              ]
                .filter((x) => x !== null)
                .join(SEP)}
            </span>
          </span>
          <span className="shrink-0">{points(maxPoints(parts))}</span>
        </li>
      </ul>
      <ExamTable parts={parts} conditions={conditions} caption={caption} />
    </div>
  );
}

function ExamTable({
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
      className="relative -mx-2 hidden overflow-x-auto @[24rem]:block"
    >
      <table className="w-full text-sm tabular-nums">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b-[0.5px] border-[var(--separator)] text-muted">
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
            <tr key={part.id} className="border-b-[0.5px] border-[var(--separator)]">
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
