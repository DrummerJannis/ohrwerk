import { scaleItem, scaleItems } from '@/exercises/scales/identify';
import { modeItem, modeItems } from '@/exercises/scales/mode-over-drone';
import { MODES } from '@/exercises/scales/items';
import { scaleFixItem, scaleFixItems } from '@/exercises/scales/wrong-note';
import type { CourseDef, UnitDef } from '@/learning/courses/types';
import type { ScaleId } from '@/theory/scales';
import { ALL_TIMBRES, FINAL_PASS, MASTER_PASS } from './mastery';

const s = (id: ScaleId) => scaleItem(id);
const m = (id: ScaleId) => modeItem(id);

/** Alle Tonleitern, die der Kurs mit `scale.identify` lehrt (für die Abschlusseinheit). */
const ALL_TAUGHT: readonly ScaleId[] = [
  'dur',
  'moll',
  'mollHarmonisch',
  'mollMelodisch',
  'pentaDur',
  'pentaMoll',
  'blues',
  'durBlues',
  'ganzton',
  'chromatisch',
  'htgt',
  'gtht',
  'lydischB7',
  'alteriert',
  'phrygischDur',
  'bebopDur',
  'bebopDominant',
  'dorischB2',
  'lydischUebm',
  'mixolydischB6',
  'lokrisch2',
];

const UNITS: UnitDef[] = [
  // ── Abschnitt 2: Dur, Moll, Pentatonik ───────────────────────────────────
  {
    slug: 'dur-moll',
    title: 'Dur oder Moll?',
    summary: 'Durtonleiter gegen natürliches Moll.',
    section: 2,
    exercise: 'scale.identify',
    kind: 'standard',
    newItems: [s('dur'), s('moll')],
    booklet: {
      intro: [
        'Eine Tonleiter ist eine Treppe aus Ganz- und Halbtonschritten vom Grundton bis zur Oktave. Die Durtonleiter hat ihre Halbtöne zwischen 3–4 und 7–8, natürliches Moll zwischen 2–3 und 5–6.',
        'Dur klingt hell und strebt am Ende kraftvoll zum Grundton (Leitton). Natürliches Moll klingt dunkler und ruhiger; der Schluss ist weicher, weil die 7. Stufe einen Ganzton unter dem Grundton liegt.',
      ],
      examples: [
        { item: s('dur'), note: 'C-Dur: c d e f g a h c' },
        { item: s('moll'), note: 'c-Moll: c d es f g as b c' },
      ],
      tip: 'Hör auf die dritte Stufe: Klingt sie hell (große Terz), ist es Dur. Klingt sie gedrückt (kleine Terz), ist es Moll.',
      confusion:
        'Beginnt Moll nicht auf dem Grundton, kann es wie Dur klingen. Hier startet jede Tonleiter auf ihrem Grundton: Achte auf den Anfang.',
    },
  },
  {
    slug: 'harmonisch-moll',
    title: 'Harmonisch Moll',
    summary: 'Moll mit Leitton: der übermäßige Sekundschritt.',
    section: 2,
    exercise: 'scale.identify',
    kind: 'standard',
    newItems: [s('mollHarmonisch')],
    related: [s('moll')],
    booklet: {
      intro: [
        'Harmonisches Moll ist natürliches Moll mit erhöhter 7. Stufe. So bekommt Moll einen Leitton, der kraftvoll zum Grundton führt.',
        'Zwischen der 6. und 7. Stufe entsteht dadurch ein großer Sprung: eine übermäßige Sekunde (drei Halbtöne). Das klingt orientalisch, nach Flamenco oder Klezmer.',
      ],
      examples: [
        { item: s('mollHarmonisch'), note: 'c d es f g as h c' },
        { item: s('moll'), note: 'zum Vergleich: c d es f g as b c' },
      ],
      tip: 'Achte auf das Ende der Tonleiter: Hörst du kurz vor dem Schluss einen auffälligen, „exotischen“ Sprung? Dann ist es harmonisch Moll.',
      confusion:
        'Natürliches und harmonisches Moll sind bis zur 6. Stufe gleich. Der Unterschied ist allein die 7. Stufe.',
    },
  },
  {
    slug: 'melodisch-moll',
    title: 'Melodisch Moll',
    summary: 'Aufwärts anders als abwärts.',
    section: 2,
    exercise: 'scale.identify',
    kind: 'standard',
    newItems: [s('mollMelodisch')],
    related: [s('moll'), s('mollHarmonisch')],
    params: { direction: 'both' },
    booklet: {
      intro: [
        'Melodisches Moll glättet den Sprung von harmonisch Moll: Aufwärts werden 6. und 7. Stufe erhöht. Oben klingt es dann fast wie Dur, unten bleibt die kleine Terz.',
        'Abwärts nimmt man in der klassischen Lehre wieder natürliches Moll. Deshalb hörst du in dieser Einheit jede Tonleiter auf und ab.',
      ],
      examples: [
        { item: s('mollMelodisch'), note: 'c d es f g a h c – b as g f es d c' },
        { item: s('mollHarmonisch'), note: 'zum Vergleich: harmonisch Moll' },
      ],
      tip: 'Aufwärts: Moll-Anfang, Dur-Ende. Klingt die erste Hälfte dunkel und die zweite hell, ist es melodisch Moll.',
      confusion:
        'Abwärts klingt melodisch Moll wie natürliches Moll. Entscheidend ist der Weg nach oben.',
    },
  },
  {
    slug: 'alle-moll',
    title: 'Alle Mollarten',
    summary: 'Natürlich, harmonisch und melodisch gemischt.',
    section: 2,
    exercise: 'scale.identify',
    kind: 'review',
    newItems: [],
    pool: scaleItems(['moll', 'mollHarmonisch', 'mollMelodisch']),
    params: { direction: 'both' },
    booklet: {
      intro: [
        'Die drei Mollarten gemischt, jeweils auf und ab. Sie unterscheiden sich nur in der 6. und 7. Stufe.',
        'Natürlich: beide klein. Harmonisch: 6 klein, 7 groß (Sprung). Melodisch: beide groß, abwärts wieder natürlich.',
      ],
      examples: [{ item: s('moll') }, { item: s('mollHarmonisch') }, { item: s('mollMelodisch') }],
      tip: 'Hör nur auf den Weg von der 5. Stufe zur Oktave: Halbton, Ganzton, Ganzton (natürlich) … ein Sprung (harmonisch) … oder Ganzton, Ganzton, Halbton wie in Dur (melodisch)?',
      confusion:
        'Harmonisch und melodisch haben beide den Leitton. Nur harmonisch hat den großen Sprung davor.',
    },
  },
  {
    slug: 'pentatonik',
    title: 'Pentatonik',
    summary: 'Fünf Töne, keine Halbtöne: Dur- und Moll-Pentatonik.',
    section: 2,
    exercise: 'scale.identify',
    kind: 'standard',
    newItems: [s('pentaDur'), s('pentaMoll')],
    booklet: {
      intro: [
        'Pentatonische Tonleitern haben nur fünf Töne und keine Halbtonschritte. Darum klingen sie immer „richtig“: Kinderlieder, Volksmusik aus aller Welt und unzählige Gitarrensoli nutzen sie.',
        'Dur-Pentatonik: Dur ohne 4. und 7. Stufe (c d e g a). Moll-Pentatonik: Moll ohne 2. und 6. Stufe (a c d e g), die Grundlage für Blues- und Rock-Solos.',
      ],
      examples: [
        { item: s('pentaDur'), note: 'c d e g a c' },
        { item: s('pentaMoll'), note: 'c es f g b c' },
      ],
      tip: 'Fünf Töne und hörbare Sprünge (kleine Terzen) bedeuten Pentatonik. Heller Anfang: Dur-Pentatonik. Gleich am Anfang ein Terzsprung nach oben: Moll-Pentatonik.',
      confusion:
        'Dur- und Moll-Pentatonik haben dieselben Töne, nur einen anderen Grundton (c-Dur-Pentatonik = a-Moll-Pentatonik).',
    },
  },

  // ── Abschnitt 3: Blues und Kirchentonarten ───────────────────────────────
  {
    slug: 'blues',
    title: 'Blues',
    summary: 'Moll- und Dur-Bluestonleiter mit Blue Note.',
    section: 3,
    exercise: 'scale.identify',
    kind: 'standard',
    newItems: [s('blues'), s('durBlues')],
    booklet: {
      intro: [
        'Die Bluestonleiter ist die Moll-Pentatonik mit einem zusätzlichen Ton: der verminderten Quinte, der „Blue Note“. Sie macht den Klang schräg und ausdrucksstark.',
        'Die Dur-Bluestonleiter ist die Dur-Pentatonik plus kleine Terz. Sie klingt fröhlicher, nach Country, Gospel und Boogie.',
      ],
      examples: [
        { item: s('blues'), note: 'c es f ges g b c' },
        { item: s('durBlues'), note: 'c d es e g a c' },
      ],
      tip: 'Hörst du in der Mitte zwei Halbtöne direkt hintereinander (f ges g), ist es die Moll-Bluestonleiter. Kommen sie früh (d es e), ist es Dur-Blues.',
      confusion:
        'Blues und Moll-Pentatonik unterscheiden sich nur durch die Blue Note. Achte auf den chromatischen Schritt in der Mitte.',
    },
  },
  {
    slug: 'ionisch-mixolydisch',
    title: 'Ionisch oder Mixolydisch?',
    summary: 'Die kleine Septime über einem Orgelpunkt.',
    section: 3,
    exercise: 'scale.modeOverDrone',
    kind: 'standard',
    newItems: [m('ionisch'), m('mixolydisch')],
    booklet: {
      intro: [
        'Kirchentonarten (Modi) hört man am besten über einem Orgelpunkt: Ein tiefer Grundton klingt durchgehend, darüber erklingt die Tonleiter. So spürst du, wie jede Stufe zum Grundton steht.',
        'Ionisch ist die Durtonleiter. Mixolydisch ist Dur mit kleiner Septime: Es klingt bluesig, rockig, nach Folk und Dudelsack.',
      ],
      examples: [
        { item: m('ionisch'), note: 'd e fis g a h cis d' },
        { item: m('mixolydisch'), note: 'd e fis g a h c d' },
      ],
      tip: 'Achte auf den vorletzten Ton aufwärts: Drängt er mit einem Halbton zum Grundton (ionisch) oder ist er ein entspannter Ganzton darunter (mixolydisch)?',
      confusion: 'Bis zur 6. Stufe sind beide gleich. Nur die Septime entscheidet.',
    },
  },
  {
    slug: 'dorisch-aeolisch',
    title: 'Dorisch oder Äolisch?',
    summary: 'Die große Sexte in Moll.',
    section: 3,
    exercise: 'scale.modeOverDrone',
    kind: 'standard',
    newItems: [m('dorisch'), m('aeolisch')],
    booklet: {
      intro: [
        'Äolisch ist natürliches Moll. Dorisch ist Moll mit großer Sexte: Dadurch klingt es heller, cooler, weniger traurig.',
        'Dorisch ist überall: in Funk, Jazz-Modal, Folk und vielen Pop-Songs. Es ist die Moll-Farbe mit einem Hoffnungsschimmer.',
      ],
      examples: [
        { item: m('dorisch'), note: 'd e f g a h c d' },
        { item: m('aeolisch'), note: 'd e f g a b c d' },
      ],
      tip: 'Die Sexte ist der Ton nach der Quinte. Klingt sie hell und „überraschend“, ist es dorisch. Klingt sie wie ein Seufzer abwärts zur Quinte, ist es äolisch.',
      confusion: 'Beide sind Moll. Der einzige Unterschied ist die 6. Stufe.',
    },
  },
  {
    slug: 'lydisch-ionisch',
    title: 'Lydisch oder Ionisch?',
    summary: 'Die übermäßige Quarte in Dur.',
    section: 3,
    exercise: 'scale.modeOverDrone',
    kind: 'standard',
    newItems: [m('lydisch')],
    related: [m('ionisch')],
    booklet: {
      intro: [
        'Lydisch ist Dur mit erhöhter Quarte. Dieser eine Ton macht den Klang schwebend, magisch, fast schwerelos.',
        'Filmkomponisten lieben Lydisch für Flug- und Wunderszenen. Über dem Orgelpunkt reibt sich die ♯4 hell mit dem Grundton.',
      ],
      examples: [
        { item: m('lydisch'), note: 'd e fis gis a h cis d' },
        { item: m('ionisch'), note: 'zum Vergleich: ionisch (Dur)' },
      ],
      tip: 'Die 4. Stufe in Dur will normalerweise nach unten zur Terz. In Lydisch zieht sie nach oben zur Quinte. Hörst du „nach oben gezogen“, ist es lydisch.',
      confusion:
        'Lydisch und Ionisch unterscheiden sich nur in der Quarte. Achte auf die Mitte der Tonleiter.',
    },
  },
  {
    slug: 'phrygisch-aeolisch',
    title: 'Phrygisch oder Äolisch?',
    summary: 'Die kleine Sekunde in Moll.',
    section: 3,
    exercise: 'scale.modeOverDrone',
    kind: 'standard',
    newItems: [m('phrygisch')],
    related: [m('aeolisch')],
    booklet: {
      intro: [
        'Phrygisch ist Moll mit kleiner Sekunde. Gleich der erste Schritt ist ein Halbton: Das klingt spanisch, düster, nach Flamenco oder Metal.',
        'Über dem Orgelpunkt erzeugt die ♭2 eine scharfe Reibung direkt neben dem Grundton.',
      ],
      examples: [
        { item: m('phrygisch'), note: 'd es f g a b c d' },
        { item: m('aeolisch'), note: 'zum Vergleich: äolisch' },
      ],
      tip: 'Hör auf den allerersten Schritt: Halbton = phrygisch, Ganzton = äolisch (oder dorisch).',
      confusion: 'Phrygisch und äolisch sind ab der 3. Stufe gleich. Nur der Anfang zählt.',
    },
  },
  {
    slug: 'alle-modi',
    title: 'Lokrisch und alle Modi',
    summary: 'Alle sieben Kirchentonarten.',
    section: 3,
    exercise: 'scale.modeOverDrone',
    kind: 'standard',
    newItems: [m('lokrisch')],
    related: [m('phrygisch')],
    pool: modeItems([
      'ionisch',
      'dorisch',
      'phrygisch',
      'lydisch',
      'mixolydisch',
      'aeolisch',
      'lokrisch',
    ]),
    booklet: {
      intro: [
        'Lokrisch ist der dunkelste Modus: kleine Sekunde und verminderte Quinte. Über dem Grundton gibt es keine reine Quinte, deshalb fühlt sich nichts stabil an.',
        'Damit kennst du alle sieben Modi. Ordne sie von hell nach dunkel: lydisch, ionisch, mixolydisch, dorisch, äolisch, phrygisch, lokrisch. Jeder Schritt ändert genau einen Ton.',
      ],
      examples: [
        { item: m('lokrisch'), note: 'd es f g as b c d' },
        { item: m('phrygisch'), note: 'zum Vergleich: phrygisch' },
      ],
      tip: 'Erst Dur oder Moll (Terz), dann das Merkmal: ♯4 lydisch, ♭7 mixolydisch, 6 dorisch, ♭2 phrygisch, ♭5 lokrisch.',
      confusion:
        'Lokrisch und phrygisch beginnen beide mit dem Halbton. Lokrisch hat zusätzlich die ♭5: kein Halt in der Mitte.',
    },
  },
  {
    slug: 'falscher-ton',
    title: 'Falscher Ton',
    summary: 'Welcher Ton passt nicht in die Tonleiter?',
    section: 3,
    exercise: 'scale.wrongNote',
    kind: 'standard',
    newItems: scaleFixItems('wrong'),
    params: { scales: ['dur'] },
    booklet: {
      intro: [
        'Eine Durtonleiter erklingt, aber ein Ton ist um einen Halbton verschoben. Finde ihn: die 2., 3., 4., 5., 6. oder 7. Stufe.',
        'Das trainiert dein inneres Bild der Tonleiter. Diese Fähigkeit brauchst du, um falsche Töne beim Musizieren sofort zu bemerken und Melodien sicher aufzuschreiben.',
      ],
      examples: [
        { item: scaleFixItem('wrong', 3), note: 'c d es f g a h c' },
        { item: scaleFixItem('wrong', 7), note: 'c d e f g a b c' },
      ],
      tip: 'Sing die Tonleiter innerlich mit. Wo „stolpert“ deine Stimme? Zähle die Töne mit den Fingern: erster, zweiter, dritter …',
      confusion:
        'Ein falscher Ton verändert auch, wie die Nachbarschritte klingen. Entscheide dich für den Ton, der zuerst falsch klingt.',
    },
  },

  // ── Abschnitt 4: Symmetrische Skalen und Jazz ────────────────────────────
  {
    slug: 'fehlender-ton',
    title: 'Fehlender Ton',
    summary: 'Welcher Ton fehlt in der Tonleiter?',
    section: 4,
    exercise: 'scale.wrongNote',
    kind: 'standard',
    newItems: scaleFixItems('missing'),
    params: { scales: ['dur', 'moll'] },
    booklet: {
      intro: [
        'Jetzt fehlt ein Ton ganz: Die Tonleiter springt über eine Stufe hinweg. Welche Stufe ist ausgelassen?',
        'Zusätzlich kommen natürliche Molltonleitern dazu. Wie bei „Falscher Ton“ bleiben Grundton und Oktave immer stehen.',
      ],
      examples: [
        { item: scaleFixItem('missing', 4), note: 'c d e – g a h c' },
        { item: scaleFixItem('missing', 6), note: 'c d e f g – h c' },
      ],
      tip: 'Achte auf den Sprung: Wo ist der Abstand plötzlich größer als ein Ganzton? Der fehlende Ton liegt genau in dieser Lücke.',
      confusion:
        'Fehlt die 4. Stufe in Dur, klingt der Sprung e–g wie eine kleine Terz. Zähl mit, nach welchem Ton die Lücke kommt.',
    },
  },
  {
    slug: 'ganzton-chromatisch',
    title: 'Ganzton und chromatisch',
    summary: 'Symmetrische Skalen: nur Ganztöne oder nur Halbtöne.',
    section: 4,
    exercise: 'scale.identify',
    kind: 'standard',
    newItems: [s('ganzton'), s('chromatisch')],
    booklet: {
      intro: [
        'Die Ganztonleiter hat sechs Töne im immer gleichen Ganztonabstand. Sie klingt verschwommen, traumartig, typisch für Debussy oder eine Rückblende im Film.',
        'Die chromatische Tonleiter enthält alle zwölf Halbtöne. Sie hat keinen Grundcharakter, sie gleitet einfach.',
      ],
      examples: [
        { item: s('ganzton'), note: 'c d e fis gis b c' },
        { item: s('chromatisch'), note: 'alle zwölf Töne' },
      ],
      tip: 'Nur Halbtöne: chromatisch (viele Töne, kleine Schritte). Nur Ganztöne: Ganztonleiter (wenige Töne, kein Halbton zum Ausruhen).',
      confusion:
        'Die Ganztonleiter wird oft mit Dur verwechselt, weil sie mit c d e beginnt. Danach fehlt aber der Halbton e–f.',
    },
  },
  {
    slug: 'vermindert',
    title: 'Halbton–Ganzton',
    summary: 'Die verminderten Skalen HTGT und GTHT.',
    section: 4,
    exercise: 'scale.identify',
    kind: 'standard',
    newItems: [s('htgt'), s('gtht')],
    booklet: {
      intro: [
        'Die verminderten Tonleitern wechseln Halbton und Ganzton ab, insgesamt acht Töne. HTGT beginnt mit einem Halbton und passt über Dominantseptakkorde mit ♭9. GTHT beginnt mit einem Ganzton und passt über verminderte Akkorde.',
        'Beide klingen spannungsreich und „verwinkelt“, typisch für Jazz-Improvisation und Filmmusik.',
      ],
      examples: [
        { item: s('htgt'), note: 'c des es e fis g a b c' },
        { item: s('gtht'), note: 'c d es f ges as a h c' },
      ],
      tip: 'Hör auf den ersten Schritt: Halbton → HTGT, Ganzton → GTHT. Danach geht es im gleichmäßigen Wechsel weiter.',
      confusion:
        'Beide Skalen haben dieselbe Struktur, nur um einen Schritt verschoben. Nur der Anfang verrät, welche es ist.',
    },
  },
  {
    slug: 'lydisch-b7-alteriert',
    title: 'Lydisch ♭7 und Alteriert',
    summary: 'Jazz-Skalen über Dominantseptakkorden.',
    section: 4,
    exercise: 'scale.identify',
    kind: 'standard',
    newItems: [s('lydischB7'), s('alteriert')],
    booklet: {
      intro: [
        'Lydisch ♭7 (auch lydisch-dominant) ist Dur mit ♯4 und ♭7. Sie klingt hell und schwebend und passt über 7♯11-Akkorde, etwa in der Titelmusik vieler Zeichentrickserien.',
        'Die alterierte Skala hat alles, was über einem Dominantseptakkord Spannung macht: ♭9, ♯9, ♯11, ♭13. Sie klingt dunkel, schräg und voller Reibung.',
      ],
      examples: [
        { item: s('lydischB7'), note: 'c d e fis g a b c' },
        { item: s('alteriert'), note: 'c des dis e fis as b c' },
      ],
      tip: 'Heller Anfang mit großem Ganzton-Schwung: lydisch ♭7. Gleich ein Halbton am Anfang und viel Reibung: alteriert.',
      confusion:
        'Lydisch ♭7 klingt fast wie mixolydisch, nur mit erhöhter Quarte. Achte auf die Mitte der Tonleiter.',
    },
  },
  {
    slug: 'phrygisch-dur-bebop',
    title: 'Phrygisch-Dur und Bebop',
    summary: 'Spanisch-orientalisch und die Bebop-Skalen.',
    section: 4,
    exercise: 'scale.identify',
    kind: 'standard',
    newItems: [s('phrygischDur'), s('bebopDur'), s('bebopDominant')],
    booklet: {
      intro: [
        'Phrygisch-Dur (der 5. Modus von harmonisch Moll) hat ♭2 und große Terz: sehr spanisch, orientalisch, nach Flamenco und Klezmer.',
        'Bebop-Skalen haben acht Töne: Ein chromatischer Durchgangston macht Läufe rhythmisch rund. Bebop-Dur hat zwischen 5 und 6 einen zusätzlichen Ton (♭6), Bebop-Dominant zwischen ♭7 und Oktave (große Septime).',
      ],
      examples: [
        { item: s('phrygischDur'), note: 'c des e f g as b c' },
        { item: s('bebopDur'), note: 'c d e f g as a h c' },
        { item: s('bebopDominant'), note: 'c d e f g a b h c' },
      ],
      tip: 'Halbton am Anfang, dann großer Sprung: phrygisch-Dur. Chromatik in der Mitte: Bebop-Dur. Chromatik ganz oben: Bebop-Dominant.',
      confusion:
        'Bebop-Dur und Bebop-Dominant klingen beide wie Dur mit einem Extra-Ton. Wo der Halbtonschritt liegt, entscheidet.',
    },
  },

  // ── Abschnitt 5: Modi von Melodisch Moll und Abschluss ───────────────────
  {
    slug: 'modi-melodisch-moll',
    title: 'Modi von Melodisch Moll',
    summary: 'Dorisch ♭2, Lydisch übermäßig, Mixolydisch ♭6 und Lokrisch ♮2.',
    section: 5,
    exercise: 'scale.identify',
    kind: 'standard',
    newItems: [s('dorischB2'), s('lydischUebm'), s('mixolydischB6'), s('lokrisch2')],
    booklet: {
      intro: [
        'Wie Dur seine Kirchentonarten hat, hat melodisch Moll eigene Modi. Sie sind die Farbpalette des modernen Jazz.',
        'Dorisch ♭2 (dunkel, phrygisch-dorisch), Lydisch übermäßig (♯4 und ♯5, sehr schwebend), Mixolydisch ♭6 (Dur oben, Moll-Sexte, sehnsüchtig) und Lokrisch ♮2 (halbvermindert, aber mit großer Sekunde, passend zu m7♭5).',
      ],
      examples: [
        { item: s('dorischB2'), note: 'c des es f g a b c' },
        { item: s('lydischUebm'), note: 'c d e fis gis a h c' },
        { item: s('mixolydischB6'), note: 'c d e f g as b c' },
        { item: s('lokrisch2'), note: 'c d es f ges as b c' },
      ],
      tip: 'Bestimme zuerst die Terz (Dur oder Moll), dann das auffälligste Merkmal: ♭2, ♯5, ♭6 oder ♭5.',
      confusion:
        'Mixolydisch ♭6 und Lokrisch ♮2 klingen beide dunkel in der oberen Hälfte. Die Terz trennt sie: groß (Mixolydisch ♭6) oder klein (Lokrisch ♮2).',
    },
  },
  {
    slug: 'alle-skalen',
    title: 'Alle Skalen',
    summary: 'Alles gemischt, auf- oder abwärts.',
    section: 5,
    exercise: 'scale.identify',
    kind: 'review',
    newItems: [],
    pool: scaleItems(ALL_TAUGHT),
    params: { direction: 'random' },
    booklet: {
      intro: [
        'Zum Abschluss alle Tonleitern des Kurses gemischt, zufällig auf- oder abwärts. Melodisch Moll hörst du dabei immer auf und ab.',
        'Gehe beim Hören in Stufen vor: Wie viele Töne? Dur oder Moll? Welches Merkmal sticht heraus?',
      ],
      examples: [
        { item: s('dur') },
        { item: s('mollHarmonisch') },
        { item: s('blues') },
        { item: s('alteriert') },
      ],
      tip: 'Abwärts gespielte Tonleitern erkennst du, indem du sie innerlich umdrehst: Wo liegen die Halbtöne vom Grundton aus gesehen?',
      confusion:
        'Am häufigsten verwechselt: harmonisch Moll und phrygisch-Dur (gleiche Töne, anderer Grundton) sowie die beiden verminderten Skalen.',
    },
  },
];

// ── Abschnitt 6: Meisterschaft (D-128) ─────────────────────────────────────
// Modi ohne Drone als eigene Tonleitern, Fehler in allen Modi, Tempo und alles gemischt.

/** Kirchentonarten, die anders klingen als Dur und natürlich Moll. */
const OWN_MODES: readonly ScaleId[] = [
  'dorisch',
  'phrygisch',
  'lydisch',
  'mixolydisch',
  'lokrisch',
];
const SEVEN_TONE: readonly ScaleId[] = ['dur', 'moll', 'mollHarmonisch', ...OWN_MODES];
const MASTER_POOL = scaleItems([...ALL_TAUGHT, ...OWN_MODES]);

UNITS.push(
  {
    slug: 'modi-ohne-drone',
    title: 'Modi ohne Drone',
    summary: 'Dorisch, phrygisch, lydisch, mixolydisch und lokrisch als Tonleiter erkennen.',
    section: 6,
    exercise: 'scale.identify',
    kind: 'standard',
    newItems: scaleItems(OWN_MODES),
    introGroups: [
      scaleItems(['dorisch', 'mixolydisch', 'lydisch']),
      scaleItems(['phrygisch', 'lokrisch']),
    ],
    related: scaleItems(['dur', 'moll']),
    params: { direction: 'up' },
    passAt: MASTER_PASS,
    booklet: {
      intro: [
        'Über der Drone hast du die Modi an ihrer Farbe erkannt. Jetzt fehlt die Drone: Die Tonleiter läuft einfach vom Grundton hinauf, und du hörst sie neben Dur und Moll.',
        'Dorisch ist Moll mit großer Sexte, phrygisch Moll mit kleiner Sekunde, lydisch Dur mit übermäßiger Quarte, mixolydisch Dur mit kleiner Septime, lokrisch hat dazu eine verminderte Quinte.',
      ],
      examples: OWN_MODES.map((id) => ({ item: s(id) })),
      tip: 'Erst Dur oder Moll? Dann die eine Stufe suchen, die anders ist.',
      confusion:
        'Ohne Drone verrutscht leicht der Grundton. Halte den ersten Ton innerlich fest, bis die Tonleiter fertig ist.',
    },
  },
  {
    slug: 'falscher-ton-modi',
    title: 'Falscher Ton in allen Modi',
    summary: 'Falsche und fehlende Töne in Moll, harmonisch Moll und allen Modi.',
    section: 6,
    exercise: 'scale.wrongNote',
    kind: 'review',
    newItems: [],
    pool: [...scaleFixItems('wrong'), ...scaleFixItems('missing')],
    params: { scales: [...SEVEN_TONE] },
    passAt: MASTER_PASS,
    booklet: {
      intro: [
        'Bisher waren die Fehler in Dur und Moll versteckt. Jetzt erklingen auch harmonisch Moll und alle Modi, und ein Ton ist falsch oder fehlt.',
        'Dafür brauchst du ein sicheres inneres Bild jeder Tonleiter. Genau das hilft beim Spielen nach Gehör: Du merkst sofort, wenn ein Ton nicht passt.',
      ],
      examples: [
        { item: scaleFixItem('wrong', 6) },
        { item: scaleFixItem('missing', 4) },
      ],
      tip: 'Lies zuerst, welche Tonleiter gemeint ist: Der Name steht in der Frage. Dann sing sie innerlich mit.',
      confusion:
        'In harmonisch Moll klingt der Schritt von der 6. zur 7. Stufe schon „falsch“. Er ist aber richtig.',
    },
  },
  {
    slug: 'modi-blitz',
    title: 'Blitzrunde: Modi',
    summary: 'Alle sieben Kirchentonarten über der Drone, schnell erkannt.',
    section: 6,
    exercise: 'scale.modeOverDrone',
    kind: 'review',
    newItems: [],
    pool: modeItems(MODES),
    tempoGoalMs: 2500,
    passAt: MASTER_PASS,
    booklet: {
      intro: [
        'Alle sieben Modi über der Drone, aber jetzt mit Zeitziel: 2,5 Sekunden nach dem Ende. Im Jazz und Pop wechseln Modi schnell, da muss die Farbe sofort sitzen.',
      ],
      examples: [{ item: m('lydisch') }, { item: m('phrygisch') }],
      tip: 'Hell oder dunkel? Lydisch ist am hellsten, lokrisch am dunkelsten. Die anderen liegen dazwischen.',
      confusion:
        'Ionisch und mixolydisch, aeolisch und dorisch sind sich am nächsten. Achte auf Septime bzw. Sexte.',
    },
  },
  {
    slug: 'alle-klangfarben',
    title: 'Alle Skalen auf allen Klängen',
    summary: 'Alle Tonleitern und Modi, auf- oder abwärts, auf allen Klangfarben.',
    section: 6,
    exercise: 'scale.identify',
    kind: 'review',
    newItems: [],
    pool: MASTER_POOL,
    params: { direction: 'random' },
    fixed: { voices: ALL_TIMBRES },
    passAt: MASTER_PASS,
    booklet: {
      intro: [
        'Alle Tonleitern des Kurses und die Modi zusammen, zufällig auf- oder abwärts, als Klavier, E-Piano, Orgel, Sinus und Pad.',
      ],
      examples: [{ item: s('lokrisch') }, { item: s('bebopDominant') }, { item: s('gtht') }],
      tip: 'Zähl kurz die Töne: fünf (Pentatonik), sechs (Blues, Ganzton), sieben, acht (vermindert, Bebop) oder zwölf (chromatisch).',
      confusion:
        'Abwärts gespielt klingen Modi fremd. Dreh sie innerlich um und such den Grundton am Ende.',
    },
  },
  {
    slug: 'meisterrunde',
    title: 'Meisterrunde',
    summary: 'Alle Tonleitern und Modi gemischt, bestanden ab 95 %.',
    section: 6,
    exercise: 'scale.identify',
    kind: 'review',
    newItems: [],
    pool: MASTER_POOL,
    params: { direction: 'random' },
    fixed: { voices: ALL_TIMBRES },
    tempoGoalMs: 3000,
    passAt: FINAL_PASS,
    booklet: {
      intro: [
        'Die letzte Einheit des Kurses: alle Tonleitern und Modi, auf- und abwärts, auf allen Klangfarben. Bestanden ist sie erst bei 95 %.',
        'Wer das schafft, erkennt jede gängige Skala sofort. Halte es mit dem Tagestraining frisch.',
      ],
      examples: [{ item: s('dorisch') }, { item: s('alteriert') }, { item: s('mollMelodisch') }],
      tip: 'Stufenweise vorgehen: Anzahl der Töne, Dur oder Moll, dann das besondere Merkmal.',
      confusion:
        'Die Statistik zeigt dir deine Verwechslungen. Übe sie gezielt mit „Vergleichen“ im Üben-Bereich.',
    },
  },
);

export const scalesCourse: CourseDef = {
  id: 'scales',
  title: 'Tonleitern und Modi',
  description:
    'Dur und die drei Mollarten, Pentatonik und Blues, alle sieben Kirchentonarten über einem Orgelpunkt und Jazz-Skalen bis zu den Modi von melodisch Moll.',
  core: true,
  units: UNITS,
};
