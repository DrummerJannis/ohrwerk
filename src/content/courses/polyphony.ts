import { countItem } from '@/exercises/poly/count';
import { middleItem } from '@/exercises/poly/middle-voice';
import { motionItem, motionSequenceItem } from '@/exercises/poly/motion';
import { partItem } from '@/exercises/poly/which-voice';
import type { CourseDef, UnitDef } from '@/learning/courses/types';

const motions = [motionItem('parallel'), motionItem('contrary'), motionItem('oblique')];

/**
 * Zusatzkurs „Mehrstimmiges Hören“ (KURSE.md, 3.13): Töne in einem Klang zählen, Stimmen
 * verfolgen und eine Stimme aus dem Satz heraushören.
 */
const UNITS: UnitDef[] = [
  {
    slug: 'wie-viele-2-3',
    title: 'Wie viele Töne? (2–3)',
    summary: 'Zwei oder drei Töne in einem Klang zählen.',
    section: 3,
    exercise: 'poly.count',
    kind: 'standard',
    newItems: [countItem(2), countItem(3)],
    booklet: {
      intro: [
        'Ein Klang besteht aus mehreren Tönen, die gleichzeitig erklingen. Das Ohr verschmilzt sie gern zu einem Ganzen. Hier lernst du, wieder auseinanderzuhören, was darin steckt.',
        'Zuerst sind es zwei oder drei Töne, jeweils mindestens eine kleine Terz voneinander entfernt und ohne Oktavverdopplung. Nach deiner Antwort erklingen die Töne einzeln von unten nach oben und dann noch einmal zusammen.',
      ],
      examples: [
        { item: countItem(2), note: 'c¹ und g¹' },
        { item: countItem(3), note: 'c¹, e¹ und g¹' },
      ],
      tip: 'Hör zuerst auf den tiefsten Ton, dann auf den höchsten. Ist dazwischen noch etwas? Wie beim Schlagzeug: Erst Bassdrum, dann Becken, dann prüfen, ob noch die Snare dabei ist.',
      confusion:
        'Zwei Töne im Quintabstand verschmelzen besonders gut und klingen dann fast wie einer. Ein voller, „hohler“ Klang ist oft eine Quinte aus zwei Tönen.',
    },
  },
  {
    slug: 'stimmbewegung',
    title: 'Wie bewegen sich die Stimmen?',
    summary: 'Zwei Stimmen: parallel, gegenläufig oder seitwärts.',
    section: 3,
    exercise: 'poly.motion',
    kind: 'standard',
    newItems: motions,
    booklet: {
      intro: [
        'Zwei Stimmen klingen zusammen, dann gehen beide zum nächsten Zusammenklang. Dabei gibt es drei Möglichkeiten:',
        'Parallel: Beide gehen in dieselbe Richtung, im gleichen Abstand (meist Terzen oder Sexten). Gegenläufig: Eine geht hinauf, die andere hinunter. Seitwärts: Eine Stimme bleibt liegen, die andere bewegt sich.',
      ],
      examples: [
        { item: motionItem('parallel'), note: 'beide einen Schritt hinauf' },
        { item: motionItem('contrary'), note: 'unten hinunter, oben hinauf' },
        { item: motionItem('oblique'), note: 'unten liegen, oben hinauf' },
      ],
      tip: 'Hör zuerst nur auf die obere Stimme und merk dir die Richtung. Beim nächsten Hören achte auf die untere. Dann vergleichst du.',
      confusion:
        'Gegenläufig und seitwärts werden oft verwechselt: Wenn eine Stimme nur einen kleinen Schritt macht, klingt sie fast liegend. Liegt sie wirklich still, ist es seitwärts.',
    },
  },
  {
    slug: 'wie-viele-4-6',
    title: 'Wie viele Töne? (4–6)',
    summary: 'Dichte Klänge mit vier bis sechs Tönen zählen.',
    section: 4,
    exercise: 'poly.count',
    kind: 'standard',
    newItems: [countItem(4), countItem(5), countItem(6)],
    booklet: {
      intro: [
        'Jetzt wird es voller: vier, fünf oder sechs Töne gleichzeitig. Solche Klänge kennst du aus Jazz-Akkorden, Orgel und Chor.',
        'Zählen klappt hier nicht mehr auf einen Blick. Geh den Klang in Gedanken von unten nach oben durch, wie eine Treppe.',
      ],
      examples: [
        { item: countItem(4), note: 'c, g, e¹, h¹' },
        { item: countItem(5), note: 'c, g, d¹, a¹, e²' },
        { item: countItem(6), note: 'c, g, e¹, h¹, d², fis²' },
      ],
      tip: 'Sing die Töne leise nach, vom tiefsten aus. Jeder Ton, den du findest, ist einer mehr.',
      confusion:
        'Fünf und sechs Töne liegen nah beieinander. Wer bei dichten Klängen eins zu wenig zählt, überhört meist einen Ton in der Mitte.',
    },
  },
  {
    slug: 'welche-stimme',
    title: 'Welche Stimme bewegt sich?',
    summary: 'Vierstimmiger Satz: Sopran, Alt, Tenor oder Bass?',
    section: 4,
    exercise: 'poly.whichVoice',
    kind: 'standard',
    newItems: [partItem('s'), partItem('a'), partItem('t'), partItem('b')],
    introGroups: [
      [partItem('s'), partItem('b')],
      [partItem('a'), partItem('t')],
    ],
    booklet: {
      intro: [
        'Im vierstimmigen Satz singen vier Stimmen: Sopran (oben), Alt, Tenor und Bass (unten). So klingen Choräle, Chorsätze und viele Klavierbegleitungen.',
        'Du hörst zwei Akkorde. Genau eine Stimme bewegt sich, die anderen drei bleiben liegen. Welche ist es? Zuerst übst du die Außenstimmen Sopran und Bass, dann Alt und Tenor.',
      ],
      examples: [
        { item: partItem('s'), note: 'e¹ → f¹' },
        { item: partItem('a'), note: 'c¹ → d¹' },
        { item: partItem('t'), note: 'g → a' },
        { item: partItem('b'), note: 'c → d' },
      ],
      tip: 'Sopran und Bass hört man am leichtesten. Hat sich keiner von beiden bewegt, ist es Alt oder Tenor. Dann hilft die Frage: eher hoch in der Mitte (Alt) oder eher tief (Tenor)?',
      confusion:
        'Alt und Tenor liegen dicht beieinander und werden am häufigsten verwechselt. Nach der Antwort erklingt die bewegte Stimme noch einmal allein.',
    },
  },
  {
    slug: 'mittelstimme',
    title: 'Die Mittelstimme',
    summary: 'In drei Stimmen die mittlere heraushören: hinauf, hinunter oder liegen?',
    section: 4,
    exercise: 'poly.middleVoice',
    kind: 'standard',
    newItems: [middleItem('up'), middleItem('same'), middleItem('down')],
    booklet: {
      intro: [
        'Die mittlere Stimme ist am schwersten zu hören, weil oben und unten mehr auffällt. Genau das übst du hier.',
        'Drei Stimmen, zwei Akkorde. Die Außenstimmen bewegen sich und lenken ab. Du achtest nur auf die Mitte: Geht sie hinauf, hinunter oder bleibt sie liegen?',
      ],
      examples: [
        { item: middleItem('up'), note: 'e¹ → f¹' },
        { item: middleItem('same'), note: 'e¹ bleibt' },
        { item: middleItem('down'), note: 'e¹ → d¹' },
      ],
      tip: 'Sing beim ersten Akkord den mittleren Ton leise mit und halte ihn. Passt er noch in den zweiten Akkord, ist er liegen geblieben. Sonst merkst du, in welche Richtung du ausweichen musst.',
      confusion:
        'Bewegt sich die Oberstimme hinauf, hört man das schnell auch in die Mitte hinein. Lass dich von den Außenstimmen nicht mitziehen.',
    },
  },
  {
    slug: 'aussenstimmen',
    title: 'Außenstimmen im Satz',
    summary: 'Sopran oder Bass – während sich auch eine Mittelstimme bewegt.',
    section: 5,
    exercise: 'poly.whichVoice',
    kind: 'review',
    newItems: [],
    pool: [partItem('s'), partItem('b')],
    params: { inner: 'move' },
    booklet: {
      intro: [
        'Im echten Satz bewegt sich selten nur eine Stimme. Hier geht jedes Mal auch eine Mittelstimme (Alt oder Tenor) mit. Gefragt ist nur: Hat sich der Sopran oder der Bass bewegt?',
        'Das ist die Grundlage für Melodie- und Bassdiktate in der Aufnahmeprüfung: Die Außenstimmen trägt das Ohr, die Mitte füllt auf.',
      ],
      examples: [
        { item: partItem('s'), note: 'Sopran bewegt sich' },
        { item: partItem('b'), note: 'Bass bewegt sich' },
      ],
      tip: 'Richte das Ohr abwechselnd ganz nach oben und ganz nach unten. Die Bewegung in der Mitte ist nur Beiwerk.',
      confusion:
        'Eine Tenorbewegung klingt leicht wie eine Bassbewegung, eine Altbewegung wie eine im Sopran. Die Lösung nennt dir beide bewegten Stimmen.',
    },
  },
  {
    slug: 'zweistimmige-saetze',
    title: 'Zweistimmige Sätze',
    summary: 'Beide Stimmen über mehrere Schritte verfolgen.',
    section: 5,
    exercise: 'poly.motion',
    kind: 'standard',
    newItems: [motionSequenceItem(2), motionSequenceItem(3), motionSequenceItem(4)],
    milestoneReplays: 2,
    booklet: {
      intro: [
        'Jetzt folgen drei bis fünf Zusammenklänge aufeinander. Du benennst jede Bewegung der Reihe nach: parallel, gegenläufig oder seitwärts.',
        'So hörst du einen zweistimmigen Satz als Ganzes, wie bei Bach-Inventionen oder einer Melodie mit Bassstimme.',
      ],
      examples: [
        { item: motionSequenceItem(2), note: 'gegenläufig, parallel' },
        { item: motionSequenceItem(3), note: 'gegenläufig, parallel, seitwärts' },
      ],
      tip: 'Verfolge beim ersten Hören nur die Oberstimme, beim zweiten nur die Unterstimme. Schreib dir die Richtungen als Pfeile auf.',
      confusion:
        'Nach einer Gegenbewegung kommt oft eine Parallelbewegung. Rate nicht nach Muster, sondern hör jeden Schritt einzeln.',
    },
  },
];

export const polyphonyCourse: CourseDef = {
  id: 'polyphony',
  title: 'Mehrstimmiges Hören',
  description:
    'Zusatzkurs: Töne in einem Klang zählen, Stimmbewegungen erkennen und einzelne Stimmen aus dem Satz heraushören.',
  core: false,
  units: UNITS,
};
