import { hlItem, sameItem } from '@/exercises/pitch/compare';
import { contourItem, LONG_SHAPES, SHORT_SHAPES } from '@/exercises/pitch/contour';
import { findItem, findOctaveItem } from '@/exercises/pitch/find-note';
import { intonationItem } from '@/exercises/pitch/intonation';
import type { CourseDef, UnitDef } from '@/learning/courses/types';

const short = SHORT_SHAPES.map((s) => contourItem('short', s));
const long = LONG_SHAPES.map((s) => contourItem('long', s));

/** Gehaltene Klänge, an denen man die Stimmung gut hört. */
const SUSTAINED = ['sine', 'organ', 'epiano'] as const;

const UNITS: UnitDef[] = [
  {
    slug: 'hoeher-tiefer',
    title: 'Höher oder tiefer?',
    summary: 'Große Abstände: Ist der zweite Ton höher oder tiefer als der erste?',
    section: 1,
    exercise: 'pitch.compare',
    kind: 'standard',
    newItems: [hlItem('wide'), hlItem('third')],
    booklet: {
      intro: [
        'Alles in der Gehörbildung beginnt mit einer Frage: Geht es nach oben oder nach unten? Du hörst zwei Töne nacheinander und entscheidest, ob der zweite höher oder tiefer ist.',
        'Höher heißt: heller, dünner, wie eine kleinere Trommel. Tiefer heißt: dunkler, voller, wie die Bassdrum gegenüber der Snare. Zuerst sind die Abstände groß (Quinte bis Oktave), dann etwas kleiner (Terz bis Quarte).',
      ],
      examples: [
        { item: hlItem('wide'), note: 'zweiter Ton deutlich höher' },
        { item: hlItem('third'), note: 'zweiter Ton etwas höher' },
      ],
      tip: 'Stell dir eine Treppe vor: Steigst du hinauf oder hinab? Viele hilft es, die Hand mitzubewegen.',
      confusion:
        'Bei sehr tiefen oder sehr hohen Tönen täuscht das Ohr leichter. Hör auf den zweiten Ton im Vergleich zum ersten, nicht auf die Lage insgesamt.',
    },
  },
  {
    slug: 'ganz-halbton',
    title: 'Ganz- und Halbton',
    summary: 'Kleine Abstände: höher oder tiefer bei nur einem oder zwei Halbtönen.',
    section: 1,
    exercise: 'pitch.compare',
    kind: 'standard',
    newItems: [hlItem('step')],
    booklet: {
      intro: [
        'Jetzt liegen die Töne direkt nebeneinander: ein Halbton (wie zwei benachbarte Tasten auf dem Klavier) oder ein Ganzton (eine Taste dazwischen).',
        'So klein sind die meisten Schritte in Melodien. Wer hier sicher „höher“ und „tiefer“ hört, kann später Melodien Ton für Ton aufschreiben.',
      ],
      examples: [
        { item: hlItem('step'), note: 'Ganzton aufwärts' },
        { item: hlItem('third'), note: 'zum Vergleich: Terz' },
      ],
      tip: 'Sing den ersten Ton leise mit und rutsch dann zum zweiten: Musst du die Stimme anheben oder senken?',
      confusion:
        'Kleine Schritte klingen manchmal „gleich“. Es ist aber immer ein Unterschied da: Entscheide dich für eine Richtung.',
    },
  },
  {
    slug: 'gleich-anders',
    title: 'Gleich oder anders?',
    summary:
      'Höher, tiefer oder gleich – bis hinunter zu 20 Cent. Dazu einmal die Hörschwelle messen.',
    section: 1,
    exercise: 'pitch.compare',
    kind: 'standard',
    newItems: [sameItem(100), sameItem(50), sameItem(30), sameItem(20)],
    measurement: 'pitchThreshold',
    booklet: {
      intro: [
        'Ein Halbton hat 100 Cent. Hier werden die Unterschiede kleiner als ein Halbton: 50, 30 und 20 Cent. Und manchmal ist der zweite Ton genau gleich.',
        'Das trainiert das feine Hören, das du für sauberes Singen und Stimmen brauchst. Zum Abschluss kannst du deine persönliche Hörschwelle messen: den kleinsten Unterschied, den du noch sicher hörst.',
      ],
      examples: [
        { item: sameItem(100), note: '100 Cent höher (ein Halbton)' },
        { item: sameItem(50), note: '50 Cent höher (ein Viertelton)' },
        { item: sameItem(20), note: '20 Cent höher' },
      ],
      tip: 'Hör auf den Anfang des zweiten Tons. Ein ganz leichtes „Nach-oben-Ziehen“ ist schon „höher“.',
      confusion:
        '„Gleich“ wählen viele zu oft, wenn sie unsicher sind. Bei 20 Cent ist das normal: Hör nochmal hin oder nimm die Referenz.',
    },
  },
  {
    slug: 'bogen',
    title: 'Melodiebogen',
    summary: 'Steigt, fällt, Bogen oder Tal: den Verlauf von drei Tönen erkennen.',
    section: 1,
    exercise: 'pitch.contour',
    kind: 'standard',
    newItems: short,
    booklet: {
      intro: [
        'Drei Töne hintereinander ergeben schon eine Form: Sie steigen, sie fallen, sie gehen hinauf und wieder hinunter (Bogen) oder erst hinunter und wieder hinauf (Tal).',
        'Diese Form heißt Kontur. Sie ist das Erste, was man sich von einer Melodie merkt, lange bevor man die einzelnen Töne kennt.',
      ],
      examples: [
        { item: contourItem('short', 'up') },
        { item: contourItem('short', 'down') },
        { item: contourItem('short', 'arch') },
        { item: contourItem('short', 'valley') },
      ],
      tip: 'Zeichne die Töne in die Luft: hoch, höher, tief. Die Linie deines Fingers ist die Antwort.',
      confusion:
        'Bogen und Tal sind Spiegelbilder. Achte auf den ersten Schritt: Geht er hinauf, ist es ein Bogen.',
    },
  },
  {
    slug: 'finden-fuenfton',
    title: 'Ton finden: Fünftonraum',
    summary: 'Einen gehörten Ton vom c¹ aus auf der Klaviatur finden (c¹ bis g¹).',
    section: 1,
    exercise: 'pitch.findNote',
    kind: 'standard',
    newItems: [findItem(60), findItem(62), findItem(64), findItem(65), findItem(67)],
    fixed: { voices: ['piano'] },
    booklet: {
      intro: [
        'Zuerst erklingt immer das c¹ (das C in der Mitte der Klaviatur, markiert). Dann kommt ein zweiter Ton. Tippe die Taste, auf der er liegt.',
        'Für den Anfang bleiben wir bei den fünf weißen Tasten C, D, E, F und G. Das ist der Raum, in dem viele Kinderlieder spielen.',
      ],
      examples: [
        { item: findItem(60), note: 'C → C' },
        { item: findItem(64), note: 'C → E' },
        { item: findItem(67), note: 'C → G' },
      ],
      tip: 'Sing vom C aus die Tonleiter hinauf (C, D, E …), bis du beim gesuchten Ton ankommst. Zähl die Schritte mit.',
      confusion:
        'E und F liegen nur einen Halbton auseinander und klingen sehr ähnlich. Probier beide Tasten aus.',
    },
  },
  {
    slug: 'bogen-lang',
    title: 'Längere Bögen',
    summary: 'Konturen aus vier bis fünf Tönen, dazu die Welle.',
    section: 2,
    exercise: 'pitch.contour',
    kind: 'standard',
    newItems: long,
    booklet: {
      intro: [
        'Jetzt sind es vier oder fünf Töne. Dazu kommt eine neue Form: die Welle, die mehrmals die Richtung wechselt.',
        'Beim Bogen und beim Tal wechselt die Richtung genau einmal, egal an welcher Stelle. Bei der Welle mindestens zweimal.',
      ],
      examples: [
        { item: contourItem('long', 'arch') },
        { item: contourItem('long', 'wave') },
        { item: contourItem('long', 'up') },
      ],
      tip: 'Zähl die Richtungswechsel: keiner = steigt oder fällt, einer = Bogen oder Tal, zwei oder mehr = Welle.',
      confusion:
        'Ein Bogen mit einem kleinen letzten Schritt klingt fast wie „steigt“. Hör bis zum letzten Ton zu.',
    },
  },
  {
    slug: 'finden-oktave',
    title: 'Ton finden: ganze Oktave',
    summary: 'Von c¹ bis c² mit allen schwarzen Tasten.',
    section: 2,
    exercise: 'pitch.findNote',
    kind: 'standard',
    newItems: [61, 63, 66, 68, 69, 70, 71, 72].map(findItem),
    fixed: { voices: ['piano'] },
    booklet: {
      intro: [
        'Jetzt kommen die schwarzen Tasten dazu und die oberen weißen Tasten bis zum nächsten c. Damit kennst du alle zwölf Töne einer Oktave.',
        'Die schwarzen Tasten liegen jeweils einen Halbton über oder unter ihren weißen Nachbarn.',
      ],
      examples: [
        { item: findItem(61), note: 'C → Cis' },
        { item: findItem(69), note: 'C → A' },
        { item: findItem(72), note: 'C → c² (Oktave)' },
      ],
      tip: 'Finde erst grob die Gegend (unten, Mitte, oben), dann die genaue Taste. Ein Fehler um einen Halbton ist schon fast richtig.',
      confusion: 'Die Oktave c² klingt wie das C vom Anfang, nur heller. Sie ist kein „neuer“ Ton.',
    },
  },
  {
    slug: 'finden-lagen',
    title: 'Ton finden: alle Lagen',
    summary: 'Töne in der Bass-, Mittel- und hohen Lage finden.',
    section: 2,
    exercise: 'pitch.findNote',
    kind: 'standard',
    newItems: [findOctaveItem(3), findOctaveItem(5), findOctaveItem(2)],
    fixed: { voices: ['piano'] },
    booklet: {
      intro: [
        'Bisher war alles in der Mitte. Jetzt wandert die Aufgabe nach unten in den Bass und nach oben in die Höhe. Der Bezugston ist immer das C der jeweiligen Oktave.',
        'Tiefe Töne sind schwerer zu unterscheiden, weil sie dunkler und weicher klingen. Hohe Töne klingen dünner. Der Abstand zum C bleibt derselbe.',
      ],
      examples: [
        { item: findOctaveItem(3), note: 'kleine Oktave' },
        { item: findOctaveItem(5), note: 'zweigestrichene Oktave' },
        { item: findOctaveItem(2), note: 'große Oktave (Bass)' },
      ],
      tip: 'Sing den Ton eine Oktave versetzt mit, wenn er zu tief oder zu hoch für deine Stimme ist.',
      confusion:
        'Im Bass liegen Ganz- und Halbtöne gefühlt enger beieinander. Nimm dir Zeit und hör nochmal.',
    },
  },
  {
    slug: 'intonation-referenz',
    title: 'Sauber oder verstimmt?',
    summary: 'Gegen einen Referenzton: zu tief, sauber oder zu hoch (50 bis 15 Cent).',
    section: 2,
    exercise: 'pitch.intonation',
    kind: 'standard',
    newItems: [50, 35, 25, 15].map((c) => intonationItem('ref', c)),
    fixed: { voices: [...SUSTAINED] },
    booklet: {
      intro: [
        'Zwei Töne, die gleich sein sollen. Ist der zweite sauber, zu tief oder zu hoch? Genau das hörst du später beim Singen und Stimmen.',
        'Am Anfang sind es 50 Cent (ein Viertelton), am Ende nur noch 15 Cent. Gehaltene Klänge wie Orgel und Sinus machen den Unterschied deutlicher als das Klavier.',
      ],
      examples: [
        { item: intonationItem('ref', 50), note: '50 Cent zu hoch' },
        { item: intonationItem('ref', 25), note: '25 Cent zu hoch' },
      ],
      tip: '„Deine Antwort“ spielt dir vor, wie es mit deiner Antwort geklungen hätte. Vergleich beide Varianten.',
      confusion:
        'Zu tief klingt oft „traurig“ oder „müde“, zu hoch „angespannt“. Sauber klingt ruhig.',
    },
  },
  {
    slug: 'intonation-drone',
    title: 'Intonation über Drone',
    summary: 'Über einem liegenden Grundton: sauber oder verstimmt (25 bis 5 Cent).',
    section: 3,
    exercise: 'pitch.intonation',
    kind: 'standard',
    newItems: [25, 15, 10, 5].map((c) => intonationItem('drone', c)),
    fixed: { voices: ['organ', 'sine'] },
    booklet: {
      intro: [
        'Jetzt liegt ein tiefer Orgelton (Drone) darunter, und darüber erklingt eine Quinte, Oktave oder Duodezime. Passt sie genau, klingt der Zusammenklang ruhig.',
        'Ist sie verstimmt, entsteht eine Schwebung: ein leises Wabern oder Flattern im Klang. Je schneller es flattert, desto weiter daneben. So hören auch Chöre und Streicher ihre Intonation.',
      ],
      examples: [
        { item: intonationItem('drone', 25), note: '25 Cent zu hoch' },
        { item: intonationItem('drone', 10), note: '10 Cent zu hoch' },
      ],
      tip: 'Hör nicht auf die Tonhöhe, sondern auf die Bewegung im Klang. Ruhig = sauber, Wabern = verstimmt.',
      confusion:
        'Ob zu hoch oder zu tief, verrät die Schwebung allein nicht. Vergleich mit der Referenz (nur die Drone) und mit „Deine Antwort“.',
    },
  },
];

export const pitchCourse: CourseDef = {
  id: 'pitch',
  title: 'Tonhöhe',
  description:
    'Die Grundlage für alles andere: höher oder tiefer, feine Unterschiede, Melodiebögen, Töne auf der Klaviatur finden und saubere Intonation.',
  core: true,
  units: UNITS,
};
