import { useLiveQuery } from 'dexie-react-hooks';
import type { PlaybackHandle } from '@/audio/engine';
import {
  Brain,
  Check,
  Ear,
  KeyboardMusic,
  Layers,
  Metronome,
  MicVocal,
  Piano,
  Play,
  Square,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { SEP, t } from '@/content/i18n';
import { db, type SongProgressRecord } from '@/data/db';
import { SONGS, type SongDef } from '@/exercises/by-ear/songs';
import {
  CLEAN_MAX,
  cleanKeys,
  hasAccompaniment,
  keyFromSlug,
  keySlug,
  songbookKeys,
  songInKey,
  songMusical,
  songSections,
  suggestedKey,
  wholeSong,
} from '@/exercises/by-ear/songbook';
import { isSongDue, songReviewOf } from '@/exercises/by-ear/song-review';
import { songSheet, type SongSheet } from '@/exercises/by-ear/song-sheet';
import { chordCleanKeys } from '@/exercises/by-ear/songbook-chords';
import { timedClean, timedCleanKeys } from '@/exercises/by-ear/songbook-timed';
import { getEngine } from '@/state/audio-store';
import { useSettings } from '@/state/settings-store';
import { melodyScore } from '@/theory/melody';
import { Button, LinkList, LinkRow, ListSection, Notice, Select, Switch } from '@/ui/components';
import { cx } from '@/ui/cx';
import { useDayKey } from '@/ui/hooks/useDayKey';
import { useNoteNames } from '@/ui/hooks/useNoteNames';
import { BackLink } from '@/ui/layout/BackLink';
import { PageHeader } from '@/ui/layout/PageHeader';
import { Notation } from '@/ui/notation/Notation';
import { usePlayer } from '@/ui/session/use-player';
import { dateOf, relativeDay } from '@/ui/stats/format';
import { useChordLabels } from '@/ui/hooks/useChordLabels';
import { chordTrainerPath, singPath, SONGBOOK_PATH, timedPath, trainerPath } from './paths';
import { cleanKeyNames, levelTitle, resultText, slipsText } from './stage';

/**
 * Ein Lied im Liederbuch (D-139): anhören, Tonart wählen, heraushören oder am Stück spielen,
 * die Akkorde dazu finden (D-140), dazu der Fortschritt mit seinen Meilensteinen.
 */
export function SongPage() {
  const { id } = useParams();
  const def = SONGS.find((s) => s.id === id);
  if (!def) {
    return (
      <>
        <BackLink to={SONGBOOK_PATH} label={t('songbook.title')} />
        <PageHeader title={t('songbook.title')} />
        <Notice tone="warning">{t('songbook.song.notFound')}</Notice>
      </>
    );
  }
  return <SongView key={def.id} def={def} />;
}

function SongView({ def }: { def: SongDef }) {
  const [params, setParams] = useSearchParams();
  const names = useNoteNames();
  const keys = useMemo(() => songbookKeys(def.mode), [def.mode]);
  const slug = keySlug(keyFromSlug(params.get('tonart'), def.mode));
  const sk = useMemo(
    () => songInKey(def.id, keyFromSlug(slug, def.mode)),
    [def.id, def.mode, slug],
  );
  // null: noch kein Eintrag; undefined: wird geladen.
  const record = useLiveQuery(async () => (await db.songProgress.get(def.id)) ?? null, [def.id]);
  const voice = useSettings((s) => s.defaultVoice);
  const player = usePlayer();
  const [withChords, setWithChords] = useState(true);
  const accompanied = hasAccompaniment(sk);
  const clean = new Set(cleanKeys(record ?? undefined));
  const sheetOn = useSettings((s) => s.songSheet);
  const setSheetOn = useSettings((s) => s.setSongSheet);
  const degrees = useSettings((s) => s.songSheetDegrees);
  const setDegrees = useSettings((s) => s.setSongSheetDegrees);
  const labels = useChordLabels(sk.key);
  const sheet = useMemo(() => songSheet(sk), [sk]);
  // Fest, solange sich nichts ändert: Sonst zeichnete das Notenbild bei jedem Takt neu.
  const chordText = useMemo(
    () =>
      accompanied
        ? (token: string) => (degrees ? labels.degree(token) : labels.symbol(token))
        : null,
    [accompanied, degrees, labels],
  );
  const activeBar = usePlayingBar(player.playing && sheetOn);

  const chooseKey = (next: string) => {
    player.stop();
    const original = keys[0];
    setParams(original && next === keySlug(original) ? {} : { tonart: next }, { replace: true });
  };

  const listen = () => {
    if (player.playing) {
      player.stop();
      return;
    }
    // Taktanfänge als Marken: Daran sieht das Notenbild, welcher Takt gerade klingt (D-169).
    const musical = {
      ...songMusical(sk, wholeSong(sk), accompanied && withChords),
      markers: barMarkers(sheet, sk.song.notes[0]?.beat ?? 0),
    };
    activeBar.track(player.play(musical, { tempo: def.tempo, voice }));
  };
  const degreeExample = (def.mode === 'major' ? ['I', 'IV', 'V'] : ['i', 'iv', 'V']).map(
    (token) => ({ degree: labels.degree(token), symbol: labels.symbol(token) }),
  );

  return (
    <>
      <BackLink to={SONGBOOK_PATH} label={t('songbook.title')} />
      <PageHeader
        title={def.title}
        intro={[def.origin, t('songbook.meter', { meter: def.meter }), levelTitle(def.level)].join(
          SEP,
        )}
      />
      <div className="flex flex-col gap-10">
        <div className="flex flex-col gap-5">
          <div className="w-full max-w-md">
            <Select
              label={t('songbook.song.key')}
              options={keys.map((k, i) => {
                const name = names.key(k);
                const label = i === 0 ? t('songbook.song.original', { key: name }) : name;
                return {
                  value: keySlug(k),
                  label: clean.has(keySlug(k))
                    ? `${label}${SEP}${t('songbook.song.keyClean')}`
                    : label,
                };
              })}
              value={slug}
              onChange={chooseKey}
            />
          </div>
          <div className="flex flex-col items-start gap-4">
            <Button
              icon={player.playing ? <Square /> : <Play />}
              onClick={listen}
              data-song-listen=""
            >
              {player.playing ? t('songbook.song.stop') : t('songbook.song.listen')}
            </Button>
            {accompanied ? (
              <Switch
                label={t('songbook.song.accompaniment')}
                description={t('songbook.song.accompanimentHint')}
                checked={withChords}
                onChange={(on) => {
                  player.stop();
                  setWithChords(on);
                }}
                className="w-full max-w-md"
              />
            ) : null}
            <Switch
              label={t('songbook.song.sheet')}
              description={t(
                accompanied ? 'songbook.song.sheetHint' : 'songbook.song.sheetHintPlain',
                { key: names.key(sk.key) },
              )}
              checked={sheetOn}
              onChange={setSheetOn}
              className="w-full max-w-md"
            />
            {sheetOn && accompanied ? (
              <Switch
                label={t('songbook.song.sheetDegrees')}
                description={t('songbook.song.sheetDegreesHint', {
                  degrees: degreeExample.map((d) => d.degree).join(', '),
                  symbols: degreeExample.map((d) => d.symbol).join(', '),
                })}
                checked={degrees}
                onChange={setDegrees}
                className="w-full max-w-md"
              />
            ) : null}
          </div>
          {sheetOn ? (
            <SheetView
              def={def}
              keyName={names.key(sk.key)}
              sheet={sheet}
              chordText={chordText}
              activeBar={activeBar.bar}
              follow={player.playing}
            />
          ) : null}
        </div>

        {record === undefined ? null : (
          <>
            <Steps def={def} slug={slug} record={record} />
            <Sing def={def} slug={slug} record={record} />
            {accompanied ? <Accompany def={def} slug={slug} record={record} /> : null}
            <Milestones
              def={def}
              slug={slug}
              record={record}
              accompanied={accompanied}
              onKey={chooseKey}
            />
          </>
        )}
      </div>
    </>
  );
}

/** Taktanfänge des Notenbilds als Marken der Wiedergabe (ab dem ersten Ton, `from` in Liedzeit). */
function barMarkers(sheet: SongSheet, from: number): { beat: number; id: string }[] {
  return sheet.bars.map((bar, i) => ({ beat: Math.max(0, bar.start - from), id: String(i) }));
}

/**
 * Welcher Takt gerade klingt, solange `on` gilt: aus den Taktmarken der laufenden Wiedergabe,
 * zur Zeit, die man gerade hört (mit der Verzögerung der Ausgabe). Nur während des Abspielens
 * läuft eine Schleife; sonst ist kein Takt hervorgehoben.
 */
function usePlayingBar(on: boolean) {
  const handle = useRef<PlaybackHandle | null>(null);
  const [bar, setBar] = useState<number | null>(null);
  useEffect(() => {
    const current = handle.current;
    const engine = getEngine();
    if (!on || !current || !engine) {
      setBar(null);
      return;
    }
    const markers = [...current.markers].sort((a, b) => a.time - b.time);
    let frame = 0;
    const step = () => {
      const heard = engine.heardTime(performance.now());
      let next: number | null = null;
      for (const marker of markers) {
        if (marker.time > heard) break;
        next = Number(marker.id);
      }
      if (heard >= current.endTime) next = null;
      setBar(next);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [on]);
  return {
    bar,
    track: (next: PlaybackHandle | null) => {
      handle.current = next;
    },
  };
}

/** Noten zum Mitlesen (D-169): die Melodie in der Tonart, die Akkorde darüber. */
function SheetView({
  def,
  keyName,
  sheet,
  chordText,
  activeBar,
  follow,
}: {
  def: SongDef;
  keyName: string;
  sheet: SongSheet;
  /** Text über den Noten je Stufe; null = ohne Akkorde. */
  chordText: ((token: string) => string) | null;
  activeBar: number | null;
  follow: boolean;
}) {
  const score = useMemo(
    () =>
      melodyScore(sheet.melody, {
        clef: 'treble',
        signature: sheet.signature,
        even: true,
        ...(chordText ? { texts: sheet.chords.map((c) => (c ? chordText(c) : null)) } : {}),
      }),
    [sheet, chordText],
  );
  // Der Auftakt ist ein angefangener Takt und zählt wie in Noten nicht mit.
  const pickup = sheet.melody.pickup > 0;
  const length = t(pickup ? 'songbook.song.sheetBarsPickup' : 'songbook.song.sheetBars', {
    bars: sheet.bars.length - (pickup ? 1 : 0),
  });
  const label = t(chordText ? 'songbook.song.sheetLabelChords' : 'songbook.song.sheetLabel', {
    title: def.title,
    key: keyName,
    length,
    meter: def.meter,
  });
  return (
    <div data-song-sheet="" className="w-full">
      <Notation score={score} label={label} activeBar={activeBar} follow={follow} />
    </div>
  );
}

function Steps({
  def,
  slug,
  record,
}: {
  def: SongDef;
  slug: string;
  record: SongProgressRecord | null;
}) {
  const names = useNoteNames();
  const day = useDayKey();
  const key = keyFromSlug(slug, def.mode);
  const keyName = names.key(key);
  const total = songSections(def).length;
  const resume = record?.resume ?? null;
  const resumeKey = resume ? keyFromSlug(resume.key, def.mode) : null;

  const findTo =
    resume && resumeKey
      ? trainerPath(def.id, 'find', resumeKey, resume.section)
      : trainerPath(def.id, 'find', key);
  const findText =
    resume && resumeKey
      ? resume.key === slug
        ? t('songbook.song.findResume', { number: resume.section + 1, total })
        : t('songbook.song.findResumeIn', {
            number: resume.section + 1,
            total,
            key: names.key(resumeKey),
          })
      : record?.foundAt != null
        ? t('songbook.song.findDone')
        : t('songbook.song.findText');

  const best = record?.best[slug];
  // Auffrischen (D-143): Sitzt das Lied in dieser Tonart, steht dabei, wann es wieder dran ist.
  const today = dateOf(day).getTime();
  const review = best !== undefined && best <= CLEAN_MAX ? songReviewOf(record ?? undefined) : null;
  const playText =
    best === undefined
      ? t('songbook.song.playText')
      : best > CLEAN_MAX
        ? t('songbook.song.playBest', { key: keyName, result: resultText(best) })
        : review && isSongDue(review, today)
          ? t('songbook.song.playRefresh')
          : [
              t('songbook.song.playClean', { key: keyName }),
              ...(review
                ? [t('songbook.song.refreshIn', { when: relativeDay(review.due, today) })]
                : []),
            ].join(SEP);

  return (
    <ListSection title={t('songbook.song.steps')}>
      <LinkList>
        <LinkRow to={findTo} icon={Ear} title={t('songbook.song.find')} description={findText} />
        <LinkRow
          to={trainerPath(def.id, 'play', key)}
          icon={Piano}
          title={t('songbook.song.play')}
          description={playText}
        />
      </LinkList>
      {resume ? (
        <Link
          to={trainerPath(def.id, 'find', key)}
          className="mt-2 inline-flex min-h-11 items-center text-sm font-medium text-accent underline-offset-4 hover:underline"
          data-song-restart=""
        >
          {resume.key === slug
            ? t('songbook.song.restart')
            : t('songbook.song.restartIn', { key: keyName })}
        </Link>
      ) : null}
    </ListSection>
  );
}

/**
 * Singen im Lied (D-152): erst singen, dann spielen. Das beste Ergebnis gilt für alle Tonarten,
 * denn die Stimme singt in jeder Tonart dieselben Stufen.
 */
function Sing({
  def,
  slug,
  record,
}: {
  def: SongDef;
  slug: string;
  record: SongProgressRecord | null;
}) {
  const key = keyFromSlug(slug, def.mode);
  const total = songSections(def).length;
  const describe = (best: number | undefined, fresh: string) =>
    best === undefined
      ? fresh
      : best === 0
        ? t('songbook.song.singClean')
        : t('songbook.song.singBest', { count: total - best, total });
  return (
    <ListSection title={t('songbook.song.sing')} description={t('songbook.song.singText')}>
      <LinkList>
        <LinkRow
          to={singPath(def.id, 'echo', key)}
          icon={MicVocal}
          title={t('songbook.song.singEcho')}
          description={describe(record?.singBest?.echo, t('songbook.song.singEchoText'))}
        />
        <LinkRow
          to={singPath(def.id, 'memory', key)}
          icon={Brain}
          title={t('songbook.song.singMemory')}
          description={describe(record?.singBest?.memory, t('songbook.song.singMemoryText'))}
        />
      </LinkList>
    </ListSection>
  );
}

/**
 * Begleiten (D-140, D-141): die Akkorde zum Lied heraushören, aus dem Kopf setzen und zuletzt im
 * Takt zur laufenden Melodie spielen.
 */
function Accompany({
  def,
  slug,
  record,
}: {
  def: SongDef;
  slug: string;
  record: SongProgressRecord | null;
}) {
  const names = useNoteNames();
  const key = keyFromSlug(slug, def.mode);
  const keyName = names.key(key);
  const best = record?.chordsBest?.[slug];
  const playText =
    best === undefined
      ? t('songbook.song.chordsPlayText')
      : best <= CLEAN_MAX
        ? t('songbook.song.chordsPlayClean', { key: keyName })
        : t('songbook.song.playBest', { key: keyName, result: resultText(best) });
  const timedBest = record?.chordsTimedBest?.[slug];
  const timedText =
    timedBest === undefined
      ? t('songbook.song.chordsTimedText')
      : timedClean(timedBest)
        ? t('songbook.song.chordsTimedClean', { key: keyName })
        : t('songbook.song.chordsTimedBest', { key: keyName, result: slipsText(timedBest) });
  return (
    <ListSection
      title={t('songbook.song.accompany')}
      description={t('songbook.song.accompanyText')}
    >
      <LinkList>
        <LinkRow
          to={chordTrainerPath(def.id, 'find', key)}
          icon={Layers}
          title={t('songbook.song.chordsFind')}
          description={
            record?.chordsFoundAt != null
              ? t('songbook.song.findDone')
              : t('songbook.song.chordsFindText')
          }
        />
        <LinkRow
          to={chordTrainerPath(def.id, 'play', key)}
          icon={KeyboardMusic}
          title={t('songbook.song.chordsPlay')}
          description={playText}
        />
        <LinkRow
          to={timedPath(def.id, key)}
          icon={Metronome}
          title={t('songbook.song.chordsTimed')}
          description={timedText}
        />
      </LinkList>
    </ListSection>
  );
}

function Milestones({
  def,
  slug,
  record,
  accompanied,
  onKey,
}: {
  def: SongDef;
  slug: string;
  record: SongProgressRecord | null;
  accompanied: boolean;
  onKey: (slug: string) => void;
}) {
  const names = useNoteNames();
  const progress = record ?? undefined;
  const cleanNames = cleanKeyNames(progress, def.mode, names);
  const chordNames = chordCleanKeys(progress).map((k) => names.key(keyFromSlug(k, def.mode)));
  const timedNames = timedCleanKeys(record?.chordsTimedBest).map((k) =>
    names.key(keyFromSlug(k, def.mode)),
  );
  const next = suggestedKey(def.mode, progress);
  const showNext =
    cleanNames.length > 0 && keySlug(next) !== slug && !cleanKeys(progress).includes(keySlug(next));
  const items = [
    // Wer ein Lied auswendig spielt, hat es auch herausgehört (wie in der Übersicht).
    {
      label: t('songbook.song.milestoneFound'),
      reached: record?.foundAt != null || cleanNames.length > 0,
      detail: null,
    },
    {
      label: t('songbook.song.milestoneMemorized'),
      reached: cleanNames.length >= 1,
      detail:
        cleanNames.length > 0 ? t('songbook.song.keysDone', { keys: cleanNames.join(', ') }) : null,
    },
    {
      label: t('songbook.song.milestoneKeys'),
      reached: cleanNames.length >= 2,
      detail: cleanNames.length < 2 ? t('songbook.song.why') : null,
    },
    ...(accompanied
      ? [
          {
            label: t('songbook.song.milestoneChords'),
            reached: chordNames.length >= 1,
            detail:
              chordNames.length > 0
                ? t('songbook.song.keysDone', { keys: chordNames.join(', ') })
                : t('songbook.song.whyChords'),
          },
          {
            label: t('songbook.song.milestoneTimed'),
            reached: timedNames.length >= 1,
            detail:
              timedNames.length > 0
                ? t('songbook.song.keysDone', { keys: timedNames.join(', ') })
                : t('songbook.song.whyTimed'),
          },
        ]
      : []),
  ];
  return (
    <ListSection title={t('songbook.song.progress')}>
      <ol className="flex flex-col gap-4" data-song-milestones="">
        {items.map((item) => (
          <li key={item.label} className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className={cx(
                'mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full',
                item.reached
                  ? 'bg-accent text-accent-fg'
                  : 'shadow-[inset_0_0_0_1.5px_var(--color-border-strong)]',
              )}
            >
              {item.reached ? <Check className="size-4" strokeWidth={2.5} /> : null}
            </span>
            <span className="min-w-0">
              <span className="font-medium">{item.label}</span>
              <span className="sr-only">
                {SEP}
                {item.reached ? t('songbook.song.reached') : t('songbook.song.open')}
              </span>
              {item.detail ? (
                <span className="mt-0.5 block max-w-[60ch] text-sm text-pretty text-muted">
                  {item.detail}
                </span>
              ) : null}
            </span>
          </li>
        ))}
      </ol>
      {showNext ? (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <p className="text-sm text-muted">
            {t('songbook.song.nextKey', { key: names.key(next) })}
          </p>
          <Button size="sm" onClick={() => onKey(keySlug(next))}>
            {t('songbook.song.nextKeyAction', { key: names.key(next) })}
          </Button>
        </div>
      ) : null}
    </ListSection>
  );
}
