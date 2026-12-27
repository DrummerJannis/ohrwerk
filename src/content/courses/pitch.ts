import { hlItem, sameItem } from '@/exercises/pitch/compare';
import { contourItem, LONG_SHAPES, SHORT_SHAPES } from '@/exercises/pitch/contour';
import { FIND_FREE, findItem, findOctaveItem } from '@/exercises/pitch/find-note';
import { DRONE_CENTS, intonationItem, REF_CENTS } from '@/exercises/pitch/intonation';
import type { CourseDef, UnitDef } from '@/learning/courses/types';
import { ALL_TIMBRES, FINAL_PASS, MASTER_PASS } from './mastery';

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

// ── Abschnitte 4 bis 6: feiner, freier, schneller (D-128) ──────────────────

UNITS.push(
  {
    slug: 'gleich-anders-fein',
    title: 'Gleich oder anders? 10 Cent',
    summary: 'Höher, tiefer oder gleich bei nur noch einem Zehntel Halbton.',
    section: 4,
    exercise: 'pitch.compare',
    kind: 'standard',
    newItems: [sameItem(10)],
    related: [sameItem(20), sameItem(30)],
    booklet: {
      intro: [
        'Zehn Cent sind ein Zehntel Halbton. So fein hören gute Sängerinnen, Streicher und Stimmer: Genau hier entscheidet sich, ob ein Ton sauber sitzt.',
        'Der Unterschied ist winzig. Er wird hörbar, wenn du ganz ruhig zuhörst und beide Töne innerlich nachsingst.',
      ],
      examples: [
        { item: sameItem(20), note: '20 Cent' },
        { item: sameItem(10), note: '10 Cent' },
      ],
      tip: 'Nicht auf die Klangfarbe achten, sondern auf das Gefühl von „heller“ oder „dunkler“. Bei Sinus hört man es am besten.',
      confusion:
        '„Gleich“ wird bei so kleinen Abständen oft zu häufig gewählt. Trau dich, auch eine kleine Richtung zu benennen.',
    },
  },
  {
    slug: 'intonation-fein',
    title: 'Intonation: 10 Cent',
    summary: 'Zu tief, sauber oder zu hoch bei nur noch 10 Cent gegen einen Referenzton.',
    section: 4,
    exercise: 'pitch.intonation',
    kind: 'standard',
    newItems: [intonationItem('ref', 10)],
    related: [intonationItem('ref', 15), intonationItem('ref', 25)],
    fixed: { voices: [...SUSTAINED] },
    booklet: {
      intro: [
        'Die Abweichung schrumpft auf 10 Cent. Das ist ungefähr so viel, wie ein Sänger daneben liegt, der „fast sauber“ singt.',
        'Gehaltene Klänge helfen: Hör, ob der zweite Ton sich ruhig auf den ersten legt oder leicht drückt oder hängt.',
      ],
      examples: [
        { item: intonationItem('ref', 15), note: '15 Cent zu hoch' },
        { item: intonationItem('ref', 10), note: '10 Cent zu hoch' },
      ],
      tip: 'Vergleich mit „Deine Antwort“: Wie hätte sauber geklungen? Dieser Vergleich schärft das Ohr am schnellsten.',
      confusion:
        'Zu hoch klingt angespannt, zu tief müde. Bei 10 Cent ist es eher eine Ahnung als ein klares Bild.',
    },
  },
  {
    slug: 'finden-frei',
    title: 'Ton finden von jedem Ton aus',
    summary:
      'Der Bezugston ist irgendein Ton, gesucht ist ein Ton bis eine Oktave darüber oder darunter.',
    section: 4,
    exercise: 'pitch.findNote',
    kind: 'standard',
    newItems: [FIND_FREE],
    related: [findOctaveItem(3), findOctaveItem(5)],
    fixed: { voices: ['piano'] },
    booklet: {
      intro: [
        'Bisher war der Bezug immer ein C. In Liedern beginnt aber kaum etwas auf C. Jetzt hörst du einen beliebigen Bezugston und suchst einen zweiten Ton, höher oder tiefer.',
        'Genau so findest du später Melodien auf dem Klavier: Du kennst einen Ton und tastest dich von dort zum nächsten.',
      ],
      examples: [{ item: FIND_FREE, note: 'E → A darunter' }],
      tip: 'Erst die Richtung (höher oder tiefer), dann die Größe des Sprungs. Deine Intervall-Eselsbrücken helfen hier sehr.',
      confusion:
        'Abwärts schätzt man Sprünge gern zu klein. Prüf mit „Deine Antwort“, wie dein Ton klang.',
    },
  },
  {
    slug: 'finden-hoch',
    title: 'Ton finden: ganz hoch',
    summary: 'Töne in der dreigestrichenen Oktave finden.',
    section: 4,
    exercise: 'pitch.findNote',
    kind: 'standard',
    newItems: [findOctaveItem(6)],
    related: [findOctaveItem(5)],
    fixed: { voices: ['piano'] },
    booklet: {
      intro: [
        'Ganz oben auf der Klaviatur klingen Töne dünn und glockig. Abstände wirken dort kleiner, als sie sind.',
      ],
      examples: [{ item: findOctaveItem(6), note: 'c³ → g³' }],
      tip: 'Sing den Ton zwei Oktaven tiefer mit. Dann ist er ein ganz normaler Ton in deiner Lage.',
      confusion: 'Hoch oben verwechselt man leicht Nachbartöne. Hör nochmal, bevor du tippst.',
    },
  },
  {
    slug: 'kontur-klangfarben',
    title: 'Melodiebögen überall',
    summary: 'Alle Melodiebögen auf allen Klangfarben, tief und hoch.',
    section: 5,
    exercise: 'pitch.contour',
    kind: 'review',
    newItems: [],
    pool: [...short, ...long],
    fixed: { register: 'wide', voices: ALL_TIMBRES },
    booklet: {
      intro: [
        'Melodiebögen kennst du. Jetzt kommen sie im Bass, ganz oben und mit Orgel, Sinus oder Pad. Die Form bleibt dieselbe.',
      ],
      examples: [{ item: contourItem('long', 'wave') }, { item: contourItem('short', 'valley') }],
      tip: 'Zeichne die Form mit der Hand in die Luft, während die Töne klingen.',
      confusion:
        'Tief im Bass verschwimmen kleine Schritte. Achte auf die großen Richtungswechsel.',
    },
  },
  {
    slug: 'finden-klangfarben',
    title: 'Ton finden mit allen Klängen',
    summary: 'Alle Lagen und freie Bezugstöne, auf allen Klangfarben.',
    section: 5,
    exercise: 'pitch.findNote',
    kind: 'review',
    newItems: [],
    pool: [findOctaveItem(2), findOctaveItem(3), findOctaveItem(5), findOctaveItem(6), FIND_FREE],
    fixed: { voices: ALL_TIMBRES },
    booklet: {
      intro: [
        'Zum Schluss des Ton-Findens wechseln die Klangfarben: E-Piano, Orgel, Sinus und Pad. Ein A bleibt ein A, egal wie es klingt.',
      ],
      examples: [{ item: FIND_FREE }, { item: findOctaveItem(2) }],
      tip: 'Hör durch die Klangfarbe hindurch auf die Tonhöhe. Sinus klingt am reinsten.',
      confusion: 'Weiche Klänge wie Pad setzen langsam ein. Warte, bis der Ton ganz da ist.',
    },
  },
  {
    slug: 'drone-fein',
    title: 'Intonation über Drone: 3 Cent',
    summary: 'Die feinste Stufe: Schwebungen bei nur 3 Cent hören.',
    section: 5,
    exercise: 'pitch.intonation',
    kind: 'standard',
    newItems: [intonationItem('drone', 3)],
    related: [intonationItem('drone', 5), intonationItem('drone', 10)],
    fixed: { voices: ['organ', 'sine'] },
    booklet: {
      intro: [
        'Drei Cent hört man nicht als Tonhöhe, aber als ganz langsame Schwebung: Der Zusammenklang atmet, statt ruhig zu stehen.',
        'So stimmen Klavierstimmer und Chöre. Wer das hört, kann sehr sauber singen und spielen.',
      ],
      examples: [
        { item: intonationItem('drone', 10), note: '10 Cent' },
        { item: intonationItem('drone', 3), note: '3 Cent' },
      ],
      tip: 'Hör bis zum Ende des Tons: Eine langsame Schwebung zeigt sich erst nach ein, zwei Sekunden.',
      confusion: 'Ganz ruhig heißt sauber. Schon ein leichtes Auf und Ab heißt verstimmt.',
    },
  },
  {
    slug: 'fuenf-cent',
    title: 'Gleich oder anders? 5 Cent',
    summary: 'Die Grenze des Hörbaren: höher, tiefer oder gleich bei 5 Cent.',
    section: 6,
    exercise: 'pitch.compare',
    kind: 'standard',
    newItems: [sameItem(5)],
    related: [sameItem(10), sameItem(20)],
    passAt: MASTER_PASS,
    booklet: {
      intro: [
        'Fünf Cent sind ein Zwanzigstel Halbton. Das ist ungefähr die Grenze, die geübte Ohren nacheinander noch hören.',
        'Hier geht es nicht mehr um Wissen, sondern um ruhiges, genaues Hinhören. Kurze, regelmäßige Übung bringt hier am meisten.',
      ],
      examples: [
        { item: sameItem(10), note: '10 Cent' },
        { item: sameItem(5), note: '5 Cent' },
      ],
      tip: 'Kopfhörer auf, leise Umgebung, Sinus oder Orgel. Beim ersten Hören nur fühlen, beim zweiten entscheiden.',
      confusion:
        'Die Lautstärke kann täuschen: Ein lauter Ton wirkt leicht verschoben, hohe Töne eher höher, tiefe eher tiefer. Hör auf die Höhe, nicht auf die Kraft.',
    },
  },
  {
    slug: 'meisterrunde-intonation',
    title: 'Meisterrunde Intonation',
    summary: 'Alle Intonations-Stufen gemischt, gegen Referenzton und über Drone.',
    section: 6,
    exercise: 'pitch.intonation',
    kind: 'review',
    newItems: [],
    pool: [
      ...REF_CENTS.map((c) => intonationItem('ref', c)),
      ...DRONE_CENTS.map((c) => intonationItem('drone', c)),
    ],
    fixed: { voices: [...SUSTAINED] },
    passAt: MASTER_PASS,
    booklet: {
      intro: [
        'Alle Intonations-Aufgaben gemischt: mal ein Vergleichston, mal eine Drone, von 50 bis 3 Cent.',
      ],
      examples: [{ item: intonationItem('ref', 10) }, { item: intonationItem('drone', 5) }],
      tip: 'Beim Vergleichston auf die Höhe hören, über der Drone auf die Schwebung.',
      confusion:
        'Bei den feinsten Stufen ist „sauber“ die häufigste Fehlantwort. Achte auf jede kleine Bewegung im Klang.',
    },
  },
  {
    slug: 'meisterrunde',
    title: 'Meisterrunde',
    summary: 'Feinste Tonhöhen-Unterschiede auf allen Klangfarben, bestanden ab 95 %.',
    section: 6,
    exercise: 'pitch.compare',
    kind: 'review',
    newItems: [],
    pool: [hlItem('step'), ...([100, 50, 30, 20, 10] as const).map((c) => sameItem(c))],
    fixed: { register: 'wide', voices: ALL_TIMBRES },
    tempoGoalMs: 2000,
    passAt: FINAL_PASS,
    booklet: {
      intro: [
        'Die letzte Einheit des Kurses: Halbtöne und Cent-Unterschiede bis 10 Cent, auf allen Klangfarben, tief und hoch. Bestanden ist sie erst bei 95 %.',
        'Wer das schafft, hört Tonhöhen so genau wie ein Profi. Halte es mit dem Tagestraining frisch.',
      ],
      examples: [{ item: sameItem(10) }, { item: hlItem('step') }],
      tip: 'Ruhig bleiben. Jede Frage einzeln, ohne an die letzte zu denken.',
      confusion: 'Im Bass und ganz oben täuscht das Ohr leichter. Dort lieber einmal mehr hören.',
    },
  },
);

export const pitchCourse: CourseDef = {
  id: 'pitch',
  title: 'Tonhöhe',
  description:
    'Die Grundlage für alles andere: höher oder tiefer, feinste Unterschiede bis 5 Cent, Melodiebögen, Töne von jedem Ton aus finden und saubere Intonation.',
  core: true,
  units: UNITS,
};
