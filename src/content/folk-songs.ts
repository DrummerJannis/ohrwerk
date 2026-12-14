import type { Musical } from '@/audio/plan';
import type { IntervalId } from '@/theory/intervals';

/** Gemeinfreie Melodie-Anfänge als Notendaten (von Ohrwerk selbst notiert). */
export interface FolkSong {
  id: string;
  title: string;
  /** Das Intervall zwischen den ersten beiden verschiedenen Tönen, um das es geht. */
  interval: IntervalId;
  direction: 'up' | 'down';
  /** Herkunft für die Lizenzangabe. */
  origin: string;
  /** MIDI-Tonhöhe und Länge in Schlägen; pitch null = Pause. */
  notes: readonly (readonly [pitch: number | null, beats: number])[];
  tempo: number;
}

// Tonhöhen als MIDI: C4 = 60.
export const FOLK_SONGS: readonly FolkSong[] = [
  {
    id: 'entchen',
    title: 'Alle meine Entchen',
    interval: 'g2',
    direction: 'up',
    origin: 'Volkslied',
    notes: [
      [60, 1],
      [62, 1],
      [64, 1],
      [65, 1],
      [67, 2],
      [67, 2],
      [69, 1],
      [69, 1],
      [69, 1],
      [69, 1],
      [67, 4],
    ],
    tempo: 120,
  },
  {
    id: 'weihnachtsmann',
    title: 'Morgen kommt der Weihnachtsmann',
    interval: 'r5',
    direction: 'up',
    origin: 'Volkslied (Melodie „Ah! vous dirai-je, maman“, 18. Jh.)',
    notes: [
      [60, 1],
      [60, 1],
      [67, 1],
      [67, 1],
      [69, 1],
      [69, 1],
      [67, 2],
    ],
    tempo: 110,
  },
  {
    id: 'tannenbaum',
    title: 'O Tannenbaum',
    interval: 'r4',
    direction: 'up',
    origin: 'Volkslied (Melodie 16. Jh., Text Ernst Anschütz 1824)',
    notes: [
      [62, 1],
      [67, 0.75],
      [67, 0.25],
      [67, 1.5],
      [69, 0.5],
      [71, 0.75],
      [71, 0.25],
      [71, 1.5],
    ],
    tempo: 80,
  },
  {
    id: 'amazing-grace',
    title: 'Amazing Grace',
    interval: 'r4',
    direction: 'up',
    origin: 'Hymne (Text John Newton 1779, Melodie „New Britain“ 1829)',
    notes: [
      [62, 1],
      [67, 2],
      [71, 0.5],
      [67, 0.5],
      [71, 2],
      [69, 1],
      [67, 2],
      [64, 1],
      [62, 2],
    ],
    tempo: 90,
  },
  {
    id: 'saints',
    title: 'Oh When the Saints',
    interval: 'g3',
    direction: 'up',
    origin: 'Spiritual (traditionell)',
    notes: [
      [60, 1],
      [64, 1],
      [65, 1],
      [67, 4],
      [60, 1],
      [64, 1],
      [65, 1],
      [67, 4],
    ],
    tempo: 140,
  },
  {
    id: 'greensleeves',
    title: 'Greensleeves',
    interval: 'k3',
    direction: 'up',
    origin: 'Englisches Volkslied (16. Jh.)',
    notes: [
      [57, 1],
      [60, 2],
      [62, 1],
      [64, 1.5],
      [65, 0.5],
      [64, 1],
      [62, 2],
      [59, 1],
    ],
    tempo: 110,
  },
  {
    id: 'my-bonnie',
    title: 'My Bonnie Lies over the Ocean',
    interval: 'g6',
    direction: 'up',
    origin: 'Schottisches Volkslied (19. Jh.)',
    notes: [
      [62, 1],
      [71, 1.5],
      [69, 0.5],
      [67, 1],
      [69, 1],
      [67, 1],
      [64, 1],
      [62, 1],
      [59, 2],
    ],
    tempo: 110,
  },
  {
    id: 'entertainer',
    title: 'The Entertainer',
    interval: 'k6',
    direction: 'up',
    origin: 'Scott Joplin (1902), gemeinfrei',
    notes: [
      [62, 0.25],
      [63, 0.25],
      [64, 0.25],
      [72, 0.5],
      [64, 0.25],
      [72, 0.5],
      [64, 0.25],
      [72, 1.5],
    ],
    tempo: 76,
  },
  {
    id: 'fuer-elise',
    title: 'Für Elise',
    interval: 'k2',
    direction: 'down',
    origin: 'Ludwig van Beethoven (1810), gemeinfrei',
    notes: [
      [76, 0.5],
      [75, 0.5],
      [76, 0.5],
      [75, 0.5],
      [76, 0.5],
      [71, 0.5],
      [74, 0.5],
      [72, 0.5],
      [69, 1.5],
    ],
    tempo: 80,
  },
  {
    id: 'joy-to-the-world',
    title: 'Joy to the World',
    interval: 'k2',
    direction: 'down',
    origin: 'Weihnachtslied (Melodie nach Händel, Lowell Mason 1839)',
    notes: [
      [74, 1],
      [73, 0.75],
      [71, 0.25],
      [69, 1.5],
      [67, 0.5],
      [66, 1],
      [64, 1],
      [62, 1.5],
    ],
    tempo: 90,
  },
  {
    id: 'mary-lamb',
    title: 'Mary Had a Little Lamb',
    interval: 'g2',
    direction: 'down',
    origin: 'Kinderlied (19. Jh.)',
    notes: [
      [64, 1],
      [62, 1],
      [60, 1],
      [62, 1],
      [64, 1],
      [64, 1],
      [64, 2],
    ],
    tempo: 120,
  },
  {
    id: 'kuckuck',
    title: 'Kuckuck, Kuckuck, ruft’s aus dem Wald',
    interval: 'k3',
    direction: 'down',
    origin: 'Volkslied (Text Hoffmann von Fallersleben 1835)',
    notes: [
      [67, 1],
      [64, 2],
      [67, 1],
      [64, 2],
      [62, 1],
      [60, 1],
      [62, 1],
      [60, 3],
    ],
    tempo: 130,
  },
  {
    id: 'nachtmusik',
    title: 'Eine kleine Nachtmusik',
    interval: 'r4',
    direction: 'down',
    origin: 'Wolfgang Amadeus Mozart (1787), gemeinfrei',
    notes: [
      [67, 1],
      [null, 0.5],
      [62, 0.5],
      [67, 1],
      [null, 0.5],
      [62, 0.5],
      [67, 0.5],
      [62, 0.5],
      [67, 0.5],
      [71, 0.5],
      [74, 2],
    ],
    tempo: 110,
  },
];

export function folkSong(id: string): FolkSong | null {
  return FOLK_SONGS.find((s) => s.id === id) ?? null;
}

/** Melodie als Musik für die Engine. */
export function folkSongMusical(song: FolkSong): Musical {
  const notes: Musical['notes'] = [];
  let beat = 0;
  for (const [pitch, beats] of song.notes) {
    if (pitch !== null) notes.push({ beat, beats, pitch, tag: 'melody' });
    beat += beats;
  }
  return { notes, length: beat };
}
