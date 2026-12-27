import {
  cadenceTypeItem,
  chordDegreeItem,
  lineItem,
  progressionItem,
  type ChordSetId,
  type LineLength,
} from '@/exercises/harmony/items';
import type { CadenceType } from '@/exercises/harmony/items';
import { chromaticItem, harmonyChromatic } from '@/exercises/harmony/chromatic';
import {
  harmonyModulation,
  modulationItem,
  type ModulationTarget,
} from '@/exercises/harmony/modulation';
import { harmonyChordDegree } from '@/exercises/harmony/chord-degree';
import type { CourseDef, UnitDef } from '@/learning/courses/types';
import { ALL_TIMBRES, FINAL_PASS, MASTER_PASS } from './mastery';

const maj = (token: string) => chordDegreeItem('major', token);
const min = (token: string) => chordDegreeItem('minor', token);
const cad = (type: CadenceType) => cadenceTypeItem('major', type);
const bass = (set: ChordSetId, n: LineLength) => lineItem('hbass', set, n);
const top = (set: ChordSetId, n: LineLength) => lineItem('htop', set, n);
const dict = (set: ChordSetId, n: LineLength) => lineItem('hdict', set, n);
const chr = (token: string) => chromaticItem('major', token);
const chrMin = (token: string) => chromaticItem('minor', token);
const modMaj = (target: ModulationTarget) => modulationItem('major', target);
const modMin = (target: ModulationTarget) => modulationItem('minor', target);

/**
 * Kurs „Harmonik und Akkordfolgen“ (KURSE.md 3.8): alle 27 Einheiten. Einheiten 1–15, 19 und 20
 * kamen mit Phase 6b, Chromatik, Modulation und die langen Diktate mit Phase 6c.
 */
const UNITS: UnitDef[] = [
  // ── Abschnitt 2: Grundlagen ──────────────────────────────────────────────
  {
    slug: 'tonika-dominante',
    title: 'Tonika oder Dominante?',
    summary: 'I gegen V nach einer Kadenz.',
    section: 2,
    exercise: 'harmony.chordDegree',
    kind: 'standard',
    newItems: [maj('I'), maj('V')],
    requires: [{ course: 'degrees', unit: 'dreiklangstoene' }],
    booklet: {
      intro: [
        'Harmonik heißt: Akkorde in einer Tonart hören. Wie bei den Tonstufen legt zuerst eine Kadenz die Tonart fest. Danach erklingt ein einzelner Akkord, und du sagst, auf welcher Stufe der Tonleiter er steht.',
        'Die Tonika (I) ist der Akkord auf dem Grundton: Zuhause, Ruhe, Schluss. Die Dominante (V) steht auf der fünften Stufe. Sie enthält den Leitton und will zurück zur Tonika – fast jedes Lied endet mit dieser Bewegung.',
        'Nach deiner Antwort hörst du, wie sich der Akkord zur Tonika auflöst. Dieses Spannungsgefühl ist der Schlüssel: Die Tonika ist entspannt, die Dominante gespannt.',
      ],
      examples: [
        { item: maj('I'), note: 'in C-Dur: C-Dur-Akkord' },
        { item: maj('V'), note: 'in C-Dur: G-Dur-Akkord, will zurück nach C' },
      ],
      tip: 'Frag dich nach dem Akkord: Könnte das Stück hier zu Ende sein? Ja → Tonika. Nein, es zieht noch → Dominante.',
      confusion:
        'Beide Akkorde sind Dur-Akkorde. Der Unterschied ist nicht die Farbe, sondern die Rolle in der Tonart. Achte auf die oberste Stimme: Bei der Dominante liegt oft der Leitton (h in C-Dur) oder die 2 oben.',
    },
  },
  {
    slug: 'hauptfunktionen',
    title: 'Die Hauptfunktionen',
    summary: 'I, IV und V (T, S, D).',
    section: 2,
    exercise: 'harmony.chordDegree',
    kind: 'standard',
    newItems: [maj('IV')],
    booklet: {
      intro: [
        'Mit drei Akkorden kannst du unzählige Lieder begleiten: Tonika (I), Subdominante (IV) und Dominante (V). In der Funktionstheorie heißen sie T, S und D.',
        'Die Subdominante liegt eine Quarte über dem Grundton. Sie klingt weich und öffnend, wie ein Schritt weg von zu Hause – aber ohne den Drang der Dominante.',
        'In den Einstellungen kannst du wählen, ob die Antworten als Stufen (I, IV, V) oder als Funktionen (T, S, D) erscheinen.',
      ],
      examples: [
        { item: maj('IV'), note: 'in C-Dur: F-Dur' },
        { item: maj('V'), note: 'in C-Dur: G-Dur' },
        { item: maj('I'), note: 'in C-Dur: C-Dur' },
      ],
      tip: 'Die Auflösung hilft: Die IV geht über die V zur I zurück (drei Akkorde), die V direkt zur I (zwei Akkorde).',
      confusion:
        'IV und V werden oft verwechselt. Die IV klingt „weg von zu Hause“ und eher ruhig, die V klingt „gleich wieder zu Hause“ und drängend.',
    },
  },
  {
    slug: 'ganz-halbschluss',
    title: 'Ganz- oder Halbschluss?',
    summary: 'Endet die Folge auf I oder auf V?',
    section: 2,
    exercise: 'harmony.cadenceType',
    kind: 'standard',
    newItems: [cad('authentic'), cad('half')],
    booklet: {
      intro: [
        'Jetzt hörst du kurze Folgen aus vier Akkorden. Entscheidend ist, wie sie enden. Musik gliedert sich in Phrasen wie Sprache in Sätze, und das Ende einer Phrase heißt Schluss oder Kadenz.',
        'Der Ganzschluss (V – I) ist der Punkt am Satzende: Die Dominante löst sich in die Tonika auf. Der Halbschluss endet auf der Dominante: Das ist das Komma oder Fragezeichen – es geht noch weiter.',
      ],
      examples: [
        { item: cad('authentic'), note: 'endet mit V – I' },
        { item: cad('half'), note: 'endet auf V' },
      ],
      tip: 'Hör nur auf den letzten Akkord. Klingt er wie ein Schlusspunkt, ist es ein Ganzschluss. Bleibt eine Frage offen, ein Halbschluss.',
    },
  },
  {
    slug: 'basslinie-145',
    title: 'Basslinie 1, 4, 5',
    summary: 'Grundtöne im Bass verfolgen.',
    section: 2,
    exercise: 'harmony.bassline',
    kind: 'standard',
    newItems: [bass('tsd', 3), bass('tsd', 4)],
    booklet: {
      intro: [
        'Der Bass ist das Fundament jeder Akkordfolge – und das, was du beim Spielen nach Gehör zuerst brauchst. Hier spielt der Bass die Grundtöne von I, IV und V, also die Stufen 1, 4 und 5.',
        'Der erste Akkord ist immer die Tonika: Der Bass beginnt auf der 1. Danach benennst du jeden weiteren Basston. Der Bass ist etwas lauter gespielt als die anderen Stimmen.',
      ],
      examples: [{ item: bass('tsd', 3) }, { item: bass('tsd', 4) }],
      tip: 'Singe den Bass leise mit. Von 1 nach 4 ist es eine Quarte aufwärts (wie „Here comes the bride“ am Anfang), von 1 nach 5 eine Quinte aufwärts oder eine Quarte abwärts.',
      confusion:
        '4 und 5 liegen nur einen Ganzton auseinander. Hörst du den Bass von 4 nach 5 einen Schritt steigen, ist das die typische Bewegung vor dem Schluss.',
    },
  },

  // ── Abschnitt 3: Fortgeschritten ─────────────────────────────────────────
  {
    slug: 'plagal-trugschluss',
    title: 'Plagal- und Trugschluss',
    summary: 'IV – I und V – vi.',
    section: 3,
    exercise: 'harmony.cadenceType',
    kind: 'standard',
    newItems: [cad('plagal'), cad('deceptive')],
    booklet: {
      intro: [
        'Zwei weitere Schlüsse: Der Plagalschluss (IV – I) ist das „Amen“ am Ende vieler Choräle – ein weicher, feierlicher Schluss ohne Dominante.',
        'Beim Trugschluss (V – vi) bereitet die Dominante den Schluss vor, doch statt der Tonika kommt die sechste Stufe, ein Moll-Akkord. Der Bass steigt einen Schritt statt zu springen. Das klingt überraschend, oft wehmütig, und die Musik muss noch einmal Anlauf nehmen.',
      ],
      examples: [
        { item: cad('plagal'), note: 'IV – I, das „Amen“' },
        { item: cad('deceptive'), note: 'V – vi, der Trugschluss' },
        { item: cad('authentic'), note: 'zum Vergleich: V – I' },
      ],
      tip: 'Kommt der Schluss mit Spannung (Dominante) oder sanft (Subdominante)? Und landet er in Dur (Tonika) oder überraschend in Moll (vi)?',
      confusion:
        'Trugschluss und Ganzschluss beginnen gleich. Erst der letzte Akkord entscheidet: Dur und zu Hause (Ganzschluss) oder Moll und „doch noch nicht“ (Trugschluss).',
    },
  },
  {
    slug: 'tonikaparallele',
    title: 'Die Tonikaparallele',
    summary: 'vi (Tp).',
    section: 3,
    exercise: 'harmony.chordDegree',
    kind: 'standard',
    newItems: [maj('vi')],
    booklet: {
      intro: [
        'Die sechste Stufe (vi) ist ein Moll-Akkord und teilt zwei Töne mit der Tonika. In der Funktionstheorie heißt sie Tonikaparallele (Tp): Sie vertritt die Tonika, klingt aber dunkler.',
        'In der Popmusik ist die vi überall: in I – V – vi – IV, in I – vi – IV – V und als Anfang vieler Refrains.',
      ],
      examples: [
        { item: maj('vi'), note: 'in C-Dur: a-Moll' },
        { item: maj('I'), note: 'zum Vergleich: C-Dur' },
      ],
      tip: 'Moll-Klang nach einer Dur-Kadenz? Dann ist es (bisher) immer die vi.',
      confusion:
        'Die vi klingt verwandt mit der I, weil sie zwei Töne gemeinsam haben. Achte auf die Farbe: Dur (I) oder Moll (vi)?',
    },
  },
  {
    slug: 'ii-iii',
    title: 'ii und iii',
    summary: 'Subdominant- und Dominantparallele.',
    section: 3,
    exercise: 'harmony.chordDegree',
    kind: 'standard',
    newItems: [maj('ii'), maj('iii')],
    booklet: {
      intro: [
        'Zwei weitere Moll-Akkorde der Durtonleiter: die ii (Subdominantparallele, Sp) und die iii (Dominantparallele, Dp).',
        'Die ii hat Subdominant-Charakter und führt gern zur V – das ist die berühmte ii – V – I des Jazz. Die iii ist einer der seltensten Akkorde der Tonart; sie klingt schwebend und steht oft zwischen I und vi oder IV.',
      ],
      examples: [
        { item: maj('ii'), note: 'in C-Dur: d-Moll' },
        { item: maj('iii'), note: 'in C-Dur: e-Moll' },
        { item: maj('vi'), note: 'zum Vergleich: a-Moll' },
      ],
      tip: 'Drei Moll-Akkorde: Die ii will weiter zur V (Spannung nach vorn), die vi ist ein ruhiger „Moll-Ort“, die iii schwebt zwischen Tonika und Dominante.',
      confusion:
        'ii und IV haben zwei gemeinsame Töne und dieselbe Funktion. Unterscheide sie an der Farbe: Dur (IV) oder Moll (ii).',
    },
  },
  {
    slug: 'alle-dur',
    title: 'Alle Akkorde in Dur',
    summary: 'I bis vii°.',
    section: 3,
    exercise: 'harmony.chordDegree',
    kind: 'standard',
    newItems: [maj('vii0')],
    pool: ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii0'].map(maj),
    booklet: {
      intro: [
        'Der letzte leitereigene Akkord: der verminderte Dreiklang auf der siebten Stufe (vii°). Er klingt eng und spannungsvoll und wirkt wie eine Dominante ohne Grundton – in der Funktionstheorie heißt er verkürzter Dominantseptakkord (Đ⁷).',
        'Danach mischen sich alle sieben Akkorde der Durtonleiter: drei Dur-Akkorde (I, IV, V), drei Moll-Akkorde (ii, iii, vi) und der verminderte (vii°).',
      ],
      examples: [
        { item: maj('vii0'), note: 'in C-Dur: h-vermindert' },
        { item: maj('V'), note: 'zum Vergleich: G-Dur' },
      ],
      tip: 'Erst die Farbe bestimmen (Dur, Moll, vermindert), dann die Rolle: entspannt, öffnend oder drängend.',
      confusion:
        'vii° und V lösen sich beide zur I auf. Die V klingt voll und offen, die vii° eng und gepresst.',
    },
  },
  {
    slug: 'pop-folgen',
    title: 'Pop-Folgen',
    summary: 'I – V – vi – IV, I – vi – IV – V und der Kanon.',
    section: 3,
    exercise: 'harmony.progression',
    kind: 'standard',
    newItems: [
      progressionItem('axis'),
      progressionItem('fifties'),
      progressionItem('sensitive'),
      progressionItem('canon'),
    ],
    booklet: {
      intro: [
        'Viele Hits benutzen dieselben vier Akkorde in leicht anderer Reihenfolge. Wer diese Folgen erkennt, kann unzählige Songs sofort mitspielen.',
        'I – V – vi – IV ist die Pop-Folge schlechthin. I – vi – IV – V kennt man aus den 50ern (Doo-Wop). vi – IV – I – V ist dieselbe Pop-Folge, nur mit Moll begonnen. Die Kanon-Folge (I – V – vi – iii – IV – I – IV – V) stammt aus Pachelbels Kanon und steckt in vielen Balladen.',
      ],
      examples: [
        { item: progressionItem('axis') },
        { item: progressionItem('fifties') },
        { item: progressionItem('sensitive') },
        { item: progressionItem('canon') },
      ],
      tip: 'Achte auf den zweiten Akkord: Kommt nach der I die V (Pop-Folge) oder gleich der Moll-Akkord vi (50er-Folge)? Beginnt es in Moll, ist es vi – IV – I – V.',
      confusion:
        'Pop-Folge und Moll-Start sind dieselben Akkorde. Entscheidend ist, wo du „zu Hause“ hörst: am Anfang (I – V – vi – IV) oder erst beim dritten Akkord (vi – IV – I – V).',
    },
  },
  {
    slug: 'moll-hauptfunktionen',
    title: 'Moll: i, iv, V',
    summary: 'Die Hauptfunktionen in Moll.',
    section: 3,
    exercise: 'harmony.chordDegree',
    kind: 'standard',
    newItems: [min('i'), min('iv'), min('V')],
    requires: [{ course: 'degrees', unit: 'moll-dreiklang' }],
    booklet: {
      intro: [
        'Jetzt in Moll: Die Tonika (i) und die Subdominante (iv) sind Moll-Akkorde. Die Dominante ist meist ein Dur-Akkord (V), weil sie den Leitton aus dem harmonischen Moll bekommt – so zieht sie genauso stark zurück wie in Dur.',
        'In der Funktionstheorie schreibt man Moll-Funktionen klein: t und s. Die Dur-Dominante bleibt ein großes D.',
      ],
      examples: [
        { item: min('i'), note: 'in a-Moll: a-Moll' },
        { item: min('iv'), note: 'in a-Moll: d-Moll' },
        { item: min('V'), note: 'in a-Moll: E-Dur' },
      ],
      tip: 'In Moll ist die Dominante der einzige Dur-Akkord unter den dreien – hörst du Dur, ist es die V.',
    },
  },
  {
    slug: 'moll-folgen',
    title: 'Moll: VI, VII, III',
    summary: 'Moll-Folgen und die andalusische Kadenz.',
    section: 3,
    exercise: 'harmony.progression',
    kind: 'standard',
    newItems: [
      progressionItem('minor-basic'),
      progressionItem('minor-pop'),
      progressionItem('andalusian'),
    ],
    booklet: {
      intro: [
        'Natürliches Moll hat drei Dur-Akkorde auf den Stufen III, VI und VII. Sie geben Moll-Songs ihren typischen Klang zwischen Melancholie und Kraft.',
        'i – VI – III – VII ist die Moll-Pop-Folge (dieselben Akkorde wie die Pop-Folge in Dur, nur von der Parallele aus gedacht). Die andalusische Kadenz i – VII – VI – V steigt Stufe für Stufe im Bass hinab – Flamenco, aber auch viele Rock-Songs.',
      ],
      examples: [
        { item: progressionItem('minor-basic') },
        { item: progressionItem('minor-pop') },
        { item: progressionItem('andalusian') },
      ],
      tip: 'Hör auf den Bass: Bei der andalusischen Kadenz geht er gleichmäßig abwärts (1 – ♭7 – ♭6 – 5), bei der Moll-Pop-Folge springt er.',
    },
  },
  {
    slug: 'akkorddiktat-4',
    title: 'Akkorddiktat: 4 Akkorde',
    summary: 'Eine diatonische Folge aufschreiben.',
    section: 3,
    exercise: 'harmony.dictation',
    kind: 'standard',
    newItems: [dict('tsd', 4), dict('diatonic', 4)],
    booklet: {
      intro: [
        'Im Akkorddiktat schreibst du eine ganze Folge auf, Akkord für Akkord. Der erste Akkord ist immer die Tonika. Zuerst kommen nur I, IV und V, danach alle Akkorde der Durtonleiter.',
        'So arbeiten auch Aufnahmeprüfungen: Erst den Bass hören, dann die Farbe jedes Akkords (Dur, Moll, vermindert), dann die Stufe bestimmen.',
      ],
      examples: [{ item: dict('tsd', 4) }, { item: dict('diatonic', 4) }],
      tip: 'Verfolge zuerst den Bass und schreib dir die Basstöne auf. Ein Dur-Akkord über der 1, 4 oder 5 ist I, IV oder V; ein Moll-Akkord über der 2, 3 oder 6 ist ii, iii oder vi.',
      confusion:
        'Achte auf den vorletzten Akkord: Vor der Schluss-Tonika steht fast immer die V oder die IV.',
    },
  },
  {
    slug: 'dominantseptakkord',
    title: 'Der Dominantseptakkord',
    summary: 'V⁷ und seine Auflösung.',
    section: 3,
    exercise: 'harmony.chordDegree',
    kind: 'standard',
    newItems: [maj('V7'), min('V7')],
    requires: [{ course: 'chords', unit: 'dur-dom7' }],
    booklet: {
      intro: [
        'Die Dominante bekommt eine kleine Septime dazu: der Dominantseptakkord V⁷ (D⁷). Die Septime will einen Halbton abwärts, der Leitton einen Halbton aufwärts – deshalb zieht V⁷ noch stärker zur Tonika als V.',
        'In Dur und Moll ist V⁷ derselbe Akkord, weil auch in Moll die Dominante den Leitton bekommt.',
      ],
      examples: [
        { item: maj('V7'), note: 'in C-Dur: G⁷' },
        { item: maj('V'), note: 'zum Vergleich: G-Dur' },
        { item: min('V7'), note: 'in a-Moll: E⁷' },
      ],
      tip: 'Klingt die Dominante „rauer“ und noch drängender? Dann ist die Septime dabei.',
      confusion:
        'V und V⁷ unterscheiden sich nur in einem Ton. Lausche nach dem leichten Reiben (Tritonus zwischen Leitton und Septime).',
    },
  },

  // ── Abschnitt 4: Vertiefung ──────────────────────────────────────────────
  {
    slug: 'umkehrungen-folgen',
    title: 'Umkehrungen in Folgen',
    summary: 'I⁶, I⁶₄, V⁶ – den Bass verfolgen.',
    section: 4,
    exercise: 'harmony.bassline',
    kind: 'standard',
    newItems: [bass('inv', 3), bass('inv', 4), bass('inv', 5)],
    booklet: {
      intro: [
        'Akkorde stehen nicht immer in Grundstellung. Liegt die Terz im Bass (Sextakkord, I⁶), wird die Basslinie geschmeidiger. Der Quartsextakkord I⁶₄ vor der Dominante (Quartsextvorhalt) ist eine der wichtigsten Wendungen der Klassik.',
        'Hier hörst du Folgen mit I, I⁶, I⁶₄, ii⁶, IV, V, V⁶, V⁷ und vi. Du benennst wieder nur den Basston jedes Akkords – jetzt können auch 3, 6 und 7 vorkommen.',
      ],
      examples: [{ item: bass('inv', 3) }, { item: bass('inv', 4) }, { item: bass('inv', 5) }],
      tip: 'Ein Bass, der in kleinen Schritten läuft (1 – 7 – 1 oder 3 – 4 – 5), deutet auf Umkehrungen. Die 7 im Bass ist fast immer V⁶, gefolgt von der 1.',
      confusion:
        'Beim Quartsextvorhalt liegt die 5 zweimal hintereinander im Bass (I⁶₄ – V). Die Harmonie ändert sich, der Bass bleibt.',
    },
  },
  {
    slug: 'oberstimme',
    title: 'Die Oberstimme',
    summary: 'Die Melodie der obersten Stimme in Folgen.',
    section: 4,
    exercise: 'harmony.topline',
    kind: 'standard',
    newItems: [top('tsd', 3), top('tsd', 4), top('diatonic', 4)],
    booklet: {
      intro: [
        'Zwischen Bass und Oberstimme spielt sich die Musik ab. Die Oberstimme einer Akkordfolge ist oft schon eine Melodie: Im klassischen Satz bewegt sie sich in kleinen Schritten von Akkord zu Akkord.',
        'Die oberste Stimme ist lauter gespielt. Benenne ihre Stufen – das ist dieselbe Fähigkeit wie bei Tonfolgen, nur jetzt mit Akkorden darunter.',
      ],
      examples: [{ item: top('tsd', 3) }, { item: top('tsd', 4) }, { item: top('diatonic', 4) }],
      tip: 'Hör die Folge zuerst und summe nur die höchsten Töne mit. Die Oberstimme bleibt gern auf demselben Ton oder geht einen Schritt – große Sprünge sind selten.',
    },
  },
  {
    slug: 'doppeldominante',
    title: 'Doppeldominante',
    summary: 'V/V (DD) gegen ii und IV.',
    section: 4,
    exercise: 'harmony.chromatic',
    kind: 'standard',
    newItems: [chr('IV'), chr('ii'), chr('V/V'), chr('V7/V')],
    booklet: {
      intro: [
        'Bisher kamen nur leitereigene Akkorde vor. Jetzt wird es chromatisch: Ein Akkord borgt sich einen Ton, der nicht in der Tonleiter steht. Das bekannteste Beispiel ist die Doppeldominante – die Dominante der Dominante.',
        'In C-Dur ist G-Dur die Dominante. Deren Dominante ist D-Dur (V/V, in Funktionen DD), oft mit Septime als D⁷ (V⁷/V, DD⁷). Das Fis darin ist der Leitton zu G: Die Doppeldominante zieht deshalb stark zur Dominante hin.',
        'Du hörst kurze Phrasen. An der genannten Stelle steht entweder die Doppeldominante oder ein leitereigener Akkord mit derselben Aufgabe: ii (Sp) oder IV (S).',
      ],
      examples: [
        { item: chr('V/V'), note: 'in C-Dur: D-Dur vor G-Dur' },
        { item: chr('ii'), note: 'zum Vergleich: d-Moll an derselben Stelle' },
        { item: chr('V7/V'), note: 'mit Septime: D⁷' },
      ],
      tip: 'ii und V/V haben denselben Grundton. Klingt der Akkord hell (Dur), ist es die Doppeldominante; klingt er weich (Moll), ist es die ii.',
      confusion:
        'V/V und V⁷/V unterscheiden sich nur in der Septime. Mit Septime klingt der Akkord rauer und drängender.',
    },
  },
  {
    slug: 'zwischendominanten',
    title: 'Alle Zwischendominanten',
    summary: 'V⁷/ii, V⁷/iii, V⁷/IV, V⁷/vi.',
    section: 4,
    exercise: 'harmony.chromatic',
    kind: 'standard',
    newItems: [chr('V7/ii'), chr('V7/vi'), chr('V7/IV'), chr('V7/iii')],
    pool: [chr('V7/V'), chr('V7/ii'), chr('V7/iii'), chr('V7/IV'), chr('V7/vi')],
    booklet: {
      intro: [
        'Jeder Dur- und Moll-Akkord der Tonart (außer vii°) kann seine eigene Dominante bekommen. Diese Zwischendominanten sind Dominantseptakkorde, die sich eine Quinte abwärts auflösen. In Funktionen schreibt man (D⁷). Die Antworten hier nennen das Ziel in eckigen Klammern dazu, z. B. (D⁷)[Sp]. In Büchern stehen eckige Klammern nur, wenn das Ziel ausbleibt.',
        'In C-Dur führt A⁷ nach d-Moll (V⁷/ii), H⁷ nach e-Moll (V⁷/iii), C⁷ nach F-Dur (V⁷/IV), E⁷ nach a-Moll (V⁷/vi) und D⁷ nach G-Dur (V⁷/V).',
        'Der Trick: Hör auf den Akkord danach. Wohin sich der Dominantseptakkord auflöst, verrät dir, welche Zwischendominante es war.',
      ],
      examples: [
        { item: chr('V7/ii'), note: 'in C-Dur: A⁷ → d-Moll' },
        { item: chr('V7/vi'), note: 'E⁷ → a-Moll' },
        { item: chr('V7/IV'), note: 'C⁷ → F-Dur' },
        { item: chr('V7/iii'), note: 'H⁷ → e-Moll' },
      ],
      tip: 'Bestimme zuerst den Zielakkord (ii, iii, IV, V oder vi). Die Zwischendominante davor ist V⁷ von diesem Ziel.',
      confusion:
        'V⁷/IV klingt wie die Tonika mit kleiner Septime, fast wie im Blues. Der Unterschied: Danach kommt die IV.',
    },
  },
  {
    slug: 'moll-farben',
    title: 'Moll-Farben in Dur',
    summary: 'iv, ♭VI, ♭VII (Modal Interchange).',
    section: 4,
    exercise: 'harmony.chromatic',
    kind: 'standard',
    newItems: [chr('iv'), chr('bVI'), chr('bVII')],
    pool: [chr('IV'), chr('iv'), chr('bVI'), chr('bVII')],
    booklet: {
      intro: [
        'Dur-Stücke leihen sich gern Akkorde aus dem gleichnamigen Moll. Das heißt Modal Interchange oder Moll-Eintrübung. Die drei häufigsten: die Moll-Subdominante iv (s), ♭VI (sP) und ♭VII (dP).',
        'In C-Dur sind das f-Moll, As-Dur und B-Dur. Alle enthalten Töne aus c-Moll (As, Es oder B) und färben die helle Dur-Welt kurz dunkel ein – ein Klang aus unzähligen Pop-Songs und Filmmusiken.',
        'I – IV – iv – I klingt nach Abschied, I – ♭VI – ♭VII – I nach Hymne, I – ♭VII – IV – I nach Rock.',
      ],
      examples: [
        { item: chr('iv'), note: 'in C-Dur: f-Moll' },
        { item: chr('bVI'), note: 'As-Dur' },
        { item: chr('bVII'), note: 'B-Dur' },
      ],
      tip: 'IV und iv unterscheiden sich nur in der Terz (A oder As). Wird die Subdominante plötzlich traurig, ist es die iv.',
      confusion:
        '♭VI und ♭VII sind beide Dur-Akkorde aus dem Moll. ♭VII liegt einen Ganzton unter der Tonika und führt oft direkt zurück zur I, ♭VI liegt eine große Terz darunter und klingt weiter weg.',
    },
  },
  {
    slug: 'blues',
    title: '12-Takt-Blues',
    summary: 'Form und Akkorde erkennen.',
    section: 4,
    exercise: 'harmony.progression',
    kind: 'standard',
    newItems: [
      progressionItem('blues'),
      progressionItem('blues-quick'),
      progressionItem('blues-old'),
    ],
    pool: [progressionItem('blues'), progressionItem('blues-quick'), progressionItem('blues-old')],
    related: [],
    booklet: {
      intro: [
        'Der Blues hat zwölf Takte und drei Akkorde, alle als Septakkorde: I⁷, IV⁷ und V⁷. Die Grundform: vier Takte I⁷, zwei Takte IV⁷, zwei Takte I⁷, dann V⁷ – IV⁷ – I⁷ – V⁷ (der letzte Takt ist der Turnaround zurück an den Anfang).',
        'Beim Quick Change kommt die IV schon im zweiten Takt. In der älteren Form stehen in Takt 9 und 10 zwei Dominanten (V⁷ – V⁷) und die Form endet auf der I.',
      ],
      examples: [
        { item: progressionItem('blues'), note: 'Grundform' },
        { item: progressionItem('blues-quick'), note: 'IV schon im 2. Takt' },
        { item: progressionItem('blues-old'), note: 'V⁷ – V⁷ in Takt 9 und 10' },
      ],
      tip: 'Zähl die Takte mit (jeder Akkord ist ein Takt). Entscheidend sind Takt 2 und Takt 10.',
    },
  },
  {
    slug: 'ii-v-i',
    title: 'ii–V–I',
    summary: 'In Dur und Moll mit Vierklängen.',
    section: 4,
    exercise: 'harmony.progression',
    kind: 'standard',
    newItems: [
      progressionItem('two-five-one'),
      progressionItem('two-five-one-minor'),
      progressionItem('turnaround'),
    ],
    pool: [
      progressionItem('two-five-one'),
      progressionItem('two-five-one-minor'),
      progressionItem('turnaround'),
    ],
    related: [],
    requires: [{ course: 'chords', unit: 'alle-septakkorde' }],
    booklet: {
      intro: [
        'Die ii – V – I ist die wichtigste Wendung im Jazz: iim⁷ – V⁷ – Imaj⁷. In Moll wird daraus iiø⁷ – V⁷ – im⁷, mit halbvermindertem Akkord auf der zweiten Stufe.',
        'Der Turnaround I – vi – ii – V führt am Ende eines Stücks zurück zum Anfang. Alle Akkorde klingen hier als Vierklänge in enger Lage, wie ein Pianist sie greift.',
      ],
      examples: [
        { item: progressionItem('two-five-one') },
        { item: progressionItem('two-five-one-minor') },
        { item: progressionItem('turnaround') },
      ],
      tip: 'Endet die Folge ruhig auf einem hellen maj⁷-Akkord (Dur) oder dunkel auf m⁷ (Moll)? Und endet sie überhaupt – oder auf der Dominante, die weiterwill (Turnaround)?',
    },
  },
  {
    slug: 'akkorddiktat-6',
    title: 'Akkorddiktat: 6 Akkorde',
    summary: 'Mit Umkehrungen und Zwischendominanten.',
    section: 4,
    exercise: 'harmony.dictation',
    kind: 'standard',
    newItems: [dict('inv', 6), dict('chroma', 6)],
    booklet: {
      intro: [
        'Die Diktate werden länger: sechs Akkorde, mit Umkehrungen (I⁶, I⁶₄, V⁶) und Zwischendominanten (V⁷/V, V⁷/ii, V⁷/vi). In jeder Folge mit Zwischendominanten steckt mindestens eine.',
        'Zwischendominanten erkennst du am tonartfremden Ton (in C-Dur zum Beispiel Fis, Cis oder Gis) und an ihrer Auflösung eine Quinte abwärts.',
      ],
      examples: [{ item: dict('inv', 6) }, { item: dict('chroma', 6) }],
      tip: 'Erst den Bass mitschreiben, dann die Akkordfarbe. Ein Dur- oder Dominantseptakkord dort, wo in der Tonart Moll stehen müsste (über der 2, 3 oder 6), ist fast immer eine Zwischendominante.',
      confusion:
        'I⁶₄ vor V klingt wie eine Dominante, obwohl die Töne der Tonika erklingen: Im Bass liegt schon die 5.',
    },
  },

  // ── Abschnitt 5: Prüfungsreife ───────────────────────────────────────────
  {
    slug: 'tritonus-substitution',
    title: 'Tritonus-Substitution',
    summary: '♭II⁷ statt V⁷.',
    section: 5,
    exercise: 'harmony.chromatic',
    kind: 'standard',
    newItems: [chr('V7'), chr('subV7')],
    related: [],
    pool: [chr('V7'), chr('subV7')],
    booklet: {
      intro: [
        'Im Jazz wird die Dominante oft ersetzt: Statt G⁷ erklingt Des⁷, ein Dominantseptakkord einen Halbton über der Tonika (♭II⁷). Beide Akkorde teilen den Tritonus (H–F bzw. Ces–F), der zur Tonika drängt.',
        'Der Bass läuft dann chromatisch abwärts: D – Des – C statt D – G – C. Das klingt weicher und eleganter als der Quintfall. Alle Akkorde klingen hier als Vierklänge wie im Jazz.',
      ],
      examples: [
        { item: chr('subV7'), note: 'in C-Dur: Dm⁷ – Des⁷ – Cmaj⁷' },
        { item: chr('V7'), note: 'zum Vergleich: Dm⁷ – G⁷ – Cmaj⁷' },
      ],
      tip: 'Hör auf den Bass: Springt er eine Quinte abwärts (oder Quarte aufwärts) in die Tonika, ist es V⁷; rutscht er einen Halbton abwärts, ist es ♭II⁷.',
    },
  },
  {
    slug: 'verminderte-durchgaenge',
    title: 'Verminderte Durchgänge',
    summary: '♯i°⁷ und ♯ii°⁷ zwischen leitereigenen Akkorden.',
    section: 5,
    exercise: 'harmony.chromatic',
    kind: 'standard',
    newItems: [chr('#i07'), chr('#ii07')],
    related: [chr('V7/ii'), chr('V7/iii')],
    pool: [chr('V7/ii'), chr('V7/iii'), chr('#i07'), chr('#ii07')],
    booklet: {
      intro: [
        'Verminderte Septakkorde füllen die Lücke zwischen zwei Akkorden, deren Bass einen Ganzton auseinanderliegt. In C-Dur führt Cis°⁷ (♯i°⁷) von C-Dur nach d-Moll, Dis°⁷ (♯ii°⁷) nach C-Dur mit E im Bass (I⁶) oder nach e-Moll.',
        'Der Bass steigt dabei chromatisch: C – Cis – D oder D – Dis – E. Funktional sind diese Akkorde verkürzte Zwischendominanten mit kleiner None (Đ⁹): Cis°⁷ klingt wie A⁷ ohne Grundton.',
        'Zum Vergleich kommen die vollständigen Zwischendominanten V⁷/ii und V⁷/iii an dieselben Stellen.',
      ],
      examples: [
        { item: chr('#i07'), note: 'in C-Dur: Cis°⁷ → d-Moll' },
        { item: chr('V7/ii'), note: 'zum Vergleich: A⁷ → d-Moll' },
        { item: chr('#ii07'), note: 'Dis°⁷ → C-Dur mit E im Bass' },
      ],
      tip: 'Ein verminderter Septakkord klingt symmetrisch und schwebend, ohne klaren Grundton. Eine Zwischendominante steht dagegen fest auf ihrem Grundton.',
      confusion:
        '♯i°⁷ und V⁷/ii führen beide zur ii. Der verminderte Akkord klingt enger und dunkler, die Zwischendominante voller.',
    },
  },
  {
    slug: 'neapolitaner-uebermaessig',
    title: 'Neapolitaner und übermäßiger Sextakkord',
    summary: 'sN und It⁺⁶ – die Klassiker in Moll.',
    section: 5,
    exercise: 'harmony.chromatic',
    kind: 'standard',
    newItems: [chrMin('iv'), chrMin('ii0.1'), chrMin('bII.1'), chrMin('It6'), chrMin('V7/V')],
    related: [],
    pool: [chrMin('iv'), chrMin('ii0.1'), chrMin('bII.1'), chrMin('It6'), chrMin('V7/V')],
    booklet: {
      intro: [
        'Zwei Klassiker der Harmonik in Moll. Der Neapolitaner (N⁶, in Funktionen sN) ist ein Dur-Akkord auf der tiefen zweiten Stufe, meist als Sextakkord: in a-Moll B-Dur mit D im Bass. Er ersetzt die Subdominante und klingt dramatisch.',
        'Der übermäßige Sextakkord (It⁺⁶) steht auf der tiefen sechsten Stufe: in a-Moll F – A – Dis. Die übermäßige Sexte F–Dis öffnet sich nach außen zur Oktave E–E, direkt in die Dominante hinein.',
        'Daneben stehen die übrigen Wege zur Dominante: iv (s), ii°⁶ (s⁶) und die Doppeldominante V⁷/V (DD⁷). Alle Phrasen stehen in Moll.',
      ],
      examples: [
        { item: chrMin('bII.1'), note: 'in a-Moll: B-Dur mit D im Bass' },
        { item: chrMin('It6'), note: 'F – A – Dis, dann E-Dur' },
        { item: chrMin('iv'), note: 'zum Vergleich: d-Moll' },
      ],
      tip: 'Neapolitaner: ein Dur-Akkord, der trotzdem fremd und dunkel wirkt. Übermäßiger Sextakkord: Bass und Oberstimme laufen in Gegenbewegung nach außen auf die Dominante.',
      confusion:
        'Der übermäßige Sextakkord klingt wie ein Dominantseptakkord auf F. Er löst sich aber nicht nach B auf, sondern nach E – in die Dominante.',
    },
  },
  {
    slug: 'modulation-wohin',
    title: 'Modulation: wohin?',
    summary: 'Zur Dominante, Subdominante, Parallele.',
    section: 5,
    exercise: 'harmony.modulation',
    kind: 'standard',
    newItems: [modMaj('dominant'), modMaj('subdominant'), modMaj('relative')],
    booklet: {
      intro: [
        'Eine Modulation führt von einer Tonart in eine andere. Zuerst festigt eine Kadenz die Ausgangstonart. Dann kommt ein Umdeutungsakkord, der in beiden Tonarten zu Hause ist, und danach eine Kadenz in der neuen Tonart.',
        'Die drei nächsten Ziele: die Dominante (eine Quinte höher, C-Dur → G-Dur), die Subdominante (eine Quinte tiefer, C-Dur → F-Dur) und die Paralleltonart (C-Dur → a-Moll).',
      ],
      examples: [
        { item: modMaj('dominant'), note: 'C-Dur → G-Dur' },
        { item: modMaj('subdominant'), note: 'C-Dur → F-Dur' },
        { item: modMaj('relative'), note: 'C-Dur → a-Moll' },
      ],
      tip: 'Merk dir den alten Grundton und sing ihn am Ende. Klingt er jetzt wie die 4, bist du in der Dominante; wie die 5, in der Subdominante. Endet die Folge in Moll, ist es die Paralleltonart.',
      confusion:
        'Dominante und Subdominante enden beide in Dur. Achte auf den neuen Ton: Fis (Dominante) klingt heller, B (Subdominante) weicher.',
    },
  },
  {
    slug: 'modulation-erkennen',
    title: 'Modulation erkennen',
    summary: 'Alle nahen Zieltonarten, aus Dur und Moll.',
    section: 5,
    exercise: 'harmony.modulation',
    kind: 'standard',
    newItems: [
      modMaj('supertonic'),
      modMaj('mediant'),
      modMaj('parallel'),
      modMin('relative'),
      modMin('dominant'),
      modMin('subdominant'),
    ],
    introGroups: [
      [modMaj('supertonic'), modMaj('mediant'), modMaj('parallel')],
      [modMin('relative'), modMin('dominant'), modMin('subdominant')],
    ],
    booklet: {
      intro: [
        'Jetzt kommen alle nahen Ziele dazu. Aus Dur: die Subdominantparallele (ii, C-Dur → d-Moll), die Dominantparallele (iii, C-Dur → e-Moll) und die Variante, das gleichnamige Moll (C-Dur → c-Moll).',
        'Und aus Moll: zur Paralleltonart (a-Moll → C-Dur), zur Moll-Dominante (a-Moll → e-Moll) und zur Moll-Subdominante (a-Moll → d-Moll).',
      ],
      examples: [
        { item: modMaj('supertonic'), note: 'C-Dur → d-Moll' },
        { item: modMaj('mediant'), note: 'C-Dur → e-Moll' },
        { item: modMaj('parallel'), note: 'C-Dur → c-Moll' },
        { item: modMin('relative'), note: 'a-Moll → C-Dur' },
      ],
      tip: 'Erst das Tongeschlecht am Schluss (Dur oder Moll), dann der Abstand des neuen Grundtons zum alten. Bei der Variante bleibt der Grundton gleich – nur das Licht geht aus.',
      confusion:
        'Subdominantparallele und Dominantparallele enden beide in Moll. Der neue Grundton liegt einen Ganzton (ii) oder eine große Terz (iii) über dem alten.',
    },
  },
  {
    slug: 'akkorddiktat-8',
    title: 'Akkorddiktat: 8 Akkorde',
    summary: 'Chromatisch, Prüfungsniveau.',
    section: 5,
    exercise: 'harmony.dictation',
    kind: 'standard',
    newItems: [dict('chroma', 8), dict('exam', 8)],
    booklet: {
      intro: [
        'Prüfungsniveau: acht Akkorde mit Umkehrungen, Zwischendominanten, Moll-Subdominante und ♭VI. In den chromatischen Folgen stecken mindestens zwei tonartfremde Akkorde.',
        'Arbeite in Durchgängen: erst den Bass, dann die Akkordfarben (Dur, Moll, Dominantseptakkord), zuletzt Stufen und Funktionen.',
      ],
      examples: [{ item: dict('chroma', 8) }, { item: dict('exam', 8) }],
      tip: 'Chromatische Akkorde verraten sich durch einen tonartfremden Ton. Steigt dieser Ton einen Halbton (Fis → G), ist es meist eine Zwischendominante; fällt er einen Halbton (As → G), ist es eine Moll-Farbe wie iv oder ♭VI.',
    },
  },
];

// ── Abschnitt 6: Meisterschaft (D-128) ─────────────────────────────────────
// Moll vollständig, lange Linien und Diktate, alle chromatischen Akkorde und Modulationen
// auf allen Klangfarben, am Ende alle Stufen mit 95 %.

const minCad = (type: CadenceType) => cadenceTypeItem('minor', type);

UNITS.push(
  {
    slug: 'moll-alle-stufen',
    title: 'Alle Stufen in Moll',
    summary: 'III, VI, VII, v, ii° und vii° in Moll.',
    section: 6,
    exercise: 'harmony.chordDegree',
    kind: 'standard',
    newItems: [min('III'), min('VI'), min('VII'), min('v'), min('ii0'), min('vii0'), min('vii07')],
    introGroups: [
      [min('III'), min('VI'), min('VII')],
      [min('v'), min('ii0'), min('vii0'), min('vii07')],
    ],
    passAt: MASTER_PASS,
    booklet: {
      intro: [
        'In Moll kennst du i, iv und V. Jetzt kommen die übrigen Akkorde dazu: die Dur-Akkorde III, VI und VII, die Moll-Dominante v und die verminderten Akkorde ii° und vii°.',
        'Gerade III, VI und VII machen den typischen Klang von Pop- und Filmmusik in Moll aus (etwa i–VI–III–VII).',
      ],
      examples: [
        { item: min('VI'), note: 'in a-Moll: F-Dur' },
        { item: min('VII'), note: 'in a-Moll: G-Dur' },
        { item: min('vii07'), note: 'in a-Moll: gis-h-d-f' },
      ],
      tip: 'III, VI und VII sind Dur-Akkorde und klingen in Moll hell. v ist die weiche Moll-Dominante ohne Leitton, V die scharfe mit Leitton.',
      confusion:
        'VI und iv teilen sich zwei Töne. VI ist aber ein Dur-Akkord, iv ein Moll-Akkord, und der Bass von VI liegt eine kleine Terz höher.',
    },
  },
  {
    slug: 'moll-schluesse',
    title: 'Schlüsse in Moll',
    summary: 'Ganz-, Halb-, plagaler und Trugschluss in Moll.',
    section: 6,
    exercise: 'harmony.cadenceType',
    kind: 'standard',
    newItems: [minCad('authentic'), minCad('half'), minCad('plagal'), minCad('deceptive')],
    passAt: MASTER_PASS,
    booklet: {
      intro: [
        'Die vier Schlüsse kennst du in Dur. In Moll klingen sie dunkler: Der Trugschluss führt von V nach VI, der plagale Schluss von iv nach i.',
      ],
      examples: [{ item: minCad('authentic') }, { item: minCad('deceptive') }],
      tip: 'Endet es zuhause (i)? Dann Ganz- oder plagaler Schluss. Endet es offen auf V? Halbschluss. Kommt nach V etwas Unerwartetes? Trugschluss.',
      confusion:
        'Der Trugschluss in Moll landet auf einem Dur-Akkord (VI). Er klingt dadurch fast heller als das erwartete Ende.',
    },
  },
  {
    slug: 'basslinien-lang',
    title: 'Lange Basslinien',
    summary: 'Basslinien mit 6–8 Akkorden, in Moll und mit Umkehrungen.',
    section: 6,
    exercise: 'harmony.bassline',
    kind: 'standard',
    newItems: [bass('minor', 4), bass('minor', 6), bass('inv', 8), bass('diatonic', 8)],
    passAt: MASTER_PASS,
    booklet: {
      intro: [
        'Lange Basslinien in Moll und mit Umkehrungen: So läuft der Bass in Chorälen und in vielen Pop-Balladen.',
      ],
      examples: [{ item: bass('minor', 6) }, { item: bass('inv', 8) }],
      tip: 'Sing den Bass mit. Schrittweise Bewegung deutet oft auf Umkehrungen hin, Sprünge auf Grundstellungen.',
      confusion: 'In Moll verwechselt man ♭6 und 5 im Bass leicht. Die ♭6 will nach unten zur 5.',
    },
  },
  {
    slug: 'oberstimmen-lang',
    title: 'Lange Oberstimmen',
    summary: 'Oberstimmen mit 4–8 Akkorden, in Moll und mit Umkehrungen.',
    section: 6,
    exercise: 'harmony.topline',
    kind: 'standard',
    newItems: [top('minor', 4), top('minor', 6), top('inv', 6), top('diatonic', 8)],
    passAt: MASTER_PASS,
    booklet: {
      intro: [
        'Die oberste Stimme ist die, die man im Satz am deutlichsten hört. Jetzt sind die Folgen länger, in Moll und mit Umkehrungen.',
      ],
      examples: [{ item: top('minor', 4) }, { item: top('diatonic', 8) }],
      tip: 'Die Oberstimme bewegt sich meist schrittweise. Merk dir Anfangs- und Schlusston, dann füll die Mitte.',
      confusion:
        'Mittelstimmen lenken ab. Hör nur nach oben, als würdest du die Melodie mitsingen.',
    },
  },
  {
    slug: 'akkorddiktat-moll',
    title: 'Akkorddiktat in Moll',
    summary: '6 und 8 Akkorde in Moll aufschreiben.',
    section: 6,
    exercise: 'harmony.dictation',
    kind: 'standard',
    newItems: [dict('minor', 6), dict('minor', 8)],
    milestoneReplays: 3,
    passAt: MASTER_PASS,
    booklet: {
      intro: [
        'Akkorddiktate kennst du in Dur. Jetzt in Moll, mit allen leitereigenen Akkorden, harmonischer Dominante und verminderten Akkorden.',
      ],
      examples: [{ item: dict('minor', 6) }, { item: dict('minor', 8) }],
      tip: 'Erst den Bass, dann die Akkordfarbe (Dur, Moll, vermindert). Daraus folgt fast immer die Stufe.',
      confusion:
        'III und V klingen beide nach Dur. III steht auf der kleinen Terz der Tonart, V auf der Quinte.',
    },
  },
  {
    slug: 'chromatik-alle',
    title: 'Alle chromatischen Akkorde',
    summary:
      'Zwischendominanten, Mollfarben, Neapolitaner und Co. gemischt, auf allen Klangfarben.',
    section: 6,
    exercise: 'harmony.chromatic',
    kind: 'review',
    newItems: [],
    pool: harmonyChromatic.allItems(),
    fixed: { voices: ALL_TIMBRES },
    passAt: MASTER_PASS,
    booklet: {
      intro: [
        'Alle chromatischen Akkorde des Kurses gemischt, in Dur und Moll, auf Klavier, E-Piano, Orgel, Sinus und Pad.',
      ],
      examples: [{ item: chr('V7/vi') }, { item: chr('bVI') }, { item: chrMin('It6') }],
      tip: 'Frag dich: Wohin löst sich der fremde Akkord auf? Das Ziel verrät fast immer, was er war.',
      confusion:
        'V7/ii und V7/vi klingen ähnlich. Achte auf den Zielakkord: Moll auf der 2 oder auf der 6.',
    },
  },
  {
    slug: 'modulation-alle',
    title: 'Alle Modulationen',
    summary: 'Wohin moduliert das Stück? Alle Ziele aus Dur und Moll, auf allen Klangfarben.',
    section: 6,
    exercise: 'harmony.modulation',
    kind: 'review',
    newItems: [],
    pool: harmonyModulation.allItems(),
    fixed: { voices: ALL_TIMBRES },
    passAt: MASTER_PASS,
    booklet: {
      intro: [
        'Alle Modulationen gemischt: in die Dominante, die Subdominante, die Parallele und weiter, aus Dur und aus Moll.',
      ],
      examples: [{ item: modMaj('dominant') }, { item: modMin('relative') }],
      tip: 'Sing nach dem Ende den neuen Grundton und miss ihn am alten: Quinte höher, Quarte höher, kleine Terz tiefer?',
      confusion:
        'Dominante und Subdominante verwechselt man leicht. In der Dominante kommt ein erhöhter Ton dazu (von C-Dur nach G-Dur das fis), in der Subdominante ein erniedrigter (nach F-Dur das b).',
    },
  },
  {
    slug: 'akkorddiktat-meister',
    title: 'Meisterdiktat',
    summary: 'Acht Akkorde mit Umkehrungen, Moll, Chromatik und Prüfungsvorrat.',
    section: 6,
    exercise: 'harmony.dictation',
    kind: 'review',
    newItems: [],
    pool: [dict('inv', 8), dict('minor', 8), dict('chroma', 8), dict('exam', 8)],
    milestoneReplays: 3,
    passAt: MASTER_PASS,
    booklet: {
      intro: [
        'Die schwersten Akkorddiktate gemischt: acht Akkorde, mit Umkehrungen, in Moll, mit Zwischendominanten und Mollfarben.',
        'Im Meilenstein darfst du jede Folge dreimal wiederholen, wie in einer Aufnahmeprüfung.',
      ],
      examples: [{ item: dict('exam', 8) }],
      tip: 'Beim ersten Hören den Bass, beim zweiten die Farben, beim dritten die Lücken.',
      confusion:
        'Lange Diktate verrutschen in der Mitte. Zähl die Akkorde mit und setz feste Punkte (Tonika, Dominante).',
    },
  },
  {
    slug: 'meisterrunde',
    title: 'Meisterrunde',
    summary: 'Alle Akkordstufen in Dur und Moll, auf allen Klangfarben, bestanden ab 95 %.',
    section: 6,
    exercise: 'harmony.chordDegree',
    kind: 'review',
    newItems: [],
    pool: harmonyChordDegree.allItems(),
    fixed: { voices: ALL_TIMBRES },
    tempoGoalMs: 3000,
    passAt: FINAL_PASS,
    booklet: {
      intro: [
        'Die letzte Einheit des Kurses: jede Akkordstufe in Dur und Moll, auf allen Klangfarben, mit Zeitziel. Bestanden ist sie erst bei 95 %.',
        'Wer das schafft, hört Akkorde als Funktionen. Damit kannst du Lieder nach Gehör begleiten.',
      ],
      examples: [{ item: maj('iii') }, { item: min('VI') }, { item: min('vii07') }],
      tip: 'Erst die Farbe (Dur, Moll, vermindert), dann der Bass. Beides zusammen ergibt die Stufe.',
      confusion: 'ii und IV, iii und V, vi und I teilen sich Töne. Achte auf den tiefsten Ton.',
    },
  },
);

export const harmonyCourse: CourseDef = {
  id: 'harmony',
  title: 'Harmonik',
  description:
    'Akkorde in der Tonart hören: Stufen und Funktionen, Schlüsse, Pop- und Jazz-Folgen, Basslinie, Oberstimme, Chromatik, Modulation und Akkorddiktat bis Prüfungsniveau.',
  core: true,
  units: UNITS,
};
