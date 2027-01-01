import { useLiveQuery } from 'dexie-react-hooks';
import {
  AudioLines,
  CalendarClock,
  CircleCheck,
  Ear,
  Headphones,
  Moon,
  Shuffle,
  Volume2,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { EVERYDAY_TASKS } from '@/content/everyday-tasks';
import { t } from '@/content/i18n';
import { db } from '@/data/db';
import { absoluteItem } from '@/exercises/pitch/absolute';
import { weekdayIndex } from '@/learning/calendar';
import { everydayTask, isEvening, toneOfDay, toneOfDayMidi } from '@/learning/everyday';
import { canListen } from '@/learning/listen';
import { dayKey } from '@/learning/streak';
import { useSettings } from '@/state/settings-store';
import { Button, buttonClasses } from '@/ui/components';
import { cx } from '@/ui/cx';
import { useDayKey } from '@/ui/hooks/useDayKey';
import { useLabeler } from '@/ui/session/labels';
import { usePlayer } from '@/ui/session/use-player';

const STORE_KEY = 'ohrwerk.earDay';

/** Stand der Alltagsaufgabe, nur für den laufenden Tag. */
interface TaskState {
  day: string;
  skip: number;
  done: boolean;
  /** Die Aufgabe des Tages: bleibt, auch wenn heute ein neuer Kurs dazukommt. */
  id: string | null;
}

const fresh = (day: string): TaskState => ({ day, skip: 0, done: false, id: null });

function readTaskState(day: string): TaskState {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) ?? 'null') as Partial<TaskState> | null;
    if (raw?.day === day) {
      const skip = typeof raw.skip === 'number' && Number.isInteger(raw.skip) ? raw.skip : 0;
      const id = EVERYDAY_TASKS.some((task) => task.id === raw.id) ? (raw.id ?? null) : null;
      return { day, skip: Math.max(0, skip), done: raw.done === true, id };
    }
  } catch {
    // Kaputter Eintrag: neu anfangen.
  }
  return fresh(day);
}

function writeTaskState(state: TaskState): void {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch {
    // Ohne Speicher gilt der Haken nur bis zum Neuladen.
  }
}

/** Runde Platte mit Zeichen, wie beim Tagestraining. */
function Disc({ children }: { children: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className="flex size-12 shrink-0 items-center justify-center rounded-full bg-plate text-accent shadow-[inset_0_0_0_1px_var(--plate-edge)]"
    >
      {children}
    </span>
  );
}

/**
 * Heute fürs Ohr (D-135): Ton des Tages, Alltags-Ohr und abends die Abendrunde. Lernhilfen für
 * die Zeit ohne App; abschaltbar unter Einstellungen › Lernen.
 */
export function EarDayBlock() {
  const on = useSettings((s) => s.dailyHelpers);
  return on ? <EarDay /> : null;
}

function EarDay() {
  const day = useDayKey();
  const voice = useSettings((s) => s.defaultVoice);
  const practiceTime = useSettings((s) => s.practiceTime);
  const practiceDays = useSettings((s) => s.practiceDays);
  const labeler = useLabeler();
  const player = usePlayer();
  const info = useLiveQuery(async () => {
    const cards = await db.cards.toArray();
    const started = new Set(cards.flatMap((c) => (c.courseId ? [c.courseId] : [])));
    const today = cards.some(
      (c) =>
        !c.paused &&
        canListen(c.exercise) &&
        (c.lastReviewDay === day || dayKey(new Date(c.introducedAt)) === day),
    );
    return { started, today };
  }, [day]);
  const [stored, setStored] = useState(() => readTaskState(day));
  const task = stored.day === day ? stored : fresh(day);
  const pinned = task.id ? EVERYDAY_TASKS.find((entry) => entry.id === task.id) : undefined;
  const everyday = pinned ?? (info ? everydayTask(day, info.started, task.skip) : null);
  const everydayId = everyday?.id ?? null;
  // Die erste gezeigte Aufgabe gilt den ganzen Tag – auch nach dem Neuladen und wenn
  // inzwischen ein neuer Kurs dazukommt (etwa in einem zweiten Fenster).
  if (everydayId !== null && task.id === null) setStored({ ...task, id: everydayId });

  useEffect(() => {
    if (stored.id !== null) writeTaskState(stored);
  }, [stored]);

  if (!info) return null;
  const updateTask = (next: Partial<TaskState>) => {
    setStored({ ...task, id: everydayId, ...next });
  };
  /** Nächste Aufgabe, die nicht die gerade gezeigte ist. */
  const otherTask = () => {
    for (let skip = task.skip + 1; skip <= task.skip + EVERYDAY_TASKS.length; skip++) {
      const next = everydayTask(day, info.started, skip);
      if (next && next.id !== everydayId) {
        updateTask({ skip, id: next.id });
        return;
      }
    }
  };
  const now = new Date();
  const note = labeler.item(absoluteItem(toneOfDay(day)));
  const evening = info.today && isEvening(now);
  const practiceToday =
    practiceTime !== null && practiceDays.includes(weekdayIndex(now)) ? practiceTime : null;

  const playTone = () => {
    player.play(
      { notes: [{ beat: 0, beats: 2.5, pitch: toneOfDayMidi(day) }] },
      { voice, tempo: 60 },
    );
  };

  return (
    <section
      aria-labelledby="ear-day-title"
      className="border-t-[0.5px] border-[var(--separator)] py-5 sm:py-6"
    >
      <h2 id="ear-day-title" className="text-xl leading-snug font-bold tracking-tight">
        {t('start.earDay.title')}
      </h2>
      <p className="mt-0.5 text-sm text-muted">{t('start.earDay.intro')}</p>
      {practiceToday ? (
        <p className="mt-2 flex items-center gap-1.5 text-sm font-medium" data-practice-today="">
          <CalendarClock aria-hidden="true" className="size-4 shrink-0 text-accent" />
          {t('start.earDay.practiceToday', { time: practiceToday })}
        </p>
      ) : null}

      <ul className="mt-5 grid gap-x-8 gap-y-6 sm:grid-cols-2">
        <li className="flex gap-4" data-ear-day="tone">
          <Disc>
            <span className="text-lg leading-none font-bold">{note}</span>
          </Disc>
          <div className="min-w-0">
            <h3 className="font-semibold">{t('start.earDay.toneTitle', { note })}</h3>
            <p className="mt-1 text-sm text-pretty text-muted">{t('start.earDay.toneText')}</p>
            <Button
              size="sm"
              variant="secondary"
              className="mt-3"
              icon={player.playing ? <AudioLines /> : <Volume2 />}
              onClick={playTone}
            >
              {t('start.earDay.toneListen')}
            </Button>
          </div>
        </li>

        {everyday ? (
          <li className="flex gap-4" data-ear-day="task">
            <Disc>
              <Ear className="size-5" />
            </Disc>
            <div className="min-w-0">
              <h3 className="font-semibold">{t('start.earDay.taskTitle')}</h3>
              <p className="mt-1 text-sm text-pretty">{everyday.text}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant={task.done ? 'ghost' : 'secondary'}
                  aria-pressed={task.done}
                  aria-label={t('start.earDay.taskDoneLabel')}
                  icon={<CircleCheck />}
                  className={cx(task.done && 'text-success')}
                  onClick={() => updateTask({ done: !task.done })}
                >
                  {t('start.earDay.taskDone')}
                </Button>
                {task.done ? null : (
                  <Button size="sm" variant="ghost" icon={<Shuffle />} onClick={otherTask}>
                    {t('start.earDay.taskOther')}
                  </Button>
                )}
              </div>
            </div>
          </li>
        ) : null}

        {evening ? (
          <li className="flex gap-4 sm:col-span-2" data-ear-day="evening">
            <Disc>
              <Moon className="size-5" />
            </Disc>
            <div className="min-w-0">
              <h3 className="font-semibold">{t('start.earDay.eveningTitle')}</h3>
              <p className="mt-1 text-sm text-pretty text-muted">{t('start.earDay.eveningText')}</p>
              <Link
                to="/ueben/nebenbei?heute=1"
                className={cx(buttonClasses('secondary', 'sm'), 'mt-3')}
              >
                <Headphones aria-hidden="true" className="size-4" />
                {t('start.earDay.eveningStart')}
              </Link>
            </div>
          </li>
        ) : null}
      </ul>
    </section>
  );
}
