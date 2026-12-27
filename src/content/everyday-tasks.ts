/**
 * Alltags-Ohr (D-135): kleine Höraufgaben für zwischendurch. Wer den Alltag bewusst anhört,
 * übt nebenbei weiter – das Ohr verbindet das Gelernte mit echter Musik und echten Geräuschen.
 * `course` = Kurs, ab dessen Beginn die Aufgabe passt; null = für alle.
 * Lieder nur gemeinfreie Volks- und Kinderlieder.
 */
export interface EverydayTask {
  id: string;
  course: string | null;
  text: string;
}

export const EVERYDAY_TASKS: readonly EverydayTask[] = [
  {
    id: 'signal-direction',
    course: null,
    text: 'Hör beim nächsten Klingel- oder Signalton genau hin: Steigt die Melodie, fällt sie oder bleibt sie gleich?',
  },
  {
    id: 'hum-bass',
    course: null,
    text: 'Summe bei einem Lied den tiefsten Ton mit, den du hörst – meistens ist das der Bass.',
  },
  {
    id: 'find-one',
    course: null,
    text: 'Tippe bei einem Lied leise mit dem Fuß mit und finde die „Eins“ jedes Takts – dort, wo sich alles neu sortiert.',
  },
  {
    id: 'appliance-pitch',
    course: null,
    text: 'Achte auf Geräte mit Ton: Wasserkocher, Kühlschrank, Staubsauger. Kannst du ihren Ton mitsummen?',
  },
  {
    id: 'one-instrument',
    course: null,
    text: 'Hör ein Lied und folge vom Anfang bis zum Ende nur einem Instrument, zum Beispiel dem Schlagzeug oder der Gitarre.',
  },
  {
    id: 'speech-melody',
    course: null,
    text: 'Hör beim Reden auf die Sprachmelodie: Geht die Stimme am Satzende nach oben (Frage) oder nach unten (Aussage)?',
  },
  {
    id: 'mood',
    course: null,
    text: 'Finde heute ein Lied, das fröhlich klingt, und eins, das traurig klingt. Woran liegt es – Tempo, Dur oder Moll, Klangfarbe?',
  },
  {
    id: 'count-sounds',
    course: null,
    text: 'Schließ eine Minute die Augen und zähle, wie viele verschiedene Geräusche du gleichzeitig hörst.',
  },
  {
    id: 'chorus',
    course: null,
    text: 'Woran merkst du in einem Lied, dass der Refrain beginnt? Wird es lauter, höher, voller – oder kommen Instrumente dazu?',
  },
  {
    id: 'tempo-walk',
    course: null,
    text: 'Schätze bei der nächsten Musik das Tempo: eher Spazierengehen, Joggen oder Rennen?',
  },
  {
    id: 'known-song-new',
    course: null,
    text: 'Hör ein Lied, das du gut kennst, und entdecke etwas Neues darin: ein leises Instrument, eine zweite Stimme, ein Geräusch.',
  },
  {
    id: 'imagine-first',
    course: null,
    text: 'Stell dir den Anfang deines Lieblingslieds ganz genau vor, bevor du es anmachst. Dann hör nach: Wie nah warst du dran?',
  },
  {
    id: 'tannenbaum',
    course: 'intervals',
    text: 'Summe den Anfang von „O Tannenbaum“ und halte nach dem ersten Sprung an: Das ist eine reine Quarte.',
  },
  {
    id: 'doorbell-interval',
    course: 'intervals',
    text: 'Hör bei Türklingeln und Signaltönen auf den Sprung zwischen zwei Tönen: Ist er groß oder klein? Welches Intervall könnte es sein?',
  },
  {
    id: 'entchen',
    course: 'intervals',
    text: 'Sing leise „Alle meine Entchen“: Die Melodie steigt zweimal einen Ganzton, dann nur einen Halbton. Spürst du, wo der Schritt kleiner wird?',
  },
  {
    id: 'siren',
    course: 'intervals',
    text: 'Wenn du heute ein Martinshorn hörst: Das „Tatütata“ ist eine reine Quarte, mal auf-, mal abwärts.',
  },
  {
    id: 'octave-hum',
    course: 'intervals',
    text: 'Summe einen Ton und dann denselben eine Oktave höher. Klingen beide fast wie ein und derselbe Ton?',
  },
  {
    id: 'final-chord',
    course: 'chords',
    text: 'Hör bei Liedern auf den letzten Akkord: Klingt er hell (Dur) oder dunkel (Moll)?',
  },
  {
    id: 'background-chords',
    course: 'chords',
    text: 'Achte im Laden oder Café auf die Hintergrundmusik: Sind die Akkorde hell, dunkel oder spannungsvoll wie ein Septakkord?',
  },
  {
    id: 'home-chord',
    course: 'chords',
    text: 'Finde in einem Lied die Stelle, an der es „nach Hause kommt“ – meist ein ruhiger Akkord auf dem Grundton.',
  },
  {
    id: 'major-steps',
    course: 'scales',
    text: 'Sing ganz langsam eine Dur-Tonleiter aufwärts. Spürst du, wo die beiden Halbtonschritte liegen (3–4 und 7–8)?',
  },
  {
    id: 'film-mode',
    course: 'scales',
    text: 'Hör bei Film- oder Werbemusik auf die Stimmung der Melodie: Dur, Moll oder etwas Besonderes, etwa Moll mit heller Sexte (dorisch)?',
  },
  {
    id: 'hum-tonic',
    course: 'degrees',
    text: 'Summe bei einem Lied den Grundton mit – den Ton, auf dem sich die Musik ausruhen möchte.',
  },
  {
    id: 'last-degree',
    course: 'degrees',
    text: 'Wenn ein Lied endet: Auf welcher Stufe landet die Melodie? Meist auf der 1, manchmal überraschend auf der 3 oder 5.',
  },
  {
    id: 'haenschen',
    course: 'degrees',
    text: 'Sing „Hänschen klein“ und hör auf das Ende der ersten Zeile: Die Melodie bleibt offen auf der 5 stehen. Erst die zweite Zeile landet auf dem Grundton, der Stufe 1.',
  },
  {
    id: 'chord-rate',
    course: 'harmony',
    text: 'Hör bei einem Pop-Lied, wie oft die Akkorde wechseln: jeden Takt, alle zwei Takte – oder noch seltener?',
  },
  {
    id: 'cadence-end',
    course: 'harmony',
    text: 'Achte auf Liedenden: Gibt es ein kräftiges V–I, ein weiches „Amen“ (IV–I) oder bleibt es offen?',
  },
  {
    id: 'surprise-chord',
    course: 'harmony',
    text: 'Such in einem Lied den Moment, in dem ein Akkord überraschend anders klingt – oft ein Trugschluss oder ein geborgter Akkord.',
  },
  {
    id: 'swing-check',
    course: 'rhythm',
    text: 'Klopfe bei einem Lied zwei Schläge pro Puls mit: Sind die Achtel gleich lang (gerade) oder lang-kurz (Swing)?',
  },
  {
    id: 'walk-beat',
    course: 'rhythm',
    text: 'Geh heute ein Stück im Takt einer Musik in deinem Kopf: Jeder Schritt ist ein Schlag.',
  },
  {
    id: 'three-four',
    course: 'rhythm',
    text: 'Zähl bei einem Walzer „eins-zwei-drei“ mit. Fühlt sich das anders an als ein Lied im Vierertakt?',
  },
  {
    id: 'steady-pulse',
    course: 'rhythm',
    text: 'Tippe beim Warten an der Kasse oder Haltestelle einen gleichmäßigen Puls mit dem Finger – ohne schneller zu werden.',
  },
  {
    id: 'tone-memory',
    course: 'absolute',
    text: 'Summe den Ton des Tages ohne nachzuhören. Prüf dann auf der Startseite, wie nah du dran warst.',
  },
  {
    id: 'fixed-tones',
    course: 'absolute',
    text: 'Achte auf Töne, die immer gleich klingen: Mikrowelle, Türklingel, Handy-Hinweis. Welcher Ton könnte es sein?',
  },
  {
    id: 'higher-lower',
    course: 'pitch',
    text: 'Vergleiche zwei Geräusche: Was ist höher – das Brummen des Kühlschranks oder das Surren des Laptops?',
  },
  {
    id: 'four-notes',
    course: 'melody',
    text: 'Merk dir die ersten vier Töne einer Melodie aus dem Radio und summe sie eine Stunde später aus dem Gedächtnis.',
  },
  {
    id: 'melody-shape',
    course: 'melody',
    text: 'Geh eine bekannte Melodie in Gedanken durch: Wo sind Schritte, wo Sprünge, wo geht es hoch, wo runter?',
  },
  {
    id: 'comfortable-range',
    course: 'singing',
    text: 'Sing heute einmal deinen tiefsten und deinen höchsten bequemen Ton – ganz entspannt, ohne zu drücken.',
  },
  {
    id: 'straight-tone',
    course: 'singing',
    text: 'Sing beim Duschen einen Ton und halte ihn ganz ruhig und gerade, ohne zu wackeln.',
  },
  {
    id: 'count-voices',
    course: 'polyphony',
    text: 'Hör bei einem Chor oder einer Band: Wie viele Stimmen singen oder spielen gleichzeitig?',
  },
  {
    id: 'follow-bass',
    course: 'polyphony',
    text: 'Folge in einem Lied der Bassstimme statt der Melodie – vom Anfang bis zum ersten Refrain.',
  },
  {
    id: 'phone-speaker',
    course: 'engineering',
    text: 'Hör ein Lied einmal über den Handylautsprecher und einmal über Kopfhörer: Was fehlt beim Lautsprecher – meist der Bass?',
  },
  {
    id: 'room-sound',
    course: 'engineering',
    text: 'Achte auf den Raum: Klingt deine Stimme im Bad anders als im Wohnzimmer? Das ist Nachhall.',
  },
  {
    id: 'stereo',
    course: 'engineering',
    text: 'Hör mit Kopfhörern: Sitzt die Stimme in der Mitte? Welche Instrumente kommen eher von links oder von rechts?',
  },
  {
    id: 'first-note',
    course: 'by-ear',
    text: 'Such zu einem Kinderlied den ersten Ton auf einem Instrument – oder stell ihn dir vor. Der Rest ergibt sich Schritt für Schritt.',
  },
  {
    id: 'hum-bassline',
    course: 'by-ear',
    text: 'Summe die Basslinie eines Lieds mit, das du gut kennst. Wo bewegt sie sich, wo bleibt sie liegen?',
  },
];
