import {
  cadenceTypeItem,
  chordDegreeItem,
  lineItem,
  progressionItem,
  type ChordSetId,
  type LineLength,
} from '@/exercises/harmony/items';
import type { CadenceType } from '@/exercises/harmony/items';
import type { CourseDef, UnitDef } from '@/learning/courses/types';

const maj = (token: string) => chordDegreeItem('major', token);
const min = (token: string) => chordDegreeItem('minor', token);
const cad = (type: CadenceType) => cadenceTypeItem('major', type);
const bass = (set: ChordSetId, n: LineLength) => lineItem('hbass', set, n);
const top = (set: ChordSetId, n: LineLength) => lineItem('htop', set, n);
const dict = (set: ChordSetId, n: LineLength) => lineItem('hdict', set, n);

/**
 * Kurs „Harmonik und Akkordfolgen“ (KURSE.md 3.8). Phase 6b: Einheiten 1–15, 19 und 20.
 * Chromatik, Modulation und die langen Diktate (16–18, 21–27) folgen mit Phase 6c.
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
        'Die ii hat Subdominant-Charakter und führt gern zur V – das ist die berühmte ii – V – I des Jazz. Die iii ist der seltenste Akkord der Tonart; sie klingt schwebend und steht oft zwischen I und vi oder IV.',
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
];

export const harmonyCourse: CourseDef = {
  id: 'harmony',
  title: 'Harmonik',
  description:
    'Akkorde in der Tonart hören: Stufen und Funktionen, Schlüsse, Pop- und Jazz-Folgen, Basslinie, Oberstimme und Akkorddiktat.',
  core: true,
  units: UNITS,
};
