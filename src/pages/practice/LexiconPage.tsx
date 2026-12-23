import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowRight, AudioLines, Play } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import type { Musical } from '@/audio/plan';
import type { PitchedVoice } from '@/audio/types';
import { t, type StringKey } from '@/content/i18n';
import { soundTrait } from '@/content/sound-traits';
import { db } from '@/data/db';
import { parseIntervalItem } from '@/exercises/intervals/items';
import { exerciseLogic } from '@/exercises/registry';
import type { ExerciseConfig, ItemKey } from '@/exercises/types';
import { createRng, type Rng } from '@/generators/rng';
import { useSettings } from '@/state/settings-store';
import type { IntervalDirection } from '@/theory/intervals';
import { Button, IconButton, SegmentedControl, Select } from '@/ui/components';
import { useNoteNames } from '@/ui/hooks/useNoteNames';
import { BackLink } from '@/ui/layout/BackLink';
import { PageHeader } from '@/ui/layout/PageHeader';
import { useLabeler } from '@/ui/session/labels';
import { usePlayer } from '@/ui/session/use-player';
import {
  CATEGORY_SLUGS,
  categoryFromSlug,
  LEXICON_CATEGORIES,
  lexiconView,
  viewItems,
  type LexiconCategory,
  type LexiconMode,
  type LexiconView,
} from './lexicon';

/** Pause zwischen den beiden Klängen beim Vergleichen. */
const COMPARE_GAP_MS = 600;
/** Höchstens so viele Eselsbrücken je Intervall (eigene zuerst). */
const MNEMONICS_SHOWN = 2;

const DIRECTIONS: readonly IntervalDirection[] = ['up', 'down', 'harmonic'];
const MODES: readonly LexiconMode[] = ['major', 'minor'];

type Playing = { kind: 'item'; item: ItemKey } | { kind: 'compare'; step: 'a' | 'b' } | null;

function configFor(view: LexiconView, voice: PitchedVoice): ExerciseConfig {
  return { items: viewItems(view), voices: [voice], register: 'normal' };
}

/** Klangname ohne doppelte Richtung (die steht schon über der Liste). */
function useEntryName() {
  const labeler = useLabeler();
  const names = useNoteNames();
  return (item: ItemKey) => {
    const interval = parseIntervalItem(item);
    return interval ? names.intervalLong(interval.interval) : labeler.item(item);
  };
}

/** Eselsbrücken (Liedtitel) je Intervall und Richtung, eigene zuerst. */
function useMnemonicTitles(): Map<string, string[]> {
  const records = useLiveQuery(() => db.mnemonics.toArray(), []);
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

/**
 * Klanglexikon (D-135): alle Intervalle, Akkorde, Tonleitern, Stufen und Kadenzen zum Anhören,
 * mit Hörmerkmal und Eselsbrücken. Zwei Klänge lassen sich auf demselben Grundton direkt
 * nacheinander vergleichen. Nichts wird gewertet oder gespeichert.
 */
export function LexiconPage() {
  const [params, setParams] = useSearchParams();
  const category = categoryFromSlug(params.get('art'));
  const [direction, setDirection] = useState<IntervalDirection>('up');
  const [mode, setMode] = useState<LexiconMode>('major');
  const voice = useSettings((s) => s.defaultVoice);
  const view = useMemo(() => lexiconView(category, direction, mode), [category, direction, mode]);
  const items = viewItems(view);
  const viewKey = `${category}|${direction}|${mode}`;
  const nameOf = useEntryName();
  const mnemonics = useMnemonicTitles();
  const player = usePlayer();
  const [playing, setPlaying] = useState<Playing>(null);
  const [pair, setPair] = useState<{ key: string; a: ItemKey; b: ItemKey } | null>(null);
  const a = pair?.key === viewKey ? pair.a : (items[0] ?? '');
  const b = pair?.key === viewKey ? pair.b : (items[1] ?? items[0] ?? '');
  const rng = useRef<Rng | null>(null);
  /** Zählt Starts: Ein Folgeklang spielt nur, wenn nichts Neues dazwischenkam. */
  const generation = useRef(0);
  const timer = useRef(0);

  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
    },
    [],
  );

  const random = () => {
    rng.current ??= createRng(Date.now() >>> 0);
    return rng.current;
  };

  const start = (musical: Musical, voiceId: PitchedVoice, tempo: number, next: Playing) => {
    const handle = player.play(musical, { voice: voiceId, tempo });
    if (!handle) return null;
    setPlaying(next);
    const id = generation.current;
    void handle.finished.then(() => {
      if (id === generation.current) setPlaying((now) => (now === next ? null : now));
    });
    return handle;
  };

  const play = (item: ItemKey) => {
    generation.current += 1;
    window.clearTimeout(timer.current);
    const logic = exerciseLogic(view.exercise);
    const q = logic.generate(configFor(view, voice), random(), { target: item });
    const playback = logic.playback(q);
    start(playback.main, q.voice, playback.tempo, { kind: 'item', item });
  };

  const compare = () => {
    if (!a || !b) return;
    generation.current += 1;
    window.clearTimeout(timer.current);
    const id = generation.current;
    const logic = exerciseLogic(view.exercise);
    const config = configFor(view, voice);
    const q = logic.generate(config, random(), { target: a });
    const playback = logic.playback(q);
    const other = logic.generate(config, random(), { target: b });
    // Derselbe Grundton für beide: Die Übungslogik spielt die zweite Antwort in der ersten Frage.
    const second = logic.answerPlayback(q, logic.solution(other)) ?? logic.playback(other).main;
    const first = playback.solution ?? playback.main;
    const stepA: Playing = { kind: 'compare', step: 'a' };
    const handle = start(first, q.voice, playback.tempo, stepA);
    if (!handle) return;
    void handle.finished.then((reason) => {
      if (reason !== 'ended' || id !== generation.current) return;
      timer.current = window.setTimeout(() => {
        if (id !== generation.current) return;
        start(second, q.voice, playback.tempo, { kind: 'compare', step: 'b' });
      }, COMPARE_GAP_MS);
    });
  };

  const choose = (next: LexiconCategory) => {
    generation.current += 1;
    window.clearTimeout(timer.current);
    player.stop();
    setPlaying(null);
    setParams({ art: CATEGORY_SLUGS[next] }, { replace: true });
  };

  const options = items.map((item) => ({ value: item, label: nameOf(item) }));
  const nowPlaying =
    playing?.kind === 'compare'
      ? t('lexicon.compareNow', { name: nameOf(playing.step === 'a' ? a : b) })
      : null;

  return (
    <>
      <BackLink to="/ueben" label={t('practice.title')} />
      <PageHeader title={t('lexicon.title')} intro={t('lexicon.intro')} />

      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-4">
          <SegmentedControl<LexiconCategory>
            label={t('lexicon.category')}
            options={LEXICON_CATEGORIES.map((c) => ({
              value: c,
              label: t(`lexicon.categories.${c}` as StringKey),
            }))}
            value={category}
            onChange={choose}
          />
          {category === 'intervals' ? (
            <SegmentedControl<IntervalDirection>
              label={t('lexicon.direction')}
              options={DIRECTIONS.map((d) => ({ value: d, label: t(`directions.${d}`) }))}
              value={direction}
              onChange={setDirection}
            />
          ) : null}
          {category === 'degrees' || category === 'cadences' ? (
            <SegmentedControl<LexiconMode>
              label={t('lexicon.mode')}
              options={MODES.map((m) => ({ value: m, label: t(`lexicon.modes.${m}`) }))}
              value={mode}
              onChange={setMode}
            />
          ) : null}
        </div>

        {items.length > 1 ? (
          <section
            aria-labelledby="lexicon-compare-title"
            className="rounded-card bg-surface p-4 sm:p-5"
            data-lexicon-compare=""
          >
            <h2 id="lexicon-compare-title" className="font-semibold">
              {t('lexicon.compareTitle')}
            </h2>
            <p className="mt-1 text-sm text-pretty text-muted">{t('lexicon.compareText')}</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              <Select<ItemKey>
                label={t('lexicon.compareFirst')}
                options={options}
                value={a}
                onChange={(next) => setPair({ key: viewKey, a: next, b })}
              />
              <Select<ItemKey>
                label={t('lexicon.compareSecond')}
                options={options}
                value={b}
                onChange={(next) => setPair({ key: viewKey, a, b: next })}
              />
              <Button
                variant="secondary"
                icon={playing?.kind === 'compare' ? <AudioLines /> : <Play />}
                disabled={a === b}
                onClick={compare}
              >
                {t('lexicon.compare')}
              </Button>
            </div>
            <p className="mt-2 min-h-5 text-sm font-medium" aria-live="polite" data-compare-now="">
              {nowPlaying ?? (a === b ? t('lexicon.compareSame') : '')}
            </p>
          </section>
        ) : null}

        {view.groups.map((group) => (
          <section
            key={group.key ?? 'all'}
            aria-labelledby={group.key ? `lexicon-${group.key}` : undefined}
            aria-label={group.key ? undefined : t(`lexicon.categories.${category}` as StringKey)}
          >
            {group.key ? (
              <h2 id={`lexicon-${group.key}`} className="mb-1 text-xl font-bold tracking-tight">
                {t(`lexicon.groups.${group.key}` as StringKey)}
              </h2>
            ) : null}
            <ul className="divide-y divide-border">
              {group.items.map((item) => {
                const name = nameOf(item);
                const trait = soundTrait(item);
                const interval = parseIntervalItem(item);
                const songs =
                  interval && interval.direction !== 'harmonic'
                    ? (mnemonics.get(`${interval.interval}:${interval.direction}`) ?? [])
                    : [];
                const active = playing?.kind === 'item' && playing.item === item;
                return (
                  <li key={item} className="flex items-start gap-3 py-3" data-lexicon-item={item}>
                    <IconButton
                      label={t('lexicon.play', { name })}
                      icon={active ? <AudioLines /> : <Play />}
                      variant={active ? 'primary' : 'secondary'}
                      onClick={() => play(item)}
                    />
                    <div className="min-w-0 pt-0.5">
                      <p className="font-medium hyphenate">{name}</p>
                      {trait ? (
                        <p className="mt-0.5 text-sm text-pretty text-muted">{trait}</p>
                      ) : null}
                      {songs.length > 0 ? (
                        <p className="mt-1 text-sm text-pretty">
                          <span className="text-muted">{t('lexicon.mnemonics')} </span>
                          {songs.join(' · ')}
                        </p>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}

        {category === 'intervals' ? (
          <Link
            to="/ueben/eselsbruecken"
            className="inline-flex min-h-11 items-center gap-1.5 self-start font-medium text-accent underline-offset-4 hover:underline"
          >
            {t('lexicon.mnemonicsLink')}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        ) : null}
      </div>
    </>
  );
}
