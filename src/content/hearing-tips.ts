import type { ExerciseId } from '@/exercises/types';

/**
 * Hörtipps (D-135): Worauf man bei einer Übungsart achten kann. Sie verraten nie die Antwort,
 * sondern zeigen eine Strategie – darum zählen sie auch nicht als Hilfe.
 * Reihenfolge: der wichtigste Tipp zuerst; „Noch ein Tipp“ blättert weiter.
 */
const INTERVAL_MELODIC = [
  'Sing den ersten Ton leise mit, dann den zweiten: Welches Lied fängt so an?',
  'Eng oder weit? Kleine Intervalle klingen enger und reibender, große offener.',
  'Zähl im Kopf die Tonleiter vom unteren Ton aufwärts, bis du beim oberen ankommst.',
];

const INTERVAL_HARMONIC = [
  'Achte auf die Reibung: Sekunden und Septimen reiben, Terzen und Sexten klingen weich, Quarte und Quinte leer.',
  'Sing zuerst den tiefen, dann den hohen Ton heraus – dann hörst du den Abstand wie eine Melodie.',
  'Prime und Oktave verschmelzen fast zu einem Ton, der Tritonus schwebt unruhig dazwischen.',
];

const DEGREES = [
  'Sing vom gehörten Ton zum Grundton zurück: Wie viele Schritte brauchst du, und in welche Richtung?',
  'Jede Stufe hat ihren Zug: Der Leitton strebt nach oben zum Grundton, die Quarte sinkt zur Terz, die Quinte ruht.',
  'Halte den Grundton nach der Kadenz im Kopf fest, bevor der Ton kommt.',
];

const HARMONY = [
  'Sing die Basslinie mit: Die Basstöne verraten meist die Stufen.',
  'Tonika fühlt sich an wie Zuhause, Dominante wie Spannung, Subdominante wie Aufbruch.',
  'Achte darauf, wann der Akkord wechselt und ob er hell (Dur) oder dunkel (Moll) klingt.',
];

const SINGING = [
  'Stell dir den Ton vor, bevor du singst, und summ ihn zuerst ganz leise.',
  'Sing auf einem offenen Vokal wie „a“ oder „o“ und atme vorher ruhig ein.',
  'Lieber kurz innehalten und treffen als schnell und daneben: Die Zeit läuft nicht davon.',
];

const BY_EAR = [
  'Sing die Melodie erst ganz nach, bevor du spielst, und such dann nur den ersten Ton.',
  'Denk in Schritten und Sprüngen: Geht es zur Nachbartaste, oder springt die Melodie?',
  'Hör in kleinen Stücken: zwei, drei Töne auf einmal, dann die nächsten.',
];

const POLY = [
  'Konzentrier dich auf eine Stimme und folge nur ihr, wie einer Person im Gespräch.',
  'Sing die Stimmen einzeln heraus, von unten nach oben.',
];

const ENGINEERING = [
  'Schalte schnell zwischen A und B um: Kleine Unterschiede hörst du im direkten Wechsel am besten.',
  'Hör nicht auf die Musik, sondern auf eine Sache: Lautstärke, Höhen, Raum oder Anschlag.',
];

const TIPS: Readonly<Record<string, readonly string[]>> = {
  'interval.identify': INTERVAL_MELODIC,
  'interval.compare': [
    'Sing beide Intervalle nach und vergleiche, wie weit deine Stimme springen muss.',
    'Achte nur auf den Abstand, nicht darauf, wie hoch oder tief die Töne liegen.',
  ],
  'interval.chain': [
    'Merk dir jeden Schritt einzeln: Sing den Ton, auf dem du gerade bist, und dann den nächsten.',
    ...INTERVAL_MELODIC.slice(1),
  ],
  'interval.play': [
    'Sing den Zielton, bevor du die Taste suchst, und prüf ihn dann am Klavier.',
    'Zähl die Halbtöne auf der Klaviatur vom Startton aus mit.',
  ],
  'interval.sing': SINGING,
  'pitch.compare': [
    'Achte nur auf den zweiten Ton: Muss deine Stimme beim Nachsingen nach oben oder nach unten?',
    'Sehr kleine Unterschiede hörst du leichter, wenn du nicht zu lange überlegst.',
  ],
  'pitch.contour': [
    'Zeichne die Melodie mit der Hand in die Luft: hoch, runter, gleich.',
    'Merk dir zuerst nur, ob es am Ende höher oder tiefer ist als am Anfang.',
  ],
  'pitch.findNote': [
    'Sing den Ton und such zuerst grob die Lage, dann Taste für Taste.',
    'Vergleiche mit dem höchsten und tiefsten Ton, den du bequem singen kannst.',
  ],
  'pitch.intonation': [
    'Hör auf das Schweben: Ein langsames Wabern heißt fast sauber, ein schnelles deutlich verstimmt.',
    'Sing den Zielton innerlich und vergleiche: Liegt der gespielte Ton darüber oder darunter?',
  ],
  'pitch.absolute': [
    'Achte auf die Farbe des Tons, nicht auf Abstände: Jeder Ton hat seinen eigenen Charakter.',
    'Denk an einen Ton, den du gut kennst, zum Beispiel deinen Ton des Tages, und vergleiche.',
    'Antworte mit dem ersten Eindruck – Nachdenken macht absolutes Hören eher unsicherer.',
  ],
  'chord.quality': [
    'Achte zuerst auf die Terz: hell und offen heißt Dur, dunkel und weich heißt Moll.',
    'Klingt es eng und gespannt, ist es vermindert; schwebend und unaufgelöst, übermäßig.',
    'Spiel den Akkord arpeggiert ab und sing die Töne von unten nach oben mit.',
  ],
  'chord.inversion': [
    'Hör auf den Bass: Sing den tiefsten Ton und frag dich, ob er der Grundton des Akkords ist.',
    'Grundstellung klingt geerdet, mit der Terz im Bass leichter, mit der Quinte im Bass unruhig.',
  ],
  'chord.outerVoice': [
    'Konzentrier dich nur auf den höchsten oder tiefsten Ton und sing ihn nach.',
    'Hör den Akkord arpeggiert, dann merkst du dir den äußeren Ton leichter.',
  ],
  'chord.play': [
    'Sing den Akkord von unten nach oben nach und such die Töne dann einzeln.',
    'Finde zuerst den Bass, dann die Terz: Damit steht schon fest, ob Dur oder Moll.',
  ],
  'chord.singTones': SINGING,
  'scale.identify': [
    'Achte auf die Terz: groß wie in Dur oder klein wie in Moll? Das teilt die Tonleitern in zwei Familien.',
    'Dann entscheiden die besonderen Töne: erhöhte Quarte (lydisch), kleine Septime (mixolydisch), kleine Sekunde (phrygisch).',
    'Sing den Grundton mit und hör, welcher Ton sich am fremdesten anfühlt.',
  ],
  'scale.modeOverDrone': [
    'Halte den Grundton des Drones im Ohr und hör, welche Töne gegen ihn reiben.',
    'Achte zuerst auf die Terz, dann auf Sexte und Septime: Daran unterscheiden sich die Modi.',
  ],
  'scale.wrongNote': [
    'Sing die Tonleiter innerlich mit: Der falsche Ton ist der, an dem deine Stimme stolpert.',
    'Achte auf ungewohnte Halbtonschritte – dort versteckt sich der falsche Ton oft.',
  ],
  'degree.single': DEGREES,
  'degree.sequence': [
    'Hör die Folge in Bruchstücken und sing jeden Ton zum Grundton zurück.',
    ...DEGREES.slice(1),
  ],
  'harmony.chordDegree': [
    'Sing den Bass des Akkords und führ ihn zum Grundton der Tonart zurück.',
    'I, IV und V klingen hell (Dur), ii, iii und vi dunkel (Moll) – das halbiert die Auswahl.',
  ],
  'harmony.cadenceType': [
    'Wie endet es? Geschlossen wie ein Punkt (Ganzschluss), offen wie ein Komma (Halbschluss), weich wie ein „Amen“ (Plagalschluss) oder überraschend (Trugschluss).',
    'Achte auf den letzten Akkord: Kommt das Zuhause, oder bleibt die Spannung stehen?',
  ],
  'harmony.progression': HARMONY,
  'harmony.bassline': [
    'Sing nur den Bass mit und denk in Schritten und Sprüngen.',
    'Der Bass springt oft in Quarten und Quinten und kehrt gern zum Grundton zurück.',
  ],
  'harmony.topline': [
    'Hör auf die oberste Stimme und sing sie wie eine Melodie mit.',
    'Die Oberstimme bewegt sich meist in kleinen Schritten – große Sprünge sind selten.',
  ],
  'harmony.dictation': HARMONY,
  'harmony.chromatic': [
    'Ein fremder Akkord klingt wie ein Farbwechsel: Achte darauf, welcher Ton nicht in die Tonart passt.',
    'Hör, wie er wirkt: Ein ♯ zieht meist weiter zu einem Ziel (Zwischendominante), ein ♭ färbt dunkler wie Moll (iv, ♭VI, ♭VII).',
  ],
  'harmony.modulation': [
    'Wo fühlt sich am Ende das Zuhause an? Sing den neuen Grundton und vergleiche ihn mit dem alten.',
    'Achte auf den Übergang: Ein Ton, der nicht in die alte Tonart passt, kündigt die neue an, oft als ihr Leitton.',
  ],
  'byEar.melody': BY_EAR,
  'byEar.bass': [
    'Sing den Bass mit, bevor du spielst – er bewegt sich oft zwischen Grundton, Quarte und Quinte.',
    ...BY_EAR.slice(2),
  ],
  'byEar.chords': [
    'Finde zuerst den Bass, dann entscheide: Dur oder Moll?',
    'Die meisten Lieder brauchen nur drei, vier Akkorde – meist I, IV, V und vi.',
  ],
  'melody.dictation': [
    'Hör zuerst nur auf den Rhythmus, dann auf die Tonhöhen.',
    'Sing die Melodie innerlich mit und merk dir die Kontur: hoch, runter, Schritt oder Sprung.',
    'Fang mit den sicheren Tönen an, zum Beispiel Grundton und Quinte, und füll den Rest auf.',
  ],
  'rhythm.dictation': [
    'Zähl leise mit („eins und zwei und“) und klopf den Rhythmus mit dem Finger mit.',
    'Achte auf die langen Töne: Sie geben dir den Halt im Takt.',
  ],
  'rhythm.timing': [
    'Hör erst ein paar Schläge zu und spür den Puls, bevor du einsetzt.',
    'Bleib locker und denk in Bewegungen, nicht in einzelnen Klicks.',
  ],
  'rhythm.meter': [
    'Achte auf die Betonungen: Wie oft kommt die schwere Eins – alle zwei, drei oder vier Schläge?',
    'Wipp mit dem Fuß mit und zähl, bis sich das Muster wiederholt.',
  ],
  'rhythm.tempo': [
    'Klopf mit und vergleiche mit einem Tempo, das du kennst: 60 ist ein Schlag pro Sekunde, 120 zwei.',
    'Gehen ist meist um die 100 bis 120 Schläge pro Minute.',
  ],
  'rhythm.tempoMemory': [
    'Merk dir das Gefühl im Körper, nicht die Zahl: Wipp im gemerkten Tempo mit dem Fuß.',
    'Stell dir ein Lied in genau diesem Tempo vor und sing es innerlich weiter.',
  ],
  'rhythm.subdivision': [
    'Sprich die Unterteilung mit: „eins-e-und-e“ für vier pro Schlag, „eins-tri-ole“ für drei.',
    'Achte nur auf die kleinsten Werte zwischen zwei Schlägen.',
  ],
  'rhythm.swing': [
    'Achte auf die Achtel: Gleich lang heißt gerade, lang-kurz wie „Dam-da“ heißt Swing.',
    'Sprich mit: „Ta-ta-ta-ta“ gleichmäßig oder „Taa-ta-Taa-ta“ geswingt.',
  ],
  'rhythm.polyrhythm': [
    'Hör auf die Stelle, an der beide Schichten wieder zusammenfallen, und zähl die Schläge dazwischen.',
    'Folge erst nur der tiefen, dann nur der hohen Schicht.',
  ],
  'sing.match': SINGING,
  'sing.interval': SINGING,
  'sing.scaleTriad': [
    'Sing zuerst nur den Grundton, dann geh Schritt für Schritt weiter.',
    ...SINGING.slice(1),
  ],
  'sing.sightReading': [
    'Sing zuerst den Grundton und das Gerüst (Grundton, Terz, Quinte), dann die Melodie.',
    'Schau dir die Kontur an, bevor du anfängst: Wo geht es hoch, wo springt es?',
  ],
  'sing.lowerVoice': [
    'Hör die Oberstimme, aber halte dich an deine eigene Linie wie an ein Geländer.',
    'Sing deine Stimme zuerst allein durch, dann zusammen mit der Oberstimme.',
  ],
  'sing.absolute': [
    'Denk an deinen Ton des Tages und stell ihn dir vor, bevor du singst.',
    ...SINGING.slice(0, 1),
  ],
  'poly.count': [
    'Hör von unten nach oben: Sing jeden Ton einzeln heraus und zähl mit.',
    'Gleiche Töne in verschiedenen Oktaven verschmelzen leicht – hör genau hin.',
  ],
  'poly.whichVoice': POLY,
  'poly.motion': [
    'Folge oben und unten getrennt: gleiche Richtung, Gegenbewegung, oder bleibt eine Stimme liegen?',
    ...POLY.slice(1),
  ],
  'poly.middleVoice': [
    'Sing erst den höchsten und den tiefsten Ton – der Ton dazwischen ist die Mittelstimme.',
    ...POLY,
  ],
  'eng.level': ENGINEERING,
  'eng.pan': [
    'Schließ die Augen und zeig mit dem Finger, wo der Klang steht.',
    'Mit Kopfhörern hörst du die Richtung am genauesten.',
  ],
  'eng.eq': [
    'Achte auf den Charakter: dumpf (Höhen leiser), dröhnend (Bass lauter), nasal (Mitten) oder zischelnd (Höhen lauter).',
    ...ENGINEERING.slice(0, 1),
  ],
  'eng.reverb': [
    'Hör auf das Ende der Töne: Wie lange klingt der Raum nach?',
    'Viel Hall rückt den Klang nach hinten, wenig Hall holt ihn nach vorn.',
  ],
  'eng.compression': [
    'Achte auf Anschläge und Ausklang: Komprimiert klingt gleichmäßiger und dichter, die Spitzen werden flacher.',
    ...ENGINEERING.slice(0, 1),
  ],
  'eng.distortion': [
    'Hör auf die Rauheit: Verzerrung macht den Klang körniger, heller und dichter.',
    ...ENGINEERING.slice(0, 1),
  ],
  'theory.keys': [
    'Orientier dich an den schwarzen Tasten: Das C liegt links neben der Zweiergruppe.',
    'Das F liegt links neben der Dreiergruppe der schwarzen Tasten.',
  ],
  'theory.staff': [
    'Merk dir Ankernoten: Im Violinschlüssel liegt das G auf der zweiten Linie, im Bassschlüssel das F auf der vierten.',
    'Linie, Zwischenraum, Linie: Jeder Schritt auf den Notenlinien ist ein Ton weiter.',
  ],
  'theory.rhythm': [
    'Eine Viertel ist ein Schlag; jedes Fähnchen oder jeder Balken halbiert den Wert.',
    'Ein Punkt verlängert eine Note um die Hälfte ihres Werts.',
  ],
  'theory.interval': [
    'Zähl Linien und Zwischenräume und nimm beide Noten mit: Das ergibt die Intervallzahl.',
    'Dann prüf die Halbtöne, um klein, groß oder rein zu bestimmen.',
  ],
  'theory.key': [
    'Bei Kreuzen liegt die Durtonart einen Halbton über dem letzten Kreuz.',
    'Bei Bs ist das vorletzte B die Durtonart, bei nur einem B ist es F-Dur. Die Molltonart liegt eine kleine Terz darunter.',
  ],
  'theory.chord': [
    'Schichte von unten in Terzen: Grundton finden, dann prüfen, ob die Terz groß oder klein ist.',
    'Große Terz plus kleine Terz ist Dur, kleine plus große ist Moll.',
  ],
  'theory.function': [
    'Tonika ist die I, Subdominante die IV, Dominante die V.',
    'Moll-Parallelen liegen eine kleine Terz unter ihren Dur-Funktionen.',
  ],
  'theory.scale': [
    'Prüf die Halbtonschritte: Dur hat sie zwischen 3–4 und 7–8, natürliches Moll zwischen 2–3 und 5–6.',
    'Vergleiche Ton für Ton mit Dur: Welche Stufen sind erniedrigt oder erhöht?',
  ],
};

/** Tipps für eine Übungsart; leer, wenn es keine gibt. */
export function hearingTips(exercise: ExerciseId, harmonic = false): readonly string[] {
  if (harmonic && exercise === 'interval.identify') return INTERVAL_HARMONIC;
  return TIPS[exercise] ?? [];
}

/** Alle Übungsarten mit Tipps (für Tests). */
export function exercisesWithTips(): string[] {
  return Object.keys(TIPS);
}
