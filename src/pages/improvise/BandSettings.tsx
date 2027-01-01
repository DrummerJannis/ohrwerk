import { Fragment } from 'react';
import { t } from '@/content/i18n';
import { JAM_TEMPO_BPM, jamKeyRef, jamPlan } from '@/exercises/by-ear/jam';
import { JAM_KEYS, JAM_STYLES, JAM_TEMPOS } from '@/exercises/by-ear/jam-options';
import { tokenLabel } from '@/generators/progression';
import { useSettings } from '@/state/settings-store';
import { SegmentedControl, Select } from '@/ui/components';
import type { NoteNames } from '@/ui/hooks/useNoteNames';
import { DegreeLabel } from './DegreeLabel';

/**
 * Begleitung, Tonart und Tempo der Band: nur bei stiller Band, damit eine Runde in sich stimmt.
 * Improvisieren (D-155) und Echo (D-156) teilen sich die Band und damit diese Einstellungen.
 */
export function BandSettings({
  names,
  harmony,
}: {
  names: NoteNames;
  harmony: Parameters<typeof tokenLabel>[2];
}) {
  const style = useSettings((s) => s.jamStyle);
  const keyChoice = useSettings((s) => s.jamKey);
  const tempo = useSettings((s) => s.jamTempo);
  const plan = jamPlan(style, keyChoice, tempo);
  const tokens = plan.chords.map((c) => c.token);
  // Der Blues nennt jede Stufe einmal, die kurzen Folgen stehen ganz da.
  const shown = tokens.length > 4 ? [...new Set(tokens)] : tokens;

  return (
    <section
      className="flex flex-col gap-5 border-t-[0.5px] border-[var(--separator)] pt-6"
      data-jam-settings=""
    >
      <div className="flex flex-col gap-2">
        <SegmentedControl
          label={t('improvise.style')}
          options={JAM_STYLES.map((value) => ({ value, label: t(`improvise.styles.${value}`) }))}
          value={style}
          onChange={(value) => {
            useSettings.getState().setJamStyle(value);
          }}
        />
        <p className="text-sm text-pretty text-muted" data-jam-style-text="">
          {t(`improvise.styleText.${style}`)}{' '}
          {/* Der Strich bleibt beim Akkord davor, umbrochen wird erst danach. */}
          {shown.map((token, i) => (
            <Fragment key={`${String(i)}${token}`}>
              {i > 0 ? '\u00a0– ' : null}
              <DegreeLabel label={tokenLabel(plan.key, token, harmony)} />
            </Fragment>
          ))}
          .
        </p>
      </div>
      <Select
        label={t('improvise.key')}
        options={JAM_KEYS.map((value) => ({
          value,
          label: names.key(jamKeyRef(style, value)),
        }))}
        value={keyChoice}
        onChange={(value) => {
          useSettings.getState().setJamKey(value);
        }}
      />
      <div className="flex flex-col gap-2">
        <SegmentedControl
          label={t('improvise.tempo')}
          options={JAM_TEMPOS.map((value) => ({ value, label: t(`improvise.tempos.${value}`) }))}
          value={tempo}
          onChange={(value) => {
            useSettings.getState().setJamTempo(value);
          }}
        />
        <p className="text-sm text-pretty text-muted">
          {t('improvise.tempoText', { bpm: JAM_TEMPO_BPM[tempo] })}
        </p>
      </div>
    </section>
  );
}
