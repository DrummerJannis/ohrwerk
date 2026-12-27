import { DEGREE_IDS, DIATONIC, degreeItem, degreeItems } from '@/exercises/degrees/items';
import type { DegreeContext, DegreeId } from '@/exercises/degrees/items';
import { degreeSequenceItem, type SequenceLength } from '@/exercises/degrees/sequence';
import { scaleTriadItem } from '@/exercises/sing/scale-triad';
import type { CourseDef, UnitDef } from '@/learning/courses/types';
import { ALL_TIMBRES, FINAL_PASS, MASTER_PASS } from './mastery';

const maj = (id: DegreeId) => degreeItem('major', id);
const min = (id: DegreeId) => degreeItem('minor', id);
const seq = (context: DegreeContext, n: SequenceLength) => degreeSequenceItem(context, n);
/** Stufe nach der Kadenz singen (Einheit 14). */
const sing = (mode: 'major' | 'minor', ids: readonly DegreeId[]) =>
  ids.map((degree) => scaleTriadItem({ kind: 'degree', mode, degree }));

/** Alle zwölf Stufen in Dur und die neun Moll-Stufen (natürlich plus 6 und 7). */
const ALL_MAJOR = degreeItems('major', [...DEGREE_IDS]);
const MINOR_ALL: readonly DegreeId[] = [...DIATONIC.minor, '6', '7'];

const UNITS: UnitDef[] = [
  // ── Abschnitt 1: Der Grundton und der Dreiklang ──────────────────────────
  {
    slug: 'grundton',
    title: 'Der Grundton',
    summary: 'Stufe 1 oder 5 nach einer Kadenz.',
    section: 1,
    exercise: 'degree.single',
    kind: 'standard',
    newItems: [maj('1'), maj('5')],
    booklet: {
      intro: [
        'Jede Frage beginnt mit einer Kadenz: vier oder fünf Akkorde, die eine Tonart festlegen. Danach erklingt ein einzelner Ton. Du sagst nicht, wie er heißt, sondern welche Rolle er in der Tonart spielt: seine Stufe.',
        'Die Stufe 1 ist der Grundton, das Zuhause. Nach ihm klingt alles fertig und ruhig. Die Stufe 5 ist die Quinte, stabil, aber offen: Sie will noch irgendwohin.',
        'Nach jeder Antwort hörst du, wie der Ton zum Grundton zurückfindet. Genau dieses Gefühl („wohin will der Ton?“) ist der Kern des Hörens in Tonarten – und die Grundlage fürs Spielen nach Gehör.',
      ],
      examples: [
        { item: maj('1'), note: 'in C-Dur: c¹' },
        { item: maj('5'), note: 'in C-Dur: g¹' },
      ],
      tip: 'Singe nach der Kadenz innerlich den Grundton. Ist der gehörte Ton derselbe (oder eine Oktave davon), ist es die 1. Klingt er offen und schwebend, ist es die 5.',
      confusion:
        'Die Tonart wechselt bei jeder Frage. Merke dir deshalb nie die Tonhöhe, sondern immer nur das Gefühl in der Tonart.',
    },
  },
  {
    slug: 'dreiklangstoene',
    title: 'Dreiklangstöne',
    summary: '1, 3 und 5 in Dur.',
    section: 1,
    exercise: 'degree.single',
    kind: 'standard',
    newItems: [maj('3')],
    booklet: {
      intro: [
        'Die Stufen 1, 3 und 5 bilden den Tonika-Dreiklang. Sie sind die stabilsten Töne der Tonart: Auf ihnen kann eine Melodie zur Ruhe kommen.',
        'Die 3 (die große Terz) bringt die Farbe von Dur. Sie klingt hell, freundlich und weich, ruhiger als die 5, aber nicht ganz so endgültig wie die 1.',
      ],
      examples: [
        { item: maj('3'), note: 'in C-Dur: e¹' },
        { item: maj('5'), note: 'zum Vergleich: g¹' },
        { item: maj('1'), note: 'zum Vergleich: c¹' },
      ],
      tip: 'Die Auflösung verrät es: Von der 3 geht es abwärts nach Hause (mi – re – do), von der 5 aufwärts zum oberen Grundton (sol – la – ti – do).',
      confusion: '3 und 5 klingen beide stabil. Die 3 ist „wärmer“, die 5 „leerer“ und offener.',
    },
  },

  // ── Abschnitt 2: Alle Stufen in Dur ──────────────────────────────────────
  {
    slug: 'fuenftonraum',
    title: 'Der Fünftonraum',
    summary: '1 bis 5 in Dur.',
    section: 2,
    exercise: 'degree.single',
    kind: 'standard',
    newItems: [maj('2'), maj('4')],
    booklet: {
      intro: [
        'Jetzt kommen die Töne zwischen den Dreiklangstönen dazu: die 2 und die 4. Sie sind unruhig und wollen sich bewegen.',
        'Die 2 liegt direkt über dem Grundton und will meistens zu ihm hinunter. Die 4 liegt einen Halbton über der 3 und fällt gern dorthin – sie klingt ein wenig „hängend“.',
      ],
      examples: [
        { item: maj('2'), note: 'in C-Dur: d¹, löst sich zur 1' },
        { item: maj('4'), note: 'in C-Dur: f¹, löst sich über 3 zur 1' },
      ],
      tip: 'Frage dich: Ist der Ton ruhig (1, 3, 5) oder will er weiter? Wenn er weiter will: nach unten zur 1 (die 2) oder auf die 3 (die 4)?',
      confusion:
        'Die 4 kann wie die 3 wirken, weil beide nah beieinander liegen. Die 4 klingt aber nie „fertig“ – sie hat eine Spannung nach unten.',
    },
  },
  {
    slug: 'sexte-leitton',
    title: 'Sexte und Leitton',
    summary: '6 und 7, wie die 7 zur 1 zieht.',
    section: 2,
    exercise: 'degree.single',
    kind: 'standard',
    newItems: [maj('6'), maj('7')],
    booklet: {
      intro: [
        'Die 7 ist der Leitton: Sie liegt nur einen Halbton unter dem Grundton und will mit aller Kraft hinauf. Kein anderer Ton der Tonart klingt so dringend.',
        'Die 6 ist sanfter. Sie klingt weich, ein bisschen sehnsüchtig, und führt meist über die 7 nach oben oder zur 5 hinunter.',
      ],
      examples: [
        { item: maj('7'), note: 'in C-Dur: h¹, löst sich zu c²' },
        { item: maj('6'), note: 'in C-Dur: a¹' },
      ],
      tip: 'Die 7 erkennst du am Zug nach oben: Du willst sie fast selbst zum Grundton weitersingen.',
      confusion:
        'Die 6 und die 5 liegen nah beieinander. Die 5 ist stabil, die 6 schwebt und möchte sich bewegen.',
    },
  },
  {
    slug: 'alle-dur',
    title: 'Alle Stufen in Dur',
    summary: '1–7 in mittlerer Lage.',
    section: 2,
    exercise: 'degree.single',
    kind: 'review',
    newItems: [],
    pool: degreeItems('major', DIATONIC.major),
    booklet: {
      intro: [
        'Alle sieben Stufen der Durtonleiter gemischt. Jetzt zahlt sich aus, dass du jede Stufe mit einem Gefühl verbindest.',
        'Stabil: 1, 3, 5. Unruhig nach unten: 2 und 4. Unruhig nach oben: 7. Weich und schwebend: 6.',
      ],
      examples: [{ item: maj('4') }, { item: maj('6') }, { item: maj('7') }],
      tip: 'Wenn du unsicher bist, singe innerlich die Tonleiter vom Grundton aus, bis du den Ton triffst. Mit der Zeit wird das immer schneller – bis du die Stufe sofort erkennst.',
    },
  },
  {
    slug: 'alle-oktaven',
    title: 'Alle Stufen, alle Oktaven',
    summary: '1–7 über zwei Oktaven.',
    section: 2,
    exercise: 'degree.single',
    kind: 'review',
    newItems: [],
    pool: degreeItems('major', DIATONIC.major),
    fixed: { register: 'wide' },
    booklet: {
      intro: [
        'Eine Stufe bleibt dieselbe Stufe, egal in welcher Oktave sie klingt. Die 7 eine Oktave tiefer ist immer noch der Leitton.',
        'In dieser Einheit liegen die Töne bis zu einer Oktave unter und zwei Oktaven über dem Grundton.',
      ],
      examples: [{ item: maj('5') }, { item: maj('2') }],
      tip: 'Hohe und tiefe Töne lenken ab. Konzentriere dich auf die Spannung des Tons in der Tonart, nicht auf seine Höhe.',
    },
  },
  {
    slug: 'zwei-toene',
    title: 'Zwei Töne',
    summary: 'Stufenfolgen aus 2 Tönen.',
    section: 2,
    exercise: 'degree.sequence',
    kind: 'standard',
    newItems: [seq('major', 2)],
    booklet: {
      intro: [
        'Jetzt hörst du nach der Kadenz zwei Töne nacheinander und benennst beide Stufen der Reihe nach.',
        'Melodien bestehen aus genau solchen Stufenfolgen. Wer sie hört, kann eine Melodie in jeder Tonart nachspielen.',
      ],
      examples: [{ item: seq('major', 2), note: 'z. B. 1 – 5' }],
      tip: 'Bestimme zuerst den ersten Ton in der Tonart. Den zweiten findest du dann oft über den Schritt: Ging es eine Stufe hoch, ein Sprung, eine Terz?',
    },
  },

  // ── Abschnitt 3: Folgen, Moll und Drone ──────────────────────────────────
  {
    slug: 'drei-toene',
    title: 'Drei Töne',
    summary: 'Stufenfolgen aus 3 Tönen.',
    section: 3,
    exercise: 'degree.sequence',
    kind: 'standard',
    newItems: [seq('major', 3)],
    booklet: {
      intro: [
        'Drei Töne sind schon ein kleines Motiv. Viele Melodien beginnen mit Wendungen wie 3 – 2 – 1 oder 1 – 3 – 5.',
        'Behalte den Grundton im Ohr, während die Töne kommen. So kannst du jeden einzelnen in der Tonart verorten.',
      ],
      examples: [{ item: seq('major', 3), note: 'z. B. 3 – 2 – 1' }],
      tip: 'Achte auf Ruhepunkte: Endet das Motiv entspannt, landet es oft auf 1, 3 oder 5.',
    },
  },
  {
    slug: 'moll-dreiklang',
    title: 'Moll: 1, ♭3, 5',
    summary: 'Die Dreiklangstöne in Moll.',
    section: 3,
    exercise: 'degree.single',
    kind: 'standard',
    newItems: [min('1'), min('b3'), min('5')],
    booklet: {
      intro: [
        'Jetzt klingt vor dem Ton eine Moll-Kadenz. Die Stufen werden wie in Dur gezählt, deshalb heißt die kleine Terz ♭3 (in Solmisation „me“).',
        'Grundton und Quinte fühlen sich wie in Dur an. Die ♭3 gibt Moll seine dunkle, ernste Farbe.',
      ],
      examples: [
        { item: min('1'), note: 'in c-Moll: c¹' },
        { item: min('b3'), note: 'in c-Moll: es¹' },
        { item: min('5'), note: 'in c-Moll: g¹' },
      ],
      tip: 'Die ♭3 ist in Moll so stabil wie die 3 in Dur. Sie klingt ruhig, aber „schattiger“.',
      confusion:
        'Achte auf die Kadenz vor dem Ton: Sie entscheidet, ob du in Dur oder in Moll hörst. Die Antworten zeigen nur die Stufen der jeweiligen Tonart.',
    },
  },
  {
    slug: 'alle-moll',
    title: 'Alle Stufen in Moll',
    summary: 'Natürliches Moll.',
    section: 3,
    exercise: 'degree.single',
    kind: 'standard',
    newItems: [min('2'), min('4'), min('b6'), min('b7')],
    booklet: {
      intro: [
        'Natürliches Moll hat die Stufen 1, 2, ♭3, 4, 5, ♭6 und ♭7. Die ♭6 und ♭7 machen Moll weich und melancholisch.',
        'Die ♭6 will meist einen Halbton hinunter zur 5. Die ♭7 liegt einen Ganzton unter dem Grundton: Sie führt nicht so dringend hinauf wie ein Leitton.',
      ],
      examples: [
        { item: min('b6'), note: 'in c-Moll: as¹' },
        { item: min('b7'), note: 'in c-Moll: b¹' },
        { item: min('2'), note: 'in c-Moll: d¹' },
      ],
      tip: 'Die ♭6 klingt traurig und „schwer“ nach unten. Die ♭7 klingt nach Folk oder Rock, eher entspannt als drängend.',
    },
  },
  {
    slug: 'harmonisch-melodisch',
    title: 'Harmonisch und melodisch',
    summary: '♭6/6 und ♭7/7 in Moll.',
    section: 3,
    exercise: 'degree.single',
    kind: 'standard',
    newItems: [min('6'), min('7')],
    booklet: {
      intro: [
        'In Moll gibt es oben zwei Varianten: Harmonisches Moll erhöht die 7 zum Leitton (7), melodisches Moll erhöht aufwärts auch die 6.',
        'Die Kadenz in Moll benutzt die Dominante mit Leitton. Deshalb ist die 7 in Moll ganz vertraut, obwohl sie nicht zum natürlichen Moll gehört.',
      ],
      examples: [
        { item: min('7'), note: 'in c-Moll: h¹, Leitton' },
        { item: min('b7'), note: 'zum Vergleich: b¹' },
        { item: min('6'), note: 'in c-Moll: a¹' },
        { item: min('b6'), note: 'zum Vergleich: as¹' },
      ],
      tip: 'Die 7 zieht hinauf zum Grundton, die ♭7 nicht. Die 6 klingt in Moll heller und „dorisch“, die ♭6 dunkel.',
      confusion:
        'Hier unterscheiden sich die Paare nur um einen Halbton. Höre auf die Richtung der Spannung: nach oben (6, 7) oder nach unten (♭6, ♭7).',
    },
  },
  {
    slug: 'tonfolgen-moll',
    title: 'Tonfolgen in Moll',
    summary: '2–4 Töne in Moll.',
    section: 3,
    exercise: 'degree.sequence',
    kind: 'standard',
    newItems: [seq('minor', 2), seq('minor', 3), seq('minor', 4)],
    params: { degrees: [...DIATONIC.minor, '7'] },
    booklet: {
      intro: [
        'Tonfolgen in Moll, mit natürlichem Moll und dem Leitton 7, wie er in Moll-Melodien häufig vorkommt.',
        'Lass die Moll-Kadenz nachklingen und verorte jeden Ton darin.',
      ],
      examples: [{ item: seq('minor', 3), note: 'z. B. ♭3 – 2 – 1' }, { item: seq('minor', 4) }],
      tip: 'Moll-Melodien kreisen oft um 1, ♭3 und 5. Die 7 taucht fast immer direkt vor der 1 auf.',
    },
  },
  {
    slug: 'ueber-drone',
    title: 'Stufen über Drone',
    summary: 'Ohne Kadenz, nur über dem Grundton.',
    section: 3,
    exercise: 'degree.single',
    kind: 'review',
    newItems: [],
    pool: degreeItems('major', DIATONIC.major),
    params: { frame: 'drone' },
    booklet: {
      intro: [
        'Statt einer Kadenz klingt jetzt nur ein Orgelpunkt (Drone): der Grundton mit seiner Quinte, leise und gleichbleibend. Darüber erklingt der Ton.',
        'Ohne Akkorde musst du die Tonart selbst ergänzen. Das ist die Situation, in der Musiker der indischen Klassik, Dudelsackspieler und viele Improvisatoren Töne hören.',
      ],
      examples: [{ item: maj('3') }, { item: maj('7') }],
      tip: 'Über dem Drone kannst du jeden Ton als Intervall zum Grundton spüren: Die 7 reibt sich scharf, die 5 verschmilzt fast mit dem Drone.',
    },
  },

  {
    slug: 'stufen-singen',
    title: 'Stufen singen',
    summary: 'Nach der Kadenz eine angezeigte Stufe singen.',
    section: 3,
    exercise: 'sing.scaleTriad',
    kind: 'custom',
    newItems: [...sing('major', DIATONIC.major), ...sing('minor', DIATONIC.minor)],
    fixed: { register: 'normal', voices: ['piano'] },
    requires: [{ course: 'singing', unit: 'ton-treffen' }],
    stages: [
      {
        kind: 'intro',
        title: 'Grundton und Dreiklang',
        items: sing('major', ['1', '3', '5']),
        questions: 6,
      },
      {
        kind: 'practice',
        title: 'Der Fünftonraum',
        items: sing('major', ['1', '2', '3', '4', '5']),
        questions: 6,
      },
      {
        kind: 'practice',
        title: 'Alle Stufen in Dur',
        items: sing('major', DIATONIC.major),
        questions: 6,
      },
      { kind: 'practice', title: 'Moll', items: sing('minor', DIATONIC.minor), questions: 6 },
      {
        kind: 'milestone',
        title: 'Meilenstein',
        items: [...sing('major', DIATONIC.major), ...sing('minor', ['b3', 'b6', 'b7'])],
        questions: 8,
      },
    ],
    booklet: {
      intro: [
        'Bisher hast du Stufen erkannt. Jetzt singst du sie: Nach der Kadenz siehst du eine Stufe und singst den passenden Ton, ohne dass er vorher erklingt. Das ist der Schritt vom Hören zum inneren Hören – du stellst dir den Ton vor, bevor er da ist.',
        'Die App hört über das Mikrofon zu (Kopfhörer auf!) und legt alle Töne in deinen Stimmumfang.',
      ],
      examples: [
        {
          item: scaleTriadItem({ kind: 'degree', mode: 'major', degree: '5' }),
          note: 'sol in Dur',
        },
        { item: scaleTriadItem({ kind: 'degree', mode: 'major', degree: '7' }), note: 'ti in Dur' },
        {
          item: scaleTriadItem({ kind: 'degree', mode: 'minor', degree: 'b3' }),
          note: 'me in Moll',
        },
      ],
      tip: 'Sing nach der Kadenz innerlich den Grundton und geh die Leiter bis zur Stufe. Mit der Zeit springst du direkt.',
      confusion:
        'Nach der Kadenz bleibt oft der Ton der Oberstimme im Ohr. Lass dich nicht von ihm leiten, sondern vom Grundton.',
    },
  },

  // ── Abschnitt 4: Chromatik und Modi ──────────────────────────────────────
  {
    slug: 'b7-s4',
    title: '♭7 und ♯4',
    summary: 'Die ersten chromatischen Stufen.',
    section: 4,
    exercise: 'degree.single',
    kind: 'standard',
    newItems: [maj('b7'), maj('#4')],
    booklet: {
      intro: [
        'Chromatische Stufen gehören nicht zur Tonleiter, klingen aber in der Musik ständig. Die ♭7 kennst du aus Blues, Rock und mixolydischen Melodien („te“).',
        'Die ♯4 („fi“) ist der Ton zwischen 4 und 5. Sie klingt hell und schwebend (lydisch) und will meist hinauf zur 5.',
      ],
      examples: [
        { item: maj('b7'), note: 'in C-Dur: b¹' },
        { item: maj('#4'), note: 'in C-Dur: fis¹' },
      ],
      tip: 'Die ♭7 klingt wie ein „müder“ Leitton ohne Zug nach oben. Die ♯4 klingt wie eine 5, die noch nicht ganz angekommen ist.',
      confusion:
        'Die ♭7 und die 6 liegen nah beieinander, ebenso ♯4, 4 und 5. Die Auflösung nach der Antwort hilft dir, die Richtung zu spüren.',
    },
  },
  {
    slug: 'b3-b6-dur',
    title: '♭3 und ♭6 in Dur',
    summary: 'Moll-Farben in Dur.',
    section: 4,
    exercise: 'degree.single',
    kind: 'standard',
    newItems: [maj('b3'), maj('b6')],
    booklet: {
      intro: [
        'Nach einer Dur-Kadenz klingen ♭3 („me“) und ♭6 („le“) wie ein plötzlicher Schatten: Moll-Töne mitten in Dur.',
        'Die ♭3 ist eine der „Blue Notes“ im Blues. Die ♭6 kennst du aus dem Moll-Subdominant-Akkord, der in Pop und Filmmusik für Gänsehaut sorgt.',
      ],
      examples: [
        { item: maj('b3'), note: 'in C-Dur: es¹' },
        { item: maj('b6'), note: 'in C-Dur: as¹' },
      ],
      tip: 'Fühlt sich ein Ton nach der Dur-Kadenz „falsch, aber schön“ an und will nach unten, ist es oft ♭3 oder ♭6.',
    },
  },
  {
    slug: 'chromatisch',
    title: 'Alle chromatischen Stufen',
    summary: 'Alle zwölf Stufen in Dur, mit ra, me, fi, le und te.',
    section: 4,
    exercise: 'degree.single',
    kind: 'standard',
    newItems: [maj('b2')],
    pool: ALL_MAJOR,
    booklet: {
      intro: [
        'Die letzte neue Stufe ist die ♭2 („ra“), einen Halbton über dem Grundton. Sie klingt dunkel und fremd (phrygisch, spanisch) und fällt sofort zur 1.',
        'Danach mischst du alle zwölf Stufen in Dur. Jeder Ton der Klaviatur hat jetzt seinen Platz in der Tonart.',
      ],
      examples: [
        { item: maj('b2'), note: 'in C-Dur: des¹' },
        { item: maj('2'), note: 'zum Vergleich: d¹' },
      ],
      tip: 'Chromatische Töne lösen sich fast immer in einen Nachbarton auf. Hör auf die Richtung: ♭2 → 1, ♯4 → 5, ♭6 → 5, ♭7 → 6 oder 1.',
    },
  },
  {
    slug: 'vier-fuenf-toene',
    title: 'Tonfolgen: 4–5 Töne',
    summary: 'Längere Folgen, diatonisch.',
    section: 4,
    exercise: 'degree.sequence',
    kind: 'standard',
    newItems: [seq('major', 4), seq('major', 5)],
    booklet: {
      intro: [
        'Vier bis fünf Töne in Dur. Das ist die Länge typischer Melodiephrasen.',
        'Höre die Folge als Ganzes und gliedere sie: Wo ist ein Ruhepunkt, wo geht es schrittweise, wo springt die Melodie?',
      ],
      examples: [
        { item: seq('major', 4), note: 'z. B. 1 – 3 – 5 – 4' },
        { item: seq('major', 5), note: 'z. B. 5 – 4 – 3 – 2 – 1' },
      ],
      tip: 'Du darfst die Folge mehrmals hören. Bestimme beim ersten Mal die Ruhepunkte, beim zweiten Mal die Schritte dazwischen.',
    },
  },
  {
    slug: 'modal',
    title: 'Modale Stufen',
    summary: 'Stufen über dorischem und mixolydischem Drone.',
    section: 4,
    exercise: 'degree.single',
    kind: 'standard',
    newItems: [
      degreeItem('dorian', '1'),
      degreeItem('dorian', 'b3'),
      degreeItem('dorian', '5'),
      degreeItem('dorian', '6'),
      degreeItem('mixolydian', '1'),
      degreeItem('mixolydian', '3'),
      degreeItem('mixolydian', '5'),
      degreeItem('mixolydian', 'b7'),
    ],
    introGroups: [
      degreeItems('dorian', ['1', 'b3', '5', '6']),
      degreeItems('mixolydian', ['1', '3', '5', 'b7']),
    ],
    booklet: {
      intro: [
        'Kirchentonarten hört man am besten über einem Drone. Dorisch ist Moll mit großer Sexte (die 6 klingt hell, nach Jazz und Folk). Mixolydisch ist Dur mit kleiner Septime (die ♭7 klingt nach Rock und Blues).',
        'In jeder Frage hörst du den Drone und einen Ton. Die charakteristische Stufe des Modus (6 in Dorisch, ♭7 in Mixolydisch) steht im Mittelpunkt.',
      ],
      examples: [
        { item: degreeItem('dorian', '6'), note: 'D dorisch: h¹' },
        { item: degreeItem('mixolydian', 'b7'), note: 'G mixolydisch: f¹' },
      ],
      tip: 'Die Antworten zeigen nur die Stufen des jeweiligen Modus. Achte auf die Farbe: Dorisch hat eine ♭3, Mixolydisch eine große 3.',
    },
  },

  // ── Abschnitt 5: Prüfungsniveau ──────────────────────────────────────────
  {
    slug: 'sechs-bis-acht',
    title: 'Tonfolgen: 6–8 Töne',
    summary: 'Lange Folgen mit Chromatik.',
    section: 5,
    exercise: 'degree.sequence',
    kind: 'standard',
    newItems: [seq('major', 6), seq('major', 7), seq('major', 8)],
    params: { degrees: [...DEGREE_IDS] },
    booklet: {
      intro: [
        'Lange Tonfolgen mit allen zwölf Stufen, wie im Melodiediktat einer Aufnahmeprüfung.',
        'Chromatische Töne kommen jetzt mitten in der Melodie. Sie lösen sich meist in einen Nachbarton auf.',
      ],
      examples: [{ item: seq('major', 6) }, { item: seq('major', 8) }],
      tip: 'Teile lange Folgen in Gruppen zu drei oder vier Tönen. Merke dir den Anfang und das Ende, dann fülle die Mitte.',
    },
  },
  {
    slug: 'blitzrunde',
    title: 'Blitzrunde',
    summary: 'Alle Stufen mit knappem Zeitziel.',
    section: 5,
    exercise: 'degree.single',
    kind: 'review',
    newItems: [],
    pool: [...ALL_MAJOR, ...degreeItems('minor', MINOR_ALL)],
    tempoGoalMs: 1800,
    passAt: { milestone: 0.9 },
    booklet: {
      intro: [
        'Alle Stufen in Dur und Moll, gemischt und schnell. Im Tempo-Test zählen nur Antworten unter 1,8 Sekunden voll.',
        'Ziel ist, dass du die Stufe nicht mehr ausrechnest, sondern sofort hörst – so wie du einen Buchstaben liest, ohne ihn zu buchstabieren.',
      ],
      examples: [{ item: maj('#4') }, { item: min('b6') }],
      tip: 'Nicht nachdenken, sondern dem ersten Eindruck vertrauen. Langsam wird man durch Grübeln, nicht durch Unwissen.',
    },
  },
];

// ── Abschnitt 6: Meisterschaft (D-128) ─────────────────────────────────────
// Moll vollständig chromatisch, lange Folgen in Moll und modal, Drone in allen Lagen und
// Klangfarben, am Ende alles mit 95 %.

const ALL_MINOR = degreeItems('minor', [...DEGREE_IDS]);
const dor = (ids: readonly DegreeId[]) => degreeItems('dorian', ids);
const mix = (ids: readonly DegreeId[]) => degreeItems('mixolydian', ids);
const ALL_MODAL = [...dor(DIATONIC.dorian), ...mix(DIATONIC.mixolydian)];

UNITS.push(
  {
    slug: 'moll-chromatisch',
    title: 'Moll chromatisch',
    summary: 'Die letzten Stufen in Moll: ♭2, 3 und ♯4.',
    section: 6,
    exercise: 'degree.single',
    kind: 'standard',
    newItems: degreeItems('minor', ['b2', '3', '#4']),
    pool: ALL_MINOR,
    passAt: MASTER_PASS,
    booklet: {
      intro: [
        'In Dur kennst du alle zwölf Stufen. In Moll fehlen noch drei: die ♭2 (phrygisch, sehr dunkel), die große Terz (klingt in Moll wie ein Lichtstrahl, etwa im Dur-Schluss eines Moll-Stücks) und die ♯4 (Leitton zur Quinte).',
        'Damit hörst du jeden Ton in jeder Tonart als Stufe. Das ist die Grundlage, um auch schwierige Melodien nach Gehör zu spielen.',
      ],
      examples: [
        { item: min('b2'), note: 'in c-Moll: des¹' },
        { item: min('3'), note: 'in c-Moll: e¹' },
        { item: min('#4'), note: 'in c-Moll: fis¹' },
      ],
      tip: 'Die ♭2 fällt zur 1, die ♯4 steigt zur 5. Die große Terz klingt in Moll fremd und hell.',
      confusion:
        'Die große Terz in Moll verwechselt man mit der 4. Sing die kleine Terz der Tonart dagegen: Die große liegt einen Halbton höher.',
    },
  },
  {
    slug: 'moll-folgen-lang',
    title: 'Lange Tonfolgen in Moll',
    summary: '5–8 Töne in Moll, mit allen chromatischen Stufen.',
    section: 6,
    exercise: 'degree.sequence',
    kind: 'standard',
    newItems: [seq('minor', 5), seq('minor', 6), seq('minor', 7), seq('minor', 8)],
    params: { degrees: [...DEGREE_IDS] },
    passAt: MASTER_PASS,
    booklet: {
      intro: [
        'Die langen Folgen kennst du in Dur. Jetzt kommen sie in Moll, mit Leitton, großer Sexte und den chromatischen Stufen dazwischen, wie in echten Moll-Melodien.',
      ],
      examples: [{ item: seq('minor', 5) }, { item: seq('minor', 8) }],
      tip: 'In Moll hilft die Terz als Anker: Wo liegt die ♭3? Von dort aus findest du die anderen Töne schneller.',
      confusion:
        '6 und ♭6, 7 und ♭7 wechseln in Moll oft. Aufwärts kommen meist 6 und 7, abwärts ♭7 und ♭6.',
    },
  },
  {
    slug: 'modal-alle',
    title: 'Alle modalen Stufen',
    summary: 'Alle sieben Stufen über dorischem und mixolydischem Drone.',
    section: 6,
    exercise: 'degree.single',
    kind: 'standard',
    newItems: [...dor(['2', '4', 'b7']), ...mix(['2', '4', '6'])],
    introGroups: [dor(['2', '4', 'b7']), mix(['2', '4', '6'])],
    pool: ALL_MODAL,
    passAt: MASTER_PASS,
    booklet: {
      intro: [
        'In dorisch und mixolydisch kennst du schon Grundton, Terz, Quinte und den typischen Ton. Jetzt kommen die übrigen Stufen dazu, bis die ganze Tonleiter sitzt.',
        'So klingen Funk, Rock und modaler Jazz: Ein Akkord bleibt lange liegen, und die Melodie wandert durch alle Stufen.',
      ],
      examples: [{ item: degreeItem('dorian', 'b7') }, { item: degreeItem('mixolydian', '6') }],
      tip: 'Denk die Stufen wie in Dur und Moll: Dorisch ist Moll mit großer 6, mixolydisch ist Dur mit ♭7.',
      confusion:
        'Über der Drone fehlt die Kadenz. Halte den Grundton innerlich fest und miss jeden Ton daran.',
    },
  },
  {
    slug: 'modale-folgen',
    title: 'Modale Tonfolgen',
    summary: '4–6 Töne über dorischem und mixolydischem Drone.',
    section: 6,
    exercise: 'degree.sequence',
    kind: 'standard',
    newItems: [seq('dorian', 4), seq('dorian', 6), seq('mixolydian', 4), seq('mixolydian', 6)],
    introGroups: [
      [seq('dorian', 4), seq('dorian', 6)],
      [seq('mixolydian', 4), seq('mixolydian', 6)],
    ],
    passAt: MASTER_PASS,
    booklet: {
      intro: [
        'Kurze Melodien über einem liegenden Grundton, dorisch oder mixolydisch. Jeder Ton wird als Stufe benannt.',
      ],
      examples: [{ item: seq('dorian', 4) }, { item: seq('mixolydian', 6) }],
      tip: 'Finde zuerst die Töne, die den Modus prägen: die große 6 in dorisch, die ♭7 in mixolydisch.',
      confusion:
        'Ohne Kadenz rutscht man leicht nach Dur oder Moll. Hör immer wieder auf die Drone.',
    },
  },
  {
    slug: 'drone-alle-lagen',
    title: 'Alle Stufen über Drone',
    summary: 'Alle Stufen in Dur und Moll über einem Drone, in allen Lagen und Klangfarben.',
    section: 6,
    exercise: 'degree.single',
    kind: 'review',
    newItems: [],
    pool: [...ALL_MAJOR, ...ALL_MINOR],
    params: { frame: 'drone' },
    fixed: { register: 'wide', voices: ALL_TIMBRES },
    passAt: MASTER_PASS,
    booklet: {
      intro: [
        'Ohne Kadenz, nur über einem liegenden Grundton: alle zwölf Stufen in Dur und Moll, tief und hoch, als Klavier, E-Piano, Orgel, Sinus oder Pad.',
      ],
      examples: [{ item: maj('b6') }, { item: min('6') }],
      tip: 'Sing nach dem Ton zum Grundton zurück. Der Weg dahin verrät die Stufe.',
      confusion:
        'Weit oben oder tief unten klingt eine Stufe anders. Die Funktion bleibt dieselbe.',
    },
  },
  {
    slug: 'meisterrunde',
    title: 'Meisterrunde',
    summary: 'Alle Stufen in Dur, Moll und modal, schnell und bestanden ab 95 %.',
    section: 6,
    exercise: 'degree.single',
    kind: 'review',
    newItems: [],
    pool: [...ALL_MAJOR, ...ALL_MINOR, ...ALL_MODAL],
    fixed: { voices: ALL_TIMBRES },
    tempoGoalMs: 1800,
    passAt: FINAL_PASS,
    booklet: {
      intro: [
        'Die letzte Einheit des Kurses: jede Stufe in Dur, Moll, dorisch und mixolydisch, auf allen Klangfarben und mit Zeitziel. Bestanden ist sie erst bei 95 %.',
        'Wer das schafft, hört jeden Ton als Funktion in der Tonart. Das ist der Schlüssel zum Spielen nach Gehör.',
      ],
      examples: [{ item: maj('#4') }, { item: min('3') }, { item: degreeItem('dorian', '6') }],
      tip: 'Ein Gedanke pro Ton: Wohin will er? Zur 1, zur 5 oder zur 3? Dann benennen.',
      confusion:
        'Die letzten Fehler liegen meist bei Nachbarstufen mit Halbtonabstand. Übe sie gezielt im Üben-Bereich.',
    },
  },
);

export const degreesCourse: CourseDef = {
  id: 'degrees',
  title: 'Tonstufen',
  description:
    'Töne in einer Tonart hören: Nach Kadenz oder Drone erkennst du die Stufe jedes Tons, von 1 und 5 bis zu langen chromatischen Folgen.',
  core: true,
  units: UNITS,
};
