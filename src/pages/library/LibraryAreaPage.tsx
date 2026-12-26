import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowRight, ChevronDown, GitCompareArrows, ListMusic, Play, Square } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import type { AbSide } from '@/audio/effects';
import { optionalText, SEP, t } from '@/content/i18n';
import { soundTrait } from '@/content/sound-traits';
import { db } from '@/data/db';
import { parseIntervalItem } from '@/exercises/intervals/items';
import type { ItemKey } from '@/exercises/types';
import { useSettings } from '@/state/settings-store';
import type { IntervalDirection } from '@/theory/intervals';
import { Button, IconButton, SegmentedControl, Select } from '@/ui/components';
import { cx } from '@/ui/cx';
import { BackLink } from '@/ui/layout/BackLink';
import { PageHeader } from '@/ui/layout/PageHeader';
import { courseById } from '@/ui/learn/catalog';
import { coursePath } from '@/ui/learn/paths';
import { fitEm } from '@/ui/text-fit';
import { SONGBOOK_PATH } from '../songbook/paths';
import {
  areaFromSlug,
  LIBRARY_DIRECTIONS,
  libraryArea,
  libraryGroups,
  type LibraryArea,
  type LibraryGroup,
  type LibraryMode,
} from './areas';
import { useLibraryNaming, type LibraryNaming } from './names';
import type { LibraryEntry } from './sound';
import { useLibraryPlayer } from './use-library-player';

/** Höchstens so viele Eselsbrücken je Intervall (eigene zuerst). */
const MNEMONICS_SHOWN = 2;
/** Ab so vielen Gruppen gibt es Sprungmarken über der Liste. */
const JUMP_MIN_GROUPS = 4;

/** Eselsbrücken (Liedtitel) je Intervall und Richtung, eigene zuerst. */
function useMnemonicTitles(enabled: boolean): Map<string, string[]> {
  const records = useLiveQuery(() => (enabled ? db.mnemonics.toArray() : []), [enabled]);
  return useMemo(() => {
    const map = new Map<string, string[]>();
    const sorted = [...(records ?? [])].sort(
      (a, b) => Number(a.preinstalled) - Number(b.preinstalled) || (a.id ?? 0) - (b.id ?? 0),
    );
    for (const m of sorted) {
      const key = `${m.interval}:${m.direction}`;
      const list = map.get(key) ?? [];
      if (list.length < MNEMONICS_SHOWN) list.push(m.title);
      map.set(key, list);
    }
    return map;
  }, [records]);
}

function groupTitle(group: LibraryGroup): string {
  return t(`library.groups.${group.key}` as 'library.groups.simple');
}

function groupHeadingId(group: LibraryGroup): string {
  return `klaenge-${group.key}`;
}

/** Springt zu einer Gruppe und setzt den Fokus auf ihre Überschrift. */
function jumpTo(group: LibraryGroup) {
  const heading = document.getElementById(groupHeadingId(group));
  if (!heading) return;
  const reduced = document.documentElement.dataset.motion === 'reduced';
  heading.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
  heading.focus({ preventScroll: true });
}

/**
 * Ein Bereich der Klangbibliothek (D-136): alle Klänge nach Gruppen, einzeln oder als Gruppe
 * am Stück anzuhören, zwei Klänge im direkten Vergleich. Nichts wird gewertet oder gespeichert.
 */
export function LibraryAreaPage() {
  const { bereich } = useParams();
  const area = areaFromSlug(bereich);
  if (!area) return <Navigate to="/ueben/klaenge" replace />;
  return <AreaView key={area} area={area} />;
}

function AreaView({ area }: { area: LibraryArea }) {
  const def = libraryArea(area);
  const [direction, setDirection] = useState<IntervalDirection>('up');
  const [mode, setMode] = useState<LibraryMode>(def.modes[0] ?? 'major');
  const groups = useMemo(() => libraryGroups(area, { direction, mode }), [area, direction, mode]);
  const naming = useLibraryNaming();
  const voice = useSettings((s) => s.defaultVoice);
  const library = useLibraryPlayer(voice);
  const mnemonics = useMnemonicTitles(area === 'intervals');
  const course = courseById(def.course);
  const title = t(`library.areas.${area}`);
  const now = library.now;
  const nowItem = now && now.kind !== 'compare' ? now.item : null;

  // Beim Durchhören einer Gruppe den klingenden Eintrag im Blick behalten.
  const sequenceItem = now?.kind === 'sequence' ? now.item : null;
  useEffect(() => {
    if (!sequenceItem) return;
    const row = document.querySelector(`[data-library-item="${CSS.escape(sequenceItem)}"]`);
    const reduced = document.documentElement.dataset.motion === 'reduced';
    row?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
  }, [sequenceItem]);

  const changeDirection = (next: IntervalDirection) => {
    library.stop();
    setDirection(next);
  };
  const changeMode = (next: LibraryMode) => {
    library.stop();
    setMode(next);
  };

  const nameOfItem = (group: LibraryGroup, item: ItemKey) =>
    naming.name({ exercise: group.exercise, item });
  const nowName = (() => {
    if (!nowItem) return null;
    const group = groups.find((g) => g.items.includes(nowItem));
    return group ? nameOfItem(group, nowItem) : null;
  })();

  return (
    <>
      <BackLink to="/ueben/klaenge" label={t('library.title')} />
      <PageHeader title={title} intro={t(`library.areaIntros.${area}`)} />

      <div className="flex flex-col gap-8">
        {def.direction || def.modes.length > 0 ? (
          <div className="flex flex-col gap-4">
            {def.direction ? (
              <SegmentedControl<IntervalDirection>
                label={t('library.direction')}
                options={LIBRARY_DIRECTIONS.map((d) => ({ value: d, label: t(`directions.${d}`) }))}
                value={direction}
                onChange={changeDirection}
              />
            ) : null}
            {def.modes.length > 0 ? (
              <SegmentedControl<LibraryMode>
                label={t('library.mode')}
                options={def.modes.map((m) => ({ value: m, label: t(`library.modes.${m}`) }))}
                value={mode}
                onChange={changeMode}
              />
            ) : null}
          </div>
        ) : null}

        {def.compare ? (
          <CompareSection
            key={`${direction}|${mode}`}
            groups={groups}
            naming={naming}
            library={library}
          />
        ) : null}

        {groups.length >= JUMP_MIN_GROUPS ? <GroupJump groups={groups} /> : null}

        {groups.map((group) => (
          <GroupSection
            key={group.key}
            group={group}
            naming={naming}
            library={library}
            mnemonics={mnemonics}
            ab={def.ab}
          />
        ))}

        <p className="sr-only" aria-live="polite" data-library-now="">
          {now?.kind === 'sequence' && nowName ? t('library.now', { name: nowName }) : ''}
        </p>

        <div className="flex flex-col items-start gap-1">
          {area === 'intervals' ? (
            <TextLink to="/ueben/eselsbruecken">{t('library.mnemonicsLink')}</TextLink>
          ) : null}
          {area === 'songs' ? (
            <TextLink to={SONGBOOK_PATH}>{t('library.songbookLink')}</TextLink>
          ) : null}
          {course ? (
            <TextLink to={coursePath(course.id)}>
              {t('library.courseLink', { course: course.title })}
            </TextLink>
          ) : null}
        </div>
      </div>
    </>
  );
}

function TextLink({ to, children }: { to: string; children: string }) {
  return (
    <Link
      to={to}
      className="inline-flex min-h-11 items-center gap-1.5 font-medium text-accent underline-offset-4 hover:underline"
    >
      {children}
      <ArrowRight aria-hidden="true" className="size-4" />
    </Link>
  );
}

/** Sprungmarken zu den Gruppen eines langen Bereichs. */
function GroupJump({ groups }: { groups: readonly LibraryGroup[] }) {
  return (
    <nav aria-label={t('library.jump')}>
      <ul className="flex flex-wrap gap-2">
        {groups.map((group) => (
          <li key={group.key}>
            <button
              type="button"
              onClick={() => jumpTo(group)}
              className="min-h-11 rounded-full border border-border bg-surface px-4 text-sm font-medium transition-colors duration-150 hover:border-border-strong hover:bg-surface-2"
            >
              {groupTitle(group)}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

type LibraryPlayer = ReturnType<typeof useLibraryPlayer>;

function GroupSection({
  group,
  naming,
  library,
  mnemonics,
  ab,
}: {
  group: LibraryGroup;
  naming: LibraryNaming;
  library: LibraryPlayer;
  mnemonics: Map<string, string[]>;
  ab: boolean;
}) {
  const headingId = groupHeadingId(group);
  const title = groupTitle(group);
  const text = optionalText(`library.groupTexts.${group.key}`);
  const now = library.now;
  const running = now?.kind === 'sequence' && now.group === group.key;
  // Kopf und Text werden nie schmaler als ihr längstes Wort (Überschrift text-xl, Text text-sm):
  // Passt „Alle anhören“ daneben nicht mehr (große Schrift, kleines Handy), rutscht der Knopf
  // in die nächste Zeile, statt „Zusammengesetzte Taktarten“ Buchstabe für Buchstabe zu brechen.
  // Die Überschrift bricht gierig (text-wrap statt balance), damit nur getrennt wird, was auch
  // allein nicht in die Zeile passt.
  const headEm = fitEm(title, { tracking: -0.025 }) * 1.25;
  const textEm = text ? fitEm(text, { weight: 'normal' }) * 0.875 : 0;
  const basis = `${Math.max(headEm, textEm).toFixed(2)}rem`;
  return (
    <section aria-labelledby={headingId} data-library-group={group.key}>
      <div className="mb-1 flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
        <div className="min-w-0 grow" style={{ flexBasis: basis }}>
          <h2
            id={headingId}
            tabIndex={-1}
            className="scroll-mt-6 text-xl leading-snug font-bold tracking-tight text-wrap hyphenate outline-none"
          >
            {title}
          </h2>
          {text ? <p className="mt-0.5 text-sm text-pretty hyphenate text-muted">{text}</p> : null}
        </div>
        {group.items.length > 1 ? (
          <Button
            variant="ghost"
            size="sm"
            icon={running ? <Square /> : <ListMusic />}
            aria-label={
              running
                ? t('library.stopAllLabel', { group: title })
                : t('library.playAllLabel', { group: title })
            }
            onClick={() => (running ? library.stop() : void library.playGroup(group))}
            className="ml-auto shrink-0"
          >
            {running ? t('library.stopAll') : t('library.playAll')}
          </Button>
        ) : null}
      </div>
      <ul className="divide-y divide-border">
        {group.items.map((item) => {
          const entry: LibraryEntry = { exercise: group.exercise, item };
          const interval = parseIntervalItem(item);
          const songs =
            interval && interval.direction !== 'harmonic'
              ? (mnemonics.get(`${interval.interval}:${interval.direction}`) ?? [])
              : [];
          return (
            <LibraryRow
              key={item}
              entry={entry}
              name={naming.name(entry)}
              detail={naming.detail(entry)}
              songs={songs}
              library={library}
              ab={ab}
            />
          );
        })}
      </ul>
    </section>
  );
}

function LibraryRow({
  entry,
  name,
  detail,
  songs,
  library,
  ab,
}: {
  entry: LibraryEntry;
  name: string;
  detail: string | null;
  songs: readonly string[];
  library: LibraryPlayer;
  ab: boolean;
}) {
  const { item } = entry;
  const now = library.now;
  const active = now !== null && now.kind !== 'compare' && now.item === item;
  const trait = soundTrait(item);
  const showSides = ab && library.lastAb?.item === item;
  return (
    <li
      className={cx(
        'relative grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 rounded-control px-2 py-3 transition-colors duration-150 hover:bg-surface/60 sm:px-3',
        // A/B steht am Handy unter dem Text, ab sm rechts daneben.
        showSides && 'sm:grid-cols-[auto_minmax(0,1fr)_auto]',
        active && 'bg-surface hover:bg-surface',
      )}
      data-library-item={item}
      data-active={active ? '' : undefined}
    >
      {/* Die ganze Zeile spielt ab: Die Fläche des Knopfs reicht über die Zeile. */}
      <IconButton
        label={active ? t('library.stop', { name }) : t('library.play', { name })}
        icon={active ? <Square /> : <Play />}
        variant={active ? 'primary' : 'secondary'}
        onClick={() => (active ? library.stop() : library.playEntry(entry))}
        className="after:absolute after:inset-0 after:rounded-control after:content-['']"
      />
      <div className="min-w-0 pt-0.5">
        <p className="font-medium hyphenate">{name}</p>
        {detail ? <p className="text-sm hyphenate text-muted">{detail}</p> : null}
        {trait ? <p className="mt-0.5 text-sm text-pretty hyphenate text-muted">{trait}</p> : null}
        {songs.length > 0 ? (
          <p className="mt-1 text-sm text-pretty hyphenate">
            <span className="text-muted">{t('library.mnemonics')} </span>
            {songs.join(SEP)}
          </p>
        ) : null}
      </div>
      {showSides ? <SideSwitch name={name} library={library} /> : null}
    </li>
  );
}

/** A und B selbst umschalten (Tontechnik), wie in den Fragen. */
function SideSwitch({ name, library }: { name: string; library: LibraryPlayer }) {
  const side = library.playing ? library.abSide : null;
  return (
    <div
      role="group"
      aria-label={t('library.abLabel', { name })}
      className="relative z-10 col-start-2 mt-2 flex gap-2 justify-self-start sm:col-start-3 sm:row-start-1 sm:mt-0 sm:self-center"
    >
      {(['a', 'b'] as const satisfies readonly AbSide[]).map((s) => (
        <button
          key={s}
          type="button"
          aria-pressed={side === s}
          onClick={() => library.chooseSide(s)}
          className={cx(
            'h-11 w-12 rounded-control text-base font-bold transition-colors duration-150',
            side === s
              ? 'bg-accent text-accent-fg'
              : 'bg-surface-2 text-fg shadow-[inset_0_0_0_1px_var(--border)] hover:bg-surface-3',
          )}
        >
          {s.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

/** Zwei Klänge des Bereichs direkt nacheinander. */
function CompareSection({
  groups,
  naming,
  library,
}: {
  groups: readonly LibraryGroup[];
  naming: LibraryNaming;
  library: LibraryPlayer;
}) {
  const entries = useMemo(
    () =>
      new Map(
        groups.flatMap((g) =>
          g.items.map((item) => [item, { exercise: g.exercise, item }] as const),
        ),
      ),
    [groups],
  );
  const options = groups.flatMap((g) =>
    g.items.map((item) => ({
      value: item,
      label: naming.name({ exercise: g.exercise, item }),
      group: groups.length > 1 ? groupTitle(g) : undefined,
    })),
  );
  const first = options[0]?.value ?? '';
  const [a, setA] = useState<ItemKey>(first);
  const [b, setB] = useState<ItemKey>(options[1]?.value ?? first);
  const entryA = entries.get(a);
  const entryB = entries.get(b);
  const now = library.now;
  const comparing = now?.kind === 'compare';
  const label = (item: ItemKey) => options.find((o) => o.value === item)?.label ?? item;
  const status = comparing
    ? t('library.now', { name: label(now.step === 'a' ? a : b) })
    : a === b
      ? t('library.compareSame')
      : '';

  if (options.length < 2) return null;
  return (
    <details className="group @container rounded-card bg-surface" data-library-compare="">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-card px-4 py-3 sm:px-5 [&::-webkit-details-marker]:hidden">
        {/* Bei großer Schrift auf dem kleinen Handy weicht das Symbol dem Titel. */}
        <span
          aria-hidden="true"
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-plate text-accent shadow-[inset_0_0_0_1px_var(--plate-edge)] @max-[13rem]:hidden"
        >
          <GitCompareArrows className="size-4" />
        </span>
        <span className="min-w-0 flex-1 font-semibold">{t('library.compareTitle')}</span>
        <ChevronDown
          aria-hidden="true"
          className="size-5 shrink-0 text-muted transition-transform duration-150 group-open:rotate-180 motion-reduce:transition-none"
        />
      </summary>
      <div className="px-4 pb-4 sm:px-5 sm:pb-5">
        <p className="text-sm text-pretty text-muted">{t('library.compareText')}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <Select<ItemKey>
            label={t('library.compareFirst')}
            options={options}
            value={a}
            onChange={setA}
          />
          <Select<ItemKey>
            label={t('library.compareSecond')}
            options={options}
            value={b}
            onChange={setB}
          />
          <Button
            variant="secondary"
            icon={comparing ? <Square /> : <Play />}
            disabled={a === b || !entryA || !entryB}
            onClick={() => {
              if (comparing) library.stop();
              else if (entryA && entryB) void library.compare(entryA, entryB);
            }}
          >
            {comparing ? t('library.compareStop') : t('library.compare')}
          </Button>
        </div>
        <p className="mt-2 min-h-5 text-sm font-medium" aria-live="polite" data-compare-now="">
          {status}
        </p>
      </div>
    </details>
  );
}
