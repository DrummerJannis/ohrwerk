# Ohrwerk

Gehörbildungs-App für den Browser: vom ersten „Höher oder tiefer?“ bis zum Niveau einer Aufnahmeprüfung an der Musikhochschule. Läuft als installierbare Web-App (PWA) auf Mac und iPhone, komplett lokal und nach dem ersten Laden auch offline. Kein Server, kein Konto, kein Tracking.

> **Live:** https://drummerjannis.github.io/ohrwerk/
>
> **Stand:** fertig – alle 13 Phasen aus [`docs/PLAN.md`](docs/PLAN.md) sind abgeschlossen. 15 Kurse mit 360 Einheiten und 2028 Lektionen, vom ersten Ton bis zur Aufnahmeprüfung und darüber hinaus: Jeder Kurs endet mit dem Abschnitt „Meisterschaft“ und einer Meisterrunde, die erst ab 95 % bestanden ist. Alle Kurse und Lektionen stehen in [`docs/KURSE.md`](docs/KURSE.md), begründete Entscheidungen in [`docs/DECISIONS.md`](docs/DECISIONS.md), die Prüfliste fürs iPhone in [`docs/IPHONE.md`](docs/IPHONE.md).

## Was Ohrwerk kann

- **Lernen wie in einer Sprach-App:** Jeder Kurs ist ein Pfad aus kleinen Einheiten. Jede Einheit hat ein Lernheft (Erklärung, Hörbeispiele, Merkhilfen, Eselsbrücken) und kurze Lektionen: Kennenlernen, Üben, Variieren, Mischen, Tempo und einen Meilenstein, der die nächste Einheit freischaltet. Wer schon etwas kann, springt per Test weiter oder macht den Einstufungstest über alle Kurse.
- **Intervalle** (34 Einheiten): von Oktave und Quinte bis zur Doppeloktave, harmonisch und melodisch, Intervallketten bis acht Töne, Nachspielen auf der Klaviatur und Singen
- **Tonhöhe** (höher/tiefer, Ganz- und Halbton, gleich oder anders bis 5 Cent, Melodiebogen, Töne auf der Klaviatur finden, auch von einem beliebigen Bezugston aus, Intonation gegen Referenzton und Drone bis 3 Cent) und **Musiklehre** (Tasten, Notenwerte und Pausen, Taktarten, Schlüssel, Tonleitern, Intervalle im Notenbild, Quintenzirkel, Drei- und Vierklänge, Umkehrungen und Generalbass, Stufen und Funktionen, Kadenzen, Modi, Jazz-Symbole, Optionsakkorde bauen, erweiterte Funktionstheorie, alle 30 Tonarten; jede Frage mit Hörbeispiel)
- **Akkorde:** Dur und Moll bis zu alterierten Dominanten (28 Akkordarten), Umkehrungen von Drei- und Vierklängen, Bass und Oberstimme, Jazz-Voicings (eng, weit, Drop-2, Shell, Rootless) und Akkorde auf der Klaviatur greifen
- **Tonleitern und Modi:** Dur, die drei Mollarten, Pentatonik und Blues, alle sieben Kirchentonarten über einem Orgelpunkt, symmetrische und Jazz-Skalen bis zu den Modi von melodisch Moll, dazu „Falscher Ton“ und „Fehlender Ton“
- **Tonstufen:** nach Kadenz oder Orgelpunkt die Stufe erkennen, mit Auflösung zum Grundton nach jeder Antwort; Dur, Moll, Dorisch, Mixolydisch, chromatische Stufen und Tonfolgen bis acht Töne, Anzeige als Zahlen, Solmisation oder Tonnamen
- **Harmonik:** Stufe oder Funktion nach einer Kadenz, Schlüsse, Pop-, Moll-, Blues- und Jazz-Folgen, Basslinie, Oberstimme, Zwischendominanten, Moll-Farben, Tritonus-Substitution, verminderte Durchgänge, Neapolitaner und übermäßiger Sextakkord, Modulation und Akkorddiktat bis acht Akkorde; Anzeige als Stufen (I, ii, V⁷) oder Funktionstheorie (T, Sp, D⁷)
- **Rhythmus:** hören und aus Bausteinen nachbauen, vom Viertel bis zu Quintolen und Septolen, in 2/4, 3/4, 4/4 und 6/8, mit wachsendem Notenbild und markierten Fehlern; nachtappen (Leertaste oder große Tipp-Fläche), Timing zum Klick oder Groove mit Grafik zu jedem Einsatz; Taktarten bis 11/8, Diktate in 9/8, 12/8 und ungeraden Takten, Tempo schätzen und aus dem Gedächtnis tappen (bis 5 % genau), Unterteilungen, gerade oder Swing, Polyrhythmen von 3:2 bis 7:4
- **Melodiediktat:** Melodien hören, behalten und aufschreiben – mit Noteneingabe am Bildschirm oder auf der Klaviatur, von drei Tönen bis zu acht Takten auf Prüfungsniveau und darüber hinaus (alle Tonarten, Moll mit Chromatik, lange Basslinien, zweistimmig), mit Periode und Satz
- **Singen** (mit Mikrofon): Töne nachsingen, Intervalle, Akkordtöne und Stufen treffen, Tonleitern und Dreiklänge, Vom-Blatt-Singen bis zum Meisterniveau und Unterstimme über acht Takte, alles im eigenen Stimmumfang (Stimmumfang-Assistent) und mit Live-Anzeige der Tonhöhe
- **Nach Gehör spielen** (21 Einheiten): Melodien, gemeinfreie Volkslieder mit Begleitung, Bass, Begleitung mit I–IV–V, Pop-Folgen, Transponieren in jede Tonart, zwei Hände, ganze Lieder begleiten (auch in Moll), Jazz-Griffe und Lead Sheet mit neuen Stücken in Dur und Moll; nach dem Prüfen steht jedes Stück mit Akkorden als Lead Sheet da; mit MIDI-Keyboard oder Bildschirmklaviatur
- **Zusatzkurse:** „Absolutes Gehör“ (alle zwölf Töne mit Störtönen zwischen den Fragen, dann kurze und verstimmte Töne, Zweiklänge, Akkorde, Tonarten, Melodien und Töne aus dem Gedächtnis singen), „Mehrstimmiges Hören“ (Töne zählen, Stimmbewegungen, Mittelstimme, lange zweistimmige Sätze, alle Klangfarben) und „Tontechnisches Hören“ (Pegel, Panorama, EQ bis zum Terzband, Hall, Kompression und Verzerrung im A/B-Vergleich)
- **Prüfungsvorbereitung:** Prüfungsmodus wie bei der Aufnahmeprüfung (Profil Klassik oder Jazz/Pop, begrenzte Wiederholungen, Zeitlimit, Punkte je Teil und Note), Kurs mit Probeläufen und zwei Generalproben
- **Tagestraining:** stellt jeden Tag 10, 15 oder 20 Minuten zusammen: fällige Karten (FSRS-Wiederholungsplanung), deine Schwächen und Fragen zu dem, was du am häufigsten verwechselst. Gemischt in kurzen Häppchen (höchstens 4 Fragen am Stück zum selben Thema). Beim Start siehst du, welche Kurse heute dabei sind, und kannst sie abwählen; ein Thema, das du nicht abgefragt haben willst, nimmst du direkt in der Frage heraus (Notenwerte und Pausen sind von Anfang an draußen). Einheiten werden golden, wenn alles auch nach Tagen sicher und zügig sitzt.
- **Kontrast-Drills und Hörschwelle:** Verwechslungen werden automatisch zu kurzen Drills mit nur zwei Antworten; die Hörschwelle für Tonhöhen misst eine adaptive Treppe (Ergebnis in Cent, mit Verlauf in der Statistik)
- **Lektionen:** zuerst eine Hörphase, dann Fragen mit Nochmal, Langsamer, Arpeggiert und Referenzton. Falsche Antworten kommen in derselben Lektion wieder. Nach jeder Antwort kannst du deine und die richtige Antwort nacheinander hören. Antworten auch per Tastatur (1–0, Q–P), Konzentrationsmodus ohne Navigation, Display bleibt an. „Prüfen“ und „Weiter“ liegen am Handy immer an derselben Stelle in der Daumenzone; die Rückmeldung gleitet von unten hoch, mit wechselndem Lob, tonlosen Rückmeldeklängen und (abschaltbar) Vibration.
- **Lernhilfen:** Hörtipps in der Frage (Taste H), ein Hörmerkmal zu jedem Klang, die richtige Lösung erklingt nach Fehlern von selbst, eigene und richtige Antwort lassen sich nacheinander vergleichen; am Lektionsende ein Fehler-Rückblick zum Nachhören. „Nebenbei hören“ spielt bekannte Klänge zum stillen Mitraten (auf Wunsch mit Ansage), abends als kurze Abendrunde mit den Klängen von heute. Auf der Startseite: Ton des Tages und eine kleine Höraufgabe für den Alltag. Eine feste Übungszeit landet als wiederkehrender Termin mit Erinnerung im Kalender. Was im Tagestraining sicher sitzt, klingt auch mal nach E-Piano oder Orgel.
- **Sicherheit:** Bei Aufgaben mit „Prüfen“ zählt Ohrwerk, wie oft du dich vorher umentscheidest. Ein Treffer nach viel Hin und Her gilt als unsicher und kommt früher wieder, steht im Rückblick zum Nachhören und in der Statistik („Sicher getroffen“); Schwanken zwischen zwei Klängen fließt halb in die Kontrast-Drills ein. Punkte und Bestehen hängen nur an der Antwort
- **Liederbuch:** 22 gemeinfreie Lieder in drei Stufen, von „Alle meine Entchen“ bis „Für Elise“, Ton für Ton auf der Klaviatur nachspielen. Erst Abschnitt für Abschnitt heraushören (der erste Ton ist vorgegeben, falsche Tasten zeigen die Richtung, nach jedem Abschnitt klingt er mit Begleitung im Zusammenhang), dann aus dem Kopf am Stück spielen, zuletzt in anderen Tonarten. Die Begleitung spielt wie zwei Hände am Klavier Grundton und Akkord im Takt des Liedes, im 3/4 als Walzer. Auf Wunsch stehen die Noten zum Mitlesen da: die Melodie in der gewählten Tonart, darüber die Akkorde als Namen oder als Stufen, und beim Anhören leuchtet der Takt, der gerade klingt. Drei Meilensteine je Lied: herausgehört, auswendig, in mehreren Tonarten; ein ganzes Lied zählt fürs Tagesziel wie eine Lektion. Zu finden unter Üben, auf der Kursseite „Nach Gehör spielen“, in der Klangbibliothek und in der Suche. Dazu **Begleiten** bei 21 Liedern, auch in Moll: Zeile für Zeile heraushören, welcher Akkord unter der Melodie liegt (Auswahl aus I, IV, V, in Moll i, iv, V, und den Akkorden des Liedes, Tasten 1–7 oder am Mac direkt auf der Klaviatur gegriffen, jede Umkehrung zählt), dann zur Melodie aus dem Kopf setzen; am Ende steht die Begleitung als Akkordzeilen zum Mitspielen da. Zuletzt **im Takt begleiten**: Ohrwerk zählt ein und spielt die Melodie, du setzt jeden Akkord genau auf den Wechsel (Knöpfe, Tasten 1–7 oder MIDI-Keyboard, mit der Zeit des Anschlags und abzüglich der gemessenen Tipp-Latenz); am Ende zeigt eine Zeitleiste jeden Wechsel als im Takt, zu früh, zu spät oder verpasst, dazu, ob du eilst oder schleppst. Lieder, die auswendig sitzen, kommen zum **Auffrischen** in wachsenden Abständen wieder (wie die Karten im Tagestraining, höchstens nach zwei Monaten): Fällige stehen oben im Liederbuch und auf der Startseite, gleich mit dem Weg ans Klavier; einmal sicher am Stück, und das Lied sitzt wieder länger
- **Welches Lied?** (ohne Klavier, für unterwegs): Eine Stelle aus einem Lied des Liederbuchs klingt, in wechselnden Tonarten – welches der vier Lieder ist es? Die Stelle klingt als Melodie, nur mit ihren Tönen (alle gleich lang) oder nur mit ihrem Rhythmus (alle auf einer Höhe), vom Anfang oder mittendrin. Die anderen drei Lieder zur Wahl gleichen dem richtigen in dem, was man hört: Takt und Tongeschlecht. Nach dem Prüfen klingt die Stelle wie im Lied und zeigt sich als Melodie, „Ganzes Lied“ spielt das ganze Lied, und nach einem Fehler gibt es „Unterschied hören“ (erst der Anfang deiner Wahl, dann die Stelle). Lieder, die du übst, kommen öfter dran.
- **Falscher Ton im Lied** (ohne Klavier, für unterwegs): kurze Stellen aus Liedern, die du kennst, in wechselnden Tonarten. Meist klingt ein Ton falsch – tippe auf den Punkt in der Melodielinie, an dem es nicht stimmt, oder sag, dass alles richtig war. „Deutlich“ (ein Halbton außerhalb der Tonart) oder „Fein“ (der Nachbarton aus der Tonleiter), mit oder ohne Begleitung; danach mit Fehler, richtig und den Unterschied nachhören. Eine Runde aus sechs Stellen zählt fürs Tagesziel wie ein Lied.
- **Stufen im Lied** (ohne Klavier, für unterwegs): Nach einer Kadenz bleibt eine Stelle aus einem Lied des Liederbuchs auf einem Ton stehen – auf welcher Stufe der Tonart? Erst Grundton, Terz und Quinte, dann die ersten fünf, dann alle sieben Stufen, mit oder ohne Begleitung. Danach führt die Auflösung vom Ton zum Grundton, und die ganze Stelle zeigt sich als Melodie mit der Stufe unter jedem Ton. Eine Runde aus acht Stellen zählt fürs Tagesziel wie ein Lied.
- **Grundton im Lied** (ohne Klavier, für unterwegs): Eine Stelle aus einem Lied des Liederbuchs klingt ganz ohne Kadenz – welcher der Töne zur Wahl ist ihr Grundton? Jeden Ton kannst du als Schluss der Stelle ausprobieren: Der Grundton klingt nach Ankommen. Die Hälfte der Stellen endet nicht auf dem Grundton, der letzte Ton verrät es also nicht. Drei oder fünf Töne zur Wahl, nur die Melodie oder mit Begleitung. Danach stellt eine Kadenz die Tonart fest, und die Stelle zeigt sich mit der Stufe unter jedem Ton. Eine Runde aus acht Stellen zählt fürs Tagesziel wie ein Lied.
- **Rhythmus im Lied** (ohne Klavier, für unterwegs): Eine Zeile aus einem Lied des Liederbuchs klingt über einem leisen Puls. Nach einem Takt Einzähler klopfst du ihren Rhythmus aus dem Kopf, ein Tipp für jeden Ton – auf der großen Fläche, mit der Leertaste oder am MIDI-Keyboard. Danach zeigt ein Rhythmusbild jeden Ton an seinem Platz im Takt, lange Töne als lange Balken, deine Tipps darüber; was zu früh, zu spät kam oder fehlt, ist markiert. „So hast du geklopft“ spielt die Melodie an deinen Tipps, „Unterschied hören“ erst deine Fassung, dann das Original. Nur mit Puls oder mit Melodie, im Liedtempo oder langsamer. Geschafft ist eine Zeile, wenn höchstens ein Ton danebenliegt; eine Runde aus sechs Zeilen zählt fürs Tagesziel wie ein Lied.
- **Intervall im Lied** (ohne Klavier, für unterwegs): Eine Stelle aus einem Lied des Liederbuchs klingt und bleibt nach einem Schritt der Melodie stehen – welches Intervall war dieser letzte Schritt? Erst Sekunden und Terzen, dann bis zur Quinte, dann bis zur Oktave; aufwärts und abwärts gleich oft, in wechselnden Tonarten, nur die Melodie oder mit Begleitung. Nach dem Prüfen klingen die zwei Töne für sich, die ganze Stelle zeigt sich als Melodie mit dem Intervall unter jedem Ton, und nach einem Fehler gibt es Hörmerkmale, eine Eselsbrücke und „Unterschied hören“ (erst mit deinem Intervall, dann wie im Lied). Lag die Antwort einen Halbton daneben, steht das dabei. Antworten auch mit den Ziffern 1–0.
- **Singen im Lied:** erst singen, dann spielen. Jedes Lied des Liederbuchs lässt sich Zeile für Zeile singen, mit dem Mikrofon, auf „la“ oder gesummt. „Nachsingen“ spielt jede Zeile vor, „Aus dem Kopf singen“ nur ihren ersten Ton. Gewertet wird die Tonhöhe Ton für Ton, nicht der Rhythmus; gleiche Töne hintereinander dürfen gebunden klingen. Das Lied liegt in deiner Stimmlage (gemessener Stimmumfang oder mittlere Stimme), und passt eine andere Tonart besser, schlägt Ohrwerk sie vor. Nach jeder Zeile zeigt die Kurve jeden Ton mit seiner Abweichung, daneben „Nochmal singen“; am Ende stehen alle Zeilen zum Nachhören da und der Weg ans Klavier. Das beste Ergebnis steht auf der Liedseite, ein Lied zählt fürs Tagesziel.
- **Daneben kommt wieder:** In den sechs Werkzeugen ohne Klavier merkt sich Ohrwerk, welche Stellen beim ersten Versuch danebenlagen. In der nächsten Runde kommen bis zu zwei davon wieder, die ältesten zuerst, in einer anderen Tonart als damals und mit einem leisen Hinweis – so lange, bis sie sitzen. Am Start steht, wie viele diesmal wiederkommen, am Ende, welche jetzt sitzen.
- **Heraushören** (eigene Aufnahmen): eine Audio- oder Videodatei bis 100 MB laden und Stelle für Stelle heraushören. Wellenbild zum Springen, Schleife mit Anfang und Ende (in Zehntelsekunden verschiebbar, Tasten A, B und L), langsamer von 50 bis 100 % ohne andere Tonhöhe, und nach jedem Durchgang auf Wunsch eine Pause zum Nachspielen, so lang wie die Stelle („Jetzt du“). Schwierige Stellen als Abschnitte merken, Töne auf der Klaviatur suchen (auch mit MIDI-Keyboard) und mit einem Tipp in die Notizen übernehmen. Zu den gespielten Tönen nennt Ohrwerk passende Tonarten, gegriffene Töne benennt es als Akkord, und im Modus „Akkord bauen“ sammelst du Ton für Ton, bis der Akkord zur Aufnahme passt. Die gefundene Tonart lässt sich für die Aufnahme festlegen: Dann zeigt die Klaviatur ihre Töne und den Grundton, gespielte Töne stehen als Stufen da und Akkorde mit ihrer Stufe („V⁷ in G-Dur“). „Kadenz“ spielt die Tonart vor, und „Grundton halten“ legt ihren Grundton leise unter die Aufnahme: Klingt er nach Zuhause, stimmt die Tonart. Mit „Im Takt tippen“ (oder Taste T) misst Ohrwerk das Tempo der Aufnahme in BPM, auch beim langsameren Abspielen aufs Original zurückgerechnet. Ohrwerk merkt sich Stelle, Abspieltempo, Schleife, Tonart, BPM und Notizen je Aufnahme. Die Datei bleibt auf dem Gerät und ist nicht im Backup; als Übungszeit zählt nur, was wirklich läuft oder gespielt wird
- **Improvisieren** (frei spielen mit Band): Schlagzeug, Bass und E-Piano spielen eine Akkordfolge im Kreis – Pop (I–V–vi–IV), Kadenz (I–IV–V–I), Moll (i–VI–III–VII) oder zwölf Takte Blues im Shuffle –, in sechs Tonarten und drei Tempi. Du spielst auf der Klaviatur oder einem MIDI-Keyboard frei dazu. Blau getönt sind die Töne, die fast immer passen (Pentatonik, beim Blues die Blues-Tonleiter), und ein Punkt zeigt die Töne des Akkords, der gerade klingt; das Akkordblatt zeigt Takt und Schlag. Nach dem Anhalten kommt eine ruhige Auswertung ohne Note: wie viele Töne zur Band passten, in wie vielen Takten auf der Eins ein Akkordton lag, und ein Vorschlag für die nächste Runde, etwa mit weniger Hilfe.
- **Echo** (vorspielen und nachspielen mit Band): Die Band aus „Improvisieren“ spielt im Kreis. Einen Takt lang spielt das Klavier eine kurze Melodie vor, im Takt danach spielst du sie nach, und jede Melodie kommt zweimal. Drei Stufen von zwei Tönen zum Nachbarn bis fünf Tönen mit Sprüngen und Synkopen. Nach jedem Nachspielen sagt Ohrwerk kurz, ob es genau war (auch im Rhythmus), fast oder daneben. Als Hilfe leuchtet beim Vorspielen die Taste, die gerade klingt. Nach dem Anhalten kommt eine ruhige Auswertung mit einem Vorschlag für die nächste Runde, und die verpassten Melodien lassen sich nachhören.
- **Klangbibliothek:** alle 400 Klänge aus den Kursen zum Anhören, ohne Fragen und ohne Wertung – Intervalle, Akkorde, Tonleitern, Stufen, Harmonik, Tonhöhe, Rhythmus, Mehrstimmiges, Klangtechnik (mit A/B zum Selbstumschalten) und die Lieder. Jeder Klang mit einem Satz, woran man ihn erkennt; eine ganze Gruppe am Stück hören oder zwei Klänge direkt nacheinander vergleichen. Zu finden unter Üben › Anhören, auf der Lernen-Seite, auf jeder Kursseite („Klänge anhören“) und in der Suche
- **Freies Üben, eigene Übungen und Eselsbrücken:** Übung, Intervalle, Richtungen, Stufen, Klangfarbe, Lage und Fragenanzahl frei wählbar; eigene Übungen aus beliebigen Kurs-Einheiten zusammenstellen und speichern; Eselsbrücken mit Songtiteln und gemeinfreien Melodien zum Anhören, beliebig erweiterbar
- **Startseite und Statistik:** „Weiter lernen“ mit Empfehlung über alle Kurse, Tagesziel, Streak mit Pausentagen (alle sieben Lerntage einer, er hält die Serie an einem verpassten Tag) und Übungszeit; nach der ersten Lektion des Tages ein kurzer Serien-Moment, im Kurspfad zeigt „Hier geht’s weiter“ auf die nächste Lektion; die Statistik zeigt Wochenrückblick, Stärken und Schwächen, Erfolge, Fortschritt je Kurs, Verläufe über 12 Wochen, Verwechslungs-Heatmap, Reaktionszeiten, Hörschwelle, Timing-Präzision und jede Lernkarte mit Trefferquote und Fälligkeit
- **Backup:** alle Lernstände als Datei sichern und wieder einlesen, wahlweise ersetzen oder mit dem Stand auf dem Gerät zusammenführen (zum Beispiel iPhone und Mac); alle Versuche als CSV für Tabellenprogramme. Nach fünf Übungstagen ohne Backup erinnert die Startseite leise daran und speichert es dort mit einem Tipp, danach frühestens nach einem Monat wieder; „Später“ hält die Erinnerung zwei Wochen zurück
- **Sound-Check:** Klavier (echte Flügel-Samples) und fünf weitere Klangfarben, Intervalle, Akkorde (zusammen, arpeggiert, gestrummt), Kadenzen mit Funktionsanalyse, Metronom (auch ungerade Takte, Swing), Drone, Rauschen, Pegel- und Latenzanzeige
- **Bildschirmklaviatur:** drei Oktaven, Multi-Touch und Glissando, per Tastatur spielbar; auf dem Handy hochkant in Reihen umgebrochen, damit jede Taste ohne Scrollen erreichbar ist
- **MIDI-Keyboard** (Chrome, Edge, Firefox am Desktop): Antworten, Akkorde, Melodien mit zwei Händen und Rhythmus-Taps direkt am Keyboard, Geräteauswahl in den Einstellungen
- **Einstellungen:** Farbschema (dunkel, hell, System), Textgröße, Bewegung reduzieren, Notennamen (deutsch, international, Solmisation), Oktavschreibweise (c¹ oder C4), Intervallnamen, Kammerton (415–466 Hz), Lautstärken, Standard-Klangfarbe, Tipp-Latenz je Eingabeart (Latenz-Assistent)
- **Mac und iPhone:** Seitenleiste am Mac, Tab-Leiste am iPhone, Safe Areas für Dynamic Island und Home-Balken, im Querformat kompaktere Lektionen. Audio startet per Fingertipp, spielt als Medien-Audio (der Stummschalter schaltet nicht stumm, wo Safari das unterstützt) und erkennt Unterbrechungen durch Anrufe oder App-Wechsel.
- **Installierbar und offline:** nach dem ersten Laden kommt alles aus dem Speicher, auch die Klavier-Samples und die Notenschrift. Start in unter einer Sekunde.
- **Alles schnell finden:** Suche über Kurse, alle Einheiten, Übungswerkzeuge und Einstellungen, auch ohne Umlaute (`/` am Mac, Lupe am Handy). Die Kurse sind in vier Gruppen sortiert, „Üben“ ist eine Übersicht aller Werkzeuge, die Einstellungen haben Sprungmarken.
- **Barrierefrei:** Bedienung komplett per Tastatur (`?` zeigt die Tastenkürzel), der Fokus verschwindet nie unter einer festen Leiste, Sprunglink zum Inhalt, geprüft mit axe nach WCAG 2.2 AA in hellem und dunklem Design

## Lokal starten

Voraussetzung: [Node.js](https://nodejs.org) 22 oder neuer.

```bash
npm ci          # Abhängigkeiten installieren
npm run dev     # Entwicklungsserver, dann http://localhost:5173 öffnen
```

### Skripte

| Befehl | Zweck |
|---|---|
| `npm run dev` | Entwicklungsserver mit Hot Reload |
| `npm run build` | Produktions-Build nach `dist/` |
| `npm run preview` | Build lokal ansehen (inkl. Service Worker) |
| `npm run typecheck` | TypeScript prüfen |
| `npm run lint` | ESLint |
| `npm run format` | Code mit Prettier formatieren |
| `npm test` | Unit-Tests (Vitest) |
| `npm run test:audio` | Audio-Tests in echtem Chromium (Pegel, Knackser, Lautheit, Stimmung, Timing) |
| `npm run e2e` | End-to-End-Tests (Playwright, Desktop und 390 px) |
| `npm run e2e:deep` | Tiefenprüfung: jede Einheit aller Kurse durchspielen, alle Seiten in allen Größen (30–60 min, nicht in der CI). `DEEP_LESSONS=all` spielt jede Lektion (Stunden), `DEEP_MODE=wrong-first` beginnt jede Lektion mit einer falschen Antwort, `DEEP_SETTINGS` (JSON) prüft Kurse und Seiten mit anderen Einstellungen, z. B. `{"fontScale":1.5}` |
| `npm run check` | alles außer E2E in einem Rutsch (inkl. Audio-Tests) |
| `npm run icons` | App-Symbole aus `public/logo.svg` neu erzeugen |

Für die Audio- und E2E-Tests braucht Playwright einmalig einen Browser: `npx playwright install chromium`.

## Auf GitHub Pages veröffentlichen

Die GitHub Action in [`.github/workflows/ci.yml`](.github/workflows/ci.yml) prüft jeden Push und veröffentlicht `main` automatisch.

1. Auf GitHub ein neues, leeres Repository `ohrwerk` anlegen (ohne README).
   GitHub Pages ist im kostenlosen Tarif nur für **öffentliche** Repositories verfügbar. Für ein privates Repository brauchst du GitHub Pro.
2. Code hochladen:
   ```bash
   git remote add origin https://github.com/<dein-name>/ohrwerk.git
   git push -u origin main
   ```
3. Im Repository: **Settings → Pages → Build and deployment → Source: „GitHub Actions“** wählen.
4. Unter **Actions** läuft jetzt „CI und Deploy“. Wenn alles grün ist, ist die App unter `https://<dein-name>.github.io/ohrwerk/` erreichbar.

Der Pfad (`/ohrwerk/`) wird automatisch aus dem Repository-Namen gesetzt (`BASE_PATH` in `vite.config.ts`).

## Auf dem iPhone installieren

1. Die Pages-Adresse in **Safari** öffnen.
2. Auf **Teilen** tippen, dann **Zum Home-Bildschirm**.
3. Ohrwerk vom Home-Bildschirm starten. Ab jetzt läuft die App auch ohne Netz.

Wichtig: Nur als installierte App bleiben deine Übungsdaten in Safari dauerhaft erhalten. In einem normalen Safari-Tab löscht iOS Website-Daten nach einigen Tagen ohne Nutzung. Sichere zur Vorsicht ab und zu ein Backup (Einstellungen → Daten → Backup speichern). Hat sich seit dem letzten einiges angesammelt, erinnert die Startseite daran.

## Aufbau

```
src/
  theory/      Musiktheorie: Noten, Intervalle, Akkorde, Skalen, Tonarten, Funktionen (rein, getestet)
  generators/  seedbarer Zufall, Lagenwahl, Kadenzen mit Stimmführung, Akkord-Voicings
  audio/       eigene Engine auf der Web Audio API: Pläne, Instrumente, Metronom, Entsperren
  exercises/   Übungen als reine Logik (Frage, Abspielplan, Bewertung), Registry, Session-Runner, freies Üben
  learning/    Lernlogik: Lektions-Baukasten, Freischaltung, Springen-Test, Empfehlung, Streak, FSRS-Karten, Meisterung, Tagestraining, Verwechslungen, Staircase
  content/     alle Texte (strings.de.ts), Kurse mit Lernheften, Eselsbrücken, Melodien, Lizenzliste
  data/        IndexedDB (Dexie): Antworten, Sitzungen, Tage, Lektionen, Fortschritt, Lernkarten (FSRS), Messungen, Eselsbrücken; Backup
  state/       Zustand-Stores (Einstellungen, Audio, freies Üben)
  ui/          Komponenten, Layout, Hooks, Theme, Audio-Anbindung, Übungsbildschirm, Lern- und Statistik-Helfer
  pages/       Seiten (Start, Lernen, Üben, Suche, Statistik, Einstellungen, Sound-Check, Über, Gestaltung)
e2e/           Playwright-Tests
docs/          Plan und Entscheidungen
public/        App-Symbole und Klavier-Samples
```

Die vollständige Zielstruktur (Audio-Engine, Theorie, Generatoren, Lernsystem, Datenbank) steht in [`docs/PLAN.md`](docs/PLAN.md#32-ordnerstruktur).

## Datenschutz

Alle Daten bleiben auf deinem Gerät: Einstellungen im localStorage, Lernstand und Statistik in der IndexedDB des Browsers. Unter Einstellungen → Daten kannst du alles als Datei sichern und wieder einlesen. Es gibt keine Server-Aufrufe, keine Analyse-Tools und keine Schriften oder Skripte von fremden Servern.

## Lizenzen

Verwendete Bibliotheken und Medien mit Quelle und Lizenz: siehe [`ASSETS.md`](ASSETS.md) und die Seite „Über“ in der App.
