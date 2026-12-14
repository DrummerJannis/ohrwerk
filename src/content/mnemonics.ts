import type { IntervalId } from '@/theory/intervals';

/**
 * Vorinstallierte Eselsbrücken: nur Liedtitel, keine Noten oder Audio (Urheberrecht).
 * Zum Anhören gibt es nur gemeinfreie Lieder (`song` verweist auf folk-songs.ts).
 * Gemeint ist jeweils das erste Intervall des bekannten Anfangs bzw. der genannten Stelle.
 */
export interface MnemonicSeed {
  interval: IntervalId;
  direction: 'up' | 'down';
  title: string;
  song?: string;
}

export const MNEMONIC_SEEDS: readonly MnemonicSeed[] = [
  { interval: 'k2', direction: 'up', title: 'Der weiße Hai (Titelmusik)' },
  { interval: 'k2', direction: 'down', title: 'Für Elise', song: 'fuer-elise' },
  { interval: 'k2', direction: 'down', title: 'Joy to the World', song: 'joy-to-the-world' },
  { interval: 'g2', direction: 'up', title: 'Alle meine Entchen', song: 'entchen' },
  { interval: 'g2', direction: 'up', title: 'Happy Birthday' },
  { interval: 'g2', direction: 'down', title: 'Mary Had a Little Lamb', song: 'mary-lamb' },
  { interval: 'g2', direction: 'down', title: 'Yesterday (The Beatles)' },
  { interval: 'k3', direction: 'up', title: 'Greensleeves', song: 'greensleeves' },
  { interval: 'k3', direction: 'up', title: 'Smoke on the Water (Riff)' },
  {
    interval: 'k3',
    direction: 'down',
    title: 'Kuckuck, Kuckuck, ruft’s aus dem Wald',
    song: 'kuckuck',
  },
  { interval: 'k3', direction: 'down', title: 'Hey Jude (The Beatles)' },
  { interval: 'g3', direction: 'up', title: 'Oh When the Saints', song: 'saints' },
  { interval: 'g3', direction: 'up', title: 'Kumbaya' },
  { interval: 'g3', direction: 'down', title: 'Swing Low, Sweet Chariot' },
  { interval: 'g3', direction: 'down', title: 'Summertime (Gershwin)' },
  { interval: 'r4', direction: 'up', title: 'O Tannenbaum', song: 'tannenbaum' },
  { interval: 'r4', direction: 'up', title: 'Amazing Grace', song: 'amazing-grace' },
  { interval: 'r4', direction: 'up', title: 'Treulich geführt (Brautchor, Wagner)' },
  { interval: 'r4', direction: 'down', title: 'Eine kleine Nachtmusik', song: 'nachtmusik' },
  { interval: 'tt', direction: 'up', title: 'Maria (West Side Story)' },
  { interval: 'tt', direction: 'up', title: 'Die Simpsons (Titelmelodie)' },
  {
    interval: 'r5',
    direction: 'up',
    title: 'Morgen kommt der Weihnachtsmann',
    song: 'weihnachtsmann',
  },
  { interval: 'r5', direction: 'up', title: 'Star Wars (Hauptthema)' },
  { interval: 'r5', direction: 'down', title: 'Familie Feuerstein (Titelmelodie)' },
  { interval: 'k6', direction: 'up', title: 'The Entertainer', song: 'entertainer' },
  { interval: 'g6', direction: 'up', title: 'My Bonnie Lies over the Ocean', song: 'my-bonnie' },
  { interval: 'g6', direction: 'up', title: 'Ein Prosit der Gemütlichkeit' },
  { interval: 'g6', direction: 'down', title: 'Nobody Knows the Trouble I’ve Seen' },
  { interval: 'k7', direction: 'up', title: 'Star Trek (Titelmelodie)' },
  { interval: 'k7', direction: 'up', title: 'Somewhere (West Side Story)' },
  { interval: 'g7', direction: 'up', title: 'Take On Me (Refrain)' },
  { interval: 'g7', direction: 'down', title: 'I Love You (Cole Porter)' },
  { interval: 'r8', direction: 'up', title: 'Somewhere Over the Rainbow' },
];
