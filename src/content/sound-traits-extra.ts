import { OCTAVE_BANDS } from '@/audio/effects';
import { parseInversionItem } from '@/exercises/chords/inversion';
import { parseOuterItem } from '@/exercises/chords/outer-voice';
import { parseCompItem, type CompLevel } from '@/exercises/eng/compression';
import { parseDistortionItem, type DistLevel, type FxKind } from '@/exercises/eng/distortion';
import { parseEqItem } from '@/exercises/eng/eq';
import { parseLevelItem, type LevelStep } from '@/exercises/eng/level';
import { parsePanItem, type PanPosition } from '@/exercises/eng/pan';
import { parseReverbItem, type ReverbKind } from '@/exercises/eng/reverb';
import { parseChordDegreeItem, parseProgressionItem } from '@/exercises/harmony/items';
import { parseChromaticItem } from '@/exercises/harmony/chromatic';
import { parseModulationItem, type ModulationTarget } from '@/exercises/harmony/modulation';
import { parseContourItem, type ContourShape } from '@/exercises/pitch/contour';
import { parseIntonationItem } from '@/exercises/pitch/intonation';
import { parseCountItem } from '@/exercises/poly/count';
import { parseMiddleItem, type MiddleDirection } from '@/exercises/poly/middle-voice';
import { parseMotionItem, type Motion } from '@/exercises/poly/motion';
import { parsePartItem, type Part } from '@/exercises/poly/which-voice';
import { parseMeterItem } from '@/exercises/rhythm/meter';
import { parsePolyItem } from '@/exercises/rhythm/polyrhythm';
import { parseSubdivisionItem } from '@/exercises/rhythm/subdivision';
import { parseSwingItem, type SwingFeel } from '@/exercises/rhythm/swing';
import { parseTempoItem, type TempoZone } from '@/exercises/rhythm/tempo';
import type { ItemKey } from '@/exercises/types';
import type { ProgressionTemplateId } from '@/generators/progression';
import type { Mode } from '@/theory/keys';

/**
 * Hörmerkmale für Akkordlagen, Harmonik, Rhythmus, Mehrstimmigkeit, Tontechnik und Tonhöhe
 * (D-136). Wie in `sound-traits.ts`: ein Satz zum Eindruck, wo es hilft zum Bau, nie mit
 * Liedbeispielen. Bei A/B-Vergleichen beschreibt der Satz die Seite mit der Veränderung (B).
 */

const INVERSION_TRAITS: Record<string, string> = {
  '3:0': 'Grundton im Bass: am ruhigsten und stabilsten.',
  '3:1': 'Terz im Bass: leichter und weniger fest, wie im Fluss.',
  '3:2': 'Quinte im Bass: offen und unruhig, die Quarte über dem Bass will sich auflösen.',
  '4:0': 'Grundton im Bass: Der Vierklang steht fest auf seinem Fundament.',
  '4:1': 'Terz im Bass: weicher, Septime und Grundton reiben ganz oben.',
  '4:2': 'Quinte im Bass: schwebend, Septime und Grundton reiben in der Mitte.',
  '4:3': 'Septime im Bass: sehr gespannt, der Bass will einen Schritt hinunter.',
};

const OUTER_TRAITS: Record<string, string> = {
  'bass:1': 'Grundton unten: Der Akkord ruht fest auf seinem Fundament.',
  'bass:3': 'Terz unten: leichter und weniger fest, der Akkord schwebt etwas.',
  'bass:5': 'Quinte unten: offen und unruhig, wie auf Zehenspitzen.',
  'top:1': 'Grundton oben: abgeschlossen und ruhig wie ein Schlusspunkt.',
  'top:3': 'Terz oben: warm und singend, die Farbe des Akkords liegt obenauf.',
  'top:5': 'Quinte oben: offen und hell, aber noch nicht ganz abgeschlossen.',
};

const CHORD_DEGREE_TRAITS: Record<Mode, Record<string, string>> = {
  major: {
    I: 'Tonika: Zuhause, alles ruht.',
    ii: 'Weicher Mollakkord, der gern zur Dominante führt.',
    iii: 'Mollig und schwebend, steht zwischen Tonika und Dominante.',
    IV: 'Subdominante: hell und offen, ein Schritt vom Zuhause weg.',
    V: 'Dominante: hell und gespannt, will zurück zur Tonika.',
    vi: 'Mollakkord mit zwei Tönen der Tonika: ihre weiche, traurige Seite.',
    vii0: 'Vermindert auf dem Leitton: eng und drängend, löst sich zur Tonika.',
    V7: 'Dominante mit Septime: noch mehr Zug nach Hause.',
  },
  minor: {
    i: 'Tonika in Moll: ein dunkles Zuhause.',
    ii0: 'Vermindert: gespannt, bereitet die Dominante vor.',
    III: 'Durakkord der Paralleltonart: ein heller Lichtblick in Moll.',
    iv: 'Mollsubdominante: dunkel und schwer.',
    v: 'Moll-Dominante ohne Leitton: weich, kaum Zug zur Tonika.',
    V: 'Dur-Dominante mit Leitton: zieht kräftig zur Tonika.',
    VI: 'Warmer Durakkord, oft das Ziel eines Trugschlusses.',
    VII: 'Heller Durakkord einen Ganzton unter der Tonika: offen, ohne Leitton.',
    vii0: 'Vermindert auf dem Leitton: eng und drängend zur Tonika.',
    V7: 'Dominante mit Septime: starker Zug zur Tonika.',
    vii07: 'Verminderter Septakkord: sehr gespannt und dramatisch, drängt zur Tonika.',
  },
};

const PROGRESSION_TRAITS: Record<ProgressionTemplateId, string> = {
  axis: 'Hell und kreisend: Diese Folge trägt unzählige Popsongs.',
  fifties: 'Nostalgisch und rund: der Klang der Balladen aus den 1950er-Jahren.',
  sensitive: 'Beginnt in Moll und hellt sich auf: wehmütig und hoffnungsvoll zugleich.',
  canon: 'Acht Akkorde in ruhigem Fluss: festlich und feierlich.',
  basic: 'Das Grundgerüst: zu Hause, aufbrechen, Spannung, zurück.',
  'minor-pop': 'Dunkel, aber treibend: Moll mit hellen Durakkorden dazwischen.',
  andalusian: 'Vier Akkorde, die Stufe für Stufe absteigen: dramatisch und spanisch gefärbt.',
  'minor-basic': 'Das Grundgerüst in Moll mit Dur-Dominante: ernst und klar.',
  blues: 'Zwölf Takte mit Septakkorden: vier Takte I, zwei IV, zwei I, dann V – IV – I – V.',
  'blues-quick': 'Wie der Blues, aber schon im zweiten Takt kurz zur IV.',
  'blues-old': 'Ältere Form: zweimal V in Takt 9 und 10, am Ende zwei Takte I.',
  'two-five-one': 'Das Herz des Jazz: über ii⁷ und V⁷ weich nach Hause.',
  'two-five-one-minor': 'Die dunkle Jazz-Variante: halbvermindert, Dominante, Moll-Tonika.',
  turnaround: 'Kreist zurück zum Anfang: Am Ende eines Durchgangs führt er wieder zur I.',
};

const CHROMATIC_TRAITS: Record<Mode, Record<string, string>> = {
  major: {
    IV: 'Leitereigene Subdominante: hell und offen.',
    ii: 'Leitereigener Mollakkord: weich, führt zur Dominante.',
    'V/V': 'Dur statt Moll auf der zweiten Stufe: hellt auf und zieht kräftig zur Dominante.',
    'V7/V': 'Wie V/V, mit Septime: noch mehr Zug zur Dominante.',
    vi: 'Leitereigener Mollakkord: die weiche Seite der Tonika.',
    'V7/ii': 'Dur mit Septime auf der sechsten Stufe: führt überraschend hell zur ii.',
    'V7/iii': 'Dur mit Septime auf der siebten Stufe: ein starker Farbwechsel hin zur iii.',
    'V7/IV': 'Die Tonika bekommt eine kleine Septime und wird zur Dominante der IV.',
    'V7/vi': 'Dur mit Septime auf der dritten Stufe: hell und drängend, löst sich nach Moll.',
    iv: 'Aus Moll entliehen: Die Subdominante wird dunkel und weich.',
    bVI: 'Aus Moll entliehen: warm, erhaben und filmisch.',
    bVII: 'Aus Moll entliehen: rockig und hell, einen Ganzton unter der Tonika.',
    V7: 'Die gewöhnliche Dominante: zieht direkt nach Hause.',
    subV7: 'Tritonus-Vertreter: einen Halbton über der Tonika, gleitet chromatisch nach Hause.',
    '#i07': 'Verminderter Durchgang: schiebt sich chromatisch von der I zur ii.',
    '#ii07': 'Verminderter Durchgang: führt chromatisch zur I mit Terz im Bass.',
  },
  minor: {
    iv: 'Leitereigene Mollsubdominante: dunkel und schwer.',
    'ii0.1': 'Leitereigen: vermindert mit Terz im Bass, bereitet die Dominante vor.',
    'bII.1': 'Neapolitaner: Durakkord auf der tiefen zweiten Stufe, dunkel und feierlich.',
    It6: 'Italienischer Sextakkord: Zwei Töne spreizen sich zur Dominante auseinander.',
    'V7/V': 'Doppeldominante: hellt das Moll kurz auf und zieht zur Dominante.',
  },
};

const MODULATION_TRAITS: Record<Mode, Partial<Record<ModulationTarget, string>>> = {
  major: {
    dominant: 'Hellt auf und strebt nach vorn: im Quintenzirkel einen Schritt nach rechts.',
    subdominant: 'Wird weicher und entspannter: im Quintenzirkel einen Schritt nach links.',
    relative: 'Wird dunkel, ohne neue Vorzeichen: dieselben Töne, nun in Moll.',
    supertonic: 'Zur Moll-Tonart einen Ganzton höher: weich und mollig.',
    mediant: 'Zur Moll-Tonart eine große Terz höher: schwebend und mollig.',
    parallel: 'Gleicher Grundton, plötzlich Moll: Der Boden wird dunkel.',
  },
  minor: {
    dominant: 'Zur Moll-Tonart eine Quinte höher: ernst und gespannt.',
    subdominant: 'Zur Moll-Tonart eine Quarte höher: noch dunkler und schwerer.',
    relative: 'Hellt auf, ohne neue Vorzeichen: dieselben Töne, nun in Dur.',
  },
};

const METER_TRAITS: Record<string, string> = {
  '2/4': 'Zwei Schläge pro Takt, der erste betont: Marsch und Polka.',
  '3/4': 'Drei Schläge, der erste betont: Walzer und Menuett.',
  '4/4': 'Vier Schläge, betont auf 1 und etwas schwächer auf 3: der häufigste Takt.',
  '5/4': 'Fünf Schläge, meist als 3 + 2 gefühlt: gleichmäßig und doch hinkend.',
  '6/8': 'Zwei Gruppen aus je drei Achteln: wiegend und schaukelnd.',
  '9/8': 'Drei Gruppen aus je drei Achteln: fließend und kreisend.',
  '12/8': 'Vier Gruppen aus je drei Achteln: der schwere, rollende Puls langsamer Bluesstücke.',
  '5/8': 'Fünf schnelle Achtel als lang – kurz: ein hinkender Tanzschritt.',
  '5/8:23': 'Fünf schnelle Achtel als kurz – lang.',
  '7/8': 'Sieben Achtel als kurz – kurz – lang: Der lange Schritt kommt zuletzt.',
  '7/8:322': 'Sieben Achtel als lang – kurz – kurz: Der lange Schritt kommt zuerst.',
  '7/8:232': 'Sieben Achtel als kurz – lang – kurz: Der lange Schritt steht in der Mitte.',
  '9/8:2223': 'Neun Achtel als drei kurze und ein langer Schritt: typisch für Tänze vom Balkan.',
  '11/8': 'Elf Achtel als kurz – kurz – lang – kurz – kurz: Der lange Schritt steht in der Mitte.',
  '11/8:3332': 'Elf Achtel als drei lange Schritte und ein kurzer zum Schluss.',
};

const TEMPO_TRAITS: Record<TempoZone, string> = {
  slow: 'Ruhig wie ein entspannter Herzschlag: Balladen und langsame Sätze.',
  moderate: 'Etwa Gehtempo: entspannt bis zügig.',
  fast: 'Zügig und lebhaft: das Tempo vieler Pop- und Tanzstücke.',
  veryFast: 'Sehr schnell: flinke Läufe, Punk und Bebop.',
};

const SUBDIVISION_TRAITS: Record<number, string> = {
  2: 'Zwei gleiche Töne pro Schlag: der gerade Grundpuls.',
  3: 'Drei gleiche Töne pro Schlag: rund und rollend.',
  4: 'Vier gleiche Töne pro Schlag: dicht und treibend.',
  5: 'Fünf gleiche Töne pro Schlag: ungewohnt, fühlt sich leicht stolpernd an.',
  6: 'Sechs gleiche Töne pro Schlag: schnell rollend, wie doppelte Triolen.',
  7: 'Sieben gleiche Töne pro Schlag: sehr dicht und schwer zu zählen.',
};

const SWING_TRAITS: Record<SwingFeel, string> = {
  straight: 'Alle Achtel gleich lang: gerade und gleichmäßig.',
  light: 'Die erste Achtel jedes Paars ist etwas länger: locker, kaum merklich.',
  triplet: 'Lang – kurz im Verhältnis 2 : 1 wie in Triolen: der klassische Swing.',
  hard: 'Sehr lang – kurz im Verhältnis 3 : 1 wie punktiert: scharf und federnd.',
};

const POLYRHYTHM_TRAITS: Record<string, string> = {
  '3:2': 'Drei Schläge gegen zwei in derselben Zeit: der häufigste Polyrhythmus.',
  '4:3': 'Vier Schläge gegen drei: dichter und schwerer zu fassen.',
  '5:4': 'Fünf Schläge gegen vier: sehr fein verzahnt.',
  '5:3': 'Fünf Schläge gegen drei: verschoben und schwebend.',
  '7:4': 'Sieben Schläge gegen vier: kaum noch zu zählen, man hört ein Gewebe.',
};

const COUNT_TRAITS: Record<number, string> = {
  2: 'Zwei Töne: ein Intervall, beide Töne lassen sich gut heraushören.',
  3: 'Drei Töne: so viele wie in einem Dreiklang.',
  4: 'Vier Töne: so viele wie in einem Vierklang, die mittleren verschmelzen leicht.',
  5: 'Fünf Töne: dicht, die Mitte ist schwer auseinanderzuhalten.',
  6: 'Sechs Töne: ein voller Klang, in dem die Einzeltöne verschwimmen.',
};

const MOTION_TRAITS: Record<Motion, string> = {
  parallel: 'Beide Stimmen gehen in dieselbe Richtung.',
  contrary: 'Die Stimmen laufen in entgegengesetzte Richtungen.',
  oblique: 'Eine Stimme bleibt liegen, die andere bewegt sich.',
};

const PART_TRAITS: Record<Part, string> = {
  s: 'Die höchste Stimme bewegt sich: meist am leichtesten zu hören.',
  a: 'Die zweithöchste Stimme bewegt sich: versteckt unter dem Sopran.',
  t: 'Die zweittiefste Stimme bewegt sich: oft am schwersten herauszuhören.',
  b: 'Die tiefste Stimme bewegt sich: Das Fundament verschiebt sich.',
};

const MIDDLE_TRAITS: Record<MiddleDirection, string> = {
  up: 'Die mittlere Stimme steigt – achte nur auf sie, nicht auf Bass und Oberstimme.',
  same: 'Die mittlere Stimme bleibt liegen, auch wenn sich die anderen bewegen.',
  down: 'Die mittlere Stimme sinkt – achte nur auf sie, nicht auf Bass und Oberstimme.',
};

const LEVEL_TRAITS: Record<LevelStep, string> = {
  6: 'Deutlich: doppelter Schalldruck, fällt sofort auf.',
  4: 'Klar hörbar, wenn man direkt vergleicht.',
  3: 'Doppelte Leistung – etwa so, als käme ein zweites, gleich lautes Instrument dazu.',
  2: 'Fein: im direkten Vergleich hörbar, nebenbei leicht zu überhören.',
  1: 'Sehr fein: etwa die Grenze, die geübte Ohren im direkten Vergleich noch hören.',
};

const PAN_TRAITS: Record<PanPosition, string> = {
  l: 'Ganz links: kommt nur aus dem linken Lautsprecher.',
  hl: 'Halb links: deutlich links, rechts noch leise hörbar.',
  c: 'Mitte: aus beiden Seiten gleich laut, wie direkt vor dir.',
  hr: 'Halb rechts: deutlich rechts, links noch leise hörbar.',
  r: 'Ganz rechts: kommt nur aus dem rechten Lautsprecher.',
};

/** Oktavbänder; Terzbänder übernehmen das nächstgelegene Oktavband. */
const EQ_TRAITS: Record<number, Record<'up' | 'down', string>> = {
  63: {
    up: 'Tiefbass: mehr Druck, das Fundament wummert.',
    down: 'Der Tiefbass fehlt: schlanker, mit weniger Druck.',
  },
  125: {
    up: 'Bassfülle: warm und rund, schnell auch dröhnend.',
    down: 'Weniger Fülle: dünner, aber aufgeräumter.',
  },
  250: {
    up: 'Untere Mitten: dicker, schnell mulmig und matschig.',
    down: 'Klarer und aufgeräumter, aber mit weniger Wärme.',
  },
  500: {
    up: 'Mitten: hohl und pappig, wie aus einem Karton.',
    down: 'Weniger Karton: offener, aber dünner im Kern.',
  },
  1000: {
    up: 'Obere Mitten: nasal und näselnd, wie durchs Telefon.',
    down: 'Zurückgenommen: weicher und etwas weiter weg.',
  },
  2000: {
    up: 'Präsenz: rückt nach vorn, kann hart und blechern werden.',
    down: 'Weniger Präsenz: weicher, rückt nach hinten.',
  },
  4000: {
    up: 'Biss und Schärfe: deutlicher, aber schnell anstrengend.',
    down: 'Weniger Schärfe: angenehmer, aber matter.',
  },
  8000: {
    up: 'Brillanz: heller und zischender, Zischlaute und Becken treten hervor.',
    down: 'Dumpfer: als läge ein Tuch über dem Lautsprecher.',
  },
  16000: {
    up: 'Luft: ein feiner Schimmer ganz oben, kaum zu greifen.',
    down: 'Die Luft fehlt: kaum merklich, nur etwas weniger offen.',
  },
};

const REVERB_TRAITS: Record<ReverbKind, string> = {
  which: 'Trocken klingt nah und direkt; mit Hall klingt es nach wie in einem Raum.',
  amount: 'Viel Hall rückt den Klang nach hinten und verwischt ihn; wenig hält ihn nah und klar.',
  length:
    'Langer Hall wie in einer Kirche lässt die Töne verschmelzen; kurzer klingt wie ein Zimmer.',
};

const COMP_TRAITS: Record<CompLevel, string> = {
  strong:
    'Stark: Laute und leise Stellen fast gleich laut, der Klang wirkt gepresst und kann pumpen.',
  medium: 'Mittel: dichter und gleichmäßiger, die Anschläge verlieren etwas Spitze.',
  light: 'Leicht: kaum hörbar, nur etwas dichter und ruhiger in der Lautstärke.',
};

const DIST_TRAITS: Record<DistLevel, string> = {
  strong: 'Stark: rau und kratzig, die Töne verschwimmen.',
  medium: 'Mittel: deutlich angeraut, warm und kratzig.',
  light: 'Leicht: nur ein Hauch Wärme und Rauheit, vor allem an lauten Stellen.',
};

const FX_TRAITS: Record<FxKind, string> = {
  eq: 'EQ: Die Klangfarbe ändert sich – heller, dumpfer, voller oder dünner.',
  level: 'Pegel: Alles wird gleichmäßig lauter oder leiser, die Farbe bleibt.',
  pan: 'Panorama: Der Klang wandert nach links oder rechts.',
  reverb: 'Hall: Die Töne klingen nach wie in einem Raum.',
  compression:
    'Kompression: Laute und leise Stellen rücken zusammen, die Anschläge werden flacher.',
  distortion: 'Verzerrung: Der Klang wird rau und kratzig.',
};

const CONTOUR_TRAITS: Record<ContourShape, string> = {
  up: 'Jeder Ton liegt höher als der vorige.',
  down: 'Jeder Ton liegt tiefer als der vorige.',
  arch: 'Erst hinauf, dann wieder hinunter.',
  valley: 'Erst hinunter, dann wieder hinauf.',
  wave: 'Mehrmals im Wechsel auf und ab.',
};

/** Verstimmung gegen einen Bezugston, von grob nach fein (Untergrenze in Cent). */
const DETUNE_REF: readonly (readonly [number, string])[] = [
  [50, 'Ein Viertelton: deutlich schief.'],
  [30, 'Klar verstimmt, auch ohne genaues Hinhören.'],
  [20, 'Merklich verstimmt, wenn man genau hinhört.'],
  [12, 'Fein: Der zweite Ton wirkt nur leicht daneben.'],
  [0, 'Sehr fein: nur im direkten Vergleich zu hören.'],
];

/** Über einem liegenden Ton hört man Verstimmung als Schwebung. */
const DETUNE_DRONE: readonly (readonly [number, string])[] = [
  [20, 'Über dem Orgelton entsteht eine deutliche, schnelle Schwebung.'],
  [12, 'Über dem Orgelton entsteht eine gut hörbare Schwebung.'],
  [8, 'Über dem Orgelton entsteht eine langsame Schwebung.'],
  [4, 'Über dem Orgelton entsteht eine sehr langsame Schwebung.'],
  [0, 'Kaum noch Schwebung: nur ein ganz ruhiges Wabern.'],
];

function byCents(table: readonly (readonly [number, string])[], cents: number): string | null {
  return table.find(([floor]) => cents >= floor)?.[1] ?? null;
}

/** Nächstes Oktavband (logarithmisch), z. B. 1,25 kHz → 1 kHz. */
function nearestOctaveBand(freq: number): number {
  let best: number = OCTAVE_BANDS[0];
  for (const band of OCTAVE_BANDS) {
    if (Math.abs(Math.log2(band / freq)) < Math.abs(Math.log2(best / freq))) best = band;
  }
  return best;
}

/** Hörmerkmal für die Karten außerhalb von Intervallen, Akkordarten, Tonleitern, Stufen und Schlüssen. */
export function extraTrait(item: ItemKey): string | null {
  const inversion = parseInversionItem(item);
  if (inversion) return INVERSION_TRAITS[`${inversion.size}:${inversion.inversion}`] ?? null;
  const outer = parseOuterItem(item);
  if (outer) return OUTER_TRAITS[`${outer.position}:${outer.degree}`] ?? null;
  const hdeg = parseChordDegreeItem(item);
  if (hdeg) return CHORD_DEGREE_TRAITS[hdeg.mode][hdeg.token] ?? null;
  const progression = parseProgressionItem(item);
  if (progression) return PROGRESSION_TRAITS[progression];
  const chromatic = parseChromaticItem(item);
  if (chromatic) return CHROMATIC_TRAITS[chromatic.mode][chromatic.token] ?? null;
  const modulation = parseModulationItem(item);
  if (modulation) return MODULATION_TRAITS[modulation.mode][modulation.target] ?? null;
  const meter = parseMeterItem(item);
  if (meter) return METER_TRAITS[meter] ?? null;
  const tempo = parseTempoItem(item);
  if (tempo) return TEMPO_TRAITS[tempo];
  const subdivision = parseSubdivisionItem(item);
  if (subdivision !== null) return SUBDIVISION_TRAITS[subdivision] ?? null;
  const swing = parseSwingItem(item);
  if (swing) return SWING_TRAITS[swing];
  const poly = parsePolyItem(item);
  if (poly) return POLYRHYTHM_TRAITS[`${poly.a}:${poly.b}`] ?? null;
  const count = parseCountItem(item);
  if (count !== null) return COUNT_TRAITS[count] ?? null;
  const motion = parseMotionItem(item);
  if (motion) return MOTION_TRAITS[motion];
  const part = parsePartItem(item);
  if (part) return PART_TRAITS[part];
  const middle = parseMiddleItem(item);
  if (middle) return MIDDLE_TRAITS[middle];
  const level = parseLevelItem(item);
  if (level !== null) return LEVEL_TRAITS[level];
  const pan = parsePanItem(item);
  if (pan) return PAN_TRAITS[pan];
  const eq = parseEqItem(item);
  if (eq) return EQ_TRAITS[nearestOctaveBand(eq.freq)]?.[eq.direction] ?? null;
  const reverb = parseReverbItem(item);
  if (reverb) return REVERB_TRAITS[reverb];
  const comp = parseCompItem(item);
  if (comp) return COMP_TRAITS[comp];
  const dist = parseDistortionItem(item);
  if (dist) return dist.family === 'dist' ? DIST_TRAITS[dist.level] : FX_TRAITS[dist.fx];
  const contour = parseContourItem(item);
  if (contour) return CONTOUR_TRAITS[contour.shape];
  const intonation = parseIntonationItem(item);
  if (intonation) {
    return byCents(intonation.mode === 'ref' ? DETUNE_REF : DETUNE_DRONE, intonation.cents);
  }
  return null;
}
