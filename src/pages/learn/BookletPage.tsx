import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronLeft, CircleStop, Gauge, Headphones, Mic, Play, Volume2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { SEP, t } from '@/content/i18n';
import { db } from '@/data/db';
import { exerciseLogic } from '@/exercises/registry';
import type { ExerciseConfig, ItemKey } from '@/exercises/types';
import type { IntervalId } from '@/theory/intervals';
import { buttonClasses, Card, Notice } from '@/ui/components';
import { cx } from '@/ui/cx';
import { PageHeader } from '@/ui/layout/PageHeader';
import { availableUnits, courseById, unitIndex } from '@/ui/learn/catalog';
import { canListen } from '@/learning/listen';
import { coursePath, lessonPath, listenPath, unitAnchor } from '@/ui/learn/paths';
import { useCourseState } from '@/ui/learn/use-learning';
import { useSongPlayer } from '@/ui/learn/use-song-player';
import { intervalOfItem, useLabeler } from '@/ui/session/labels';
import { usePlayer } from '@/ui/session/use-player';
import { useNoteNames } from '@/ui/hooks/useNoteNames';
import { wordBasis } from '@/ui/text-fit';

function Examples({
  exercise,
  examples,
  params,
}: {
  exercise: string;
  examples: readonly { item: ItemKey; note?: string }[];
  params: ExerciseConfig['params'];
}) {
  const logic = exerciseLogic(exercise);
  const labeler = useLabeler();
  const player = usePlayer();
  const [active, setActive] = useState<number | null>(null);

  const play = (index: number, item: ItemKey) => {
    const q = logic.example(item, params);
    const playback = logic.playback(q);
    const done = (finished: Promise<unknown>) =>
      void finished.then(() => setActive((a) => (a === index ? null : a)));
    // Tontechnik: Beispiel als Vergleich A, B, A, B.
    if (playback.ab) {
      setActive(index);
      void player.playAB(playback.ab).then((handle) => {
        if (handle) done(handle.finished);
        else setActive((a) => (a === index ? null : a));
      });
      return;
    }
    // Beim Singen gibt es nichts zu raten: Das Beispiel spielt vor, was gesungen werden soll.
    const music =
      logic.answerMode === 'sing' ? (playback.solution ?? playback.main) : playback.main;
    const handle = player.play(music, { voice: q.voice, tempo: playback.tempo });
    if (!handle) return;
    setActive(index);
    done(handle.finished);
  };

  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {examples.map((example, index) => (
        <li key={`${example.item}-${String(index)}`}>
          <button
            type="button"
            onClick={() => play(index, example.item)}
            className={cx(
              'group flex min-h-14 w-full items-center gap-3 rounded-full py-2 ps-2 pe-5 text-left transition-colors duration-150',
              active === index && (player.playing || player.preparing)
                ? 'bg-accent-soft shadow-[inset_0_0_0_1px_var(--accent)]'
                : 'bg-surface shadow-[inset_0_0_0_1px_var(--border)] hover:bg-surface-2',
            )}
          >
            <span
              aria-hidden="true"
              className="grid size-10 shrink-0 place-items-center rounded-full bg-plate text-accent shadow-[inset_0_0_0_1px_var(--plate-edge)]"
            >
              <Volume2 className="size-[1.125rem]" />
            </span>
            <span className="min-w-0">
              <span className="block font-medium hyphenate">{labeler.item(example.item)}</span>
              {example.note ? (
                <span className="block text-sm text-muted">{example.note}</span>
              ) : null}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function Mnemonics({ items }: { items: readonly ItemKey[] }) {
  const names = useNoteNames();
  const songs = useSongPlayer();
  const targets = useMemo(() => {
    const seen = new Set<string>();
    const list: { interval: IntervalId; direction: 'up' | 'down' }[] = [];
    for (const item of items) {
      const target = intervalOfItem(item);
      if (!target) continue;
      const key = `${target.interval}:${target.direction}`;
      if (seen.has(key)) continue;
      seen.add(key);
      list.push(target);
    }
    return list;
  }, [items]);
  const all = useLiveQuery(() => db.mnemonics.toArray(), []);
  if (targets.length === 0 || !all) return null;

  const groups = targets
    .map((target) => ({
      ...target,
      entries: all.filter(
        (m) => m.interval === target.interval && m.direction === target.direction,
      ),
    }))
    .filter((g) => g.entries.length > 0);
  if (groups.length === 0) return null;

  return (
    <Card variant="open" title={t('booklet.songs')} description={t('booklet.songsHint')}>
      <div className="flex flex-col gap-4">
        {groups.map((group) => (
          <div key={`${group.interval}:${group.direction}`}>
            <h3 className="text-sm font-medium text-muted">
              {names.intervalLong(group.interval)} {t(`directions.${group.direction}`)}
            </h3>
            <ul className="mt-1 divide-y divide-border">
              {group.entries.map((m) => (
                <li
                  key={m.id}
                  className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 py-1.5"
                >
                  <span className="min-w-0 flex-1" style={{ flexBasis: wordBasis(m.title) }}>
                    <span className="block hyphenate">{m.title}</span>
                    {m.note ? <span className="block text-sm text-muted">{m.note}</span> : null}
                  </span>
                  {m.song ? (
                    <button
                      type="button"
                      onClick={() => songs.play(m.song ?? '')}
                      className={cx(buttonClasses('ghost', 'sm'), 'ms-auto')}
                      aria-label={t('mnemonics.listen', { title: m.title })}
                    >
                      {songs.playingId === m.song ? (
                        <CircleStop aria-hidden="true" className="size-4" />
                      ) : (
                        <Play aria-hidden="true" className="size-4" />
                      )}
                      {t('booklet.listen')}
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        ))}
        <Link to="/ueben/eselsbruecken" className="text-sm font-medium text-accent hover:underline">
          {t('booklet.manageSongs')}
        </Link>
      </div>
    </Card>
  );
}

/** Weg zum Nebenbei-Hören mit den Klängen der Einheit (D-135). */
function ListenLink({ to }: { to: string }) {
  return (
    <div className="mt-4 flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-4">
      <Link to={to} className={buttonClasses('secondary', 'sm')}>
        <Headphones aria-hidden="true" className="size-4" />
        {t('listen.unitLink')}
      </Link>
      <p className="text-sm text-pretty text-muted">{t('listen.unitLinkText')}</p>
    </div>
  );
}

/** Lernheft einer Einheit: was neu ist, Hörbeispiele, Merkhilfe, Verwechslung, Eselsbrücken. */
export function BookletPage() {
  const { courseId = '', unitSlug = '' } = useParams();
  const course = courseById(courseId);
  const index = course ? unitIndex(course, unitSlug) : -1;
  const unit = course ? availableUnits(course)[index] : undefined;
  const state = useCourseState(course);
  const unitState = state?.units[index];

  if (!course || !unit) {
    return (
      <>
        <PageHeader title={t('learn.booklet')} />
        <Notice tone="warning">{t('learn.notFound')}</Notice>
        <Link to="/lernen" className={cx(buttonClasses('secondary'), 'mt-4')}>
          {t('learn.back')}
        </Link>
      </>
    );
  }

  const next = unitState?.nextLesson ?? null;
  const backTo = `${coursePath(course.id)}#${unitAnchor(unit.slug)}`;

  return (
    <>
      <Link
        to={coursePath(course.id)}
        className="mb-3 inline-flex min-h-11 items-center gap-1 text-sm text-muted hover:text-fg"
      >
        <ChevronLeft aria-hidden="true" className="size-4" />
        {course.title}
      </Link>
      <PageHeader
        title={unit.title}
        intro={`${t('learn.unit', { number: index + 1 })}${SEP}${t('learn.booklet')}`}
      />
      <div className="flex flex-col gap-7">
        <div className="flex max-w-[65ch] flex-col gap-3 text-[1.0625rem] leading-relaxed">
          {unit.booklet.intro.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>

        {unit.booklet.examples.length > 0 ? (
          <Card
            variant="open"
            title={t('booklet.examples')}
            description={t('booklet.examplesHint')}
          >
            <Examples
              exercise={unit.exercise}
              examples={unit.booklet.examples}
              params={unit.params}
            />
            {canListen(unit.exercise) ? <ListenLink to={listenPath(course.id, unit.slug)} /> : null}
          </Card>
        ) : canListen(unit.exercise) ? (
          <Card variant="open" title={t('listen.title')}>
            <ListenLink to={listenPath(course.id, unit.slug)} />
          </Card>
        ) : null}

        <Notice tone="info" title={t('booklet.tip')}>
          {unit.booklet.tip}
        </Notice>

        {unit.booklet.confusion ? (
          <Notice tone="warning" title={t('booklet.confusion')}>
            {unit.booklet.confusion}
          </Notice>
        ) : null}

        <Mnemonics items={unit.newItems} />

        {unit.measurement === 'voiceRange' ? (
          <Card title={t('voiceRange.title')} description={t('voiceRange.cardText')}>
            <Link to="/ueben/stimmumfang" className={buttonClasses('secondary')}>
              <Mic aria-hidden="true" className="size-4" />
              {t('voiceRange.open')}
            </Link>
          </Card>
        ) : null}

        {unit.measurement === 'pitchThreshold' ? (
          <Card title={t('threshold.title')} description={t('booklet.measurementHint')}>
            <Link to="/ueben/hoerschwelle" className={buttonClasses('secondary')}>
              <Gauge aria-hidden="true" className="size-4" />
              {t('threshold.open')}
            </Link>
          </Card>
        ) : null}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Link to={backTo} className={buttonClasses('secondary')}>
            {t('booklet.toLessons')}
          </Link>
          {next && unitState?.status === 'open' ? (
            <Link to={lessonPath(course.id, unit.slug, next)} className={buttonClasses('primary')}>
              <Play aria-hidden="true" className="size-4" />
              {t('start.startLesson')}
            </Link>
          ) : null}
        </div>
      </div>
    </>
  );
}
