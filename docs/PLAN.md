# Ohrwerk – Projektplan

> Arbeitstitel „Ohrwerk“. Gehörbildungs-PWA vom ersten „Höher oder tiefer?“ bis zur Aufnahmeprüfung.
> Dieses Dokument ist die verbindliche Arbeitsgrundlage. Es wird nach jeder Phase aktualisiert.
> Begründete Einzelentscheidungen stehen in [`DECISIONS.md`](./DECISIONS.md), der vollständige Kurskatalog in [`KURSE.md`](./KURSE.md).

**Status:** Phase 2 abgeschlossen (14.12.2026).
**Nächste Phase:** 3 – Übungs-Framework, Kurs-System, Kurs „Intervalle“, Speicherung.
**Projekt:** eigenes Repository `ohrwerk`, Entwicklung auf `main`, veröffentlicht unter `/ohrwerk/` auf GitHub Pages (D-001).

---

## Inhalt

1. [Leitprinzipien](#1-leitprinzipien)
2. [Tech-Stack](#2-tech-stack)
3. [Architektur](#3-architektur)
4. [Audio-Engine](#4-audio-engine)
5. [Theorie-Kern](#5-theorie-kern)
6. [Generatoren](#6-generatoren)
7. [Lernsystem](#7-lernsystem)
8. [Datenhaltung](#8-datenhaltung)
9. [Kurse](#9-kurse)
10. [Übungskatalog](#10-übungskatalog)
11. [UI/UX](#11-uiux)
12. [Qualitätssicherung](#12-qualitätssicherung)
13. [Deployment und Offline](#13-deployment-und-offline)
14. [Phasenplan mit Checklisten](#14-phasenplan-mit-checklisten)
15. [Definition of Done](#15-definition-of-done)
16. [Risiken und Gegenmaßnahmen](#16-risiken-und-gegenmaßnahmen)
17. [Geklärte Fragen](#17-geklärte-fragen)

---

## 1. Leitprinzipien

**Didaktisch**

- **Kontext vor Einzelton.** Tonstufen, Akkorde und Melodien werden fast immer in einer Tonart gehört (Kadenz oder Drone vorab). Das ist die Fähigkeit, die man zum Spielen nach Gehör braucht.
- **Hören, dann abfragen.** Jede neue Kategorie beginnt mit einer Hörphase (Beispiele mit eingeblendetem Namen), danach ein Mini-Quiz. Hörphasen kehren später in Wiederholungen zurück.
- **Kontrast statt Liste.** Neues kommt immer paarweise mit dem ähnlichsten Bekannten (Quarte ↔ Quinte, Dur ↔ Moll, maj7 ↔ 7). Häufige Verwechslungen erzeugen automatisch eigene Kontrastübungen.
- **Gemeistert heißt schnell UND richtig.** Reaktionszeit wird immer gemessen und fließt in Meisterung und Wiederholungsplanung ein.
- **Verteilt und gemischt üben.** FSRS plant Wiederholungen pro Karte. Der Tagesmix mischt Module in kurzen Blöcken (Interleaving).
- **Kein Schummeln über absolute Tonhöhe.** Zufälliger Grundton, zufälliges Register und wechselnde Kadenz-Voicings bei jeder Frage.
- **Auflösen, nicht nur bewerten.** Nach einer Tonstufen-Antwort wird die Auflösung zum Grundton vorgespielt. Feedback zeigt immer „Richtig war …“, lässt Antwort und Lösung nacheinander hören und gibt eine kurze Merkhilfe.
- **Transfer zum Instrument.** Singen und Nachspielen auf der Klaviatur sind feste Bestandteile, nicht nur Klick-Quiz.
- **Kleine Schritte, viele Lektionen.** Jeder Bereich hat einen eigenen Kurs mit kurzen Lektionen (3–5 Minuten). Weiter geht es erst, wenn eine Einheit sitzt; Gold gibt es erst, wenn sie auch nach Tagen noch sitzt (D-028, D-030).
- **Rhythmus darf früh schwer werden.** Du bist Schlagzeuger: Rhythmus-Einheiten und ganze Abschnitte lassen sich per Springen-Test überspringen.

**Technisch**

- Alles läuft lokal im Browser. Kein Backend, keine Keys, kein Tracking, keine CDN-Abhängigkeit zur Laufzeit.
- Reine Logik (Theorie, Generatoren, Auswertung, Lernsystem) kennt weder Audio noch DOM und ist vollständig unit-getestet.
- Timing ausschließlich über die Uhr des AudioContext (Lookahead-Scheduling), nie über `setTimeout`.
- Neue Übungen kommen nur durch Registrieren eines `ExerciseDefinition`-Objekts dazu.
- Jede abgeschlossene Phase ist spielbar, getestet und ohne Platzhalter.

---

## 2. Tech-Stack

Versionen Stand 14.12.2026, beim Setup gepinnt (`package-lock.json`).

| Bereich | Wahl | Version | Hinweis |
|---|---|---|---|
| Build | Vite | 8.x | Rolldown-basiert |
| UI | React | 19.x | |
| Sprache | TypeScript (strict) | **6.0.x** | nicht 7.x, siehe D-002 |
| Styling | Tailwind CSS | 4.x | CSS-first, Design-Tokens als CSS-Variablen |
| Routing | React Router | 8.x | Hash-Routing, siehe D-003 |
| State | Zustand | 5.x | |
| Datenbank | Dexie (IndexedDB) | 4.x | versioniertes Schema |
| Theorie | tonal | 6.x | hinter eigenen Wrappern |
| Audio | Web Audio API (eigene Engine) | – | statt Tone.js, siehe D-024 |
| Tonhöhe | pitchy | 4.x | McLeod Pitch Method |
| Notation | VexFlow | 5.x | lazy geladen |
| Spaced Repetition | ts-fsrs | 6.x | |
| Charts | Recharts | 3.x | lazy geladen |
| Animation | `motion` (Nachfolger von Framer Motion) | 15.x | gleiche API, siehe D-005 |
| Icons | lucide-react | aktuell | SVG, tree-shakebar, keine Emojis |
| Tests | Vitest + Testing Library, Vitest-Browsermodus für Audio | 5.x | |
| E2E | Playwright | 1.63 | an den vorinstallierten Browser angepasst, siehe D-006 |
| PWA | vite-plugin-pwa (Workbox) | 2.x | Samples werden precached |
| Lint/Format | ESLint (flat config, typescript-eslint strictTypeChecked, react-hooks, jsx-a11y) + Prettier | 9.x / 3.x | ESLint 9 statt 10, siehe D-021 |
| CI/CD | GitHub Actions → GitHub Pages | | |

---

## 3. Architektur

### 3.1 Schichten und Abhängigkeitsregeln

```
pages  ──►  ui  ──►  exercises  ──►  learning  ──►  generators  ──►  theory
  │          │          │              │
  └──────────┴──────────┴──► state (Zustand) ──► data (Dexie)
                         └──► audio (Engine, nur über Interface)
content (Texte, Karten, Eselsbrücken) wird von ui, exercises und learning gelesen
```

- `theory`, `generators`, `learning` (Algorithmen) und die `evaluate`/`generate`-Teile der Übungen importieren **nie** `audio`, React oder DOM-APIs. Eine ESLint-Regel (`no-restricted-imports`) erzwingt das.
- Übungen sprechen die Audio-Engine nur über das Interface `AudioEngine` an. In Tests wird ein Fake-Engine verwendet.

### 3.2 Ordnerstruktur

```
src/
  audio/          engine.ts, unlock.ts, buses.ts, scheduler.ts (PlaybackPlan → Audio),
                  instruments/ (piano, sine, epiano, organ, pad, bass, drums, noise),
                  metronome.ts, drone.ts, cadence-player.ts, tuning.ts, latency.ts,
                  pitch/ (Mikrofon, pitchy, Segmentierung), midi/ (Web MIDI), fx/ (EQ, Hall, Kompressor, A/B)
  theory/         notes.ts, names-de.ts, octave.ts, intervals.ts, chords.ts, chord-symbols.ts,
                  scales.ts, keys.ts, solfege.ts, roman.ts, functions.ts (Funktionstheorie), rhythm.ts
  generators/     rng.ts (mulberry32), register.ts, melody/, rhythm/, progression/, voicing/, cadence/
  exercises/      types.ts, registry.ts, runner/ (Session-Ablauf), shared/,
                  pitch-compare/, intervals-identify/, intervals-compare/, … (ein Ordner pro Übungstyp)
  learning/       fsrs.ts, rating.ts, daily-mix.ts, mastery.ts, confusion.ts, contrast.ts,
                  hearing-phase.ts, staircase.ts, courses/ (Lektions-Baukasten, Freischaltung,
                  Empfehlung „Weiter lernen“, Gold), exam/
  data/           db.ts (Dexie-Schema + Migrationen), repos/, backup.ts (JSON), csv.ts
  state/          settings-store.ts, session-store.ts, audio-store.ts, midi-store.ts
  ui/             components/ (Button, Card, Keyboard, Staff, AnswerGrid, PlayButton, FeedbackPanel,
                  TapPad, PitchMeter, Segmented, Slider, Sheet, Toast, Kbd …), layout/, hooks/, charts/
  pages/          Start, Lernen (Kurse, Kurs-Pfad, Lektion), Tagestraining, Ueben, Pruefung, Statistik,
                  Einstellungen, SoundCheck, Ueber
  content/        strings.de.ts (alle Texte), courses/ (Kurse → Einheiten, Lernhefte), mnemonics.ts (nur Titel),
                  folk-songs.ts (gemeinfreie Melodien als Notendaten)
public/
  samples/piano/  Salamander-Auswahl (mp3)
docs/             PLAN.md, DECISIONS.md, KURSE.md
e2e/              Playwright-Smoke-Tests
```

### 3.3 Übungs-Plugin-Interface

```ts
export interface ExerciseDefinition<C extends BaseConfig, Q extends BaseQuestion, A> {
  id: ExerciseId;                       // z. B. 'interval.identify'
  module: ModuleId;                     // z. B. 'intervals'
  kind: 'categorical' | 'measurement';  // Messübungen (Staircase, Timing) liefern Messwerte statt Karten
  meta: { titleKey: StringKey; descriptionKey: StringKey; icon: IconName };

  defaultConfig: C;
  levels: LevelPreset<C>[];             // Schwierigkeitsstufen als Teil-Configs
  ConfigForm: ComponentType<ConfigFormProps<C>>;   // für freies Üben und eigene Übungen

  items(config: C): ItemKey[];          // alle Karten, die diese Config abfragen kann
  generate(config: C, rng: Rng, ctx: GenContext): Q;  // ctx.target erzwingt eine bestimmte Karte
  itemKey(q: Q): ItemKey;               // z. B. 'interval:k6:ab:mel'
  solution(q: Q): A;                    // richtige Antwort (Feedback, Vertragstests)

  play(engine: AudioEngine, q: Q, opts: PlayOptions): PlaybackHandle;
  //   opts: { slower?, arpeggiate?, referenceOnly?, repeatIndex }
  playAnswer?(engine: AudioEngine, q: Q, a: A): PlaybackHandle;  // „Deine Antwort“ hörbar machen

  AnswerInput: ComponentType<AnswerInputProps<Q, A>>;
  evaluate(q: Q, a: A): Evaluation;     // { score: 0..1, correct, parts?, confusion?: { expected, given } }
  explain(q: Q, a: A, ev: Evaluation): Explanation;  // „Richtig war …“, Merkhilfe, typische Verwechslung

  label(item: ItemKey, display: DisplaySettings): string;  // Hörphase, Statistik, Heatmap
  similarity?(a: ItemKey, b: ItemKey): number;            // 0..1, für Kontrast-Einführung
  rtThresholdMs: number;                // „schnell genug“ für Meisterung
}
```

- `GenContext` enthält: Zielkarte (optional), erlaubte Antwortmenge (für Kontrastübungen), Register- und Stimmumfang, Einstellungen.
- Jede Übung wird beim Start automatisch durch einen **Vertragstest** geschickt (siehe 12.1).

### 3.4 Session-Ablauf (Runner)

Zustandsautomat: `intro → (hearing-phase) → ready → playing → answering → feedback → next | summary`.

- **Reaktionszeit** = Zeitpunkt der Antwort minus **Ende des ersten Abspielens** (sonst wären lange Melodien benachteiligt).
- **Nochmal, Langsamer, Arpeggiert, Nur Referenz** werden pro Frage gezählt und fließen in die Bewertung ein. Im Prüfungsmodus ist „Nochmal“ begrenzt.
- **Falsch beantwortete Fragen** kommen in derselben Session 3–5 Fragen später nochmal (neue Transposition, gleiche Karte).
- **Automatisch weiter** ist einstellbar. Sonst: Enter = weiter.
- Bildschirm bleibt während einer Session an (Screen Wake Lock, falls verfügbar).

---

## 4. Audio-Engine

### 4.1 Start und Entsperren (iOS-Pflicht)

- Ein Start-Overlay („Tippe zum Starten“) erscheint, sobald eine Seite Audio braucht. Ein Tipp entsperrt Audio für die ganze Sitzung. Statistik und Einstellungen funktionieren ohne Entsperren.
- Im Tipp-Handler wird **synchron** ein nativer `AudioContext` erzeugt, `resume()` aufgerufen und ein stiller Puffer gespielt. Die Engine (D-024) hängt sich danach an diesen Kontext, die Klavier-Samples laden im Hintergrund.
- `navigator.audioSession.type = 'playback'` (Safari 17+), damit der Stummschalter den Ton nicht abschaltet. Ist die API nicht da, erscheint ein einmaliger Hinweis zum Stummschalter.
- Unterbrechungen (Anruf, App im Hintergrund, `state === 'interrupted'`) werden erkannt. Dann kommt ein kleines „Tippe zum Fortsetzen“.
- Bei Mikrofon-Übungen wird die Audio-Session auf `play-and-record` umgeschaltet und danach zurück.

### 4.2 Signalfluss

```
Instrumente ───────► Bus „Musik“ ─────┐
Metronom, Klick ───► Bus „Metronom“ ──┼──► Master-Gain ──► Limiter ──► Soft-Clipper (−1 dBFS) ──► Pegelmesser ──► Ausgang
Feedback-Klänge ───► Bus „Feedback“ ──┘
Mikrofon ──► Analyser (nie mit dem Ausgang verbunden, keine Rückkopplung)
Tontechnik-Übungen: Quelle ─► Pfad A (neutral) ─┐
                          └─► Pfad B (EQ/Hall/…) ┴► Crossfader (10 ms) ─► Bus „Musik“
```

- Getrennte Lautstärken für Musik, Metronom und Feedback (Einstellungen).
- Nur ein Kompressor-Knoten (als Limiter), weil jeder `DynamicsCompressorNode` 6 ms Verzögerung bringt (D-026).
- Feedback-Klänge sind kurz und **ohne Tonhöhe** (leises Holz-/Rauschgeräusch), damit sie das Tonartgefühl nicht stören.

### 4.3 Scheduling

- Alles, was erklingt, wird zuerst als reine Datenstruktur beschrieben und dann geplant:

```ts
type PlaybackPlan = {
  events: { at: number; dur: number; pitch: number; vel: number; voice: InstrumentId; bus?: BusId; tag?: string }[];
  // at/dur in Sekunden relativ zum Start; pitch als MIDI-Zahl, Nachkommastellen = Cent-Verstimmung
  duration: number;
  markers?: { at: number; id: string }[];   // UI-Hervorhebung (z. B. Taste aufleuchten lassen)
};
```

- `render(musical, { tempo, slower, arpeggiate, strum })` wandelt musikalische Daten (Noten in Schlägen) in einen `PlaybackPlan`. Das ist rein und getestet.
- Die Engine plant einen Plan mit kleinem Vorlauf (`ctx.currentTime + 0.06 s`) direkt auf der Audio-Uhr. Metronom, Rhythmus und Loops laufen über einen eigenen Lookahead-Scheduler: ein Worker tickt alle 25 ms, geplant wird 120 ms voraus.
- `PlaybackHandle` liefert `finished` (Promise), `endTime`, `cancel()`. Abbrechen blendet in 25 ms aus, statt hart zu stoppen.
- UI-Synchronisation (z. B. Tasten-Highlight) über `requestAnimationFrame` mit Vergleich zur Audio-Uhr, abzüglich der Ausgabelatenz.

### 4.4 Instrumente und Register

| Instrument | Umsetzung | Register (sinnvolle Grenzen) |
|---|---|---|
| Klavier | Salamander Grand Piano, jede 3. Taste (A0–C8, 30 mp3, 2 MB), eigener Sampler: nächstes Sample, Abspielrate cent-genau, Stimmkorrektur pro Sample (D-025), anschlagabhängiger Tiefpass | A0–C8, Übungen meist E2–C6 |
| Sinus | Oszillator (sine), weiche Hüllkurve; unter F3 leise Obertöne (D-165) | C2–C7 |
| E-Piano | FM-Synthese (2 Operatoren, glockiger Anschlag) | E1–C7 |
| Orgel | additive Synthese (Zugriegel-ähnliche Teiltöne) | C2–C7 |
| Pad | detunte Sägezähne, Tiefpass, langsamer Attack | C2–C6 |
| Bass | Mono-Synth mit Filterhüllkurve | E1–G3 |
| Synth-Drums | Kick, Snare, HiHat, Klick, Woodblock (eigene Synthese) | – |
| Rauschen | rosa und weiß | – |

- **Fallback:** Fehlen Samples oder schlägt das Laden fehl, spielt automatisch ein Synth-Klavier. Das wird dezent angezeigt.
- **Laden mit Fortschritt:** Klavier-Samples werden einzeln geladen und dekodiert (Zähler „12/30“), erst beim ersten Bedarf.
- **Zufälliger Grundton und Register:** Der Generator wählt pro Frage eine Tonart und eine Lage innerhalb der Instrumentengrenzen und des eingestellten Tonumfangs (bei Gesang: Stimmumfang).

### 4.5 Lautheit, Clipping, Knackser

- Pro Instrument ein fester Trim-Wert, einmalig per Offline-Rendering gemessen, damit alle Klangfarben gleich laut wirken.
- Akkorde: Jeder Ton behält seinen Anschlag (Klangfarbe wie ein Einzelton), der Pegel pro Ton sinkt mit 1/√n (D-166). Die Melodie ist dabei eine eigene Stimme und zählt nicht zum Akkord der Begleitung. Die Liedbegleitung verteilt den Griff aus Grundton und Akkord auf die Schläge, und jeder Ton behält den Pegel aus dem ganzen Griff (D-168). Dazu Limiter bei −1 dBFS. Ein Test rendert 6- bis 8-stimmige Akkorde auf jedem Instrument und prüft den Spitzenpegel.
- Gegen Knackser: Attack mindestens 3–5 ms, Release mindestens 30 ms, kein `disconnect()` während ein Ton klingt, Stopps nur über Rampen. Ein Test sucht im gerenderten Signal nach Sprüngen (Klick-Detektor).

### 4.6 Stimmung

- A4 einstellbar von 415 bis 466 Hz (Standard 440). Gleichstufige Stimmung.
- Verstimmung in Cent pro Ton (für Intonationsübungen). Frequenz = A4 · 2^((pitch − 69)/12). Der Sampler spielt beliebige Frequenzen.

### 4.7 Latenz

- `outputLatency` bzw. `baseLatency` werden ausgelesen und berücksichtigt.
- Tap-Zeitpunkte werden über `event.timeStamp` und `audioContext.getOutputTimestamp()` exakt auf die Audio-Uhr umgerechnet.
- Latenz-Assistent (Phase 7): 8–16 Klicks mittappen, Median der Abweichung speichern (pro Gerät und Eingabeart: Tastatur, Touch, MIDI).

### 4.8 Mikrofon und Tonhöhenerkennung (Phase 9)

- `getUserMedia` mit `echoCancellation`, `noiseSuppression`, `autoGainControl` = false. Kopfhörer werden empfohlen.
- Analyser-Fenster 2048 Samples, Auswertung ca. 60-mal pro Sekunde mit pitchy, Klarheitsschwelle, Medianfilter.
- Reine, getestete Funktionen: Hz → Ton + Cent, Segmentierung der Tonhöhenkurve in Noten, Abgleich mit der Zielmelodie (Tonhöhe in Cent, Timing in ms), Oktavfehler wahlweise tolerieren, Toleranz ±25 oder ±50 Cent.
- Eigene Aufnahme anhören über `MediaRecorder` (nur in der Sitzung, wird nicht gespeichert).

### 4.9 Web MIDI (Phase 10)

- Nur anzeigen, wenn `navigator.requestMIDIAccess` existiert (Chrome/Edge am Mac). In Safari und auf dem iPhone wird alles rund um MIDI sauber ausgeblendet.
- Geräteauswahl, Note-On/Off auf die Bildschirmklaviatur gespiegelt. Akkorde: alle Töne, die innerhalb von 60 ms angeschlagen werden, bilden einen Akkord.

---

## 5. Theorie-Kern

- **Notennamen (Standard deutsch):** C D E F G A H, B = Hb. Erhöhungen mit -is (Cis, Fis, His), Erniedrigungen mit -es (Des, Es, As, Ges, Ces, Fes), Doppelvorzeichen Cisis, Eses, Asas, Heses. Umschaltbar auf international (C D E F G A B mit ♯/♭) und Solmisation.
- **Enharmonik:** Töne werden immer über Tonart und Intervall gebildet, nie aus Halbtonzahlen geraten. Fis-Dur hat Eis, Ges-Dur hat Ces. Tonartenwahl beschränkt sich auf gebräuchliche Tonarten (bis 6 Vorzeichen, je nach Stufe).
- **Oktavschreibweise:** deutsch (C, c, c¹, c²) als Standard, umschaltbar auf wissenschaftlich (C4 = c¹).
- **Intervalle:** Prime bis Oktave (13), zusammengesetzt bis Doppeloktave. Namen lang („kleine Sexte“) oder kurz („k6“, „r4“, „TT“). Richtung auf, ab, harmonisch.
- **Akkorde:** Formeln, Symbole (C, Cm, C°, C+, Csus4, Cmaj7, C7, Cm7, Cm7b5 bzw. Cø, C°7, CmMaj7, C7sus4, Cmaj7#5, C6, Cm6, Cadd9, C9, Cm9, C11, C13, C7b9, C7#9, C7#11, C7b13, C7alt), Umkehrungen, Voicings.
- **Skalen und Modi:** alle in 5.4 der Spezifikation genannten, inklusive Moll-Varianten, Pentatonik, Blues, Ganzton, HTGT/GTHT, alteriert, lydisch b7, Phrygisch-Dur, Bebop, chromatisch.
- **Stufen und Solmisation:** relative Solmisation (do re mi fa sol la ti) mit chromatischen Silben di/ra/ri/me/fi/se/si/le/li/te. Moll do-basiert (passt zu Stufenzahlen 1, b3, b6, b7), umschaltbar auf la-basiert.
- **Harmonik:** Stufen (I, ii, iii, IV, V, vi, vii°) oder Funktionstheorie (T, S, D, Tp, Sp, Dp, D⁷, DD, (D), tP, sP …), umschaltbar.
- Alles läuft über eigene Wrapper um `tonal`, damit Namen, Enharmonik und Darstellung an einer Stelle liegen.

---

## 6. Generatoren

Alle Generatoren bekommen einen seedbaren Zufallsgenerator (mulberry32). Gleicher Seed = gleiche Frage. Jede Regel hat einen Test, der viele Seeds durchläuft.

- **Kadenz:** Dur: I–IV–V–I, I–ii⁶–V⁷–I, I–IV–I⁶₄–V–I, I–vi–IV–V–I. Moll: i–iv–V–i, i–ii°⁶–V⁷–i, i–VI–iv–V–i. Zufälliges enges Voicing mit glatter Stimmführung, wechselnde Oberstimmen-Lage (Terz-, Quint-, Oktavlage).
- **Voicing:** eng, weit, Drop-2, Shell (1-3-7 / 1-7-3), rootless (A-/B-Form) innerhalb der Registergrenzen. „Low interval limits“: keine engen Terzen unterhalb von ca. c, damit tiefe Akkorde nicht matschen.
- **Progression:** gewichtete Funktionsgrammatik (T → S → D → T) mit Stilen „klassisch“ und „Pop/Jazz“, Vorlagen (I–V–vi–IV, ii–V–I, I–vi–IV–V, 12-Takt-Blues, andalusische Kadenz, Kanon), Schlussarten, Zwischendominanten, Modal Interchange, Tritonus-Substitution, verminderte Durchgangsakkorde, Modulation. Stimmführung nach dem Prinzip „nächster Ton“, im klassischen Stil ohne Quint- und Oktavparallelen.
- **Melodie:** siehe 7.4 der Spezifikation, konkret:
  - Erst ein Harmonie-Gerüst (z. B. T–S–D–T), auf betonten Zählzeiten bevorzugt Akkordtöne, auf unbetonten Durchgangs- und Wechselnoten.
  - Beginnt auf 1, 3 oder 5, endet auf 1 (Ganzschluss) oder bei Vordersätzen auf 2/5 (Halbschluss).
  - Schrittanteil je nach Stufe 85 % → 55 %. Sprünge ab Quarte werden gegenläufig schrittweise aufgelöst. Kein Tritonus-Sprung in leichten Stufen.
  - Leitton geht zur Tonika (außer in absteigenden Tonleiterlinien), 4 tendiert zu 3.
  - Phrasen von 2–4 Takten, Form a–a′ oder a–b–a′, rhythmische Motive werden wiederholt und variiert, letzte Note lang.
  - Begrenzter Umfang (Quinte → Oktave → Dezime), Chromatik erst in hohen Stufen (Wechselnoten, Zwischendominanten).
  - Bewertung jeder erzeugten Melodie mit einer Qualitätsfunktion, schlechte Kandidaten werden verworfen.
- **Rhythmus:** Vokabular aus Zählzeit-Bausteinen je Taktart und Stufe (Viertel, Achtel, Sechzehntel, Punktierungen, Synkopen, Triolen, Quintolen, Septolen, Pausen, Überbindungen). Takte werden exakt gefüllt, Motive wiederholt, ungerade Takte als Gruppen (7/8 = 2+2+3 usw.).
- **Register:** wählt Lage und Grundton pro Frage aus Instrumentengrenzen ∩ Tonumfang-Einstellung ∩ Stimmumfang (bei Gesang).

---

## 7. Lernsystem

### 7.1 Karten

Jede Kombination ist eine Karte, z. B. `interval:k6:ab:mel`, `chord:m7b5:inv0:close`, `degree:dur:b6`, `rhythm:cell:synk-8-16`. Karten werden erst angelegt, wenn sie eingeführt werden.

### 7.2 FSRS-Bewertung

| Ergebnis | FSRS-Rating |
|---|---|
| falsch | Again |
| richtig, aber langsamer als Schwelle oder mit 3+ Hilfen (Nochmal/Langsamer/Arpeggiert/Referenz) | Hard |
| richtig im normalen Tempo | Good |
| richtig, schneller als halbe Schwelle, ohne Wiederholung | Easy |

Nur die **erste Abfrage einer Karte pro Tag** geht in FSRS ein (sie misst echtes Behalten). Weitere Abfragen am selben Tag sind Übung und zählen für Statistik, Verwechslungen und Meisterung (D-010).

### 7.3 Tagestraining

Neues lernst du in den Lektionen der Kurse (Abschnitt 9). Das Tagestraining sorgt dafür, dass es bleibt:

1. Budget: Minuten × 60 / durchschnittliche Sekunden pro Frage (wird pro Übungstyp gelernt, Start 12 s).
2. **75 % fällige Karten** aus allen Kursen, geringste Abrufwahrscheinlichkeit zuerst.
3. **25 % Schwachstellen:** niedrigste geglättete Trefferquote der letzten 20 Versuche plus Kontrastübungen aus der Verwechslungsmatrix.
4. Fehlt etwas, wird mit Festigung der zuletzt gelernten Einheiten aufgefüllt.
5. Fragen werden zu Blöcken von höchstens 4 Fragen pro Übungstyp gruppiert und die Blöcke gemischt, nie zwei Blöcke desselben Themas hintereinander; kein Thema bekommt mehr als ein Viertel der Zeit (geändert mit D-130, vorher 4–8 Fragen).

### 7.4 Verwechslungsmatrix und Kontrastübungen

- Pro Übungstyp eine Matrix „richtig → gegeben“ mit zeitlichem Abklingen (Halbwertszeit 14 Tage).
- Paare mit hohem Wert (beide Richtungen addiert) erzeugen automatisch einen **Kontrast-Drill**: Hörphase A, B, A, B mit Namen, dann 6–10 Fragen mit nur diesen beiden Antworten.
- Kontrast-Einführung neuer Karten nutzt kuratierte Paare (Quarte ↔ Quinte, k3 ↔ gr3, gr6 ↔ k7, Dur ↔ Moll, maj7 ↔ 7, m7 ↔ m7b5, Dorisch ↔ Äolisch …) und sonst die `similarity`-Funktion der Übung.

### 7.5 Meisterung

- **Karte gemeistert:** FSRS-Stabilität ≥ 7 Tage, ≥ 90 % der letzten 10 Versuche richtig, Median-Reaktionszeit unter der Schwelle der Übung.
- **Einheit abgeschlossen:** alle Lektionen bestanden (≥ 80 %) und Meilenstein bestanden (≥ 85 %). Schaltet die nächste Einheit frei.
- **Einheit Gold:** alle Karten der Einheit gemeistert (siehe oben). Das geht nur über verteilte Wiederholungen im Tagestraining, also frühestens nach etwa einer Woche (D-030).
- Freies Üben ist unabhängig davon jederzeit für alles möglich.

### 7.6 Staircase (Tonhöhenschwelle)

- 2-down-1-up (konvergiert auf ca. 71 % richtig), Start bei 100 Cent, Schrittfaktor 2 bis zur ersten Umkehr, dann √2, nach 4 Umkehrungen ⁴√2. Ende nach 12 Umkehrungen oder 80 Durchgängen. Schwelle = geometrisches Mittel der letzten 6 Umkehrpunkte. Untergrenze 1 Cent.
- Der Verlauf der Schwelle wird gespeichert und in der Statistik gezeigt.

---

## 8. Datenhaltung

Dexie mit versioniertem Schema. Jede Schema-Änderung bekommt eine neue Version mit Migrationsfunktion und einen Migrationstest.

Einstellungen liegen nicht in Dexie, sondern in `localStorage` (Schlüssel `ohrwerk.settings`, versioniert, mit Bereinigung ungültiger Werte), weil Farbschema und Textgröße schon vor dem ersten Rendern gebraucht werden (D-020). Sie sind Teil des Backups.

| Tabelle | Inhalt | ab Phase |
|---|---|---|
| `attempts` | jeder Versuch: Zeit, Session, Übung, Karte, Frage (serialisiert), Antwort, Score, richtig, Reaktionszeit, Hilfen, Verwechslung | 3 |
| `sessions` | Typ, Start, Ende, Dauer, Ergebnis | 3 |
| `daily` | Tagesstatistik (Minuten, Fragen, Lektionen, richtig) für Streak und Tagesziel | 3 |
| `lessonResults` | jede abgeschlossene Lektion: Einheit, Lektion, Datum, Trefferquote, Tempo, bestanden | 3 |
| `unitProgress` | pro Einheit: freigeschaltet, Lektionen bestanden, abgeschlossen, übersprungen, Gold seit | 3 |
| `mnemonics` | Eselsbrücken (Intervall, Richtung, Titel, Notiz, vorinstalliert ja/nein) | 3 |
| `cards` | FSRS-Zustand pro Karte, eingeführt am, pausiert | 4 |
| `measurements` | Tonhöhenschwelle, Timing-Präzision, Tempo-Gedächtnis, Stimmumfang | 4 |
| `customExercises` | gespeicherte eigene Übungen (Übungstyp + Config) | 12 |
| `calibration` | Latenz pro Eingabeart, Mikrofon-Pegel, MIDI-Gerät | 7 |

- **Backup:** JSON mit Formatkennung und Schema-Version (`ohrwerk-backup`, v1). Import mit Prüfung, Migration und Wahl „ersetzen“ oder „zusammenführen“. CSV-Export aller Versuche.
- `navigator.storage.persist()` wird angefragt. Hinweis: Safari löscht Website-Daten nach 7 Tagen ohne Nutzung, für installierte Home-Bildschirm-Apps gilt das nicht. Deshalb: App installieren und ab und zu ein Backup exportieren (D-015).

---

## 9. Kurse

Für jeden Bereich gibt es einen eigenen Kurs, aufgebaut nach dem bekannten Prinzip kleiner Lektionen auf einem Lernpfad (D-028). **Der vollständige Katalog mit allen 361 Einheiten steht in [`KURSE.md`](./KURSE.md).**

```
Kurs → Abschnitt (1 Erste Schritte … 5 Prüfungsreife) → Einheit (ein Thema, mit Lernheft) → Lektion (3–5 min) + Meilenstein
```

| Kurs | Einheiten | ab Phase | | Kurs | Einheiten | ab Phase |
|---|---|---|---|---|---|---|
| Intervalle | 28 | 3 | | Nach Gehör spielen | 14 | 6 |
| Tonhöhe | 10 | 4 | | Rhythmus | 26 | 7 |
| Absolutes Gehör (Zusatz) | 12 | 4 | | Melodiediktat | 16 | 8 |
| Musiklehre | 22 | 4 | | Singen | 15 | 9 |
| Akkorde | 27 | 5 | | Mehrstimmiges Hören (Zusatz) | 7 | 11 |
| Tonleitern und Modi | 19 | 5 | | Tontechnisches Hören (Zusatz) | 10 | 11 |
| Tonstufen | 21 | 6 | | Prüfungsvorbereitung | 10 | 12 |
| Harmonik und Akkordfolgen | 27 | 6 | | | | |

- **Einheit:** Lernheft (ein Bildschirm, Hörbeispiele, Merkhilfe) + standardmäßig 5 Lektionen (Kennenlernen mit Hörphase, Üben, Variieren, Mischen, Tempo) + Meilenstein. Große Einheiten haben 2 Übungslektionen mehr. Zusammen rund 1.700 Lektionen.
- **Bestehen:** Lektion ≥ 80 %, Meilenstein ≥ 85 %, sonst einfach wiederholen. Keine Herzen, keine Ranglisten, keine Punkte (D-029). Gold erst nach verteilten Wiederholungen (D-030).
- **Freischaltung:** innerhalb eines Kurses der Reihe nach, dazu wenige Voraussetzungen über Kursgrenzen hinweg (z. B. Melodiediktat braucht Notenlesen). Springen-Tests für Einheiten und Abschnitte.
- **Weiter lernen:** Die Startseite empfiehlt die nächste Lektion und holt Kernkurse nach vorn, die mehr als einen Abschnitt zurückliegen. So entsteht der früher geplante gemischte Lernpfad automatisch aus den Kursen.
- **Wachsen mit den Phasen:** Einheiten erscheinen, sobald ihre Übung gebaut ist. Spätere Einheiten vor deiner Position sind als „neu“ markiert, dein Fortschritt bleibt (D-016).
- **Kurse sind Daten** (`src/content/courses/`), die Lektionen baut ein reiner, getesteter Baukasten. Ein Kurs-Vertragstest prüft jede Einheit (Übung vorhanden, 200 gültige Fragen pro Lektion, Abschnitte aufsteigend, Voraussetzungen vorhanden, Lernheft vorhanden).

---

## 10. Übungskatalog

| Modul | Übungstypen (IDs) | Phase |
|---|---|---|
| 5.1 Tonhöhe | `pitch.compare` (Schwellenmessung, Training höher/tiefer/gleich, Kontur von 3–4 Tönen), `pitch.intonation`, `pitch.findNote`, `pitch.absolute` | 4 (D-009) |
| 5.2 Intervalle | `interval.identify` (auf/ab/harm./gemischt, bis Doppeloktave), `interval.compare`, `interval.play`, `interval.chain` | 3 |
| | `interval.sing` | 9 |
| 5.3 Akkorde | `chord.quality`, `chord.inversion`, `chord.outerVoice` (Bass/Oberstimme), `chord.play` | 5 |
| | `chord.singTones` | 9 |
| 5.4 Skalen | `scale.identify`, `scale.modeOverDrone`, `scale.wrongNote` (falsch/fehlt) | 5 |
| 5.5 Funktional | `degree.single`, `degree.sequence` (2–8 Töne), Dur/Moll/modal, Kadenz oder Drone | 6 |
| 5.6 Harmonik | `harmony.chordDegree`, `harmony.progression`, `harmony.cadenceType`, `harmony.chromatic`, `harmony.modulation`, `harmony.bassline`, `harmony.topline`, `harmony.dictation` (4–8 Akkorde) | 6 |
| 5.8 Rhythmus | `rhythm.dictation` (Bausteine/Tappen), `rhythm.meter`, `rhythm.tempo`, `rhythm.tempoMemory`, `rhythm.subdivision`, `rhythm.swing`, `rhythm.polyrhythm`, `rhythm.timing` | 7 |
| 5.7 Melodiediktat | `melody.dictation` (Tonhöhe/Rhythmus/beides/Bass/zweistimmig) | 8 |
| 5.9 Singen | `sing.match`, `sing.interval`, `sing.scaleTriad`, `sing.sightReading`, `sing.lowerVoice`, Stimmumfang-Assistent | 9 |
| 5.12 Nach Gehör | `byEar.melody`, `byEar.bass`, `byEar.chords` | 10 |
| 5.10 Mehrstimmig | `poly.count`, `poly.whichVoice`, `poly.motion`, `poly.middleVoice` | 11 |
| 5.11 Tontechnik | `eng.eq` (Oktav-/Terzbänder), `eng.level`, `eng.pan`, `eng.reverb`, `eng.compression`, `eng.distortion` | 11 |
| 5.13 Musiklehre | `theory.keys` (Klaviatur: Tasten, Halb-/Ganztöne, Tonleiter-Bauplan) | 4 |
| | `theory.rhythm`, `theory.staff` (Notenwerte, Takt, Violin- und Bassschlüssel) | 7 |
| | `theory.interval`, `theory.key`, `theory.chord`, `theory.function`, `theory.scale` | 8 |
| | Lernhefte zu jeder Einheit (statt getrennter Theorie-Karten) | ab 3 |

**Prüfungsmodus (Phase 12):** begrenzte Wiederholungen, Zeitlimit, Note 1,0–5,0 nach Punkteschlüssel (bestanden ab 50 %). Zwei Profile, siehe Frage 3 in Abschnitt 17.

---

## 11. UI/UX

- **Layout:** Mobile-first. Ab 1024 px Breite eine Sidebar links, auf schmaleren Bildschirmen eine Tab-Leiste unten in Daumenreichweite. Safe Areas über `env(safe-area-inset-*)`.
- **Design:** Welt „Klangfiguren“ (D-131, Einzelheiten in `DESIGN.md`): dunkle Grünspan-Platte als Standard (hell und System umschaltbar), Sand-Schrift, Messing als einzige Akzentfarbe für Handlung, Ort und Fortschritt, Chladni-Figuren als einziger Schmuck. Seit D-180 im Aufbau einer iPhone-App: Systemschrift (SF Pro, sonst Inter) mit Tabellenziffern, gruppierte Listen auf Karten mit Sandkorn, weiche Füllungen statt Rahmen, runde Knöpfe, schwebende Tab-Leiste aus Glas. Keine Emojis als UI-Elemente. Richtig/falsch mit farbenblind-tauglichem Paar plus Icon plus Text.
- **Übungsscreen:**

```
┌──────────────────────────────────────┐
│ Intervalle · 7/20  ▓▓▓▓▓░░░░░  02:41 │  Session-Fortschritt
├──────────────────────────────────────┤
│                                      │
│              ( ▶ )                   │  großer Abspielen-Button (Leertaste)
│   Nochmal · Langsamer · Arpeggiert   │
│           · Nur Referenz             │
│                                      │
│  [Feedback: Icon + „Richtig war …“]  │  aria-live
├──────────────────────────────────────┤
│  k2   gr2   k3   gr3   r4   TT       │  Antworten (Tasten 1–0, Q–P)
│  r5   k6    gr6  k7    gr7  r8       │
│              [ Weiter ⏎ ]            │
└──────────────────────────────────────┘
```

- **Tastatur:** Leertaste = abspielen, Enter = weiter, Ziffern/Buchstaben = Antworten, L = langsamer, A = arpeggiert, G = Grundton/Referenz, ? = Kürzel-Übersicht. Komplett per Tastatur bedienbar, sichtbarer Fokus.
- **Bildschirmklaviatur:** 2–4 Oktaven, horizontal scrollbar, Pointer Events (Touch, Maus, Multi-Touch für Akkorde), Tonnamen ein-/ausblendbar, Hervorhebung von außen steuerbar, per Tastatur mit Pfeiltasten bedienbar.
- **Barrierefreiheit:** ARIA-Labels, Kontrast nach WCAG AA, `prefers-reduced-motion` und eigene Einstellung „reduzierte Bewegung“, große Schrift als Einstellung.
- **Texte:** alle in `src/content/strings.de.ts`, Zugriff über `t('schluessel')`, typisiert, damit fehlende Texte beim Kompilieren auffallen.
- **Navigation:** Start · Lernen · Üben · Statistik · Einstellungen (Tab-Leiste auf dem iPhone, Seitenleiste am Mac). Sound-Check und Über sind aus den Einstellungen erreichbar.
- **Lernen:** Kursübersicht (Karte pro Kurs mit Fortschritt und aktuellem Abschnitt), darunter je Kurs der Lernpfad:

```
┌──────────────────────────────────────┐
│ ‹ Intervalle          Abschnitt 1/5  │
├──────────────────────────────────────┤
│  Erste Schritte                      │
│  ┌ Einheit 3 · Quarte und Quinte ──┐ │  Banner mit Lernheft-Knopf
│  │                      [Lernheft] │ │
│  └─────────────────────────────────┘ │
│          ●  Kennenlernen      ✓      │  bestanden
│             ●  Üben           ✓      │
│                ◉  Variieren  ▶ Start │  aktuelle Lektion
│             ○  Mischen               │  gesperrt
│          ○  Tempo                    │
│       ◇  Meilenstein                 │
│  ┌ Einheit 4 · Große und kleine Sekunde │
│  …                [Springen]          │
└──────────────────────────────────────┘
```

- **Lektionsende:** Trefferquote, Tempo, was neu ist, „Weiter“ zur nächsten Lektion. Kein Konfetti-Gewitter, eine kurze ruhige Animation (bei reduzierter Bewegung keine).
- **Motivation:** Streak, Tagesziel (Lektionen oder Minuten), Gold-Einheiten, Wochenrückblick, Meilensteine. Alles leise auf Start-, Lern- und Statistikseite, keine Pop-ups.

---

## 12. Qualitätssicherung

### 12.1 Tests

- **Unit (Vitest):** Theorie (Enharmonik je Tonart, deutsche Namen inkl. H/B und Heses, Intervalle über Oktaven, Akkordsymbole), Generatoren (Regeln über 1000 Seeds), Auswertung (Diktat-Alignment, Quantisierung, Tonhöhen-Segmentierung), Lernsystem (Rating, Tagesmix-Anteile, Meisterung, Staircase, Verwechslungen), Daten (Migrationen, Backup-Roundtrip mit `fake-indexeddb`).
- **Vertragstests für jede registrierte Übung:** 200 Seeds → `generate` liefert gültige Frage, `itemKey` ist stabil und in `items(config)` enthalten, `generate` mit Zielkarte trifft die Karte, `evaluate(solution)` = 1, eine falsche Antwort < 1, `explain` liefert Text, `label` existiert für alle Karten.
- **Komponenten (Testing Library):** Klaviatur, Antwortraster, Feedback, Session-Ablauf mit Fake-Engine.
- **Audio (Vitest-Browsermodus in Chromium, OfflineAudioContext):** Spitzenpegel ≤ −1 dBFS bei 6–8-stimmigen Akkorden auf jedem Instrument, kein NaN, Klick-Detektor, Lautheitsunterschied zwischen Instrumenten ≤ 3 dB.
- **E2E (Playwright):** App starten, entsperren, jede Seite öffnen, pro Übungstyp eine Frage beantworten, keine Konsolenfehler, bei 390 × 844 und 1440 × 900. Barrierefreiheits-Check mit axe.
- Abdeckungsziel für reine Logik: ≥ 90 % Zeilen.

### 12.2 Was ich im Container nicht prüfen kann

Echte Lautsprecher, iPhone-Safari, Mikrofon und MIDI-Hardware. Dafür bekommst du nach jeder Phase eine kurze Testanleitung. Audio-Qualität prüfe ich hier über Offline-Rendering und Signalanalyse.

### 12.3 CI

GitHub Actions bei jedem Push und PR: `npm ci` → Typecheck → Lint → Formatierung → Unit-Tests → Build → Audio-Tests im Browser → E2E (Playwright). Auf `main` zusätzlich Deploy auf GitHub Pages.

---

## 13. Deployment und Offline

- `vite.config.ts` setzt `base` aus der Umgebungsvariable `BASE_PATH` (im Workflow aus dem Repo-Namen), lokal `/`.
- Hash-Routing, damit Deep Links auf GitHub Pages ohne Server-Regeln funktionieren (D-003).
- `vite-plugin-pwa`: Manifest (Name, Icons, `display: standalone`, Theme-Farbe), Service Worker mit Precache für App-Code, CSS und Klavier-Samples. Update-Hinweis dezent („Neue Version verfügbar – neu laden“).
- iOS: `apple-touch-icon`, `apple-mobile-web-app-capable`, Statusleiste, Safe Areas.
- Performance-Budget: Start-JS ≤ 200 KB gzip. Audio-Engine, VexFlow, Recharts und pitchy nur in den Modulen, die sie brauchen. Start unter 2 Sekunden.
- README mit Schritt-für-Schritt-Anleitung (lokal starten, testen, Pages einrichten, auf dem iPhone installieren).

---

## 14. Phasenplan mit Checklisten

Nach jeder Phase: Definition of Done prüfen, Checkliste abhaken, Commit, Testanleitung für dich.
Ab Phase 3 bringt jede Phase ihre Kurse mit: Einheiten, Lernhefte, Kontrastpaare und Zeitziele (Katalog in [`KURSE.md`](./KURSE.md)).

### Phase 1 – Setup und Grundgerüst ✔ (14.12.2026)

- [x] Vite 8 + React 19 + TypeScript 6 (strict, `noUncheckedIndexedAccess`, `noImplicitOverride`, `erasableSyntaxOnly`)
- [x] ESLint 9 (flat config, typescript-eslint strictTypeChecked, react-hooks, jsx-a11y, Import-Grenzen für reine Logik) + Prettier
- [x] Tailwind 4 mit Design-Tokens für dunkel/hell (`src/styles/tokens.css`); Kontraste für 23 Farbpaare je Theme per Unit-Test nach WCAG AA geprüft
- [x] Vitest + Testing Library + jsdom; Playwright-Smoke-Tests für Desktop (1440 px) und Mobil (390 px) mit axe-Prüfung, Konsolenfehler-Wächter und Offline-Test
- [x] Hash-Routing, Layout mit Seitenleiste (ab 1024 px) und Tab-Leiste (schmal), Safe Areas, Skip-Link, Fokus auf Überschrift nach Seitenwechsel, Seiten per Code-Splitting
- [x] Basis-Komponenten: Button, IconButton, Card, SegmentedControl, Switch (Toggle), Slider, Select, Dialog (Sheet auf schmalen Bildschirmen), Toast, Kbd, ProgressBar, VisuallyHidden, Notice; Übersicht unter „Über → Gestaltung“
- [x] Zentrale Textdatei `strings.de.ts` mit typisiertem `t()` (Platzhalter, deutsche Zahlenformate)
- [x] Einstellungen: Farbschema (dunkel/hell/System), Textgröße 100–150 %, Bewegung reduzieren; ohne Aufblitzen beim Start (Inline-Skript in `index.html`)
- [x] PWA: Manifest, App-Symbole (eigenes Logo), Service Worker mit Precache, Hinweis „offline bereit“ und „neue Version“
- [x] GitHub Actions: CI (Typecheck, Lint, Format, Unit, Build, E2E) + Deploy auf Pages von `main`
- [x] README, ASSETS.md, Seite „Über“ (Datenschutz, Lizenzen, Version)

**Abnahme:** 66 Unit-Tests, 16 E2E-Tests (je 8 auf Desktop und Mobil) grün; Start-JS 113 KB gzip; Build unter `/ohrwerk/` inklusive Offline-Start geprüft.

### Phase 2 – Audio-Engine, Theorie-Kern, Klaviatur, Sound-Check ✔ (14.12.2026)

- [x] Theorie: Noten, deutsche Namen (H/B, Heses), Oktavschreibweisen, Intervalle (inkl. zusammengesetzt bis Doppeloktave), 28 Akkordtypen mit Symbolen und Umkehrungen, 28 Skalen/Modi, Tonarten mit korrekter Enharmonik, Solmisation (do- und la-basiert), Stufen, Funktionstheorie (Grundlagen) – mit Unit-Tests
- [x] Seedbarer Zufall (mulberry32) + Register-Wahl
- [x] Audio: Entsperren (iOS), Audio-Session, Unterbrechungen, Busse, Limiter + Soft-Clipper (ein Kompressor statt zwei, D-026); eigene Engine statt Tone.js (D-024)
- [x] `PlaybackPlan` + `render()` (rein, getestet) + Scheduler auf der Audio-Uhr, Abbrechen ohne Knacksen
- [x] Instrumente: Klavier (Salamander, Fortschritt, Fallback, Stimmkorrektur D-025), Sinus, E-Piano, Orgel, Pad, Bass, Synth-Drums, Rauschen; Lautheits-Trims
- [x] Einzelton, Intervall (auf/ab/harmonisch), Akkord (Voicing, arpeggiert, gestrummt), Melodie mit Rhythmus, Kadenzen (7 Varianten, zufällige Lagen, Stimmführung ohne Parallelen), Drone, Metronom (Betonung, Unterteilungen, Swing, ungerade Takte)
- [x] Stimmung: A4 415–466 Hz, Cent-Verstimmung
- [x] Samples heruntergeladen, Lizenz in ASSETS.md und auf der Über-Seite, im Service Worker precached
- [x] Bildschirmklaviatur (3 Oktaven, verschiebbar, scrollbar, Touch/Maus/Multi-Touch/Glissando, Namen ein/aus, Tastaturbedienung)
- [x] Einstellungen: Notennamen (deutsch/international/Solmisation), Oktavschreibweise, Intervallnamen lang/kurz, A4, Lautstärken (Musik/Metronom/Feedback), Standard-Klangfarbe
- [x] Seite „Sound-Check“: alle Instrumente, Intervalle, Akkorde, Kadenzen mit Analyse, Metronom, Drone, Rauschen, Latenzanzeige, Pegelanzeige, „Alles stoppen“
- [x] Audio-Tests im Browsermodus (Pegel, Klicks, Lautheit, Stimmung, Timing)

**Abnahme:** 232 Unit-Tests, 39 Audio-Tests in Chromium (Spitzenpegel ≤ −1 dBFS bei 8-stimmigen Akkorden auf allen Klangfarben, keine Sprünge beim Loslassen und Abbrechen, Lautheit aller Klangfarben innerhalb 3 dB, Stimmung auf 2 Cent, Metronom auf 2 ms, Klavier-Einsatz unter 6 ms), 26 E2E-Tests (je 13 auf Desktop und Mobil, u. a. hörbarer Pegel nach Abspielen und Stille nach „Alles stoppen“); Start-JS 116 KB gzip (Theorie, Klaviatur und Engine laden erst mit der Seite, die sie braucht), Audio-Engine ca. 8 KB gzip, Precache 2,4 MB inkl. Samples.

### Phase 3 – Übungs-Framework, Kurs-System, Kurs „Intervalle“, Speicherung → erste nutzbare Version ✔ (14.12.2026)

- [x] `ExerciseDefinition`, Registry, Vertragstest-Harness
- [x] Session-Runner (Zustandsautomat, Hörphase, Reaktionszeit ab Ende des Abspielens, Hilfen zählen, Fehler kommen in derselben Lektion wieder, automatisch weiter)
- [x] Übungsscreen mit Abspielen, Nochmal/Langsamer/Arpeggiert/Nur Referenz, Antwortraster, Tastenkürzel
- [x] Feedback: Icon + Text, „Richtig war …“, „Deine Antwort vs. richtige Antwort“ nacheinander hören, Merkhilfe
- [x] Kurs-System: Datenmodell Kurs → Abschnitt → Einheit → Lektion, Lektions-Baukasten (Kennenlernen, Üben, Variieren, Mischen, Tempo, Meilenstein) mit Tests, Kurs-Vertragstest
- [x] Seite „Lernen“: Kursübersicht, Lernpfad pro Kurs, Lernheft, Lektionsende, Freischaltung, Springen-Test, Navigation neu (Start · Lernen · Üben · Statistik · Einstellungen)
- [x] Kurs „Intervalle“: Einheiten 1–22 und 24–28 mit Lernheften; `interval.identify` (auf/ab/harmonisch/gemischt, bis Doppeloktave), `interval.compare`, `interval.play` (Klaviatur), `interval.chain` (3–6 Töne)
- [x] Startseite: „Weiter lernen“ (Empfehlung), Streak, Tagesziel (Lektionen)
- [x] Freies Üben mit Konfiguration (Intervallauswahl, Richtung, Klangfarbe, Fragenanzahl)
- [x] Eselsbrücken: vorinstallierte Liste nur mit Songtiteln (geprüft), bearbeitbar und erweiterbar; gemeinfreie Volkslieder als Hörbeispiel
- [x] Dexie v1: attempts, sessions, daily, mnemonics, lessonResults, unitProgress
- [x] Einfache Statistik: Übungszeit heute, Streak, Trefferquote je Intervall, letzte Lektionen
- [x] Notfall-Backup: JSON exportieren und importieren (Basis, D-015)
- [x] Screen Wake Lock während Lektionen

**Abnahme:** 376 Unit-Tests (u. a. Vertragstest für alle 4 Intervall-Übungen mit je 600 Fragen, Kurs-Vertragstest für alle 27 Einheiten, Runner, Lektions-Baukasten, Freischaltung, Springen, Empfehlung, Streak, Datenbank, Backup, Statistik), 39 Audio-Tests in Chromium, 44 E2E-Tests (je 22 auf Desktop und Mobil: Lektion komplett mit falscher und richtiger Antwort per Maus und Tastatur, Springen-Test, Abbrechen, gesperrter Meilenstein, freies Üben mit Klaviatur und Ketten, Eselsbrücken bearbeiten und rückgängig, Backup exportieren und wieder einlesen, axe auf allen neuen Seiten). Kurs „Intervalle“: 27 Einheiten mit 162 Lektionen, Einheit 23 (Singen) folgt in Phase 9. Haupt-JS 122 KB gzip, Datenbank (Dexie) 32 KB gzip, nachgeladen. Entscheidungen D-032 bis D-039.

### Phase 4 – Lernsystem, Kurse „Tonhöhe“, „Absolutes Gehör“, Musiklehre-Einstieg ✔ (14.12.2026)

- [x] ts-fsrs, Tabelle `cards` (Migration v2), Rating-Abbildung, „erste Abfrage pro Tag zählt“
- [x] Tagestraining (75 % fällig, 25 % Schwachstellen) mit Zeitbudget 10/15/20 Minuten und Block-Mischung
- [x] Verwechslungsmatrix (mit Abklingen) + automatische Kontrast-Drills
- [x] Meisterung pro Karte inkl. Reaktionszeit, Gold für Einheiten, Gold nachträglich für den Intervallkurs
- [x] `pitch.compare` (Training, Staircase-Messung mit Verlauf), `pitch.contour` (D-045), `pitch.intonation` (gegen Referenzton oder Drone), `pitch.findNote`, `pitch.absolute` (Störtöne zwischen den Fragen)
- [x] Kurs „Tonhöhe“ (10 Einheiten) und Zusatzkurs „Absolutes Gehör“ (12 Einheiten) mit Lernheften
- [x] `theory.keys` und Kurs „Musiklehre“ Einheiten 1–3 und 7 (Klaviatur, Ganz-/Halbtöne, Durtonleiter)

**Abnahme:** 511 Unit-Tests (neu u. a. FSRS-Bewertung und „erste Abfrage pro Tag“, Meisterung, Verwechslungsmatrix, Staircase, Tagesplan und Tagestraining aus der Datenbank, Gold, Migration v1 → v2 und alte Backups, Vertragstest für 6 neue Übungen, Kurs-Vertragstest für 3 neue Kurse), 39 Audio-Tests in Chromium, 58 E2E-Tests (je 29 auf Desktop und Mobil, neu: erste Lektionen „Tonhöhe“ und „Musiklehre“, Tagestraining leer und nach einer Lektion, Verwechslung → Kontrast-Drill, komplette Hörschwellen-Messung, axe auf allen neuen Seiten). Kurse: „Tonhöhe“ 10 Einheiten mit 62 Lektionen, „Absolutes Gehör“ 12 Einheiten mit 71 Lektionen, „Musiklehre“ 4 Einheiten mit 23 Lektionen. Haupt-JS 125 KB gzip, Datenbank 39 KB gzip (nachgeladen). Entscheidungen D-040 bis D-049.

### Phase 5 – Kurse „Akkorde“ und „Tonleitern und Modi“ ✔ (14.12.2026)

- [x] Voicing-Generator (eng, weit, Drop-2, Shell, rootless) mit Tests
- [x] `chord.quality` (Dreiklänge, Vierklänge, Erweiterungen), `chord.inversion`, `chord.outerVoice`, `chord.play` (Multi-Touch-Eingabe)
- [x] `scale.identify` (auf/ab), `scale.modeOverDrone`, `scale.wrongNote` (falscher oder fehlender Ton)
- [x] Kurs „Akkorde“ (26 Einheiten ohne Singen) und Kurs „Tonleitern und Modi“ (19 Einheiten) mit Lernheften, Kontrastpaaren und Zeitzielen

**Abnahme:** 659 Unit-Tests (neu u. a. Voicing-Generator mit Eigenschaftstest über alle Akkordtypen, Lagen und Umkehrungen, Vertragstest für 7 neue Übungen mit je 600 Fragen, Akkord-Eingabe auf der Klaviatur, Kurs-Vertragstest für beide neuen Kurse), 41 Audio-Tests in Chromium (neu: weite und rootless Voicings sowie Drone mit Tonleiter bleiben unter der Pegelgrenze), 64 E2E-Tests (je 32 auf Desktop und Mobil, neu: erste Lektionen „Akkorde“ und „Tonleitern“, Springen-Test mit Akkorden greifen auf der Klaviatur). Kurse: „Akkorde“ 26 Einheiten mit 152 Lektionen (Einheit 16, Singen, folgt in Phase 9), „Tonleitern und Modi“ 19 Einheiten mit 116 Lektionen. Haupt-JS 127 KB gzip, Übungen 11 KB gzip (nachgeladen). Entscheidungen D-050 bis D-056.

### Phase 6 – Kurse „Tonstufen“, „Harmonik“, Einstieg „Nach Gehör spielen“

- [x] Kadenz- und Drone-Kontext, Auflösung zum Grundton nach der Antwort
- [x] `degree.single`, `degree.sequence` (2–8 Töne), Dur/Moll/modal, diatonisch → chromatisch
- [x] Anzeige Zahlen/Solmisation/Tonnamen (D-059); Stufen/Funktionstheorie (D-063)
- [x] Progressions-Generator (Stile, Vorlagen, Stimmführung) mit Tests
- [x] `harmony.chordDegree`, `harmony.progression`, `harmony.cadenceType`, `harmony.chromatic` (Zwischendominanten, Modal Interchange, Tritonus-Substitution, verminderte Durchgangsakkorde, Neapolitaner, übermäßiger Sextakkord), `harmony.modulation`, `harmony.bassline`, `harmony.topline`, `harmony.dictation` (4–8 Akkorde)
- [x] `byEar.melody` (Grundform: Motive auf der Klaviatur nachspielen, Feedback Ton für Ton)
- [x] Kurs „Tonstufen“ (20 Einheiten ohne Singen), Kurs „Harmonik“ (27 Einheiten), Kurs „Nach Gehör spielen“ Einheiten 1–3

**Zwischenstand 6a (14.12.2026):** Tonstufen komplett. 723 Unit-Tests (neu u. a. Auflösungswege in allen Tonarten, Schreibweise der Stufen, Silben do- und la-basiert, „Automatisch weiter“ wartet auf die Auflösung, Vertragstest für `degree.single` und `degree.sequence`, Kurs-Vertragstest), 43 Audio-Tests (neu: Kadenz, Ton und Auflösung mit Klavier-Samples, Tonfolge über dem Orgelpunkt), 68 E2E-Tests (je 34, neu: erste Tonstufen-Lektion, Springen-Test mit Tonfolgen, Tonstufen-Anzeige in den Einstellungen). Kurs „Tonstufen“: 20 Einheiten mit 118 Lektionen. Haupt-JS 127 KB gzip. Entscheidungen D-057 bis D-060.

**Zwischenstand 6b (14.12.2026):** Harmonik, Teil 1. 821 Unit-Tests (neu u. a. Progressions-Generator mit Grammatik-Eigenschaftstest über sechs Vorräte und Satz-Test aller Vorlagen in allen Tonarten, Kadenz-Tests unverändert grün nach dem Umbau der Stimmführung, Vertragstest für sechs neue Übungen, Beschriftung als Stufen und Funktionen, Voraussetzung auf der ersten Einheit, Kurs-Vertragstest), 45 Audio-Tests (neu: Jazz-Vierklänge, Blues, Akkordstufe mit Auflösung, Basslinie mit hervorgehobenem Bass), 72 E2E-Tests (je 36, neu: Voraussetzung aus Tonstufen und erste Harmonik-Lektion, Springen-Test mit Akkorddiktat, Stufen/Funktionen in den Einstellungen). Kurs „Harmonik“: 17 von 27 Einheiten. Haupt-JS 128 KB gzip. Entscheidungen D-061 bis D-065.

**Zwischenstand 6c, Teil 1 (14.12.2026):** Harmonik komplett. 864 Unit-Tests (neu u. a. chromatische Bausteine mit Schreibweise, Stufen- und Funktionsnamen und Grammatik, Folgen mit Mindestzahl chromatischer Akkorde über 300 Seeds, jede Chromatik-Phrase und jede Modulations-Fortsetzung grammatisch, Umdeutungsakkord in beiden Tonarten, Zieltonarten, Vertragstest für `harmony.chromatic` und `harmony.modulation`, Beschriftungen, Kurs-Vertragstest mit 27 Einheiten), 46 Audio-Tests (neu: Tritonus-Substitution, übermäßiger Sextakkord und Modulation mit Klavier-Samples), 74 E2E-Tests (je 37, neu: Springen-Test bis zur Modulation und Lernheft Doppeldominante). Kurs „Harmonik“: 27 von 27 Einheiten. Haupt-JS 128 KB gzip. Entscheidungen D-066 und D-067.

**Abnahme Phase 6 (14.12.2026):** 888 Unit-Tests (neu seit Teil 1: Melodie-Generator mit Eigenschaftstest über alle Längen, Fünftonraum je Tonart, Bewertung Ton für Ton, Vertragstest für die neue Antwortart „Melodie“, Kurs-Vertragstest), 47 Audio-Tests (neu: Tonika-Dreiklang und Melodie mit Klavier-Samples), 76 E2E-Tests (je 38, neu: erste Lektion „Nach Gehör spielen“ mit Zurück und falscher Antwort, Kursübersicht mit allen neun Kursen). Kurse: „Tonstufen“ 20 Einheiten, „Harmonik“ 27, „Nach Gehör spielen“ 3 von 14 (der Rest kommt mit Phase 10). Haupt-JS 128 KB gzip. Entscheidungen D-057 bis D-068.

### Phase 7 – Kurs „Rhythmus“, Notenschrift, Musiklehre-Notenlesen

- [x] Tap-Eingabe (Leertaste, große Touch-Fläche, später MIDI-Pad) mit exakter Audio-Zeit (D-072, MIDI-Pad mit Phase 10)
- [x] Latenz-Assistent (8–16 Klicks), Speicherung pro Eingabeart (D-074)
- [x] Rhythmus-Generator je Taktart/Stufe mit Tests (D-070)
- [x] Quantisierung und Alignment mit Toleranzfenster (Tests, D-073)
- [x] Notation mit VexFlow (lazy): Rhythmus einzeilig, Violin- und Bassschlüssel (D-069)
- [x] `rhythm.dictation` mit Bausteinen
- [x] `rhythm.dictation` mit Tappen und `rhythm.timing` (Mittelwert, Streuung, eilt/schleppt als Grafik) (D-073, D-075)
- [x] `rhythm.meter` (inkl. ohne Betonung), `rhythm.tempo` (±5 %), `rhythm.tempoMemory`, `rhythm.subdivision`, `rhythm.swing`, `rhythm.polyrhythm` (erkennen und mit zwei Tasten tappen) (D-076 bis D-078)
- [x] Kurs „Rhythmus“ (26 Einheiten) mit Springen-Tests für Einheiten und Abschnitte
- [x] `theory.rhythm`, `theory.staff` und Kurs „Musiklehre“ Einheiten 4–6, 8, 9 (D-071)

**Zwischenstand 7a (14.12.2026):** Notenbild, Rhythmusdiktat mit Bausteinen, Notenlesen. 969 Unit-Tests (neu u. a. Ticks, Bausteine und Plätze aller 15 Taktarten, Bewertung nach dem Klang mit Haltebögen, Teilpunkte je Platz, Rhythmus-Generator mit Eigenschaftstests über 300 Seeds in einfachen, zusammengesetzten und ungeraden Takten, jede Diktatstufe mit ihren Bausteinen, Notenbild-Modell mit Balken, N-tolen und Haltebögen, Vertragstest für `rhythm.dictation`, `theory.rhythm` und `theory.staff`, Beschriftungen, Kurs-Vertragstest), 49 Audio-Tests (neu: Einzähler genau ein Takt, Pause bleibt still, Diktat mit Puls in 4/4, 3/4 und 6/8), 80 E2E-Tests (je 40, neu: Rhythmusdiktat mit Zurück, falscher Antwort und Lösung im Notenbild, Springen-Test Notenlesen im Violin- und Bassschlüssel). Kurse: „Rhythmus“ 13 von 26 Einheiten, „Musiklehre“ 9 von 22. Haupt-JS 129 KB gzip, Notenbild 476 KB gzip (nachgeladen). Entscheidungen D-069 bis D-071.

**Abnahme Phase 7 (15.12.2026):** Rhythmus komplett. 1087 Unit-Tests (neu seit 7a u. a. Tipps auf der Audio-Uhr, Zuordnung mit Toleranzfenster, Mittel, Streuung und Tendenz, Latenz-Messung, Taktarten mit Gruppen, Tempo-Leiter und Antwortoptionen, Tempo aus Tipps, Unterteilung bis Septolen, Swing-Verhältnisse, Polyrhythmus-Ziele für zwei Hände, Vertragstest für sieben neue Übungen, Beschriftungen, Kurs-Vertragstest mit allen 26 Einheiten), 51 Audio-Tests (neu: Timing-Begleitungen mit stiller Lücke, Taktarten mit und ohne Betonung, Tempo, Unterteilung, Swing und Polyrhythmen sauber), 86 E2E-Tests (je 43, neu: zum Klick tappen mit Grafik, Latenz-Assistent, Springen-Test über Taktart, Tempo, Swing und Polyrhythmen, Tempo-Gedächtnis nachtappen). Kurs „Rhythmus“: 26 von 26 Einheiten. Behoben: Wer sehr schnell „Tappen starten“ drückt, wird nicht mehr vom automatischen Vorspielen unterbrochen. Entscheidungen D-072 bis D-078.

### Phase 8 – Kurs „Melodiediktat“, Musiklehre komplett

- [x] Melodie-Generator mit Harmonie-Gerüst und Regeln (Tests über viele Seeds; 12 Kandidaten, D-088)
- [x] Notationseingabe: Notenwert-Palette, Tonhöhe über die Klaviatur (statt Notenlinien, D-084) und die Tastatur, Vorzeichen mit Umdeuten (D-085), Punktierung, Pausen, Haltebögen, Rückgängig, Live-Vorschau mit VexFlow und Platzhaltern (D-086)
- [x] Ablauf: Kadenz + Anfangston → Melodie (Wiederholungen frei, im Meilenstein begrenzt, D-087) → Eingabe → Auswertung
- [x] Auswertung Ton für Ton, Tonhöhe und Rhythmus getrennt, Alignment (gewichtete Levenshtein-Distanz) mit Tests
- [x] „Deine Version vs. Original“ nacheinander abspielbar
- [x] Varianten: nur Tonhöhe, nur Rhythmus, beides, Basslinie, zweistimmig
- [x] Kurs „Melodiediktat“ (16 Einheiten)
- [x] `theory.interval`, `theory.key`, `theory.chord`, `theory.function`, `theory.scale` und Kurs „Musiklehre“ Einheiten 10–22, Notenbild mit Vorzeichen und Vorzeichnung (D-079 bis D-082)
- [x] Musiklehre-Einheit 22: Formfragen „Periode und Satz“ mit dem Melodie-Generator (D-083, D-089)

**Zwischenstand 8a (15.12.2026):** Musiklehre mit Notenbild, Vorzeichen und Vorzeichnung. 1168 Unit-Tests (neu u. a. Vorzeichen-Regeln im Takt, Vorzeichnung von −7 bis +7, gespellte Intervalle, Quintenzirkel-Ablenker, Akkorde ohne Doppelvorzeichen, Stufen in Dur und Moll, Stimmführung der Kadenzen, Leitern über viele Seeds, Beschriftungen aller fünf Übungen, Vertragstest), 51 Audio-Tests, 88 E2E-Tests (je 44, neu: Springen-Test bis Einheit 22, Quintenzirkel, Kadenz-Lektion bis zum Ende, Jazz-Symbole; Notenlesen-Test ohne Zufall). Kurs „Musiklehre“: 22 Einheiten mit 134 Lektionen. Haupt-JS 132 KB gzip. Entscheidungen D-079 bis D-083.

**Abnahme Phase 8 (15.12.2026):** Melodiediktat komplett, Musiklehre komplett. 1239 Unit-Tests (neu seit 8a u. a. Melodie-Generator mit Regeln über viele Seeds in Dur, Moll, mit Auftakt, Modulation und zwei Stimmen, Periode und Satz eindeutig, Vergleich mit gewichteter Levenshtein-Distanz und Teilpunkten, Eingabe-Logik mit Schreibweise je Tonart, Verlängern, Umdeuten und vorgegebenem Rhythmus, Platzhalter-Pausen, Zeilenumbruch nach Phrasen, Beschriftungen, Vertragstest für `melody.dictation`, Kurs-Vertragstest mit allen 16 Einheiten), 51 Audio-Tests, 90 E2E-Tests (je 45, neu: Springen-Test durch alle Diktat-Arten über die echte Noteneingabe, falscher Ton mit markierter Lösung). Kurse: „Melodiediktat“ 16 Einheiten mit 64 Lektionen, „Musiklehre“ 22 Einheiten mit 135 Lektionen. Behoben: Der Hinweis „offline verfügbar“ konnte auf dem Handy den Weiter-Knopf verdecken (D-090). Haupt-JS 134 KB gzip, Notenbild 476 KB gzip (nachgeladen). Entscheidungen D-084 bis D-090.

### Phase 9 – Mikrofon und Kurs „Singen“

- [x] Mikrofonzugriff, Audio-Session-Umschaltung, Kopfhörer-Hinweis
- [x] Tonhöhenerkennung (pitchy), Live-Anzeige (Notenname, Cent, Kurve), Toleranz ±25/±50 Cent, Oktavfehler tolerieren
- [x] Segmentierung und Bewertung (Cent + Timing) mit Tests
- [x] Stimmumfang-Assistent, Transposition aller Gesangsübungen (D-094, D-096)
- [x] `sing.match`, `sing.interval`, `interval.sing`, `sing.scaleTriad`, `chord.singTones`, `sing.sightReading` (Noten, Kadenz, Metronom), `sing.lowerVoice` (D-097 bis D-099)
- [x] Eigene Aufnahme anhören
- [x] Kurs „Singen“ (15 Einheiten) und die Sing-Einheiten in den Kursen Intervalle (23), Akkorde (16) und Tonstufen (14)

**Abnahme Phase 9 (15.12.2026):** Mikrofon und Singen komplett. 1353 Unit-Tests (neu u. a. Hz → Ton und Cent, Glättung, Zerlegung in Noten mit Vibrato und Schleifern, Abgleich frei und im Takt mit Zeitausgleich, Stimmumfang, Platzierung aller sieben Gesangsübungen in drei Stimmumfängen, Schlüsselwahl, Bewertung mit ±25/±50 Cent und Oktave, Vertragstest für die neuen Übungen, Kurs-Vertragstest für „Singen“ und die drei neuen Einheiten, Gesangskarten im Tagestraining), 51 Audio-Tests, 100 E2E-Tests (je 50, neu mit Test-Mikrofon: Stimmumfang messen und speichern, zu enger Umfang, Ton nachsingen richtig und daneben, drei Töne der Reihe nach, Unterstimme mit Einzähler und „Nichts gehört“). Kurse: „Singen“ 15 Einheiten mit 69 Lektionen; Intervalle jetzt 28, Akkorde 27, Tonstufen 21 Einheiten. Haupt-JS 137 KB gzip, Tonhöhenerkennung 9 KB gzip (nachgeladen). Entscheidungen D-091 bis D-101.

### Phase 10 – Web MIDI und Kurs „Nach Gehör spielen“ komplett

- [x] MIDI-Erkennung, Geräteauswahl, saubere Ausblendung ohne Web MIDI (D-104)
- [x] MIDI als Eingabe für Antworten, Akkorde, Tonfolgen, Tap (Pad)
- [x] `byEar.melody` (Volkslieder, Loop, langsameres Tempo, Transponieren), `byEar.bass`, `byEar.chords` mit Feedback Ton für Ton (D-105 bis D-108)
- [x] Kurs „Nach Gehör spielen“ Einheiten 4–14
- [x] Behoben (Rückmeldung): „Noch nicht ganz“ trotz 100 % in Tempo-Lektionen (D-102), Klaviatur auf dem Handy nicht ganz erreichbar (D-103); dazu gefunden: Die Hörschwellen-Messung spielte schon vor dem Tipp auf „Ton einschalten“ ab und übersprang so die Ton-Sperre (auf dem iPhone wäre sie dann stumm geblieben). Sie wartet jetzt auf den Tipp.

**Abnahme Phase 10 (15.12.2026):** MIDI-Keyboard und „Nach Gehör spielen“ komplett. 1424 Unit-Tests (neu u. a. MIDI-Nachrichten, Geräte und Akkord-Erkennung, 14 Lieder mit Taktprüfung und passender Begleitung, Akkordwechsel, Akkordgriffe in jeder Lage inklusive Jazz-Griffen ohne Grundton, Bewertung zwei Hände, Bass und Akkordfolgen, Vertragstest für `byEar.bass` und `byEar.chords`, Kurs-Vertragstest mit allen 14 Einheiten, Reihen-Aufteilung der Klaviatur, getrennte Kriterien Ergebnis und Tempo), 51 Audio-Tests, 118 E2E-Tests (je 59, neu mit Test-Keyboard: Einstellungen, Melodie und Akkorde per MIDI, Rhythmus-Taps; neu ohne MIDI: Akkordfolge greifen, Grundtöne im Bass, zwei Hände mit falscher Antwort, alle Tasten am Handy ohne seitliches Scrollen). Kurs „Nach Gehör spielen“: 14 Einheiten mit 75 Lektionen. Haupt-JS 137 KB gzip. Entscheidungen D-102 bis D-108.

### Phase 11 – Mehrstimmiges und tontechnisches Hören

- [x] `poly.count` (2–6 Töne), `poly.whichVoice`, `poly.motion` (parallel, Gegen-, Seitenbewegung), `poly.middleVoice`
- [x] Effektkette: EQ (Oktav- und Terzbänder 63 Hz–16 kHz), Pegel, Panorama, Hall, Kompressor (lautheitsangeglichen), Verzerrung
- [x] Quellen: rosa Rauschen und generierter Loop (Drums + Bass + Akkorde)
- [x] A/B-Umschalter mit nahtlosem Crossfade
- [x] `eng.eq`, `eng.level` (6 → 1 dB), `eng.pan`, `eng.reverb`, `eng.compression`, `eng.distortion`
- [x] Zusatzkurse „Mehrstimmiges Hören“ (7 Einheiten) und „Tontechnisches Hören“ (10 Einheiten)

**Abnahme Phase 11 (18.12.2026):** Mehrstimmiges und tontechnisches Hören komplett. 1583 Unit-Tests (neu u. a. Tonzählung ohne Oktavverdopplung, Stimmbewegungen nur konsonant und ohne Tritonus, vierstimmiger Satz ohne Stimmkreuzung, Mittelstimme mit bewegten Außenstimmen, Effekte als Daten, A/B-Zeitplan, Verzerrungskennlinie, Hallimpuls, nahtlose Rauschschleife, Loop-Generator, alle sechs `eng.*`-Übungen mit Lautheitsausgleich, Terzband-Ausschnitt mit Lösung an jeder Stelle, Beschriftungen, Vertragstest für zehn neue Übungen, Kurs-Vertragstest für beide Kurse), 63 Audio-Tests in Chromium (neu: Rauschschleife ohne Pegelsprung, EQ-Anhebung und -Absenkung im richtigen Band, Pegel, Panorama, Überblendung ohne Knacksen, Umschalten mitten im Vorspiel, Kompression lautheitsangeglichen mit kleineren Spitzen, Loop nahtlos, Hallfahne, Verzerrungs-Obertöne), 124 E2E-Tests (je 62, neu: erste Lektion „Mehrstimmiges Hören“, A/B-Vergleich mit Vorspiel, Knopf und Taste, Lösungstext, Lernheft-Beispiel als Vergleich, Kursübersicht mit allen 14 Kursen). Kurse: „Mehrstimmiges Hören“ 7 Einheiten mit 42 Lektionen, „Tontechnisches Hören“ 10 Einheiten mit 77 Lektionen. Haupt-JS 139 KB gzip. Entscheidungen D-109 und D-110.

### Phase 12 – Prüfungsvorbereitung, eigene Übungen, Statistik, Backup

- [x] Prüfungsmodus (Profile Klassik und Jazz/Pop, Wiederholungslimit, Zeitlimit, Note am Ende) (D-111, D-113)
- [x] Kurs „Prüfungsvorbereitung“ (10 Einheiten) (D-112)
- [x] Einstufungstest über alle Kurse (setzt Startpunkte in jedem Kurs) (D-114)
- [x] Eigene Übungen erstellen, speichern, starten (D-115)
- [x] Alle Kurse gegenlesen: Reihenfolge, Schwierigkeit, Zeitziele, Lernhefte (D-118)
- [x] Dashboard: Übungszeit, Streak, Kursfortschritt, Genauigkeit je Kurs, Stärken/Schwächen, Verlauf, Verwechslungs-Heatmap, Reaktionszeiten, Tonhöhenschwelle, Timing-Präzision; pro Karte Trefferquote, letzte Wiederholung, Fälligkeit; Wochenrückblick, Meilensteine (D-116)
- [x] Export/Import vollständig (ersetzen/zusammenführen, Validierung, Migration), CSV-Export (D-117)

**Abnahme Phase 12 (19.12.2026):** Prüfungsvorbereitung, eigene Übungen, Statistik und Backup komplett. 1675 Unit-Tests (neu u. a. Prüfungsbewertung mit Punkten je Teil und Note, Zeit- und Wiederholungslimit, Prüfungs-Einheiten im Kurs, Einstufungstest Abschnitt für Abschnitt, eigene Übungen aus Kurs-Einheiten, Wochenrückblick, Stärken und Schwächen, Verwechslungs-Raster, Wochenverläufe für Reaktionszeit und Timing, Kartenliste, Backup mit Prüfung jeder Zeile, Zusammenführen von zwei Geräten ohne Doppelte und beliebig oft wiederholbar, CSV mit Schutz vor Formeln, Übungstitel für alle 63 Übungen, eigener Pool beim Üben), 63 Audio-Tests in Chromium, 140 E2E-Tests (je 70, neu: Probelauf und Prüfung mit Note, Einstufungstest, eigene Übung erstellen und starten, Statistik leer und mit Beispieldaten in allen vier Reitern samt axe-Prüfung, CSV-Download, Backup zusammenführen und ersetzen). Alle 15 Kurse gegengelesen (D-118). Kurs „Prüfungsvorbereitung“: 10 Einheiten mit 29 Lektionen. Haupt-JS 140 KB gzip. Entscheidungen D-111 bis D-118.

### Phase 13 – Feinschliff

- [x] Offline-Test (Flugmodus nach erstem Laden): `e2e/offline.spec.ts`. Nach dem ersten Besuch kommt jede Datei aus dem Speicher, eine ganze Lektion mit Klavier, Notenbild und Statistik läuft ohne Netz.
- [x] iPhone-Checkliste (Safari, Home-Bildschirm, Stummschalter, Safe Area, Unterbrechungen): `docs/IPHONE.md`. Dazu Prüfung bei 430 × 932 und 932 × 430 ohne seitlichen Überlauf sowie kompaktere Lektionen im Querformat (D-120).
- [x] Accessibility-Prüfung (axe, Tastatur, Screenreader-Stichprobe, Kontraste): `e2e/a11y.spec.ts`. Zwölf Hauptseiten werden mit axe in hellem und dunklem Design geprüft, Kontraste eingeschlossen. Dazu kommen der Sprunglink und eine ganze Lektion nur mit der Tastatur. Die Screenreader-Stichprobe lief über den Barrierefreiheitsbaum (D-120).
- [x] Performance (Lighthouse, Bundle-Analyse, Start < 2 s): Lighthouse am Desktop 99/100/100/100, am Handy (simuliertes langsames 4G) 77–80/100/100/100, `robots.txt` ergänzt. Der Start liegt bei 0,2 bis 0,6 s, Wächter ist `e2e/performance.spec.ts` (D-119).
- [x] README final, ASSETS.md vollständig, Über-Seite: README beschreibt den Endstand, die Melodien-Tabelle in ASSETS ist repariert, und die Über-Seite deckt sich mit ASSETS.

**Abnahme Phase 13 (19.12.2026):** Feinschliff abgeschlossen, damit sind alle 13 Phasen fertig. Geprüft wurde:

- 1675 Unit-Tests und 63 Audio-Tests in Chromium.
- 152 E2E-Tests, je 76 am Desktop und bei 390 px. Neu dazugekommen sind Offline, axe in beiden Designs, Bedienung nur per Tastatur und der Startzeit-Wächter.
- Lighthouse: Barrierefreiheit, Best Practices und SEO jeweils 100.
- Haupt-JS: 140 KB gzip.

Stand der Kurse: 15 Kurse mit 264 Einheiten und 1496 Lektionen. Entscheidungen D-119 und D-120.

---

## 15. Definition of Done

Für jede Phase:

- [ ] Typecheck, Lint, Tests und Build sind grün. Neue Theorie-, Generator- und Auswertungslogik hat Unit-Tests.
- [ ] Das Feature ist über die UI erreichbar und funktioniert am Desktop und bei 390 px Breite.
- [ ] Keine Konsolenfehler, kein Knacksen im Audio (Offline-Render-Test grün).
- [ ] Keine Platzhalter oder halbfertigen Stubs.
- [ ] PLAN.md aktualisiert, DECISIONS.md ergänzt, Commit gemacht, Testanleitung an dich.

---

## 16. Risiken und Gegenmaßnahmen

| Risiko | Gegenmaßnahme |
|---|---|
| iOS-Audio (Entsperren, Stummschalter, Unterbrechungen) | nativer Kontext im Tipp-Handler, `audioSession`, Zustandsüberwachung, Testanleitung für dein iPhone |
| Safari löscht Daten nach 7 Tagen ohne Nutzung | Installation als Home-Bildschirm-App empfehlen, `storage.persist()`, Backup ab Phase 3 |
| Knacksen bei vielen Stimmen | Pegel 1/√n je Akkordton, Limiter, Rampen, automatischer Klick-Detektor |
| Mikrofon-Latenz und Bluetooth-Kopfhörer | Kalibrierung, Hinweis auf kabelgebundene Kopfhörer |
| Web MIDI fehlt in Safari | Feature-Erkennung, Ausblenden, Klaviatur als vollwertige Alternative |
| Bundle-Größe (VexFlow, Recharts) | Code-Splitting, lazy Imports, Budget im CI |
| FSRS ist für Tage gedacht, Gehörbildung übt mehrfach pro Tag | erste Abfrage pro Tag zählt, Rest ist Übung (D-010) |
| Generierte Melodien klingen beliebig | Harmonie-Gerüst, Regeln, Qualitätsfunktion, Hörprüfung durch dich |
| Rund 1.300 Lektionen sind viel Inhalt | Kurse als Daten, Lektionen aus Vorlagen, Kurs-Vertragstest für jede Einheit, Lernhefte pro Phase mitgeschrieben |
| TypeScript 7 und Tooling | TS 6.0 pinnen, bis typescript-eslint TS 7 unterstützt (D-002) |

---

## 17. Geklärte Fragen

1. **Wo lebt Ohrwerk?** In einem eigenen Repository `ohrwerk`, nicht im Vereins-Repo (deine Antwort vom 14.12.2026). Details in D-001.
2. **Deploy-Ablauf:** Ich entwickle direkt auf `main` des eigenen Repos. Jeder Push auf `main` wird geprüft und automatisch auf GitHub Pages veröffentlicht (D-001).
3. **Prüfungsprofil:** beide Profile (Klassik und Jazz/Pop) wählbar, die Kurse legen den Schwerpunkt auf Pop/Jazz-Praxis mit klassischem Fundament (Annahme, nicht widersprochen).
4. **Kurse statt eines Lernpfads:** Für jeden Bereich ein eigener Kurs mit vielen kleinen Lektionen, von null bis abgeschlossen (deine Anfrage vom 14.12.2026). Details in [`KURSE.md`](./KURSE.md) und D-028 bis D-031.
