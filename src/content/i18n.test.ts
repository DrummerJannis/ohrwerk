import { describe, expect, it } from 'vitest';
import { t } from './i18n';

describe('t()', () => {
  it('liefert Texte über verschachtelte Schlüssel', () => {
    expect(t('settings.theme.dark')).toBe('Dunkel');
  });

  it('setzt Platzhalter ein und formatiert Zahlen deutsch', () => {
    expect(t('about.version', { version: '1.2.0', date: '14.12.2026' })).toBe(
      'Version 1.2.0 vom 14.12.2026',
    );
    expect(t('common.percent', { value: 1250.5 })).toBe('1.250,5 %');
  });

  it('lässt unbekannte Platzhalter stehen', () => {
    expect(t('about.version', { version: '1' })).toBe('Version 1 vom {date}');
  });
});
