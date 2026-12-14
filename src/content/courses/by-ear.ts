import { melodyItem } from '@/exercises/by-ear/melody';
import type { CourseDef, UnitDef } from '@/learning/courses/types';

const penta = (length: 2 | 3 | 4 | 5 | 6) => melodyItem('penta', length);

/**
 * Kurs „Nach Gehör spielen“ (KURSE.md 3.9). Phase 6: Einheiten 1–3 (Melodien im Fünftonraum).
 * Volkslieder, Bass, Begleitung und MIDI-Keyboard folgen mit Phase 10.
 */
const UNITS: UnitDef[] = [
  // ── Abschnitt 1: Erste Schritte ──────────────────────────────────────────
  {
    slug: 'einen-ton-nachspielen',
    title: 'Einen Ton nachspielen',
    summary: 'Startton bekannt, zweiten Ton finden.',
    section: 1,
    exercise: 'byEar.melody',
    kind: 'standard',
    newItems: [penta(2)],
    booklet: {
      intro: [
        'Willkommen beim Kurs, um den sich alles dreht: Songs nach Gehör spielen. Alles beginnt mit einem einzigen Ton. Zuerst klingt der Grundakkord der Tonart, dann zwei Töne. Der erste ist auf der Klaviatur markiert, den zweiten suchst du.',
        'Der zweite Ton liegt im Fünftonraum über dem Grundton, also auf den Stufen 2 bis 5 (in C-Dur d, e, f oder g). Jede Taste, die du tippst, klingt und landet im Feld darüber. Mit „Zurück“ (oder der Rücktaste) löschst du sie wieder – Ausprobieren ist ausdrücklich erlaubt. Gewertet wird erst, wenn du „Prüfen“ drückst.',
      ],
      examples: [{ item: penta(2), note: 'in C-Dur, Startton c¹' }],
      tip: 'Sing den Ton leise nach und vergleiche mit dem Startton: Wie weit liegt er darüber – ein kleiner Schritt oder ein Sprung? Dann taste dich heran.',
    },
  },
  {
    slug: 'drei-ton-motive',
    title: 'Drei-Ton-Motive',
    summary: 'Kurze Motive im Fünftonraum.',
    section: 1,
    exercise: 'byEar.melody',
    kind: 'standard',
    newItems: [penta(3)],
    requires: [{ course: 'degrees', unit: 'dreiklangstoene' }],
    booklet: {
      intro: [
        'Jetzt folgen auf den Startton zwei weitere Töne. Die Motive bewegen sich in Schritten und Terzen im Fünftonraum (Stufen 1 bis 5) und beginnen und enden auf einem Ton des Grundakkords: 1, 3 oder 5.',
        'Hier hilft dir, was du in „Tonstufen“ gelernt hast: Hör jeden Ton als Stufe in der Tonart, nicht als einzelnen Abstand. Die 1 klingt nach Zuhause, die 3 hell, die 5 offen.',
      ],
      examples: [{ item: penta(3), note: 'in C-Dur' }],
      tip: 'Merk dir die Melodie als Kontur: rauf, runter, wie weit? Spiel sie dann Ton für Ton und hör nach jedem Ton, ob er passt.',
    },
  },

  // ── Abschnitt 2: Grundlagen ──────────────────────────────────────────────
  {
    slug: 'melodien-fuenftonraum',
    title: 'Melodien im Fünftonraum',
    summary: '4–6 Töne, auch mit schwarzen Tasten.',
    section: 2,
    exercise: 'byEar.melody',
    kind: 'standard',
    newItems: [penta(4), penta(5), penta(6)],
    params: { keys: 3 },
    booklet: {
      intro: [
        'Längere Melodien mit vier bis sechs Tönen, jetzt auch mit Quartsprüngen (etwa von 1 nach 4 oder von 2 nach 5). Die Tonarten werden bunter: bis zu drei Vorzeichen, also auch mit schwarzen Tasten.',
        'So spielen Musiker nach Gehör: den Grundton finden, die Melodie in kleine Stücke teilen, jedes Stück als Stufen hören und auf die Tasten übertragen.',
      ],
      examples: [
        { item: penta(4), note: 'vier Töne' },
        { item: penta(6), note: 'sechs Töne' },
      ],
      tip: 'Hör dir die Melodie zwei- oder dreimal an, bevor du spielst. Sing sie innerlich mit und teile sie in zwei Hälften.',
      confusion:
        'Schritt oder Terz? Ein Schritt geht zur Nachbartaste der Tonleiter, eine Terz springt über eine Taste der Tonleiter hinweg.',
    },
  },
];

export const byEarCourse: CourseDef = {
  id: 'by-ear',
  title: 'Nach Gehör spielen',
  description:
    'Melodien hören und auf der Klaviatur nachspielen – der Weg zu Songs nach Gehör. Volkslieder, Bass und Begleitung folgen.',
  core: true,
  units: UNITS,
};
