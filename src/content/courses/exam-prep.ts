import type { ExamPart } from '@/learning/exam';
import type { CourseDef, CourseId, UnitDef, UnitRef } from '@/learning/courses/types';
import { CLASSICAL_EXAM, EXAM_PARTS, JAZZ_EXAM } from '../exams';
import { byEarCourse } from './by-ear';
import { chordsCourse } from './chords';
import { degreesCourse } from './degrees';
import { harmonyCourse } from './harmony';
import { intervalsCourse } from './intervals';
import { melodyCourse } from './melody';
import { pitchCourse } from './pitch';
import { rhythmCourse } from './rhythm';
import { scalesCourse } from './scales';
import { singingCourse } from './singing';
import { theoryCourse } from './theory';

export const EXAM_PREP_ID: CourseId = 'pruefung';

/** Die Kernkurse, die vor der Prüfungsvorbereitung bis Abschnitt 4 reichen sollen. */
const CORE_COURSES: readonly CourseDef[] = [
  intervalsCourse,
  pitchCourse,
  theoryCourse,
  chordsCourse,
  scalesCourse,
  degreesCourse,
  harmonyCourse,
  byEarCourse,
  rhythmCourse,
  melodyCourse,
  singingCourse,
];

/**
 * „In Abschnitt 4 angekommen“ heißt: Die letzte Einheit aus Abschnitt 1–3 ist abgeschlossen
 * (auch per Springen oder Einstufungstest). Kurse, die erst in Abschnitt 4 beginnen, zählen nicht.
 */
export function sectionFourRefs(courses: readonly CourseDef[] = CORE_COURSES): UnitRef[] {
  return courses.flatMap((course) => {
    const last = course.units.filter((u) => u.section <= 3).at(-1);
    return last ? [{ course: course.id, unit: last.slug }] : [];
  });
}

/** Ein Teil mit anderer Kennung, anderem Titel oder anderen Werten. */
function variant(part: ExamPart, change: Partial<ExamPart>): ExamPart {
  return { ...part, ...change };
}

const RHYTHM_8: ExamPart = variant(EXAM_PARTS.rhythm, {
  id: 'rhythmusdiktat-8',
  title: 'Rhythmusdiktat, 8 Takte',
  params: { bars: 8 },
  replays: 5,
  seconds: 360,
  points: 12,
});

const RHYTHM_4: ExamPart = variant(EXAM_PARTS.rhythm, { title: 'Rhythmusdiktat, 4 Takte' });

const MELODY_8: ExamPart = variant(EXAM_PARTS.melody, {
  id: 'melodiediktat-8',
  title: 'Melodiediktat, 8 Takte',
  items: ['mdict:eight'],
  replays: 8,
  seconds: 540,
  points: 14,
});

const MELODY_4: ExamPart = variant(EXAM_PARTS.melody, { title: 'Melodiediktat, 4 Takte' });

const UNITS: UnitDef[] = [
  {
    slug: 'pruefungsformat',
    title: 'Das Prüfungsformat',
    summary: 'Ablauf, Bewertung und Zeitlimits einer Aufnahmeprüfung, mit einem kurzen Probelauf.',
    section: 5,
    exercise: 'interval.identify',
    kind: 'custom',
    newItems: [],
    requires: sectionFourRefs(),
    exam: {
      profile: 'klassik',
      parts: [
        variant(EXAM_PARTS.intervals, { questions: 5 }),
        variant(EXAM_PARTS.chords, { questions: 4 }),
        variant(EXAM_PARTS.cadences, { questions: 2 }),
        RHYTHM_4,
      ],
      lessons: [
        { title: 'Probelauf mit Rückmeldung', trial: true },
        { title: 'Mini-Prüfung', trial: false },
      ],
    },
    booklet: {
      intro: [
        'An Musikhochschulen gehört Gehörbildung zur Aufnahmeprüfung. Meist gibt es einen schriftlichen Teil (Intervalle, Akkorde, Kadenzen, Diktate) und einen mündlichen (Vom-Blatt-Singen, Nachsingen). Jede Aufgabe wird nur wenige Male vorgespielt, und für alles zusammen gibt es eine feste Zeit.',
        'Genau so arbeitet der Prüfungsmodus hier: „Nochmal“ ist je Aufgabe begrenzt, die Uhr oben zählt die Restzeit herunter, und was richtig war, siehst du erst am Ende. Dann bekommst du Punkte je Teil und eine Note von 1,0 bis 5,0. Bestanden ist eine Prüfung ab 50 % der Punkte (Note 4,0). Im Kurs zählt eine Lektion ab 60 % (Note 3,3), damit du mit Reserve in die echte Prüfung gehst.',
        'Diktate bringen die meisten Punkte, auch für Teilerfolge: Jeder richtige Ton und jeder richtige Rhythmus zählt. Eine Lücke kostet also weniger als gar nichts abzugeben.',
      ],
      examples: [
        { item: 'interval:r5:up', note: 'so klingt eine Intervall-Aufgabe' },
        { item: 'interval:g3:harmonic', note: 'auch zusammen angeschlagen' },
      ],
      tip: 'Teil dir die Zeit ein: Kurze Aufgaben zügig beantworten und die gesparte Zeit für die Diktate nutzen. Bei einer schweren Frage lieber raten und weitergehen als hängen bleiben.',
      confusion:
        'Der Probelauf zeigt dir nach jeder Antwort das Ergebnis, die Mini-Prüfung nicht. Das fühlt sich ungewohnt an. Genau deshalb übst du es hier, bevor es zählt.',
    },
  },
  {
    slug: 'intervalle-akkorde',
    title: 'Intervalle und Akkorde',
    summary: 'Intervalle, Dreiklänge, Septakkorde und Umkehrungen unter Prüfungsbedingungen.',
    section: 5,
    exercise: 'interval.identify',
    kind: 'custom',
    newItems: [],
    exam: {
      profile: 'klassik',
      parts: [EXAM_PARTS.intervals, EXAM_PARTS.chords, EXAM_PARTS.inversions],
      lessons: [
        {
          title: 'Probelauf mit Rückmeldung',
          trial: true,
          questions: { intervalle: 6, akkorde: 5, umkehrungen: 3 },
        },
        { title: 'Unter Prüfungsbedingungen', trial: false },
        { title: 'Prüfung', trial: false },
      ],
    },
    booklet: {
      intro: [
        'Der erste Prüfungsteil ist fast immer der kürzeste: einzelne Intervalle (aufwärts, abwärts, zusammen, bis zur Doppeloktave), dann Akkorde. Bei den Akkorden fragt die Prüfung nach dem Typ (Dur, Moll, vermindert, übermäßig, die fünf Septakkorde) und oft auch nach der Umkehrung.',
        'Jede Aufgabe darfst du hier einmal wiederholen. Für ein Intervall hast du etwa 20 Sekunden. Das reicht, wenn du nicht grübelst.',
      ],
      examples: [
        { item: 'interval:tt:down', note: 'Tritonus abwärts' },
        { item: 'interval:k9:up', note: 'kleine None' },
        { item: 'interval:g7:harmonic', note: 'große Septime zusammen' },
      ],
      tip: 'Entscheide in zwei Schritten: erst die grobe Größe (Sekunde, Terz, Quarte/Quinte, Sexte, Septime), dann groß oder klein. Bei Akkorden zuerst den Bass hören, dann den Klangcharakter.',
      confusion:
        'Unter Zeitdruck kippen vor allem kleine und große Sexte sowie Quarte und Tritonus. Wenn du unsicher bist, sing das Intervall leise nach und vergleiche mit deinem Lieblings-Liedanfang.',
    },
  },
  {
    slug: 'kadenzen-funktionen',
    title: 'Kadenzen und Funktionen',
    summary: 'Schlüsse erkennen und Akkorde einer Kadenz ihrer Funktion zuordnen.',
    section: 5,
    exercise: 'harmony.cadenceType',
    kind: 'custom',
    newItems: [],
    exam: {
      profile: 'klassik',
      parts: [EXAM_PARTS.cadences, EXAM_PARTS.functions],
      lessons: [
        {
          title: 'Probelauf mit Rückmeldung',
          trial: true,
          questions: { kadenzen: 3, funktionen: 4 },
        },
        { title: 'Unter Prüfungsbedingungen', trial: false },
        { title: 'Prüfung', trial: false },
      ],
    },
    booklet: {
      intro: [
        'Hier geht es um Harmonik im Zusammenhang: Wie endet eine Phrase (Ganzschluss, Halbschluss, plagaler Schluss, Trugschluss), in Dur und in Moll? Und welche Funktion hat ein Akkord in einer Kadenz (Tonika, Subdominante, Dominante, Parallelen, Dominantseptakkord)?',
        'Kadenzen bringen zwei Punkte je Aufgabe und dürfen zweimal wiederholt werden.',
      ],
      examples: [
        { item: 'cad:major:authentic', note: 'Ganzschluss in Dur' },
        { item: 'cad:minor:deceptive', note: 'Trugschluss in Moll' },
      ],
      tip: 'Achte auf den letzten Basston: Landet er auf dem Grundton, ist es ein Ganz- oder plagaler Schluss. Steht er auf der fünften Stufe, ein Halbschluss. Geht er von der Dominante einen Schritt hinauf statt zum Grundton, ist es ein Trugschluss.',
      confusion:
        'Plagaler Schluss und Ganzschluss enden beide auf der Tonika. Der Unterschied liegt im Akkord davor: Subdominante (weich, „Amen“) oder Dominante (zielstrebig, mit Leitton).',
    },
  },
  {
    slug: 'rhythmusdiktat',
    title: 'Rhythmusdiktat',
    summary: 'Rhythmen mit vier und acht Takten aufschreiben.',
    section: 5,
    exercise: 'rhythm.dictation',
    kind: 'custom',
    newItems: [],
    exam: {
      profile: 'klassik',
      parts: [RHYTHM_4, RHYTHM_8],
      lessons: [
        { title: 'Probelauf: vier Takte', trial: true, parts: ['rhythmusdiktat'] },
        { title: 'Acht Takte', trial: false, parts: ['rhythmusdiktat-8'] },
        { title: 'Prüfung', trial: false },
      ],
    },
    booklet: {
      intro: [
        'Ein Rhythmusdiktat in der Prüfung hat vier bis acht Takte, oft in 4/4, 3/4 oder 6/8, mit Punktierungen, Synkopen, Überbindungen und Triolen. Es wird vier- bis fünfmal vorgespielt, mit Einzähler.',
        'Bewertet wird Takt für Takt: Ein falscher Takt kostet nur seinen Anteil. Deshalb lohnt es sich, Takte, die du sicher hast, sofort einzutragen.',
      ],
      examples: [{ item: 'rdict:exam', note: 'vier Takte auf Prüfungsniveau' }],
      tip: 'Beim ersten Hören nur zählen und das Grundgerüst merken: Wo sind lange Noten, wo wird es dicht? Beim zweiten Hören die ersten Takte schreiben, beim dritten die letzten, dann die Lücken füllen. Als Schlagzeuger kennst du das: erst die Eins finden, dann die Figuren.',
      confusion:
        'Punktierte Viertel mit Achtel und Synkope (Achtel, Viertel, Achtel) klingen ähnlich. Achte darauf, ob auf der Zählzeit „und“ ein neuer Ton kommt oder einer weiterklingt.',
    },
  },
  {
    slug: 'melodiediktat',
    title: 'Melodiediktat',
    summary: 'Melodien mit vier und acht Takten aufschreiben.',
    section: 5,
    exercise: 'melody.dictation',
    kind: 'custom',
    newItems: [],
    exam: {
      profile: 'klassik',
      parts: [MELODY_4, MELODY_8],
      lessons: [
        { title: 'Probelauf: vier Takte', trial: true, parts: ['melodiediktat'] },
        { title: 'Acht Takte', trial: false, parts: ['melodiediktat-8'] },
        { title: 'Prüfung', trial: false },
      ],
    },
    booklet: {
      intro: [
        'Das Melodiediktat ist das Herzstück der schriftlichen Prüfung: eine tonale Melodie mit vier bis acht Takten, mit Tonart und erstem Ton vorgegeben. Sie wird sechs- bis achtmal gespielt.',
        'Gewertet werden Tonhöhen und Rhythmus getrennt. Auch wenn ein Ton falsch ist, bringt der richtige Rhythmus Punkte.',
      ],
      examples: [{ item: 'mdict:four', note: 'vier Takte' }],
      tip: 'Schreib zuerst die Gerüsttöne: Anfang, Ende, die Töne auf der Eins und die Schlusswendung. Danach die Durchgänge. Und denk in Tonstufen: Klingt es nach „Leitton zum Grundton“, ist das sicherer als jeder Intervallsprung.',
      confusion:
        'In acht Takten wiederholen sich oft Motive (Periode: Vordersatz und Nachsatz). Was du im ersten Halbsatz gefunden hast, kommt im zweiten oft wieder, nur mit anderem Schluss.',
    },
  },
  {
    slug: 'akkorddiktat',
    title: 'Akkorddiktat',
    summary: 'Eine Folge von acht Akkorden mit Bass und Funktion aufschreiben.',
    section: 5,
    exercise: 'harmony.dictation',
    kind: 'custom',
    newItems: [],
    exam: {
      profile: 'klassik',
      parts: [EXAM_PARTS.chordDictation],
      lessons: [
        { title: 'Probelauf mit Rückmeldung', trial: true },
        { title: 'Unter Prüfungsbedingungen', trial: false, questions: { akkorddiktat: 2 } },
        { title: 'Prüfung', trial: false, questions: { akkorddiktat: 2 } },
      ],
    },
    booklet: {
      intro: [
        'Beim Akkorddiktat hörst du eine Kadenz mit acht Akkorden, gern mit Zwischendominanten, Umkehrungen und Moll-Farben. Du bestimmst jeden Akkord.',
        'Die Folge wird viermal gespielt. Jeder richtige Akkord bringt seinen Anteil an den acht Punkten.',
      ],
      examples: [{ item: 'hdict:exam:8', note: 'acht Akkorde' }],
      tip: 'Schreib zuerst die Basslinie mit. Aus dem Bass ergeben sich die meisten Funktionen fast von selbst. Erst danach auf die Klangfarbe achten: Dur, Moll, Septakkord?',
      confusion:
        'Eine Dominante mit Terz im Bass (Leitton unten) wird leicht für einen verminderten Akkord gehalten. Hör, ob sich der Bass einen Halbton hinauf zum Grundton auflöst.',
    },
  },
  {
    slug: 'zweistimmig',
    title: 'Zweistimmiges Diktat',
    summary: 'Ober- und Unterstimme eines viertaktigen Satzes aufschreiben.',
    section: 5,
    exercise: 'melody.dictation',
    kind: 'custom',
    newItems: [],
    exam: {
      profile: 'klassik',
      parts: [EXAM_PARTS.twoVoices],
      lessons: [
        { title: 'Probelauf mit Rückmeldung', trial: true },
        { title: 'Unter Prüfungsbedingungen', trial: false },
        { title: 'Prüfung', trial: false },
      ],
    },
    booklet: {
      intro: [
        'Im zweistimmigen Diktat klingen eine Ober- und eine Unterstimme gleichzeitig, wie in einer Bach-Invention oder einem Choralsatz. Du schreibst beide Stimmen auf: oben im Violinschlüssel, unten im Bassschlüssel.',
        'Der Satz wird sechsmal gespielt. Beide Stimmen zählen gleich.',
      ],
      examples: [{ item: 'mdict:twoVoices', note: 'Ober- und Unterstimme' }],
      tip: 'Nicht beide Stimmen auf einmal hören wollen. Ein Durchgang gehört der Oberstimme, einer der Unterstimme. Danach prüfst du die Zusammenklänge: Terzen und Sexten sind häufig, Quinten und Oktaven eher auf Schwerpunkten.',
      confusion:
        'Wenn die Unterstimme springt und die Oberstimme liegt, verschwindet die Unterstimme leicht im Klang. Sing sie leise mit, eine Oktave höher, wenn sie zu tief ist.',
    },
  },
  {
    slug: 'vom-blatt-singen',
    title: 'Vom-Blatt-Singen',
    summary: 'Eine achttaktige Melodie nach einer Minute Vorbereitung singen.',
    section: 5,
    exercise: 'sing.sightReading',
    kind: 'custom',
    newItems: [],
    exam: {
      profile: 'klassik',
      parts: [EXAM_PARTS.sightSinging],
      lessons: [
        { title: 'Probelauf mit Rückmeldung', trial: true },
        {
          title: 'Unter Prüfungsbedingungen',
          trial: false,
          questions: { blattsingen: 2 },
        },
        { title: 'Prüfung', trial: false, questions: { blattsingen: 2 } },
      ],
    },
    booklet: {
      intro: [
        'Im mündlichen Teil bekommst du ein Notenblatt mit einer kurzen Melodie, darfst sie etwa eine Minute ansehen und singst sie dann vor, nach einem Grundton oder einer Kadenz.',
        'Hier hast du dieselbe Vorbereitungszeit. Die Uhr läuft sichtbar mit. Danach startest du die Aufnahme selbst. Bewertet werden Tonhöhe und Rhythmus wie im Kurs „Singen“.',
      ],
      examples: [{ item: 'ssr:exam', note: 'acht Takte auf Prüfungsniveau' }],
      tip: 'Nutze die Vorbereitung: Tonart und Taktart bestimmen, den Dreiklang der Tonart innerlich singen, schwierige Sprünge suchen und als Tonstufen merken. Beim Singen lieber im Tempo bleiben als einen Ton korrigieren.',
      confusion:
        'Nach einem Sprung landet man leicht zu tief. Denk den Zielton als Tonstufe („das ist die Quinte“), nicht als Abstand.',
    },
    measurement: 'voiceRange',
  },
  {
    slug: 'generalprobe-klassik',
    title: 'Generalprobe Klassik',
    summary: 'Die komplette Aufnahmeprüfung mit klassischem Schwerpunkt, mit Note.',
    section: 5,
    exercise: 'interval.identify',
    kind: 'custom',
    newItems: [],
    exam: {
      profile: 'klassik',
      parts: CLASSICAL_EXAM.parts,
      lessons: [
        {
          title: 'Erster Teil: Hören und Bestimmen',
          trial: false,
          parts: ['intervalle', 'akkorde', 'umkehrungen', 'kadenzen'],
        },
        {
          title: 'Zweiter Teil: Diktate und Singen',
          trial: false,
          parts: ['rhythmusdiktat', 'melodiediktat', 'zweistimmig', 'akkorddiktat', 'blattsingen'],
        },
        { title: 'Generalprobe', trial: false },
      ],
    },
    booklet: {
      intro: [
        'Jetzt kommt alles zusammen: die ganze Prüfung mit klassischem Schwerpunkt, etwa eine halbe Stunde lang. Intervalle, Akkorde, Umkehrungen, Kadenzen, Rhythmus-, Melodie-, zweistimmiges und Akkorddiktat und zum Schluss Vom-Blatt-Singen.',
        'Die ersten beiden Lektionen proben je einen Teil der Prüfung. Die Generalprobe ist dann die vollständige Simulation mit Note. Plane dafür Zeit ein, in der du nicht gestört wirst, und setz Kopfhörer auf.',
      ],
      examples: [
        { item: 'interval:k6:down', note: 'Aufwärmen: kleine Sexte abwärts' },
        { item: 'interval:r4:harmonic', note: 'reine Quarte zusammen' },
      ],
      tip: 'Mach es wie am Prüfungstag: vorher kurz einsingen, ein Glas Wasser, Handy weg. Und nach der Generalprobe die Teile mit den wenigsten Punkten gezielt in den Kursen wiederholen.',
    },
  },
  {
    slug: 'generalprobe-jazz',
    title: 'Generalprobe Jazz/Pop',
    summary: 'Die komplette Aufnahmeprüfung mit Schwerpunkt Jazz und Pop, mit Note.',
    section: 5,
    exercise: 'interval.identify',
    kind: 'custom',
    newItems: [],
    exam: {
      profile: 'jazz',
      parts: JAZZ_EXAM.parts,
      lessons: [
        {
          title: 'Erster Teil: Klänge und Folgen',
          trial: false,
          parts: [
            'intervalle',
            'akkorde-jazz',
            'modi',
            'akkordfolgen',
            'zwischendominanten',
            'swing',
          ],
        },
        {
          title: 'Zweiter Teil: Diktate und Singen',
          trial: false,
          parts: ['rhythmusdiktat', 'melodiediktat-jazz', 'akkorddiktat-jazz', 'blattsingen'],
        },
        { title: 'Generalprobe', trial: false },
      ],
    },
    booklet: {
      intro: [
        'Die Jazz/Pop-Prüfung legt den Schwerpunkt anders: Vierklänge mit Optionen (9, ♭9, alteriert) in verschiedenen Lagen, Modi über einem Grundton, typische Akkordfolgen wie II–V–I, Blues und Pop-Kadenzen, Zwischendominanten und Tritonus-Substitution, dazu Swing-Feeling.',
        'Die Diktate enthalten mehr Chromatik. Vom-Blatt-Singen gehört auch hier dazu. Wie in der klassischen Generalprobe proben die ersten beiden Lektionen je einen Teil, die Generalprobe ist die ganze Prüfung mit Note.',
      ],
      examples: [
        { item: 'interval:tt:up', note: 'Tritonus, das Herz jeder Dominante' },
        { item: 'interval:k7:harmonic', note: 'kleine Septime zusammen' },
      ],
      tip: 'Bei Akkordfolgen zuerst den Bass verfolgen: Quintfall (II–V–I) klingt zielstrebig, Halbtonschritte abwärts im Bass deuten auf Tritonus-Substitution. Bei Akkordtypen hilft die Frage: Gibt es eine große oder kleine Septime, und ist die Quinte rein?',
    },
  },
];

/** Kernkurs „Prüfungsvorbereitung“ (KURSE.md, 3.15). */
export const examPrepCourse: CourseDef = {
  id: EXAM_PREP_ID,
  // Weiches Trennzeichen: Bei großer Schrift trennt das lange Wort sauber („Prüfungs-
  // vorbereitung“) statt mitten im Wort. Unsichtbar, wenn es passt; Vorlesen ignoriert es.
  title: 'Prüfungs\u00ADvorbereitung',
  description:
    'Aufnahmeprüfung üben: Probeläufe mit Rückmeldung, Prüfungen mit Zeitlimit und Note, zwei Generalproben (Klassik und Jazz/Pop).',
  core: true,
  units: UNITS,
};
