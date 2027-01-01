import { Check, Play } from 'lucide-react';
import { useNavigate } from 'react-router';
import { t, type StringKey } from '@/content/i18n';
import type { ChainLength } from '@/exercises/intervals/chain';
import { CHAIN_LENGTHS } from '@/exercises/intervals/chain';
import type { CompareLevel } from '@/exercises/intervals/compare';
import { SIMPLE_IDS, STEP_IDS } from '@/exercises/intervals/items';
import {
  LEVELS,
  PRACTICE_COUNTS,
  PRACTICE_EXERCISES,
  PRACTICE_VOICES,
  practiceDirections,
  practiceIntervalChoices,
  practiceProblem,
  REGISTERS,
  type PracticeExercise,
  type PracticeVoice,
} from '@/exercises/practice';
import type { Register } from '@/exercises/types';
import { usePractice } from '@/state/practice-store';
import { useSettings } from '@/state/settings-store';
import { INTERVALS, type IntervalDirection, type IntervalId } from '@/theory/intervals';
import { Button, Card, Notice, SegmentedControl, Select, ToggleChips } from '@/ui/components';
import { cx } from '@/ui/cx';
import { useNoteNames } from '@/ui/hooks/useNoteNames';
import { BackLink } from '@/ui/layout/BackLink';
import { PageHeader } from '@/ui/layout/PageHeader';
import { EXERCISE_NAMES } from '@/ui/session/exercise-names';
import { VOICE_LABEL } from '../sound-check/shared';

const ALL_IDS = INTERVALS.map((i) => i.id);
const COMPOUND_IDS = INTERVALS.filter((i) => i.semitones > 12).map((i) => i.id);
const TO_FIFTH = STEP_IDS.slice(0, STEP_IDS.indexOf('r5') + 1);

function Presets({
  exercise,
  onSelect,
}: {
  exercise: PracticeExercise;
  onSelect: (ids: IntervalId[]) => void;
}) {
  const stepsOnly = exercise === 'interval.play' || exercise === 'interval.chain';
  const presets: { label: StringKey; ids: readonly IntervalId[] }[] = [
    { label: 'practice.presets.toFifth', ids: TO_FIFTH },
    { label: 'practice.presets.simple', ids: stepsOnly ? STEP_IDS : SIMPLE_IDS },
    ...(stepsOnly
      ? []
      : [
          { label: 'practice.presets.compound' as const, ids: COMPOUND_IDS },
          { label: 'practice.presets.all' as const, ids: ALL_IDS },
        ]),
    { label: 'practice.presets.none', ids: [] },
  ];
  return (
    <>
      {presets.map((preset) => (
        <Button
          key={preset.label}
          size="sm"
          variant="ghost"
          onClick={() => onSelect([...preset.ids])}
        >
          {t(preset.label)}
        </Button>
      ))}
    </>
  );
}

/** Intervalle frei üben: Übung und Inhalte selbst zusammenstellen. */
export function IntervalPracticePage() {
  const navigate = useNavigate();
  const names = useNoteNames();
  const defaultVoice = useSettings((s) => s.defaultVoice);
  const config = usePractice();
  const { update } = config;
  const problem = practiceProblem(config);
  const exercise = config.exercise;
  const intervalChoices = practiceIntervalChoices(exercise, ALL_IDS);
  const directions = practiceDirections(exercise);

  return (
    <>
      <BackLink to="/ueben" label={t('practice.title')} />
      <PageHeader title={t('practice.intervalsTitle')} intro={t('practice.intervalsIntro')} />
      <div className="flex flex-col gap-5">
        <Card title={t('practice.exercise')}>
          <div
            role="radiogroup"
            aria-label={t('practice.exercise')}
            className="grid gap-2 sm:grid-cols-2"
          >
            {PRACTICE_EXERCISES.map((id) => {
              const on = id === exercise;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => update({ exercise: id })}
                  className={cx(
                    'flex min-h-14 items-center justify-between gap-3 rounded-control px-4 text-left font-medium transition-colors duration-150',
                    on
                      ? 'bg-accent-soft text-accent'
                      : 'bg-[var(--fill)] hover:bg-[var(--fill-hover)]',
                  )}
                >
                  <span className="min-w-0 hyphenate">{t(EXERCISE_NAMES[id])}</span>
                  {on ? (
                    <Check aria-hidden="true" className="size-5 shrink-0" strokeWidth={2.5} />
                  ) : null}
                </button>
              );
            })}
          </div>
        </Card>

        <Card title={t('practice.content')}>
          <div className="flex flex-col gap-6">
            {exercise === 'interval.compare' ? (
              <ToggleChips<CompareLevel>
                label={t('practice.levels')}
                options={LEVELS.map((level) => ({
                  value: level,
                  label: t(`practice.levelNames.${level}`),
                }))}
                selected={config.levels}
                onChange={(levels) => update({ levels })}
              />
            ) : (
              <ToggleChips<IntervalId>
                label={t('practice.intervals')}
                options={intervalChoices.map((id) => ({ value: id, label: names.interval(id) }))}
                selected={config.intervals.filter((id) => intervalChoices.includes(id))}
                onChange={(intervals) => update({ intervals })}
                actions={
                  <Presets exercise={exercise} onSelect={(intervals) => update({ intervals })} />
                }
              />
            )}
            <ToggleChips<IntervalDirection>
              label={t('practice.directions')}
              options={directions.map((d) => ({ value: d, label: t(`directions.${d}`) }))}
              selected={config.directions.filter((d) => directions.includes(d))}
              onChange={(next) => update({ directions: next })}
            />
            {exercise === 'interval.chain' ? (
              <ToggleChips<ChainLength>
                label={t('practice.chainLength')}
                options={CHAIN_LENGTHS.map((n) => ({
                  value: n,
                  label: t('practice.chainValue', { value: n }),
                }))}
                selected={config.chainLengths}
                onChange={(chainLengths) => update({ chainLengths })}
              />
            ) : null}
          </div>
        </Card>

        <Card title={t('practice.sound')}>
          <div className="flex flex-col gap-6">
            <Select<PracticeVoice>
              label={t('practice.voice')}
              options={PRACTICE_VOICES.map((v) => ({
                value: v,
                label:
                  v === 'default'
                    ? t('practice.voiceDefault', { voice: t(VOICE_LABEL[defaultVoice]) })
                    : v === 'mixed'
                      ? t('practice.voiceMixed')
                      : t(VOICE_LABEL[v]),
              }))}
              value={config.voice}
              onChange={(voice) => update({ voice })}
            />
            <SegmentedControl<Register>
              label={t('practice.register')}
              options={REGISTERS.map((r) => ({ value: r, label: t(`practice.registers.${r}`) }))}
              value={config.register}
              onChange={(register) => update({ register })}
            />
            <SegmentedControl<string>
              label={t('practice.count')}
              options={PRACTICE_COUNTS.map((n) => ({ value: String(n), label: String(n) }))}
              value={String(config.count)}
              onChange={(count) => update({ count: Number(count) })}
            />
          </div>
        </Card>

        {problem ? <Notice tone="warning">{t(`practice.${problem}`)}</Notice> : null}
        <div className="flex justify-end">
          <Button
            variant="primary"
            size="lg"
            icon={<Play />}
            disabled={problem !== null}
            onClick={() => void navigate('/ueben/sitzung')}
          >
            {t('practice.start')}
          </Button>
        </div>
      </div>
    </>
  );
}
