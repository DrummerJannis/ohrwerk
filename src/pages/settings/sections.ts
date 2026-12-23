import type { StringKey } from '@/content/i18n';

/** Ein Bereich der Einstellungsseite: Sprungmarke und Stichwörter für die Suche. */
export interface SettingsSection {
  id: string;
  title: StringKey;
  /** Wörter, unter denen man den Bereich sucht (klein, durch Leerzeichen getrennt). */
  keywords: string;
}

/** Die Bereiche der Einstellungsseite in ihrer Reihenfolge. */
export const SETTINGS_SECTIONS: readonly SettingsSection[] = [
  {
    id: 'lernen',
    title: 'settings.learning',
    keywords:
      'tagesziel lektionen pro tag tagestraining länge minuten automatisch weiter lösung vorspielen heute fürs ohr ton des tages alltag übungszeit erinnerung kalender wecker gewohnheit ansage sprachausgabe',
  },
  {
    id: 'darstellung',
    title: 'settings.appearance',
    keywords:
      'farbschema dunkel hell dunkelmodus system textgröße schriftgröße schrift größer lesen bewegung animationen',
  },
  {
    id: 'notennamen',
    title: 'settings.names',
    keywords:
      'tonnamen deutsch international solmisation do re mi h b oktaven c4 intervallnamen kurz lang tonstufen zahlen moll la-basiert do-basiert stufen funktionstheorie funktionen',
  },
  {
    id: 'klang',
    title: 'settings.sound',
    keywords:
      'klangfarbe klavier instrument kammerton 440 hz stimmung lautstärke leiser lauter musik metronom rückmeldungen',
  },
  {
    id: 'midi',
    title: 'settings.midi.title',
    keywords: 'midi keyboard usb bluetooth klavier anschließen verbinden',
  },
  {
    id: 'rhythmus',
    title: 'settings.rhythm',
    keywords: 'latenz verzögerung tippen tippen messen kopfhörer bluetooth timing',
  },
  {
    id: 'singen',
    title: 'settings.singing',
    keywords: 'mikrofon stimme stimmumfang genauigkeit cent oktave egal gesang',
  },
  {
    id: 'daten',
    title: 'settings.data',
    keywords:
      'backup sichern speichern laden wiederherstellen export csv excel numbers icloud übertragen anderes gerät',
  },
  {
    id: 'mehr',
    title: 'settings.more',
    keywords: 'sound-check über ohrwerk version lizenzen quellen datenschutz',
  },
];

/** Adresse eines Bereichs: Die Seite scrollt beim Öffnen dorthin. */
export function settingsSectionPath(id: string): string {
  return `/einstellungen?bereich=${id}`;
}

/** HTML-Id des Bereichs auf der Seite. */
export function settingsSectionAnchor(id: string): string {
  return `einstellungen-${id}`;
}
