import { t, type StringKey } from '@/content/i18n';
import { Dialog, Kbd } from '../components';

const ROWS: { keys: string[]; label: StringKey }[] = [
  { keys: ['?'], label: 'shortcuts.help' },
  { keys: ['/'], label: 'search.shortcut' },
  { keys: ['Esc'], label: 'shortcuts.close' },
  { keys: ['Tab'], label: 'shortcuts.focusNext' },
  { keys: ['⇧', 'Tab'], label: 'shortcuts.focusPrev' },
  { keys: ['Enter'], label: 'shortcuts.activate' },
  { keys: ['←', '→'], label: 'shortcuts.arrows' },
];

const SESSION_ROWS: { keys: string[]; label: StringKey }[] = [
  { keys: [t('session.spaceKey')], label: 'shortcuts.play' },
  { keys: ['Enter'], label: 'shortcuts.next' },
  { keys: ['1–0', 'Q–P'], label: 'shortcuts.answers' },
  { keys: ['L'], label: 'shortcuts.slower' },
  { keys: ['A'], label: 'shortcuts.arpeggio' },
  { keys: ['G'], label: 'shortcuts.reference' },
  { keys: ['⌫'], label: 'shortcuts.undo' },
];

function Rows({ rows }: { rows: { keys: string[]; label: StringKey }[] }) {
  return (
    <dl className="divide-y-[0.5px] divide-[var(--separator)]">
      {rows.map(({ keys, label }) => (
        <div key={label} className="flex items-center justify-between gap-4 py-2.5">
          <dt className="text-sm">{t(label)}</dt>
          <dd className="flex shrink-0 gap-1">
            {keys.map((k) => (
              <Kbd key={k}>{k}</Kbd>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function ShortcutHelp({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} title={t('shortcuts.title')}>
      <Rows rows={ROWS} />
      <h3 className="mt-5 mb-1 text-sm font-semibold">{t('shortcuts.note')}</h3>
      <Rows rows={SESSION_ROWS} />
    </Dialog>
  );
}
