import { Play, Repeat, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { t } from '@/content/i18n';
import {
  Button,
  Card,
  Dialog,
  IconButton,
  Kbd,
  Notice,
  ProgressBar,
  SegmentedControl,
  Select,
  Slider,
  Switch,
  toast,
} from '@/ui/components';
import { PageHeader } from '@/ui/layout/PageHeader';
import { Notation } from '@/ui/notation/Notation';
import { noteScore, rhythmScore } from '@/theory/notation';

const SAMPLE_RHYTHM = rhythmScore({
  meter: '4/4',
  bars: [
    ['q', '88', 't888', '81616'],
    ['q.8', '8.16', '88~'],
    ['q', 'q5', '16r161616', 'qr'],
    ['8q8', 'h'],
  ],
});
const SAMPLE_COMPOUND = rhythmScore({
  meter: '6/8',
  bars: [
    ['c.q8', 'c.888'],
    ['c.8.168', 'c.q.'],
  ],
});
const SAMPLE_TREBLE = noteScore('treble', 84);
const SAMPLE_BASS = noteScore('bass', 36);

const SWATCHES = [
  ['canvas', 'bg-canvas'],
  ['surface', 'bg-surface'],
  ['surface-2', 'bg-surface-2'],
  ['surface-3', 'bg-surface-3'],
  ['accent', 'bg-accent'],
  ['success', 'bg-success'],
  ['danger', 'bg-danger'],
  ['warning', 'bg-warning'],
] as const;

type Sample = 'a' | 'b' | 'c';

/** Übersicht aller Bedienelemente – Referenz für Gestaltung und Barrierefreiheit. */
export function DesignPage() {
  const [segment, setSegment] = useState<Sample>('a');
  const [selected, setSelected] = useState<Sample>('b');
  const [switchOn, setSwitchOn] = useState(true);
  const [slider, setSlider] = useState(60);
  const [dialogOpen, setDialogOpen] = useState(false);

  const sampleOptions = (['a', 'b', 'c'] as const).map((value) => ({
    value,
    label: t(`design.sampleOptions.${value}`),
  }));

  return (
    <>
      <PageHeader title={t('design.title')} intro={t('design.intro')} />
      <div className="flex flex-col gap-4">
        <Card title={t('design.colors')}>
          {/* So viele Spalten, wie Namen wie „surface-2“ nebeneinander Platz haben. */}
          <ul className="grid grid-cols-[repeat(auto-fit,minmax(4.25rem,1fr))] gap-3">
            {SWATCHES.map(([name, cls]) => (
              <li key={name} className="flex flex-col items-center gap-1.5">
                <span className={`block size-12 rounded-control border border-border ${cls}`} />
                <span className="text-xs text-muted">{name}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card title={t('design.notation')}>
          <div className="flex flex-col gap-4">
            <Notation score={SAMPLE_RHYTHM} label={t('design.notationRhythm')} />
            <Notation score={SAMPLE_COMPOUND} label={t('design.notationRhythm')} />
            <div className="flex flex-wrap gap-4">
              <Notation score={SAMPLE_TREBLE} label={t('design.notationTreble')} width={140} />
              <Notation score={SAMPLE_BASS} label={t('design.notationBass')} width={140} />
            </div>
          </div>
        </Card>

        <Card title={t('design.buttons')}>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" icon={<Play />}>
              {t('design.primary')}
            </Button>
            <Button>{t('design.secondary')}</Button>
            <Button variant="ghost">{t('design.ghost')}</Button>
            <Button variant="danger">{t('design.danger')}</Button>
            <Button disabled>{t('design.disabled')}</Button>
            <IconButton label={t('design.iconLabel')} icon={<Play />} variant="primary" size="lg" />
            <IconButton label={t('design.iconLabel')} icon={<Repeat />} variant="secondary" />
            <IconButton label={t('design.iconLabel')} icon={<Volume2 />} />
          </div>
        </Card>

        <Card title={t('design.controls')}>
          <div className="flex flex-col gap-6">
            <SegmentedControl
              label={t('design.sampleSegmented')}
              options={sampleOptions}
              value={segment}
              onChange={setSegment}
            />
            <Select
              label={t('design.sampleSelect')}
              options={sampleOptions}
              value={selected}
              onChange={setSelected}
            />
            <Switch label={t('design.sampleSwitch')} checked={switchOn} onChange={setSwitchOn} />
            <Slider
              label={t('design.sampleSlider')}
              value={slider}
              min={0}
              max={100}
              step={5}
              onChange={setSlider}
              formatValue={(v) => t('common.percent', { value: v })}
            />
            <div className="flex flex-wrap gap-3">
              <Button onClick={() => setDialogOpen(true)}>{t('design.openDialog')}</Button>
              <Button onClick={() => toast(t('design.toastText'))}>{t('design.showToast')}</Button>
            </div>
          </div>
        </Card>

        <Card title={t('design.feedback')}>
          <div className="flex flex-col gap-3">
            <Notice tone="success" title={t('design.correct')}>
              große Terz
            </Notice>
            <Notice tone="danger" title={t('design.wrong')}>
              kleine Terz → große Terz
            </Notice>
            <Notice tone="info" title={t('design.hint')}>
              {t('design.toastText')}
            </Notice>
          </div>
        </Card>

        <Card title={t('design.progress')}>
          <ProgressBar value={7} max={20} label={t('design.progressLabel')} valueText="7 / 20" />
        </Card>

        <Card title={t('design.keyboard')}>
          <p className="flex flex-wrap items-center gap-2 text-sm">
            <Kbd>?</Kbd> {t('shortcuts.help')}
          </p>
        </Card>
      </div>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title={t('design.dialogTitle')}
        footer={
          <Button variant="primary" onClick={() => setDialogOpen(false)}>
            {t('common.close')}
          </Button>
        }
      >
        <p className="text-sm">{t('design.dialogText')}</p>
      </Dialog>
    </>
  );
}
