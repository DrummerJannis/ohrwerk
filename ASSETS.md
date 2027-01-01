# Medien und Lizenzen

Alle Medien in Ohrwerk sind entweder selbst erstellt oder stehen unter einer freien Lizenz. Dieselben Angaben stehen in der App auf der Seite „Über“.

## Grafiken

| Datei | Inhalt | Quelle | Lizenz |
|---|---|---|---|
| `public/logo.svg`, `public/favicon.svg` | App-Symbol (Ohr mit Schallwellen) | eigene Gestaltung für Ohrwerk | wie das Projekt |
| `public/*.png`, `public/favicon.ico` | App-Symbole in verschiedenen Größen | aus `logo.svg` erzeugt mit `@vite-pwa/assets-generator` | wie das Projekt |
| Symbole in der Oberfläche | Lucide Icons (über `lucide-react`) | https://lucide.dev | ISC |
| `src/ui/layout/tab-icons.tsx` | fünf gefüllte Zeichen der Tab- und Seitenleiste (Haus, Doktorhut, Hantel, Balken, Zahnrad) | Phosphor Icons 2.1, Stil „fill“, © 2020 Phosphor Icons, https://phosphoricons.com | MIT |

## Schriften

Die Oberfläche nutzt die Systemschrift des Geräts: auf iPhone, iPad und Mac ist das SF Pro. Sie wird nicht mit der App ausgeliefert, sondern kommt vom Gerät (D-180). Für alle anderen Geräte liegt eine freie Ersatzschrift bei (kein Abruf von fremden Servern):

| Schrift | Wofür | Urheber | Lizenz | Bezug |
|---|---|---|---|---|
| Inter (variabel mit optischer Größe) | Oberfläche auf Geräten ohne SF Pro | The Inter Project Authors (2020) | [SIL Open Font License 1.1](https://openfontlicense.org) | npm-Paket `@fontsource-variable/inter`, Quelle https://github.com/rsms/inter |

Vorab speichert der Service Worker die Teile von Inter, deren Zeichen die App zeigt: Latein, die Extra-Zeichen (Hoch- und Tiefzahlen, Pfeile), Griechisch (Δ) und Vietnamesisch (Đ), zusammen rund 280 KB. So läuft die App nach dem ersten Besuch auf jedem Gerät offline. Die übrigen Teile (Kyrillisch, Griechisch erweitert, Latein erweitert) zeigt keine Seite; ein Unit-Test prüft das. Zeichen, die die Schrift nicht hat (etwa ♯ und ♭), kommen aus der Systemschrift des Geräts.

Für Notenbilder bringt VexFlow zwei Schriften mit. Sie stecken im nachgeladenen Notenteil und werden nur geladen, wenn ein Notenbild gebraucht wird:

| Schrift | Wofür | Urheber | Lizenz |
|---|---|---|---|
| Bravura | Notenzeichen (SMuFL) | Steinberg Media Technologies GmbH | [SIL Open Font License 1.1](https://openfontlicense.org) |
| Academico | Ziffern und Text im Notenbild (Taktangaben, N-tolen) | Steinberg Media Technologies GmbH | [SIL Open Font License 1.1](https://openfontlicense.org) |

Die Lizenztexte liegen dem Paket bei (`node_modules/vexflow/licenses/`).

## Klänge

| Datei | Inhalt | Quelle | Lizenz |
|---|---|---|---|
| `public/samples/piano/*.mp3` (30 Dateien, 2 MB) | Salamander Grand Piano (Yamaha C5), Auswahl jede 3. Taste von A0 bis C8 | Alexander Holm, bezogen aus dem Repository [Tonejs/audio](https://github.com/Tonejs/audio) (Ordner `salamander`) | [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/) |

Die Aufnahmen sind unverändert. Ohrwerk korrigiert beim Abspielen die Stimmung einzelner Samples (D-025). Die Namensnennung liegt zusätzlich als `public/samples/piano/LIZENZ.txt` bei den Dateien.

Alle anderen Klänge (Sinus, E-Piano, Orgel, Pad, Bass, Schlagzeug, Klick, Rauschen und das Ersatz-Klavier) erzeugt Ohrwerk zur Laufzeit selbst mit der Web Audio API. Es gibt keine weiteren Audiodateien.

## Melodien

| Datei | Inhalt | Quelle | Lizenz |
|---|---|---|---|
| `src/content/folk-songs.ts` | 13 Melodie-Anfänge als Hörbeispiele für Intervalle: Volks- und Kinderlieder (z. B. „Alle meine Entchen“, „Kuckuck, Kuckuck“, „O Tannenbaum“, „Greensleeves“) und klassische Stücke (Mozart „Eine kleine Nachtmusik“, Beethoven „Für Elise“, Joplin „The Entertainer“) und Hymnen wie „Amazing Grace“ und „Joy to the World“. Die Herkunft jeder Melodie steht im Feld `origin` | traditionelle bzw. vor 1923 veröffentlichte Melodien, Komponisten vor über 70 Jahren gestorben; von Ohrwerk selbst als Tonfolgen notiert und mit dem Klavier-Sample abgespielt | gemeinfrei |
| `src/exercises/by-ear/songs.ts` | 22 Lieder zum Nachspielen im Kurs „Nach Gehör spielen“ und im Liederbuch: „Alle meine Entchen“, „Hänschen klein“, „Bruder Jakob“, „Morgen kommt der Weihnachtsmann“, „Mary Had a Little Lamb“, „London Bridge“, „Old MacDonald“, „Yankee Doodle“, „Ode an die Freude“ (Beethoven, 1824), „Jingle Bells“ (Pierpont, 1857), „Stille Nacht“ (Gruber, 1818), „Row, Row, Row Your Boat“, „Greensleeves“, „Drunken Sailor“, „Schlaf, Kindlein, schlaf“ (gedruckt 1781), „Kuckuck, Kuckuck, ruft’s aus dem Wald“, „Fuchs, du hast die Gans gestohlen“, „Amazing Grace“ (Melodie „New Britain“, 1829), „Auld Lang Syne“, „We Wish You a Merry Christmas“, „Zum Geburtstag viel Glück“ (Melodie „Good Morning to All“, Mildred J. und Patty S. Hill, 1893; Patty Hill starb 1946), „Für Elise“ (Anfang, Beethoven, 1810). Herkunft im Feld `origin`; nur Melodien, keine Liedtexte | traditionelle bzw. im 19. Jahrhundert veröffentlichte Melodien; Melodie und Akkordbegleitung von Ohrwerk selbst gesetzt (C-Dur bzw. a-Moll) und mit dem Klavier-Sample abgespielt | gemeinfrei |

Die Eselsbrücken-Liste (`src/content/mnemonics.ts`) nennt zu manchen Intervallen zusätzlich bekannte neuere Songs. Davon steht nur der Titel in der App: kein Audio, keine Noten, keine Texte.

## Bibliotheken im ausgelieferten Code

| Bibliothek | Lizenz |
|---|---|
| React, React DOM | MIT |
| React Router | MIT |
| Zustand | MIT |
| tonal | MIT |
| Dexie.js, dexie-react-hooks | Apache-2.0 |
| ts-fsrs (FSRS-Wiederholungsplanung) | MIT |
| Lucide React | ISC |
| Inter (über @fontsource-variable/inter) | OFL-1.1 |
| Phosphor Icons (fünf Pfade, in `tab-icons.tsx` übernommen) | MIT |
| Tailwind CSS | MIT |
| Workbox (über vite-plugin-pwa) | MIT |
| VexFlow (Notensatz, nachgeladen) | MIT |
| pitchy (Tonhöhenerkennung, nachgeladen) | MIT |
| fft.js (von pitchy benutzt) | MIT |

Entwicklungswerkzeuge (Vite, TypeScript, ESLint, Prettier, Vitest, Playwright, axe-core) werden nicht mit ausgeliefert.
