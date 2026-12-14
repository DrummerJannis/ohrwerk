import { absoluteItem } from '@/exercises/pitch/absolute';
import type { CourseDef, SectionNumber, UnitDef } from '@/learning/courses/types';

/**
 * Zusatzkurs „Absolutes Gehör“ (KURSE.md, 3.3): Tonklassen ohne Referenz erkennen.
 * Ein neuer Ton kommt erst dazu, wenn die bisherigen zu 90 % sitzen (Meilenstein).
 */
const FIXED = { register: 'narrow', voices: ['piano'] } as const;
const PASS = { milestone: 0.9 };

interface Step {
  slug: string;
  title: string;
  pcs: number[];
  name: string;
  section: SectionNumber;
  intro: string;
  tip: string;
  confusion: string;
}

const STEPS: Step[] = [
  {
    slug: 'zwei-toene',
    title: 'Zwei Töne',
    pcs: [0, 7],
    name: 'C und G',
    section: 2,
    intro:
      'Du lernst C und G zu erkennen, ohne Vergleichston. Vor jeder Frage laufen ein paar schnelle, zufällige Töne durch. Sie sollen dein Ohr „löschen“, damit du nicht vom letzten Ton aus rechnest.',
    tip: 'Achte auf den Charakter: Viele empfinden C als schlicht und gerade, G als heller und offener. Such dir dein eigenes Bild.',
    confusion:
      'Am Anfang ist Raten normal. Absolutes Gehör lernt man als Erwachsener langsam. Kleine Schritte und tägliches Üben helfen am meisten.',
  },
  {
    slug: 'drei-toene',
    title: 'Drei Töne',
    pcs: [4],
    name: 'E',
    section: 2,
    intro: 'Zu C und G kommt das E. Damit hast du die drei Töne des C-Dur-Akkords.',
    tip: 'E liegt zwischen C und G. Wenn du schwankst, frag dich: Klingt es eher nach C, eher nach G oder nach keinem von beiden?',
    confusion: 'E und G verwechseln viele am Anfang, weil beide „hell“ wirken.',
  },
  {
    slug: 'vier-toene',
    title: 'Vier Töne',
    pcs: [9],
    name: 'A',
    section: 3,
    intro: 'Neu ist das A, der Stimmton, nach dem sich ganze Orchester richten (440 Hz).',
    tip: 'Wer ein Instrument stimmt, kennt das A schon. Denk an den Ton, der vor einem Konzert erklingt.',
    confusion: 'A und G liegen nur einen Ganzton auseinander. Hör länger hin, bevor du antwortest.',
  },
  {
    slug: 'fuenf-toene',
    title: 'Fünf Töne',
    pcs: [2],
    name: 'D',
    section: 3,
    intro: 'Das D kommt dazu. Jetzt sind fünf der sieben weißen Tasten dabei.',
    tip: 'D liegt direkt über C. Vergleich es im Kopf mit deinem C-Bild: ein bisschen heller, etwas „unruhiger“.',
    confusion: 'D und E sowie C und D werden gern verwechselt.',
  },
  {
    slug: 'sechs-toene',
    title: 'Sechs Töne',
    pcs: [5],
    name: 'F',
    section: 3,
    intro: 'Neu ist das F, direkt über dem E.',
    tip: 'Viele empfinden F als weich und warm. Prüf, ob das für dich auch so ist.',
    confusion:
      'E und F liegen nur einen Halbton auseinander. Das ist der schwierigste Nachbar unter den weißen Tasten.',
  },
  {
    slug: 'sieben-toene',
    title: 'Sieben Töne',
    pcs: [11],
    name: 'H',
    section: 4,
    intro: 'Mit dem H sind alle weißen Tasten komplett: C, D, E, F, G, A, H.',
    tip: 'H strebt zum C hinauf. Viele hören darin eine leichte Spannung.',
    confusion: 'H und C liegen einen Halbton auseinander und werden oft vertauscht.',
  },
  {
    slug: 'acht-toene',
    title: 'Acht Töne',
    pcs: [10],
    name: 'B',
    section: 4,
    intro: 'Die erste schwarze Taste: das B (im Englischen B♭), einen Halbton unter dem H.',
    tip: 'B klingt neben H oft dunkler und runder.',
    confusion: 'B und H, B und A: Die Nachbarn sind jetzt besonders eng.',
  },
  {
    slug: 'neun-toene',
    title: 'Neun Töne',
    pcs: [6],
    name: 'Fis',
    section: 4,
    intro: 'Neu ist Fis, genau in der Mitte zwischen C und dem nächsten C (der Tritonus).',
    tip: 'Fis ist vom C am weitesten entfernt und klingt im Vergleich oft fremd und schillernd.',
    confusion: 'Fis wird gern mit F oder G verwechselt.',
  },
  {
    slug: 'zehn-toene',
    title: 'Zehn Töne',
    pcs: [3],
    name: 'Es',
    section: 5,
    intro: 'Das Es kommt dazu, einen Halbton unter dem E.',
    tip: 'Es ist der Grundton von Es-Dur, der Tonart vieler Blasmusik-Stücke.',
    confusion: 'Es, E und D liegen dicht beieinander.',
  },
  {
    slug: 'elf-toene',
    title: 'Elf Töne',
    pcs: [1],
    name: 'Cis',
    section: 5,
    intro: 'Neu ist Cis, einen Halbton über dem C.',
    tip: 'Cis und C: der kleinstmögliche Unterschied direkt neben deinem ersten Ton.',
    confusion: 'Cis wird gern mit C oder D verwechselt.',
  },
  {
    slug: 'alle-zwoelf',
    title: 'Alle zwölf',
    pcs: [8],
    name: 'Gis',
    section: 5,
    intro: 'Mit Gis sind alle zwölf Töne dabei. Ab jetzt kann jeder Ton kommen.',
    tip: 'Bei zwölf Möglichkeiten ist ein Halbton daneben schon ein guter Treffer. Die Statistik zeigt dir, welche Töne noch wackeln.',
    confusion: 'Gis liegt zwischen G und A und wird mit beiden verwechselt.',
  },
];

const known: number[] = [];
const UNITS: UnitDef[] = STEPS.map((step) => {
  known.push(...step.pcs);
  return {
    slug: step.slug,
    title: step.title,
    summary: `Neu: ${step.name}. Erkennen ohne Vergleichston.`,
    section: step.section,
    exercise: 'pitch.absolute',
    kind: 'standard',
    newItems: step.pcs.map(absoluteItem),
    fixed: FIXED,
    passAt: PASS,
    booklet: {
      intro: [step.intro],
      examples: [...known].sort((a, b) => a - b).map((pc) => ({ item: absoluteItem(pc) })),
      tip: step.tip,
      confusion: step.confusion,
    },
  };
});

UNITS.push({
  slug: 'klangfarben-lagen',
  title: 'Andere Klangfarben und Lagen',
  summary: 'Alle zwölf Töne auf allen Klangfarben und in allen Oktaven.',
  section: 5,
  exercise: 'pitch.absolute',
  kind: 'review',
  newItems: [],
  fixed: { register: 'wide', voices: ['piano', 'epiano', 'organ', 'sine', 'pad'] },
  passAt: PASS,
  booklet: {
    intro: [
      'Bisher kamen alle Töne vom Klavier in der Mitte der Klaviatur. Jetzt erklingen sie auch als E-Piano, Orgel, Sinus und Pad, tief im Bass und hoch oben.',
      'Ein C bleibt ein C, egal ob es tief brummt oder hoch pfeift. Genau das unterscheidet absolutes Gehör vom Wiedererkennen eines einzelnen Klangs.',
    ],
    examples: [0, 4, 7, 9].map((pc) => ({ item: absoluteItem(pc) })),
    tip: 'Hör durch die Klangfarbe hindurch: Welcher Ton steckt darin?',
    confusion:
      'Sehr tiefe und sehr hohe Töne sind schwerer. Fehler eine Oktave daneben gibt es hier nicht: Nur die Tonklasse zählt.',
  },
});

export const absoluteCourse: CourseDef = {
  id: 'absolute',
  title: 'Absolutes Gehör',
  description:
    'Zusatzkurs: Töne ohne Vergleichston benennen, einen nach dem anderen. Neue Töne kommen erst, wenn die bisherigen zu 90 % sitzen.',
  core: false,
  units: UNITS,
};
