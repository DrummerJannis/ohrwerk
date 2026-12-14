import { t, type StringKey } from '@/content/i18n';
import { Dialog, Kbd } from '../components';

const ROWS: { keys: string[]; label: StringKey }[] = [
  { keys: ['?'], label: 'shortcuts.help' },
  { keys: ['Esc'], label: 'shortcuts.close' },
  { keys: ['Tab'], label: 'shortcuts.focusNext' },
  { keys: ['⇧', 'Tab'], label: 'shortcuts.focusPrev' },
  { keys: ['Enter'], label: 'shortcuts.activate' },
  { keys: ['←', '→'], label: 'shortcuts.arrows' },
];

export function ShortcutHelp({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} title={t('shortcuts.title')}>
      <dl className="divide-y divide-border">
        {ROWS.map(({ keys, label }) => (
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
      <p className="mt-4 text-sm text-muted">{t('shortcuts.note')}</p>
    </Dialog>
  );
}
