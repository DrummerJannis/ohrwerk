import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronDown, ChevronLeft, Play, Save, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { PITCHED_VOICES, type PitchedVoice } from '@/audio/types';
import { t } from '@/content/i18n';
import { db, type CustomExerciseRecord } from '@/data/db';
import { deleteCustomExercise, saveCustomExercise } from '@/data/repos';
import { exerciseLogic } from '@/exercises/registry';
import type { ItemKey, Register } from '@/exercises/types';
import { SECTION_NUMBERS } from '@/learning/courses/types';
import {
  CUSTOM_NAME_MAX,
  CUSTOM_QUESTIONS,
  CUSTOM_REPLAYS,
  customItemGroups,
  customParts,
  customProblem,
  customUnits,
  type CustomDraft,
  type CustomUnit,
} from '@/learning/custom';
import { useSettings } from '@/state/settings-store';
import {
  Button,
  buttonClasses,
  Card,
  Dialog,
  Notice,
  SegmentedControl,
  Switch,
  toast,
  ToggleChips,
} from '@/ui/components';
import { TextField } from '@/ui/components/TextField';
import { PageFallback } from '@/ui/layout/PageFallback';
import { PageHeader } from '@/ui/layout/PageHeader';
import { availableUnits, visibleCourses } from '@/ui/learn/catalog';
import { sectionName } from '@/ui/learn/sections';
import { useLabeler } from '@/ui/session/labels';
import { REGISTERS } from '@/exercises/practice';
import { VOICE_LABEL } from '../sound-check/shared';

/** Alle Bausteine, nach Kursen in der Reihenfolge der Kursübersicht. */
function allCustomUnits(): { courseTitle: string; courseId: string; units: CustomUnit[] }[] {
  return visibleCourses()
    .map((course) => ({
      courseTitle: course.title,
      courseId: course.id,
      units: customUnits(course, availableUnits(course)),
    }))
    .filter((group) => group.units.length > 0);
}

function replaysLabel(value: number | null): string {
  if (value === null) return t('custom.replaysUnlimited');
  return value === 1 ? t('custom.replaysOne') : t('custom.replaysMax', { count: value });
}

function draftOf(record: CustomExerciseRecord): CustomDraft {
  return {
    name: record.name,
    units: record.units,
    excluded: record.excluded,
    questions: record.questions,
    maxReplays: record.maxReplays,
    retryWrong: record.retryWrong,
    voices: record.voices,
    register: record.register,
  };
}

function Editor({ initial, id }: { initial: CustomDraft; id: number | null }) {
  const navigate = useNavigate();
  const labeler = useLabeler();
  const catalog = useMemo(() => allCustomUnits(), []);
  const flat = useMemo(() => catalog.flatMap((g) => g.units), [catalog]);
  const [draft, setDraft] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const update = (change: Partial<CustomDraft>) => setDraft((d) => ({ ...d, ...change }));

  const chosenIds = new Set(draft.units);
  const chosen = flat.filter((u) => chosenIds.has(u.id));
  const groups = customItemGroups(chosen);
  const parts = customParts(chosen, draft.excluded);
  const problem = customProblem(draft, parts);
  const sings = parts.some((p) => exerciseLogic(p.exercise).answerMode === 'sing');

  const setUnits = (courseId: string, selected: string[]) => {
    const others = draft.units.filter((u) => !u.startsWith(`${courseId}.`));
    const next = new Set([...others, ...selected]);
    update({ units: flat.filter((u) => next.has(u.id)).map((u) => u.id) });
  };

  const setGroupItems = (items: readonly ItemKey[], selected: readonly ItemKey[]) => {
    const rest = draft.excluded.filter((item) => !items.includes(item));
    update({ excluded: [...rest, ...items.filter((item) => !selected.includes(item))] });
  };

  const save = async (start: boolean) => {
    if (problem) return;
    setSaving(true);
    // Abwahlen außerhalb der gewählten Einheiten werden nicht gespeichert.
    const known = new Set(groups.flatMap((g) => g.items));
    try {
      const saved = await saveCustomExercise(
        { ...draft, excluded: draft.excluded.filter((item) => known.has(item)), parts },
        id,
      );
      toast({ tone: 'success', message: t('custom.saved') });
      void navigate(start ? `/ueben/eigene/${String(saved)}/start` : '/ueben');
    } catch {
      toast({ tone: 'warning', message: t('custom.saveError') });
      setSaving(false);
    }
  };

  return (
    <>
      <Link
        to="/ueben"
        className="mb-3 inline-flex min-h-11 items-center gap-1 text-sm text-muted hover:text-fg"
      >
        <ChevronLeft aria-hidden="true" className="size-4" />
        {t('custom.back')}
      </Link>
      <PageHeader
        title={id === null ? t('custom.titleNew') : t('custom.titleEdit')}
        intro={t('custom.intro')}
      />
      <div className="flex flex-col gap-5">
        <Card>
          <TextField
            label={t('custom.name')}
            value={draft.name}
            maxLength={CUSTOM_NAME_MAX}
            placeholder={t('custom.namePlaceholder')}
            onChange={(name) => update({ name })}
          />
        </Card>

        <Card title={t('custom.content')} description={t('custom.contentHint')}>
          <div className="-mx-1 flex flex-col">
            {catalog.map((group) => {
              const selected = group.units.filter((u) => chosenIds.has(u.id)).map((u) => u.id);
              return (
                <details
                  key={group.courseId}
                  className="group border-b border-border last:border-b-0"
                  open={selected.length > 0 ? true : undefined}
                >
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-control px-1 font-medium [&::-webkit-details-marker]:hidden">
                    <span>{group.courseTitle}</span>
                    <span className="flex items-center gap-2">
                      {selected.length > 0 ? (
                        <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-sm text-accent">
                          {t('custom.chosen', { count: selected.length })}
                        </span>
                      ) : null}
                      <ChevronDown
                        aria-hidden="true"
                        className="size-5 text-muted transition-transform group-open:rotate-180"
                      />
                    </span>
                  </summary>
                  <div className="flex flex-col gap-4 px-1 pt-1 pb-4">
                    {SECTION_NUMBERS.map((section) => {
                      const units = group.units.filter((u) => u.unit.section === section);
                      if (units.length === 0) return null;
                      return (
                        <ToggleChips<string>
                          key={section}
                          label={sectionName(section)}
                          options={units.map((u) => ({ value: u.id, label: u.unit.title }))}
                          selected={selected.filter((s) => units.some((u) => u.id === s))}
                          onChange={(next) =>
                            setUnits(group.courseId, [
                              ...selected.filter((s) => !units.some((u) => u.id === s)),
                              ...next,
                            ])
                          }
                        />
                      );
                    })}
                  </div>
                </details>
              );
            })}
          </div>
        </Card>

        {groups.length > 0 ? (
          <Card title={t('custom.fine')} description={t('custom.fineHint')}>
            <div className="flex flex-col gap-6">
              {groups.map((group) => {
                const selected = group.items.filter((item) => !draft.excluded.includes(item));
                const label = group.units
                  .map((u) => `${u.course.title} › ${u.unit.title}`)
                  .join(', ');
                return (
                  <ToggleChips<string>
                    key={`${group.exercise}:${group.units[0]?.id ?? ''}`}
                    label={label}
                    options={group.items.map((item) => ({
                      value: item,
                      label: labeler.item(item),
                    }))}
                    selected={selected}
                    onChange={(next) => setGroupItems(group.items, next)}
                    actions={
                      <>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setGroupItems(group.items, group.items)}
                        >
                          {t('custom.fineAll')}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setGroupItems(group.items, [])}
                        >
                          {t('custom.fineNone')}
                        </Button>
                      </>
                    }
                  />
                );
              })}
            </div>
          </Card>
        ) : null}

        <Card title={t('custom.setup')}>
          <div className="flex flex-col gap-6">
            <SegmentedControl<string>
              label={t('custom.questions')}
              options={CUSTOM_QUESTIONS.map((n) => ({ value: String(n), label: String(n) }))}
              value={String(draft.questions)}
              onChange={(value) => update({ questions: Number(value) })}
            />
            <SegmentedControl<string>
              label={t('custom.replays')}
              options={CUSTOM_REPLAYS.map((n) => ({ value: String(n), label: replaysLabel(n) }))}
              value={String(draft.maxReplays)}
              onChange={(value) => update({ maxReplays: value === 'null' ? null : Number(value) })}
            />
            <Switch
              label={t('custom.retryWrong')}
              description={t('custom.retryWrongHint')}
              checked={draft.retryWrong}
              onChange={(retryWrong) => update({ retryWrong })}
            />
            <ToggleChips<PitchedVoice>
              label={t('custom.voices')}
              description={t('custom.voicesHint')}
              options={PITCHED_VOICES.map((v) => ({ value: v, label: t(VOICE_LABEL[v]) }))}
              selected={draft.voices}
              onChange={(voices) => update({ voices })}
            />
            <SegmentedControl<Register>
              label={t('custom.register')}
              options={REGISTERS.map((r) => ({ value: r, label: t(`practice.registers.${r}`) }))}
              value={draft.register}
              onChange={(register) => update({ register })}
            />
          </div>
        </Card>

        {sings ? <Notice tone="info">{t('custom.mic')}</Notice> : null}
        {problem ? <Notice tone="warning">{t(`custom.problems.${problem}`)}</Notice> : null}

        <div className="flex flex-wrap items-center justify-end gap-3">
          {id !== null ? (
            <Button
              variant="ghost"
              icon={<Trash2 />}
              className="mr-auto"
              onClick={() => setConfirmDelete(true)}
            >
              {t('custom.delete')}
            </Button>
          ) : null}
          <Button
            variant="secondary"
            icon={<Save />}
            disabled={problem !== null || saving}
            onClick={() => void save(false)}
          >
            {t('custom.save')}
          </Button>
          <Button
            variant="primary"
            icon={<Play />}
            disabled={problem !== null || saving}
            onClick={() => void save(true)}
          >
            {t('custom.saveStart')}
          </Button>
        </div>
      </div>

      <Dialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title={t('custom.deleteTitle')}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
              {t('custom.cancel')}
            </Button>
            <Button
              variant="danger"
              icon={<Trash2 />}
              onClick={() => {
                if (id === null) return;
                void deleteCustomExercise(id).then(() => {
                  toast({ tone: 'success', message: t('custom.deleted') });
                  void navigate('/ueben');
                });
              }}
            >
              {t('custom.delete')}
            </Button>
          </>
        }
      >
        <p>{t('custom.deleteText', { name: initial.name })}</p>
      </Dialog>
    </>
  );
}

/** Eigene Übung anlegen (`/ueben/eigene/neu`) oder bearbeiten (`/ueben/eigene/:id`). */
export function CustomEditorPage() {
  const { id = 'neu' } = useParams();
  const defaultVoice = useSettings((s) => s.defaultVoice);
  const editId = id === 'neu' ? null : Number(id);
  const record = useLiveQuery(
    async () =>
      editId === null || !Number.isInteger(editId)
        ? null
        : ((await db.customExercises.get(editId)) ?? null),
    [editId],
  );

  if (editId === null) {
    const fresh: CustomDraft = {
      name: '',
      units: [],
      excluded: [],
      questions: 20,
      maxReplays: null,
      retryWrong: true,
      voices: [defaultVoice],
      register: 'normal',
    };
    return <Editor key="neu" initial={fresh} id={null} />;
  }
  if (record === undefined) return <PageFallback />;
  if (record === null) {
    return (
      <>
        <PageHeader title={t('custom.titleEdit')} />
        <Notice tone="warning">{t('custom.notFound')}</Notice>
        <Link to="/ueben" className={`${buttonClasses('secondary')} mt-4`}>
          {t('custom.back')}
        </Link>
      </>
    );
  }
  return <Editor key={editId} initial={draftOf(record)} id={editId} />;
}
