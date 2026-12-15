import { Piano } from 'lucide-react';
import { t } from '@/content/i18n';
import { useSettings } from '@/state/settings-store';
import { Button, Card, Notice, Select, Switch } from '@/ui/components';
import { useNoteNames } from '@/ui/hooks/useNoteNames';
import { connectMidi, useMidiStore } from './midi-store';

const ALL = 'all';

/**
 * MIDI-Keyboard in den Einstellungen: verbinden, Gerät wählen, Klang an/aus und eine
 * Live-Anzeige zum Ausprobieren. Ohne Web MIDI (Safari, iPhone) gibt es die Karte nicht.
 */
export function MidiCard() {
  const status = useMidiStore((s) => s.status);
  const devices = useMidiStore((s) => s.devices);
  const lastNote = useMidiStore((s) => s.lastNote);
  const device = useSettings((s) => s.midiDevice);
  const sound = useSettings((s) => s.midiSound);
  const { setMidiDevice, setMidiSound } = useSettings.getState();
  const names = useNoteNames();

  if (status === 'unsupported') return null;

  return (
    <Card title={t('settings.midi.title')} description={t('settings.midi.intro')}>
      <div className="flex flex-col gap-5" data-midi-status={status}>
        {status === 'ready' ? (
          <>
            {devices.length === 0 ? (
              <Notice tone="info">{t('settings.midi.noDevice')}</Notice>
            ) : (
              <Select<string>
                label={t('settings.midi.device')}
                options={[
                  { value: ALL, label: t('settings.midi.allDevices') },
                  ...devices.map((d) => ({ value: d.id, label: d.name })),
                ]}
                value={device !== null && devices.some((d) => d.id === device) ? device : ALL}
                onChange={(value) => setMidiDevice(value === ALL ? null : value)}
              />
            )}
            <p className="text-sm" aria-live="polite" data-midi-last={lastNote ?? ''}>
              {lastNote === null
                ? t('settings.midi.tryIt')
                : t('settings.midi.lastNote', { note: names.midi(lastNote) })}
            </p>
            <Switch
              label={t('settings.midi.sound.label')}
              description={t('settings.midi.sound.hint')}
              checked={sound}
              onChange={setMidiSound}
            />
          </>
        ) : (
          <>
            {status === 'denied' ? (
              <Notice tone="warning" title={t('settings.midi.deniedTitle')}>
                {t('settings.midi.denied')}
              </Notice>
            ) : null}
            {status === 'error' ? <Notice tone="danger">{t('settings.midi.failed')}</Notice> : null}
            <div>
              <Button
                variant="secondary"
                disabled={status === 'asking'}
                onClick={() => {
                  void connectMidi();
                }}
              >
                <Piano aria-hidden="true" className="size-5" />
                {status === 'asking' ? t('settings.midi.asking') : t('settings.midi.connect')}
              </Button>
            </div>
          </>
        )}
      </div>
    </Card>
  );
}
