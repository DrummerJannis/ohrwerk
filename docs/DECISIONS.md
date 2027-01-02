# Entscheidungen

Kurze Begründungen für Entscheidungen, die die Spezifikation offenlässt oder bewusst anders umsetzt.
Format: Nummer, Datum, Entscheidung, Begründung. Neue Einträge kommen unten dazu.

---

### D-001 · 14.12.2026 · Eigenes Repository, Entwicklung auf `main`

**Entscheidung:** Ohrwerk ist ein eigenständiges Projekt im Repository `ohrwerk` (nicht im Vereins-Repo `mvmarbeck`). Entwickelt wird direkt auf `main`; jeder Push wird geprüft und automatisch auf GitHub Pages unter `/ohrwerk/` veröffentlicht.
**Begründung:** Deine Vorgabe („eigenes Projekt, mach alles selber“). Ein Pull Request pro Phase wäre bei einem Ein-Personen-Projekt ohne Reviewer nur ein zusätzlicher Klick. Die CI auf `main` verhindert trotzdem, dass ein kaputter Stand live geht (Deploy nur nach grünem Prüf-Job).
**Hinweis:** Das Repository konnte ich nicht selbst anlegen (GitHub verweigert das der Claude-Integration). Du hast es unter deinem Konto **DrummerJannis** angelegt (`DrummerJannis/ohrwerk`) und der Claude GitHub App Zugriff gegeben. Seitdem übernehme ich Push und Deploy. Live: https://drummerjannis.github.io/ohrwerk/

### D-002 · 14.12.2026 · TypeScript 6.0 statt 7.x

**Entscheidung:** TypeScript 6.0.x wird gepinnt.
**Begründung:** typescript-eslint (für typbasiertes Linting) unterstützt aktuell nur TypeScript < 6.1. TypeScript 7 (nativer Compiler) wird nachgezogen, sobald das Tooling es unterstützt.

### D-003 · 14.12.2026 · Hash-Routing

**Entscheidung:** React Router mit Hash-Routing (`/#/ueben/intervalle`).
**Begründung:** GitHub Pages kennt keine Rewrite-Regeln für Single-Page-Apps. Hash-Routing funktioniert ohne 404-Tricks, auch offline und als installierte App auf dem iPhone.

### D-004 · 14.12.2026 · Tailwind 4 mit Design-Tokens

**Entscheidung:** Tailwind 4 (CSS-first). Farben, Abstände, Radien und Schriftgrößen als CSS-Variablen, dunkel und hell über ein Attribut am `<html>`.
**Begründung:** Eine Quelle für alle Werte, Theme-Wechsel ohne Neurendern, Kontraste zentral prüfbar.

### D-005 · 14.12.2026 · Paket `motion` statt `framer-motion`

**Entscheidung:** Animationen mit `motion` (`motion/react`).
**Begründung:** `motion` ist der offizielle Nachfolger von Framer Motion mit gleicher API. Animationen bleiben dezent und werden bei reduzierter Bewegung abgeschaltet.

### D-006 · 14.12.2026 · Playwright 1.63 gepinnt

**Entscheidung:** `@playwright/test` wird auf 1.63 gepinnt.
**Begründung:** Passt zum vorinstallierten Chromium in der Entwicklungsumgebung. In der CI installiert Playwright den passenden Browser selbst.

### D-007 · 14.12.2026 · Klavier-Samples

**Entscheidung:** Salamander Grand Piano (Alexander Holm, CC-BY 3.0) in der Auswahl „jede 3. Taste“ als mp3 (ca. 30 Dateien, ca. 2 MB), bezogen aus dem Repository `Tonejs/audio` auf GitHub, lokal unter `public/samples/piano/` abgelegt.
**Begründung:** Freie Lizenz, bewährt mit `Tone.Sampler`, mp3 läuft in Safari und Chrome, klein genug zum Precachen. Quelle und Lizenz stehen in ASSETS.md und auf der Über-Seite.

### D-008 · 14.12.2026 · Systemschrift statt Webfont

**Entscheidung:** Systemschrift-Stack (auf Mac und iPhone SF Pro), Tabellenziffern für Zahlen.
**Begründung:** Kein Download, kein Flackern, schneller Start, wirkt auf Apple-Geräten nativ.

### D-009 · 14.12.2026 · Modul 5.1 (Tonhöhe und Grundlagen) in Phase 4

**Entscheidung:** Das Modul 5.1 ist im Phasenplan keiner Phase zugeordnet. Es kommt in Phase 4.
**Begründung:** Kapitel 1 des Lernpfads („Höher oder tiefer?“) braucht es, und das Lernpfad-Grundgerüst entsteht in Phase 4. Die Staircase-Messung gehört inhaltlich zum Lernsystem.
**Seit D-028:** Modul 5.1 ist jetzt der Kurs „Tonhöhe“ und kommt weiterhin in Phase 4.

### D-010 · 14.12.2026 · FSRS: erste Abfrage pro Karte und Tag zählt

**Entscheidung:** Nur die erste Abfrage einer Karte pro Tag wird als FSRS-Review gewertet. Weitere Abfragen am selben Tag zählen für Statistik, Verwechslungen und Meisterung.
**Begründung:** FSRS modelliert Behalten über Tage. Gehörbildung fragt dieselbe Karte oft mehrfach pro Session ab (z. B. Fehler kommen wieder). Würde jede Abfrage zählen, wären die Intervalle verzerrt.

### D-011 · 14.12.2026 · Reaktionszeit ab Ende des ersten Abspielens

**Entscheidung:** Die Reaktionszeit wird ab dem Ende des ersten Abspielens gemessen.
**Begründung:** Sonst wären lange Beispiele (Kadenz + Melodie) gegenüber kurzen (Intervall) benachteiligt. Gemessen wird, wie schnell du nach dem Hören entscheidest.

### D-012 · 14.12.2026 · Deutsche Oktavschreibweise als Standard

**Entscheidung:** Standard ist die deutsche Schreibweise (C, c, c¹, c²), umschaltbar auf C4.
**Begründung:** An Musikhochschulen üblich. Für den Alltag am Keyboard (C4) reicht ein Schalter in den Einstellungen.

### D-013 · 14.12.2026 · Solmisation: do-basiertes Moll, 7. Stufe „ti“

**Entscheidung:** Relative Solmisation mit do-basiertem Moll (do re me fa sol le te), umschaltbar auf la-basiert. Die 7. Stufe heißt „ti“, chromatische Silben di/ra/ri/me/fi/se/si/le/li/te.
**Begründung:** Do-basiert passt direkt zu den Stufenzahlen (1, b3, b6, b7) und zur Spezifikation (me, le, te). „ti“ ist im deutschen Tonika-Do üblich und vermeidet die Verwechslung mit „si“ (erhöhtes sol).

### D-014 · 14.12.2026 · Audio entsperren mit nativem Kontext

**Entscheidung:** Im Tipp-Handler wird synchron ein nativer `AudioContext` erzeugt und fortgesetzt (`latencyHint: 'interactive'`), dazu ein stiller Puffer und `navigator.audioSession.type = 'playback'`. Die Engine hängt sich danach an diesen Kontext.
**Begründung:** iOS erlaubt Audio nur, wenn `resume()` direkt in der Nutzergeste passiert. Ein asynchroner Import im Handler würde das brechen.
**Geändert in Phase 2:** Ursprünglich sollte Tone.js danach an den Kontext gebunden werden. Ohrwerk nutzt jetzt eine eigene Engine ohne Tone.js (D-024), das Vorladen entfällt.

### D-015 · 14.12.2026 · Notfall-Backup schon in Phase 3

**Entscheidung:** Ein einfacher JSON-Export und -Import kommt schon in Phase 3. Phase 12 ergänzt Zusammenführen, Validierung und CSV.
**Begründung:** Safari löscht Daten von Websites nach 7 Tagen ohne Nutzung. Sobald die erste Version Übungsdaten speichert, soll es eine Sicherung geben.

### D-016 · 14.12.2026 · Lernpfad wächst lektionsweise mit

**Entscheidung:** Der Lernpfad ist als Daten definiert: Kapitel → Lektionen, jede Lektion ist eine Übung mit fester Config. Lektionen, deren Übung noch nicht gebaut ist, sind ausgeblendet. Ein Kapitel erscheint, sobald seine erste Lektion spielbar ist. Kommt später eine Lektion in ein schon gemeistertes Kapitel, bleibt es gemeistert und die Lektion wird als „neu“ markiert.
**Begründung:** Der Phasenplan baut manche Module später, als sie didaktisch gebraucht werden (Tonstufen erst in Phase 6, Kapitel 2 braucht sie). Würde ein Kapitel erst mit allen Übungen erscheinen, gäbe es bis Phase 6 fast keinen Pfad. Ausgeblendete Lektionen sind keine Platzhalter: Sichtbar ist nur, was spielbar ist. Fortschritt hängt an Kapitel- und Lektions-IDs und bleibt beim Umsortieren erhalten.
**Seit D-028:** Dasselbe Prinzip gilt für Kurse und Einheiten: Eine Einheit erscheint, sobald ihre Übung gebaut ist, ein Kurs, sobald seine erste Einheit spielbar ist. Erscheint später eine Einheit vor deiner Position, wird sie als „neu“ markiert, und die Einheiten dahinter bleiben frei.

### D-017 · 14.12.2026 · Audio-Tests im Vitest-Browsermodus

**Entscheidung:** Audio-Qualität wird mit OfflineAudioContext in echtem Chromium geprüft (Vitest-Browsermodus): Spitzenpegel, Klicks, Lautheitsunterschiede.
**Begründung:** Node hat keine Web Audio API. So wird „kein Knacksen“ messbar statt nur gehört.

### D-018 · 14.12.2026 · Feedback-Klänge ohne Tonhöhe

**Entscheidung:** Klänge für richtig/falsch sind kurz, leise und ohne erkennbare Tonhöhe.
**Begründung:** Ein tonaler Signalton würde das Tonartgefühl zwischen zwei Fragen stören.

### D-019 · 14.12.2026 · Staircase als Zwei-Alternativen-Aufgabe

**Entscheidung:** Die Schwellenmessung fragt nur „höher oder tiefer?“. „Gleich“ gibt es in einem eigenen Trainingsmodus mit festen Stufen.
**Begründung:** Das 2-down-1-up-Verfahren ist für zwei Antwortmöglichkeiten definiert. Eine dritte Option würde die gemessene Schwelle verfälschen.

### D-020 · 14.12.2026 · Einstellungen in localStorage statt IndexedDB

**Entscheidung:** Einstellungen liegen versioniert in `localStorage` (`ohrwerk.settings`), Lern- und Übungsdaten später in IndexedDB (Dexie).
**Begründung:** Farbschema und Textgröße müssen vor dem ersten Zeichnen bekannt sein, sonst blitzt beim Start das falsche Theme auf. `localStorage` ist synchron lesbar, IndexedDB nicht. Ungültige oder ältere Werte werden beim Laden bereinigt. Die Einstellungen kommen mit ins Backup.

### D-021 · 14.12.2026 · ESLint 9 statt 10

**Entscheidung:** ESLint 9 mit `@eslint/js` 9.
**Begründung:** `eslint-plugin-jsx-a11y` (Barrierefreiheits-Regeln) unterstützt ESLint 10 noch nicht. Barrierefreiheit ist Pflicht, die neue ESLint-Version nicht.

### D-022 · 14.12.2026 · Farben: Violett als Akzent, Blaugrün/Zinnober für Rückmeldungen

**Entscheidung:** Eine Akzentfarbe (ruhiges Violett). Richtig/falsch in Blaugrün und Zinnober, Warnung in Bernstein. Alle Farben als OKLCH-Tokens in `src/styles/tokens.css`.
**Begründung:** Blaugrün und Zinnober unterscheiden sich auch bei Rot-Grün-Schwäche deutlich (angelehnt an die Okabe-Ito-Palette). Der Akzent ist von beiden klar getrennt, damit „ausgewählt“ nie mit „richtig/falsch“ verwechselt wird. Zusätzlich gibt es immer Symbol und Text. Ein Unit-Test liest die Token-Datei und prüft alle relevanten Kontraste nach WCAG AA in beiden Themes.

### D-023 · 14.12.2026 · Gestaltungsseite bleibt in der App

**Entscheidung:** Unter „Über → Gestaltung und Bedienelemente ansehen“ (`#/gestaltung`) zeigt eine Seite alle Bedienelemente und Farben.
**Begründung:** Lebende Referenz für Gestaltung und Bedienung, wird in den E2E-Tests mit axe geprüft. So bleiben Komponenten, die erst in späteren Phasen gebraucht werden (z. B. Fortschrittsbalken), getestet statt ungenutzt.

### D-024 · 14.12.2026 · Eigene Audio-Engine auf der Web Audio API statt Tone.js

**Entscheidung:** Ohrwerk spielt alles über eine eigene, schlanke Engine direkt auf der Web Audio API (`src/audio/`). Tone.js wird nicht verwendet. Das weicht von der Vorgabe im Tech-Stack ab.
**Begründung:**
- **Kein Knacksen beim Abbrechen:** Jeder Ton bekommt einen eigenen Griff mit einem separaten Abbruch-Gain. Abbrechen ist eine 25-ms-Rampe auf diesem Gain und kommt der laufenden Hüllkurve nie in die Quere, egal in welcher Phase der Ton gerade ist.
- **Stimmkorrektur pro Sample:** Die Abspielrate jedes Samples wird aus A4, Cent-Verstimmung und einem gemessenen Korrekturwert des Samples berechnet (D-025). Der Sampler von Tone.js bietet keine Korrektur pro Sample.
- **Messbar testbar:** Dieselbe Engine läuft unverändert in einem `OfflineAudioContext`, ohne globalen Kontext- oder Transport-Wechsel. Die Audio-Tests rendern damit echte Ausgaben und prüfen Pegel, Klicks, Lautheit, Stimmung (auf 2 Cent) und Timing (auf 2 ms).
- **Kein globaler Transport:** Metronom, Drone und Pläne laufen unabhängig nebeneinander (eigener Lookahead-Scheduler in einem Worker, 25 ms Takt, 120 ms Vorlauf). Später kommen Rhythmus-Übungen, Latenz-Assistent und Mikrofon dazu, ohne sich einen Transport zu teilen.
- **Klein:** Die Engine samt Instrumenten ist ca. 8 KB gzip groß (gemessen) und lädt erst mit der ersten Seite, die Ton braucht. Das Vorladen im Leerlauf entfällt.

Was Tone.js sonst liefern würde (Sampler, Synths, Hüllkurven, Metronom), ist in `src/audio/instruments/` und `src/audio/engine.ts` umgesetzt und mit 39 Tests im Browser abgesichert. Effekte für die Tontechnik-Übungen (Phase 11) baue ich ebenfalls direkt mit Web-Audio-Knoten (BiquadFilter, Convolver, DynamicsCompressor).

### D-025 · 14.12.2026 · Klavier: Stimmkorrektur pro Sample und leicht gestreckte Stimmung

**Entscheidung:** Jedes der 30 Klavier-Samples bekommt einen gemessenen Korrekturwert in Cent (`SAMPLE_TUNING_CENTS`). Darauf liegt eine sanfte Streckung: von a bis c² (MIDI 57–72) exakt gleichstufig, darunter leicht tiefer, darüber leicht höher (0,012 Cent × Abstand²). Am Rand der üblichen Übungslage sind das −3,5 Cent (E) bzw. +1,7 Cent (c³), ganz außen (A₂ und c⁵) knapp 16 Cent.
**Begründung:** Die Salamander-Aufnahmen sind wie ein echter Flügel gestreckt gestimmt, aber unregelmäßig: gemessen −28 Cent bei A₂, −13 Cent bei c, +60 Cent bei c⁵, mit Sprüngen von bis zu 11 Cent zwischen benachbarten Samples in der Mittellage (c → es) und 19 Cent ganz oben. Für Intonations- und Intervallübungen muss die Mittellage exakt stimmen. Ein Rest Streckung an den Rändern klingt aber natürlicher als ein „mathematisch“ gestimmtes Klavier. Gemessen wird der Grundton per Goertzel-Analyse. Ein Test prüft die Stimmung mehrerer Töne auf 2 Cent.

### D-026 · 14.12.2026 · Ein Limiter statt Kompressor plus Limiter

**Entscheidung:** Auf der Summe sitzt nur ein `DynamicsCompressorNode` als Limiter, gefolgt von einem Soft-Clipper (WaveShaper) mit Decke bei −1 dBFS. Der geplante sanfte Kompressor davor entfällt.
**Begründung:** Jeder `DynamicsCompressorNode` verzögert das Signal in Chrome und Safari um 6 ms (fester Lookahead). Zwei davon ergaben 12 ms. Das war im Timing-Test messbar und ist für Rhythmus- und Tap-Übungen zu viel. Die Lautheit gleichen stattdessen feste Trims pro Klangfarbe aus (max. 3 dB Unterschied, per Test geprüft). Die verbleibenden 6 ms rechnet die Engine in die Latenz ein.

### D-027 · 14.12.2026 · Intervallnamen standardmäßig ausgeschrieben

**Entscheidung:** Intervalle heißen standardmäßig „kleine Terz“, umschaltbar auf „k3“.
**Begründung:** Für Einsteiger sind die ausgeschriebenen Namen verständlicher. Wer schnell antworten will, stellt in den Einstellungen auf die Kurzform um.

### D-028 · 14.12.2026 · Ein Kurs pro Bereich statt eines gemischten Lernpfads

**Entscheidung:** Statt eines Lernpfads mit 20 gemischten Kapiteln gibt es 15 Kurse (Intervalle, Akkorde, Rhythmus …), jeweils aufgebaut als Lernpfad: Abschnitte 1–5, Einheiten mit Lernheft, kurze Lektionen und ein Meilenstein pro Einheit. Insgesamt 264 Einheiten und rund 1.300 Lektionen, Katalog in `docs/KURSE.md`.
**Begründung:** Deine Anfrage („Lernkurse wie bei Duolingo, für alle Bereiche einen eigenen Kurs, langsam aber sicher, viele Lektionen“). Eigene Kurse machen den Fortschritt pro Bereich sichtbar und erlauben, im eigenen Tempo zu wechseln (z. B. Rhythmus schneller als Harmonik). Damit die Vorteile des gemischten Pfads (Interleaving, ausgewogener Fortschritt) nicht verloren gehen, empfiehlt die Startseite die nächste Lektion kursübergreifend, und das Tagestraining wiederholt aus allen Kursen gemischt.

### D-029 · 14.12.2026 · Keine Herzen, keine Ranglisten, keine Punkte

**Entscheidung:** Fehler kosten nichts. Eine nicht bestandene Lektion wird einfach wiederholt. Es gibt keine Leben/Herzen, keine Ranglisten und keine Erfahrungspunkte. Motivation kommt über Streak, Tagesziel, den sichtbaren Lernpfad und Gold.
**Begründung:** Beim Gehörtraining sind Fehler der Lernstoff: Die Verwechslungen steuern die Kontrastübungen. Ein Herz-System würde genau das bestrafen und zum Raten verleiten. Ranglisten bräuchten einen Server, und Punkte belohnen Menge statt Sicherheit.

### D-030 · 14.12.2026 · Gold erst nach verteilten Wiederholungen

**Entscheidung:** Eine Einheit ist nach dem Meilenstein „abgeschlossen“ und schaltet die nächste frei. „Gold“ wird sie erst, wenn alle ihre Elemente über das Tagestraining gemeistert sind (Stabilität ≥ 7 Tage, ≥ 90 % richtig, schnell genug).
**Begründung:** „Langsam, aber sicher“: Wer eine Lektion direkt nach dem Lernen besteht, hat es noch nicht sicher im Ohr. Gold zeigt, was wirklich sitzt, ohne das Weiterlernen zu blockieren.

### D-031 · 14.12.2026 · Kurs „Musiklehre“ ergänzt

**Entscheidung:** Neben den Hörkursen gibt es einen Kurs „Musiklehre“ (22 Einheiten): Tasten, Notenwerte, Violin- und Bassschlüssel, Intervalle, Tonarten, Akkorde, Funktionen, Jazz-Symbole. Er ersetzt die getrennten Theorie-Karten aus Phase 12; zu jeder Einheit in allen Kursen gibt es stattdessen ein Lernheft.
**Begründung:** Melodiediktat und Vom-Blatt-Singen setzen Notenlesen voraus, und für die Aufnahmeprüfung gehört Theorie dazu. Wer vom Schlagzeug kommt, kennt Rhythmusnotation, aber oft keine Notennamen auf der Klaviatur und keine Schlüssel. Lernhefte direkt in der Einheit erklären genau dann, wenn man es braucht.

### D-032 · 14.12.2026 · Übungen sind reine Logik, die Oberfläche ist austauschbar

**Entscheidung:** Jede Übung (`src/exercises/`) erzeugt nur Daten: Frage, Abspielplan, Antwortmöglichkeiten, Bewertung. Sie spielt nichts selbst ab und kennt weder React noch die Datenbank. Der Lint erlaubt Übungen nur `@/audio/plan` und `@/audio/types`. Reine Logik (`theory`, `generators`, `learning`) darf Audio- und Übungstypen per `import type` nutzen, weil Typ-Importe beim Bauen verschwinden. Der Session-Runner ist ein reiner Zustandsautomat (`createSession`, `answerCurrent`, `advance`, `summarize`). Abspielen, Speichern und Tastenkürzel macht die Oberfläche (`src/ui/session/`).
**Begründung:** So lässt sich jede Übung ohne Browser vollständig testen (ein Vertragstest prüft alle registrierten Übungen gleich: je 200 Fragen pro Lage, gleiche Saat ergibt gleiche Frage, die eigene Lösung wird immer als richtig gewertet und steht bei Auswahl-Übungen unter den Antworten, alle Töne liegen im Klavierumfang, Fragen sind reine Daten ohne Funktionen). Spätere Übungen (Akkorde, Rhythmus, Singen) brauchen nur eine neue Definition, der Übungsbildschirm bleibt derselbe.

### D-033 · 14.12.2026 · Lernkarten heißen nach Übung, Inhalt und Richtung

**Entscheidung:** Jedes abgefragte Element hat einen festen Schlüssel aus Teilen mit Doppelpunkt, z. B. `interval:k6:down` (kleine Sexte abwärts). Ergebnisse, Fortschritt und später die FSRS-Karten (Phase 4) hängen an diesem Schlüssel. Die Intervall-Kürzel sind die deutschen IDs aus `theory/intervals.ts` (k3, r5, g7 …).
**Begründung:** Lesbare Schlüssel machen Backups und Fehlersuche einfach, und „kleine Sexte abwärts“ ist für das Ohr eine andere Aufgabe als „kleine Sexte aufwärts“. Deshalb zählt die Richtung mit. Dieselbe Karte entsteht in Lektionen und beim freien Üben, sodass beides in dieselbe Statistik eingeht.

### D-034 · 14.12.2026 · Antwort-Tasten nach Position, beschriftet für deutsche Tastaturen

**Entscheidung:** Die Antworten 1–10 liegen auf den Zifferntasten, 11–20 auf der Buchstabenreihe darunter (Q bis P). Ausgewertet wird `event.code`, also die Position der Taste und nicht der Buchstabe. Die Taste an der Position von Y heißt in der Anzeige „Z“, wie auf deutschen Tastaturen. Weitere Kürzel: Leertaste abspielen, Enter prüfen oder weiter, L langsamer, A arpeggiert, G Referenzton, Rücktaste einen Schritt zurück. Leertaste und Enter greifen nicht, wenn gerade ein Knopf oder Link den Fokus hat, damit sie nicht doppelt auslösen.
**Begründung:** Die Position bleibt auf jeder Tastaturbelegung gleich, die Beschriftung stimmt auf deinem Mac. Hinweise auf Tasten erscheinen nur bei Maus oder Trackpad (`pointer: fine`), auf dem iPhone nicht.

### D-035 · 14.12.2026 · Testschalter `ohrwerk.debug`

**Entscheidung:** Ist im Browser `localStorage['ohrwerk.debug'] = '1'` gesetzt, tragen richtige Antworten das Attribut `data-correct="true"`, und die Frage trägt ihre Lösung als `data-solution`. Ohne den Schalter fehlt beides.
**Begründung:** Die Browser-Tests müssen ganze Lektionen fehlerfrei durchspielen können, ohne zu hören. Der Schalter verrät nichts im Normalbetrieb und lässt sich auch beim eigenen Ausprobieren nutzen (z. B. um schnell eine Einheit freizuschalten).

### D-036 · 14.12.2026 · Namenskorrektur: Quartdezime statt Septdezime

**Entscheidung:** Kleine und große Quartdezime (22 und 23 Halbtöne, Oktave plus Septime) heißen jetzt richtig „Quartdezime“. In Phase 2 standen sie fälschlich als „Septdezime“ in `theory/intervals.ts`.
**Begründung:** Die vierzehnte Stufe ist die Quartdezime. Aufgefallen ist es beim Schreiben der Lernhefte für Einheit 27 und 28. Gespeicherte Daten sind nicht betroffen, weil die IDs (k14, g14) gleich bleiben.

### D-037 · 14.12.2026 · Streak und Tagesziel zählen Lektionen, freies Üben zählt in die Statistik

**Entscheidung:** Ein Tag zählt für die Streak, wenn mindestens eine Lektion (oder ein Springen-Test) abgeschlossen wurde. Das Tagesziel (1, 2, 3 oder 5 Lektionen, Standard 2) zählt ebenfalls Lektionen. Freies Üben erscheint in Übungszeit, Fragen und Trefferquote, hält die Streak aber nicht allein am Leben. Ab Phase 4 zählt das Tagestraining wie eine Lektion.
**Begründung:** Das Tagesziel soll zum Weiterlernen auf dem Pfad führen. Freies Üben ist gut, aber eine Frage zum Aufwärmen soll keine Streak retten. Die Zählung nach Lektionen ist außerdem eindeutig und ohne Server prüfbar.

### D-038 · 14.12.2026 · Konzentrationsmodus in Lektionen

**Entscheidung:** Während einer Lektion oder Übungsrunde sind Seitenleiste und Tab-Leiste ausgeblendet (Routen mit `focus: true`). Oben bleibt eine Leiste mit Schließen-Knopf, Titel, Zeit und Fortschrittsbalken. Wer abbricht, wird gefragt. Fragen, die bis dahin beantwortet wurden, bleiben gespeichert. Während der Lektion verhindert ein Screen Wake Lock, dass das Display ausgeht (seit D-184 in allen Übungen, bis drei Minuten nach der letzten Berührung oder dem letzten Klang).
**Begründung:** Auf dem iPhone braucht die Antwort-Fläche den Platz. Ein versehentlicher Tipp auf einen Tab würde sonst mitten in der Lektion die Seite wechseln.

### D-039 · 14.12.2026 · Startseite wird nachgeladen, Sound-Check und „Über“ wandern in die Einstellungen

**Entscheidung:** Alle Seiten, auch die Startseite, laden erst, wenn sie gebraucht werden. Die Navigation hat jetzt fünf Ziele: Start, Lernen, Üben, Statistik, Einstellungen. Sound-Check und „Über Ohrwerk“ sind über die Einstellungen und die Schnellzugriffe auf der Startseite erreichbar.
**Begründung:** Die Startseite zieht mit Empfehlung und Tagesziel die Datenbank (Dexie) nach. Direkt im Hauptpaket war es 563 KB groß (Build-Warnung), nachgeladen sind es 377 KB (122 KB gzip). Fünf Tabs passen auf das iPhone, sieben nicht.

### D-040 · 14.12.2026 · FSRS mit ts-fsrs 5.4 und festen Einstellungen

**Entscheidung:** Die Wiederholungsplanung nutzt `ts-fsrs` 5.4.2 (MIT). Version 6 verlangt Node 24, Build und CI laufen auf Node 22. Einstellungen: Ziel-Behaltensrate 90 %, längster Abstand 365 Tage, keine Kurzzeit-Lernschritte (die übernehmen die Lektionen), kein Zufallsrauschen bei den Abständen. Die Abbildung der Antworten auf Again/Hard/Good/Easy steht in PLAN.md 7.2. „Nochmal“, „Langsamer“ und „Arpeggiert“ zählen als Wiederholung, alle Hilfen zusammen ab 3 machen eine richtige Antwort zu „Hard“.
**Begründung:** Ohne Rauschen sind die Termine nachvollziehbar und testbar. Kurzzeitschritte würden Karten am selben Tag mehrfach fällig machen, das widerspricht „nur die erste Abfrage pro Tag zählt“ (D-010).

### D-041 · 14.12.2026 · Wo Lernkarten entstehen, Datenbank Version 2

**Entscheidung:** Eine Karte entsteht, wenn sie zum ersten Mal in einer Lektion oder einem Springen-Test gefragt wird. Freies Üben, Tagestraining und Kontrast-Drills aktualisieren nur Karten, die es schon gibt. Wiederholungen falsch beantworteter Fragen in derselben Sitzung zählen für FSRS nicht. Die Datenbank bekommt die Tabellen `cards` und `measurements` (Version 2). Beim Update baut Ohrwerk die Karten aus allen bisherigen Versuchen nach, ohne Zeitschwellen (alte Versuche werden nur nach richtig/falsch und Hilfen bewertet). Backups mit Schema 1 werden beim Einlesen genauso ergänzt.
**Begründung:** Freies Üben soll keine Karten aus Bereichen anlegen, die du noch gar nicht gelernt hast, sonst wäre das Tagestraining voller Fremdem. Dein Fortschritt aus Phase 3 geht durch das Update nicht verloren.

### D-042 · 14.12.2026 · Meisterung mit Mindestzahl, Gold-Prüfung

**Entscheidung:** Eine Karte gilt erst als gemeistert, wenn es mindestens 5 Versuche gibt (dazu Stabilität ≥ 7 Tage, ≥ 90 % richtig in den letzten 10 Versuchen, Median der Reaktionszeit unter der Schwelle). Gold wird nach jeder Lektion, nach jedem Tagestraining und einmal kurz nach dem App-Start geprüft. So bekommen auch Einheiten aus Phase 3 nachträglich Gold.
**Begründung:** Mit zwei Glückstreffern soll nichts golden werden. Die Prüfung beim Start lädt die Datenbank erst nach drei Sekunden nach, damit der Seitenaufbau nicht wartet.

### D-043 · 14.12.2026 · Tagestraining im Detail

**Entscheidung:** Länge 10, 15 oder 20 Minuten (Standard 15, Einstellungen → Lernen). Karten mit gleicher Übung und gleichen Zusatzangaben bilden eine Gruppe. Als Antworten stehen alle gelernten Karten der Gruppe zur Wahl, nicht nur die gefragten. Klangfarbe und Lage kommen aus der Einheit, in der die Karte eingeführt wurde (z. B. Absolutes Gehör nur Klavier in einer Lage), sonst deine Standard-Klangfarbe. Pro Training gibt es höchstens einen Kontrast-Block (6 Fragen) und jede Karte höchstens zweimal. Es gibt kein Bestehen, ein beendetes Training zählt wie eine Lektion für Tagesziel und Streak. Die Startseite zeigt eine Karte „Tagestraining“ mit der Zahl fälliger Karten, sobald es Lernkarten gibt.
**Begründung:** Nur zwei Antwortmöglichkeiten wären zu leicht und würden das Behalten falsch messen. Ein Training soll nicht „durchfallen“ können: Es dient dem Wiederholen, nicht dem Prüfen.

### D-044 · 14.12.2026 · Kontrast-Drills

**Entscheidung:** Ein Paar wird zum Kontrast-Drill, wenn sein abklingender Verwechslungswert mindestens 1,5 beträgt (etwa zwei frische Verwechslungen in beliebiger Richtung). Die Seite „Üben“ zeigt die fünf stärksten Paare. Ein Drill hat eine Hörphase A, B, A, B mit Namen und dann 8 Fragen mit nur diesen beiden Antworten. Das stärkste Paar kommt außerdem als Block ins Tagestraining.
**Begründung:** Eine einzelne Verwechslung ist oft nur Unaufmerksamkeit. Ab der zweiten lohnt gezieltes Üben.

### D-045 · 14.12.2026 · Melodiebogen als eigene Übung `pitch.contour`

**Entscheidung:** Der Plan sah die Kontur als Teil von `pitch.compare` vor. Sie ist jetzt eine eigene Übung mit eigenen Karten (`contour:short:arch` usw.).
**Begründung:** Die Antworten (steigt, fällt, Bogen, Tal, Welle) und die Verwechslungen haben nichts mit „höher, tiefer, gleich“ zu tun. Getrennt bleiben Statistik und Kontrast-Drills sauber.

### D-046 · 14.12.2026 · Antwortart pro Frage, Wissensfragen, Störtöne

**Entscheidung:** Eine Übung kann die Antwortart pro Frage festlegen (`answerModeFor`). In der Musiklehre heißt das: „Zeige D“ wird auf der Klaviatur beantwortet, „Wie heißt die markierte Taste?“ per Auswahl, die Klaviatur ist dann nur Anzeige. Wissensfragen spielen nichts automatisch ab (`autoPlay: false`), ihre Reaktionszeit läuft ab dem Erscheinen. Nach der Antwort kannst du sie anhören. Vor der Antwort sind die C-Beschriftungen ausgeblendet, sonst wäre jede Frage nach dem C verraten. Beim absoluten Hören kommen vor jeder Frage sechs Störtöne (`prelude`), nur beim ersten Abspielen und nie mit der gesuchten Tonklasse.
**Begründung:** Musiklehre ist Wissen und Orientierung auf den Tasten. Die Störtöne löschen das Tonhöhengedächtnis, damit du nicht relativ zum vorigen Ton rätst.

### D-047 · 14.12.2026 · Absolutes Gehör: strenger und eingegrenzt

**Entscheidung:** Der Zusatzkurs „Absolutes Gehör“ führt die zwölf Tonklassen einzeln ein (C und G, dann E, A, D, F, H, B, Fis, Es, Cis, Gis). Bis zur letzten Einheit wird nur mit Klavier in einer Lage gefragt, erst die Abschlusseinheit mischt Klangfarben und Lagen. Der Meilenstein verlangt 90 % statt 85 %. Der Kurs wird nie als „Weiter lernen“ empfohlen.
**Begründung:** Absolutes Hören ist für Erwachsene schwer und für das Ziel (Songs nach Gehör) nicht nötig. Wer es versucht, soll klein anfangen und ehrliche Rückmeldung bekommen.

### D-048 · 14.12.2026 · Hörschwelle messen

**Entscheidung:** Die Messung liegt unter „Üben → Hörschwelle messen“, mit einem Hinweis im Lernheft „Gleich oder anders?“. Gefragt wird mit Sinustönen, der Grundton wechselt zufällig zwischen a und a¹. Jede Antwort bekommt kurz „Richtig“ oder „Falsch“ angezeigt. Ergebnisse landen in der Tabelle `measurements` und in der Statistik (letzte und erste Messung). Mit dem Debug-Schalter (D-035) laufen Töne und Pausen schneller, damit der Browser-Test eine ganze Messung durchspielen kann.
**Begründung:** Sinustöne haben keine Obertöne, die den Vergleich erleichtern. Der wechselnde Grundton verhindert, dass man sich einen Ton merkt statt zu vergleichen.

### D-049 · 14.12.2026 · Hervorgehobene weiße Tasten bleiben hell

**Entscheidung:** Markierte weiße Tasten (Startton, Hinweis) haben jetzt eine helle, farbige Fläche statt der dunklen Akzentfläche.
**Begründung:** Liegt ein C auf einer markierten Taste, war seine dunkle Beschriftung im Dunkelmodus kaum lesbar (axe-Kontrastfehler).

### D-050 · 14.12.2026 · Voicings

**Entscheidung:** Der Voicing-Generator kennt fünf Lagen. Enge Lage mit Umkehrungen (nur Akkorde innerhalb einer Oktave, also Drei- und Vierklänge; Akkorde mit None & Co. stehen immer in Grundstellung). Weite Lage: der zweitunterste Ton der engen Lage eine Oktave höher. Drop-2: der zweithöchste Ton eine Oktave tiefer (nur Vierklänge). Shell: Grundton, Terz (bei sus die Quarte) und Septime (bei 6 und m6 die Sexte), Form A 1-3-7, Form B 1-7-3. Rootless: höchstens vier Töne in der Hand, ohne Grundton, die None kommt dazu, bei zu vielen Tönen fällt zuerst die reine Quinte weg. Form A beginnt mit der Terz, Form B mit der Septime. Der Grundton klingt dabei eine Oktave unter dem Grundton der engen Lage, wie ein Bass.
**Begründung:** Ohne Grundton ist ein Rootless-Voicing mehrdeutig (Cmaj9 ohne c klingt wie Em7). In echter Musik spielt der Bass den Grundton, genau so wird es hier gehört.

### D-051 · 14.12.2026 · Karten und Antworten der Akkord-Übungen

**Entscheidung:** `chord.quality` fragt nach der Akkordart (`chord:maj7`), Lage und Umkehrung kommen aus den Parametern (`voicings`, `inversions`). Bei `chord.inversion` (`inversion:3:1`), `chord.outerVoice` (`outer:top:3`) und `scale.wrongNote` (`scalefix:wrong:3`) ist die Antwort die Karte selbst; angeboten werden nur Karten derselben Art (Dreiklang oder Vierklang, Bass oder Oberstimme, falsch oder fehlend). `chord.outerVoice` nutzt einen vierstimmigen Dur- oder Moll-Satz: drei Oberstimmen in enger Lage, darunter der Bass mit mindestens einer kleinen Terz Abstand. Bei `chord.play` ist der Grundton vorgegeben und zählt immer mit. Richtig ist es, wenn genau die Tonklassen des Akkords gewählt sind (Oktave egal). Teilpunkte nach gemeinsamen Tönen, als Verwechslung zählt die Akkordart, die tatsächlich gegriffen wurde. Akkorde mit None und mehr werden nicht gegriffen.
**Begründung:** Beim Nachspielen geht es um das Hören der Akkordart, nicht um die Lage auf dem kleinen Bildschirm. Fünfklänge passen auf dem iPhone nicht bequem auf einen Ausschnitt.

### D-052 · 14.12.2026 · Antwortart „Akkord“ auf der Klaviatur

**Entscheidung:** Neue Antwortart `chord`: Tasten werden durch Tippen an- und abgewählt, der vorgegebene Grundton bleibt fest, „Prüfen“ schickt die Auswahl ab. Mehrere Finger gleichzeitig gehen auch. Nach der Antwort sind gewählte Tasten grün (gehört zum Akkord) oder orange (gehört nicht dazu), fehlende Akkordtöne grün.
**Begründung:** An- und Abwählen ist auf Maus, Touch und Tastatur gleich bedienbar. Multi-Touch allein wäre auf dem Mac ohne Touchscreen nicht nutzbar.

### D-053 · 14.12.2026 · Tonleitern und Modi hören

**Entscheidung:** `scale.identify` spielt Achtel mit längerem Schlusston, Richtung nach Parameter `direction` (auf, ab, auf und ab, zufällig). Melodisch Moll wird nie nur abwärts gespielt, sondern dann auf und ab (aufwärts melodisch, abwärts natürlich), sonst wäre es von natürlichem Moll nicht zu unterscheiden. `scale.modeOverDrone` legt einen leisen Orgelpunkt (Grundton und Quinte eine Oktave tiefer, Klangfarbe Fläche) unter die Tonleiter auf und ab; der Orgelpunkt beginnt zwei Schläge vorher. „Nur Referenz“ spielt den Orgelpunkt allein.
**Begründung:** Modi hört man nur im Verhältnis zum Grundton. Ohne Orgelpunkt klingt D-Dorisch wie C-Dur.

### D-054 · 14.12.2026 · Falscher und fehlender Ton

**Entscheidung:** Geändert werden nur die Stufen 2 bis 7, Grundton und Oktave bleiben richtig. Ein falscher Ton liegt einen Halbton daneben und immer außerhalb der Tonleiter (in C-Dur wird e zu es, nie zu f). Ein fehlender Ton wird einfach ausgelassen. Geantwortet wird mit der Stufe. „Deine Antwort“ gibt es hier nicht, „Richtige Antwort“ spielt die richtige Tonleiter (neues Feld `solution` im Abspielplan einer Frage).
**Begründung:** Ein Halbton zu einem leitereigenen Ton wäre kein falscher Ton, sondern ein anderer Ton der Tonleiter, und damit nicht eindeutig.

### D-055 · 14.12.2026 · Kurse „Akkorde“ und „Tonleitern und Modi“

**Entscheidung:** „Akkorde“ hat 26 Einheiten, „Akkordtöne singen“ (Einheit 16) folgt mit dem Mikrofon in Phase 9. Einheit 17 heißt „Akkorde mit Sexte“ statt „Sextakkorde“, weil „Sextakkord“ in der klassischen Lehre die erste Umkehrung meint (Einheit 8). Die Shell/Rootless-Einheit fragt nur maj7, 7 und m7: m7 und m7♭5 haben dasselbe Shell-Voicing (1-♭3-♭7). Die Abschlusseinheit nimmt 16 wichtige Akkordarten (nicht alle 28) in enger, weiter und Drop-2-Lage, nur Klavier, Meilenstein 90 %. „Tonleitern und Modi“ hat alle 19 Einheiten. „Ionisch“ und „Äolisch“ kommen nur über dem Orgelpunkt vor, als Tonleiter heißen sie Dur und natürliches Moll. Die Abschlusseinheit mischt alle 21 Tonleitern des Kurses, zufällig auf- oder abwärts.
**Begründung:** 28 Antwortknöpfe passen auf dem iPhone nicht sinnvoll auf einen Bildschirm, und seltene Spezialfälle (11, 7♯11 …) sind für Aufnahmeprüfungen nebensächlich. Gleiche Klänge mit zwei Namen in einer Auswahl wären unfair.

### D-056 · 14.12.2026 · Freies Üben für Akkorde und Tonleitern

**Entscheidung:** Das freie Üben bleibt vorerst bei den Intervall-Übungen. Akkorde und Tonleitern übst du über die Kurse, das Tagestraining und die Kontrast-Drills. Frei zusammenstellbar werden alle Übungen mit „Eigene Übungen“ in Phase 12.
**Begründung:** Jede Übung braucht ein eigenes Einstellungsformular. Das entsteht einmal sauber für alle Übungen statt jetzt Stück für Stück.

### D-057 · 14.12.2026 · Tonstufen: Karten, Tonarten und Kontext

**Entscheidung:** Eine Karte ist eine Stufe in einer Tonart: `degree:major:5`, `degree:minor:b3`, dazu Dorisch und Mixolydisch. Stufen werden wie in Dur gezählt (1, ♭2, 2, ♭3 … 7), auch in Moll, passend zur do-basierten Solmisation. Jede Frage wählt eine zufällige Tonart mit bis zu sechs Vorzeichen, den Grundton zwischen g und fis¹ und eine neu gesetzte Kadenz aus Phase 2 (Oberstimmen um die Quinte über dem Grundton). Mit Parameter `frame: 'drone'` klingt statt der Kadenz ein Orgelpunkt (Grundton und Quinte eine Oktave tiefer); Dorisch und Mixolydisch klingen immer über dem Orgelpunkt, weil es für sie keine übliche Kadenz gibt. Angeboten werden nur Stufen der Tonart der Frage. Die Lage bestimmt den Umfang: eng = Grundton bis Oktave, normal = Quarte darunter bis Oktave, weit = Oktave darunter bis Doppeloktave.
**Begründung:** Ohne wechselnde Tonart und wechselnde Kadenz-Lage könnte man sich Tonhöhen merken, statt Stufen zu hören (PLAN, Grundsatz „Kein Schummeln über absolute Tonhöhe“).

### D-058 · 14.12.2026 · Auflösung zum Grundton nach der Antwort

**Entscheidung:** Neues Feld `afterAnswer` im Abspielplan: Nach jeder Antwort klingt der Ton automatisch weiter zum Grundton. Stufen bis zur Quarte gehen stufenweise abwärts, ab dem Tritonus aufwärts zum oberen Grundton (wie bei 7 → 1). In Moll führen die erhöhte 6 und 7 über die melodische Leiter hinauf. „Automatisch weiter“ wartet, bis die Auflösung verklungen ist. „Richtige Antwort“ spielt Kontext, Ton und Auflösung, „Deine Antwort“ dasselbe mit der gewählten Stufe. Bei Tonfolgen löst sich der letzte Ton auf.
**Begründung:** Die Auflösung verknüpft jede Stufe mit ihrem Spannungsgefühl. Das ist die bewährte Methode funktionaler Gehörbildung und die Grundlage fürs Spielen nach Gehör.

### D-059 · 14.12.2026 · Anzeige der Tonstufen

**Entscheidung:** Neue Einstellungen „Tonstufen“ (Zahlen, Solmisation, Tonnamen) und „Moll in Solmisation“ (do-basiert, la-basiert), Standard Zahlen und do-basiert. Die Antwortknöpfe zeigen die gewählte Form; Tonnamen werden in der Tonart der Frage richtig geschrieben (♭3 in Es-Dur = Ges). In „Richtig war …“ steht bei Silben und Tonnamen die Zahl in Klammern dazu. Karten (Lernheft, Statistik) zeigen immer Zahl und Silbe, z. B. „Stufe ♭3 · me (Moll)“. Die Umschaltung zwischen Stufen und Funktionstheorie für Akkorde folgt mit der Harmonik.
**Begründung:** Wer aus dem Chor kommt, denkt in Silben, wer Jazz spielt, in Zahlen, und wer Noten lesen lernt, in Tonnamen. Die Zahl als Anker bleibt überall sichtbar.

### D-060 · 14.12.2026 · Kurs „Tonstufen“ und Phase 6 in zwei Schritten

**Entscheidung:** Phase 6 wird in zwei Commits geliefert: 6a mit Kontext, `degree.single`, `degree.sequence`, Anzeige und dem Kurs „Tonstufen“ (20 Einheiten, „Stufen singen“ folgt in Phase 9), 6b mit Progressions-Generator, Harmonik-Übungen, `byEar.melody` und den Kursen „Harmonik“ und „Nach Gehör spielen“ (Einheiten 1–3). Tonfolgen springen höchstens eine Quinte (Parameter `leap`). „Tonfolgen in Moll“ nimmt natürliches Moll plus Leitton, „6–8 Töne“ alle zwölf Stufen. Die Blitzrunde mischt alle zwölf Stufen in Dur und die neun Moll-Stufen (natürlich plus 6 und 7) mit Zeitziel 1,8 s und 90 % im Meilenstein. Die Vorzeichenberechnung wird zwischengespeichert, weil tonal dafür jedes Mal die ganze Tonart mit allen Akkorden berechnet (3 ms pro Frage).
**Begründung:** Jeder Teil ist für sich fertig, getestet und nutzbar. So bleibt nichts halb liegen, falls die Arbeit unterbrochen wird.

### D-061 · 14.12.2026 · Progressions-Generator: Bausteine, Grammatik, Vorlagen, Satz

**Entscheidung:** Akkorde in Folgen sind Bausteine relativ zur Tonart: Intervall des Grundtons, Akkordart und Funktion (T, S, D), z. B. `vi` = große Sexte, Moll, Tonika. Kennungen bleiben ASCII (`vii0` = vii°, `viih7` = viiø⁷), Umkehrungen hängen mit Punkt an (`V7.1` = V⁶₅). Dur und Moll haben getrennte Tabellen, weil römische Ziffern vom Tongeschlecht abhängen (`VII` in Moll ist die Subtonika). Zufällige Folgen entstehen aus einem Vorrat nach einer Funktions-Grammatik: T → T/S/D, S → S/D oder plagal zur Tonika, D → Tonika, Trugschluss zur sechsten Stufe oder (Moll) VII → III, V → V⁷. Der Quartsextvorhalt (I⁶₄) zählt zur Dominante und löst sich immer in V auf, andere Quartsextakkorde kommen nicht vor. Der Pop-Stil erlaubt zusätzlich V → IV. Feste Vorlagen: vier Pop-Folgen, Grundkadenz, drei Moll-Folgen (mit andalusischer Kadenz), drei Blues-Formen, ii–V–I in Dur und Moll und der Turnaround, je mit eigenem Tempo und Satz. Die Stimmführung aus den Kadenzen (Phase 2) ist jetzt ein eigener Baustein `voiceChords` für alle Folgen: klassisch drei Oberstimmen ohne Quint- und Oktavparallelen, Pop ebenso, aber Parallelen erlaubt, Jazz mit allen vier Tönen der Vierklänge in enger Lage.
**Begründung:** Mit Bausteinen relativ zur Tonart lässt sich jede Folge in jeder Tonart richtig schreiben und mit `romanNumeral` und `functionLabel` aus Phase 2 benennen. Die Grammatik verhindert Folgen, die musikalisch keinen Sinn ergeben (V → ii), und die gemeinsame Stimmführung hält alle Folgen in derselben, geprüften Lage.

### D-062 · 14.12.2026 · Harmonik-Übungen

**Entscheidung:** Sechs Übungen. `harmony.chordDegree`: nach einer Kadenz ein Akkord in zufälliger Lage, danach automatisch die Auflösung zur Tonika (Subdominanten über die Dominante). `harmony.cadenceType`: vier Akkorde, die mit der Tonika beginnen und sich nur in den letzten beiden unterscheiden (Ganz-, Halb-, Plagal-, Trugschluss). `harmony.progression`: Vorlagen erkennen. `harmony.bassline` und `harmony.topline`: Stufen von Bass oder Oberstimme benennen, die verfolgte Stimme klingt lauter. `harmony.dictation`: die Folge Akkord für Akkord aufschreiben. Bei Basslinie, Oberstimme und Diktat nennt die Karte den Akkordvorrat (`hbass:tsd:4` = Basslinie aus I, IV, V mit vier Akkorden; `inv` = mit Umkehrungen), damit „mit Umkehrungen“ eine eigene Lernkarte ist. Der erste Akkord ist dort immer die Tonika. Folgen ohne Kadenz davor: Sie beginnen selbst auf der Tonika.
**Begründung:** Die Aufteilung folgt den Einheiten in KURSE.md. Eigene Karten je Vorrat halten die verteilte Wiederholung ehrlich: Wer die Basslinie mit I, IV, V kann, kann sie mit Umkehrungen noch lange nicht.

### D-063 · 14.12.2026 · Stufen oder Funktionstheorie

**Entscheidung:** Neue Einstellung „Akkorde in Folgen“: Stufen (I, ii, V⁷) oder Funktionen (T, Sp, D⁷), Standard Stufen. Sie gilt für Antwortknöpfe, Lösungen, Karten und die Vorschau in den Einstellungen. Bei Funktionen steht auf Karten und in „Richtig war …“ die Stufe in Klammern dazu („Tp (vi)“). Kurze Folgen (bis vier Akkorde) heißen auf den Knöpfen wie ihre Akkorde („I – V – vi – IV“), lange (Kanon, Blues) mit Namen.
**Begründung:** An deutschen Musikhochschulen sind beide Systeme üblich, Jazz und Pop denken in Stufen. Die Stufe als Anker hilft beim Wechsel.

### D-064 · 14.12.2026 · Kurs „Harmonik“, Teil 1, und Phase 6 in drei Schritten

**Entscheidung:** Phase 6b liefert 17 der 27 Harmonik-Einheiten (1–15, 19 und 20). Chromatik (Zwischendominanten, Modal Interchange, Tritonus-Substitution, verminderte Durchgänge, Neapolitaner), Modulation, die Diktate mit sechs und acht Akkorden und `byEar.melody` mit den ersten drei Einheiten „Nach Gehör spielen“ folgen als Phase 6c. Blues und ii–V–I mischen nur ihre eigenen Folgen (`related: []`), sonst stünden zwölf Folgen zur Auswahl. Einheit 12 beginnt mit dem Diktat aus I, IV, V und nimmt dann alle Dur-Akkorde dazu.
**Begründung:** Dieselbe Regel wie bei 6a (D-060): Jeder Teil ist für sich fertig. Die Einheiten erscheinen erst, wenn ihre Übung gebaut ist (D-016).

### D-065 · 14.12.2026 · Voraussetzungen aus anderen Kursen

**Entscheidung:** Braucht eine Einheit eine Einheit aus einem anderen Kurs (Spalte „braucht“ in KURSE.md) und ist sonst als Nächstes dran, ist sie die aktuelle Einheit des Kurses, bleibt aber gesperrt. Der Kurs gilt dann nicht als „abgeschlossen“, Springen-Tests für spätere Einheiten bleiben möglich, und „Weiter lernen“ auf der Startseite empfiehlt diesen Kurs erst, wenn die Voraussetzung erfüllt ist. Der Hinweis nennt die fehlende Einheit mit Kurs und Titel („Tonstufen › Dreiklangstöne“) und verlinkt sie, statt der internen Kennung.
**Begründung:** „Harmonik“ ist der erste Kurs, dessen erste Einheit eine Voraussetzung hat. Vorher stand dort fälschlich „Kurs abgeschlossen“, und Springen war unmöglich.

### D-066 · 14.12.2026 · Chromatische Bausteine

**Entscheidung:** Der Progressions-Generator kennt chromatische Bausteine in eigenen Tabellen neben den leitereigenen: in Dur Doppeldominante (`V/V`, `V7/V`), die Zwischendominanten `V7/ii`, `V7/iii`, `V7/IV`, `V7/vi`, die Moll-Farben `iv`, `bVI`, `bVII`, das Tritonus-Substitut `subV7` (♭II⁷) und die verminderten Durchgänge `#i07`, `#ii07`; in Moll Neapolitaner (`bII`, meist `bII.1` = N⁶), übermäßiger Sextakkord (`It6`) und Doppeldominante. Bausteine mit fester Auflösung (`resolves`) dürfen nur dorthin weiter und folgen nur auf Tonika- oder Subdominantklänge; die Moll-Farben gehorchen den Regeln der Subdominante, dazu ist IV → iv erlaubt. Wo die Ableitung aus dem Akkord falsch wäre (A⁷ in C-Dur wäre „VI⁷“), tragen Bausteine eigene Namen: Stufen „V⁷/ii“, „N⁶“, „It⁺⁶“, Funktionen „(D⁷)[Sp]“, „DD⁷“, „sN“, „(Đ⁹)[Sp]“ und „ĐD⁷₅>“ (verkürzte Doppeldominante mit tiefalterierter Quinte). Der übermäßige Sextakkord klingt als Dominantseptakkord auf ♭6, im klassischen Satz ohne Quinte, also als italienischer Sextakkord F – A – Dis. Die leitereigenen Listen (`tokenBases`) bleiben unverändert, damit die Akkordstufen-Übung keine chromatischen Karten bekommt. `harmony.chromatic` fragt nach einem Akkord an einer genannten Stelle einer kurzen Phrase. Leitereigene Gegenstücke stehen in denselben Phrasen (ii neben V/V, vi neben V⁷/ii, IV neben iv, V⁷ neben ♭II⁷), und „Deine Antwort“ spielt, wenn die Grammatik es zulässt, dieselbe Phrase mit dem gewählten Akkord.
**Begründung:** Chromatik hört man am besten im Vergleich mit dem leitereigenen Akkord an derselben Stelle. Feste Auflösungen halten die Folgen musikalisch, und eigene Namen vermeiden falsche Bezeichnungen.

### D-067 · 14.12.2026 · Modulation

**Entscheidung:** `harmony.modulation` spielt eine Kadenz in der Ausgangstonart (bis vier Vorzeichen), dann einen Umdeutungsakkord, der in beiden Tonarten leitereigen ist, und eine Kadenz in der Zieltonart. Ziele aus Dur: Dominante, Subdominante, Paralleltonart, Subdominantparallele, Dominantparallele und Variante (diese über die Moll-Eintrübung iv oder ♭VI); aus Moll: Paralleltonart, Moll-Dominante, Moll-Subdominante. Die Antwort nennt das Ziel mit Zeichen („Dominante (V)“ oder „Dominante (D)“), die Lösung beide Tonarten und beide Akkordfolgen. Antwortknöpfe mit langen Wörtern bekommen ein gröberes Raster (zwei oder drei Spalten), statt mitten im Wort umzubrechen.
**Begründung:** So klingt Modulation in Prüfungen und in der Literatur: festigen, umdeuten, bestätigen. Die Zieltonart relativ zur Ausgangstonart zu benennen ist die eigentliche Hörleistung, die konkrete Tonart steht in der Lösung.

### D-068 · 14.12.2026 · Melodien nachspielen

**Entscheidung:** Neue Antwortart „Melodie“: Jede getippte Taste klingt und füllt das nächste Feld über der Klaviatur, „Zurück“ (oder die Rücktaste) nimmt den letzten Ton wieder heraus, „Prüfen“ wird erst aktiv, wenn alle Töne da sind. Der erste Ton ist vorgegeben, steht als „Startton“ im ersten Feld und ist auf der Klaviatur markiert. Bewertet wird Ton für Ton an derselben Stelle (Teilpunkte für die Statistik), nach der Antwort zeigt jedes Feld richtig oder falsch mit dem erwarteten Ton. `byEar.melody` spielt beim ersten Abspielen den Tonika-Dreiklang vor der Melodie, „Nur Referenz“ spielt ihn erneut. Karten sind Länge und Tonraum (`bymel:penta:3`), vorerst nur der Fünftonraum in Dur: zwei Töne (Grundton und eine Stufe 2–5), drei Töne in Schritten und Terzen, ab vier Tönen auch Quartsprünge; Melodien beginnen und enden auf 1, 3 oder 5. Die Tonart ist Parameter der Einheit (Einheiten 1–2 bis ein Vorzeichen, Einheit 3 bis drei). MIDI-Eingabe folgt in Phase 10 (PLAN 4.9).
**Begründung:** Ausprobieren gehört zum Spielen nach Gehör, deshalb zählt erst „Prüfen“. Die Rückmeldung Ton für Ton zeigt genau, wo die Melodie gekippt ist. Feste Längen als Karten passen zur verteilten Wiederholung.


### D-069 · 14.12.2026 · Notenbild mit VexFlow, nachgeladen

**Entscheidung:** Notenbilder zeichnet VexFlow 5 (`vexflow/bravura`: nur die Notenschrift Bravura und die Textschrift Academico sind eingebettet). Der Teil ist rund 1 MB groß (476 KB gzip) und wird erst geladen, wenn ein Notenbild auf dem Bildschirm erscheint. Der Service Worker legt ihn trotzdem vorab ab, damit Notenbilder auch offline gehen. Zwischen Übung und Zeichnung liegt ein eigenes, reines Datenmodell (`Score` in `src/theory/notation.ts`: Schlüssel, Taktangabe, Takte mit Noten, Balken- und N-tolen-Gruppen, Haltebögen, Markierung richtig/falsch). Die Übungen liefern nur dieses Modell (`notation`, `review`), der Zeichner bricht Takte nach der verfügbaren Breite um, füllt die Zeilen bis auf die letzte auf und färbt mit den Farben der Oberfläche (`currentColor`, `--success`, `--danger`). Rhythmen stehen auf einer einzelnen Linie ohne Schlüssel. Haltebögen über einen Zeilenumbruch werden in zwei offene Bögen geteilt. Ein Notenbild ist für Screenreader ein Bild mit Beschreibung. Auf Knöpfen, die schon einen Namen haben, ist es reine Zierde (ausgeblendet).
**Begründung:** VexFlow ist der freie Standard für Notensatz im Browser (MIT, Schriften unter SIL OFL 1.1) und deckt alles bis Phase 8 ab (Melodiediktat). Nachladen hält das Haupt-JS bei 129 KB gzip. Das eigene Modell lässt sich ohne Browser testen und bleibt austauschbar.

### D-070 · 14.12.2026 · Rhythmus als Bausteine

**Entscheidung:** Rhythmen rechnen in Ticks, 840 pro Viertel (teilbar durch 3, 5, 7 und 8, damit Triolen, Quintolen, Septolen und Sechzehntel ganzzahlig bleiben). Ein Takt besteht aus Plätzen: in einfachen Taktarten je eine Viertel, in zusammengesetzten (6/8, 9/8, 12/8) je eine punktierte Viertel, ungerade Achteltakte nach ihrer Gruppierung (7/8 als 2+2+3 usw.). Ein Baustein füllt einen Platz (z. B. zwei Achtel, Achtel und zwei Sechzehntel, Achteltriole) oder mehrere (Halbe, punktierte Halbe, Ganze, Viertel-Triole, Achtel–Viertel–Achtel). Bausteine über mehrere Plätze beginnen nur auf schweren Zählzeiten, im 5/4 nie über die Gruppengrenze. Bewertet wird, was man hört: Haltebögen werden zusammengezogen, Pausen zählen nur als Lücke. „Halbe“ und „Viertel an Viertel gebunden“ sind also beide richtig. Für die Statistik gibt es Teilpunkte je Platz, im Notenbild der Antwort sind falsche Bausteine rot. Der Generator baut Takte nach Formen (AB, ABAC, AA'BC …), damit Rhythmen nach Musik klingen. Am Ende steht ein ruhiger Schluss, je Takt höchstens eine Pause, nie zwei Pausen hintereinander, kein Haltebogen in eine Pause. Jede Stufe garantiert, dass ihr neues Element vorkommt. Die Eingabe: Bausteine der Reihe nach antippen (oder Zifferntasten), nur passende Bausteine sind aktiv, „Zurück“ (Rücktaste) nimmt den letzten heraus, „Prüfen“ zählt erst, wenn alle Takte voll sind. Vor dem Rhythmus kommt ein Takt Einzähler, darunter ein leiser Puls. Bei 6/8 gilt das Tempo für die punktierte Viertel. Tappen kommt mit Phase 7b.
**Begründung:** Bausteine sind die Art, wie Musiker Rhythmen lesen (Zählzeit für Zählzeit), und lassen sich auf dem iPhone ohne Notationseditor bedienen. Die Bewertung nach dem Klang verhindert, dass eine gleich klingende andere Schreibweise als Fehler zählt.

### D-071 · 14.12.2026 · Notenlesen und Rhythmuslehre in der Musiklehre, Phase 7 in zwei Schritten

**Entscheidung:** `theory.staff` zeigt eine Note im Violin- oder Bassschlüssel. Gefragt sind nur Stammtöne: erst der Name (sieben Knöpfe, Violinschlüssel c¹–g², Bassschlüssel G–c¹), dann der genaue Ton mit Oktave über mehr Hilfslinien (vier Möglichkeiten im Oktavabstand). `theory.rhythm` fragt Notenwerte und Pausen, Verhältnisse („Wie viele Achtel passen in eine Halbe?“), Taktarten zu einem gezeigten Takt und den fehlenden Notenwert, der einen Takt füllt. Damit hat die Musiklehre die Einheiten 1 bis 9 aus KURSE.md, in deren Reihenfolge. Phase 7 kommt in zwei Schritten: 7a bringt Notenbild, Rhythmusdiktat mit Bausteinen (13 der 26 Rhythmus-Einheiten: 2–4, 6–12, 16, 24, 26) und das Notenlesen. 7b bringt Tappen mit Latenz-Ausgleich und die übrigen Rhythmus-Übungen (Puls und Timing, Taktart, Tempo, Swing, Unterteilung, Polyrhythmen). Die 13 Einheiten fügt 7b an ihrer Stelle in KURSE.md ein.
**Begründung:** Wie bei Phase 6 (D-060, D-064) ist jeder Schritt für sich fertig und getestet. Notenlesen ohne Vorzeichen zuerst: Vorzeichen kommen mit den Tonarten in Phase 8.

### D-072 · 15.12.2026 · Tappen mit der Audio-Uhr

**Entscheidung:** Tipps zählen in Audio-Zeit, nicht in Bildschirm-Zeit. Jeder Tipp nimmt `event.timeStamp` des Tastendrucks oder Fingers (nicht den Moment, in dem der Code läuft) und rechnet ihn mit `AudioContext.getOutputTimestamp()` in die Zeit um, die gerade aus dem Lautsprecher kam. Ohne diese Funktion gilt: aktuelle Audio-Zeit minus gemeldete Ausgabelatenz minus Alter des Ereignisses. Die Vorausschau des Limiters wird abgezogen. Getippt wird mit der Leertaste, F/D (links) und J/K (rechts) oder auf einer großen Fläche, die auf den ersten Kontakt reagiert (`pointerdown`, nicht `click`). Während der Aufnahme fängt Ohrwerk diese Tasten ab, damit kein Knopf und kein Scrollen dazwischenfunkt. Enter startet. Eine Aufnahme ist ein Takt Einzähler, dann mittappen. Am Ende wertet Ohrwerk von selbst aus, ohne „Prüfen“. Die abgegebene Antwort enthält die Tipps in Sekunden ab dem ersten Schlag, schon ohne die gemessene Latenz der Eingabeart, dazu die Eingabeart und den abgezogenen Wert. Übrig bleiben nur Tipps vom halben Schlag vor dem ersten Einsatz bis kurz nach dem letzten.
**Begründung:** `setTimeout`, Rendering und Garbage Collection verschieben die Bildschirm-Zeit um 10–50 ms. Für Timing-Aussagen im Bereich ±20 ms muss die Uhr dieselbe sein, nach der die Klicks geplant werden. Die Antwort speichert die Latenz mit, damit „Deine Antwort“ und die Statistik später nachvollziehbar bleiben.

### D-073 · 15.12.2026 · Zuordnung und Bewertung von Tipps

**Entscheidung:** Tipps werden den Zielen per dynamischer Programmierung zugeordnet: in Reihenfolge, je Ziel höchstens ein Tipp, Kosten = Abweichung, ein fehlender oder überzähliger Tipp kostet ein ganzes Fenster. Das Fenster ist höchstens 0,2 s und kleiner als knapp die Hälfte des kürzesten Abstands zweier Ziele, damit ein Tipp nicht beim Nachbarn landet. „Getroffen“ heißt innerhalb der Toleranz. Beim Timing-Training sind das ±120 ms (Puls) bzw. ±60 ms (Präzision). Beim Rhythmusdiktat ist es ein Drittel des kürzesten Abstands, mindestens 50 und höchstens 100 ms. Timing-Fragen bestehen bei mindestens 85 % (Puls) bzw. 95 % (Präzision) Treffern, einem Mittel innerhalb von 45 bzw. 20 ms und einer Streuung bis 50 bzw. 25 ms. Im Diktat muss jeder Einsatz sitzen, ohne überzählige Tipps. Die Auswertung zeigt eine Grafik: oben zu früh, unten zu spät, grünes Band = Toleranz, gestrichelt der Mittelwert. Getroffene Einsätze sind grüne Punkte, knappe gelbe, verpasste rote Ringe, überzählige Tipps rote Striche. Darunter stehen in Worten Tendenz (eilt, schleppt, im Mittel auf dem Schlag ab ±10 ms), Mittel, Streuung und größte Abweichung. Gehört wird beim Tappen nicht, also gibt es keine Hörphase. Die Begleitung spielt erst nach „Tappen starten“, „Deine Antwort“ spielt die eigenen Tipps als Holzblock zum Einzähler.
**Begründung:** Eine Zuordnung „nächster Tipp zum Ziel“ zerfällt, sobald ein Tipp fehlt oder doppelt kommt. Die DP-Zuordnung ist robust und als reine Funktion mit Eigenschaftstests über 200 Seeds abgesichert. Mittel und Streuung getrennt zu zeigen hilft mehr als eine einzige Note: Wer konstant 30 ms schleppt, braucht anderes Üben als wer wackelt.

### D-074 · 15.12.2026 · Latenz-Assistent

**Entscheidung:** Einstellungen → Rhythmus misst die Tipp-Latenz: vier Klicks Einzähler, dann zwölf Klicks bei 100 BPM mittappen. Zuordnung mit einem großen Fenster (45 % des Schlags), weil die Latenz noch unbekannt ist. Mindestens 8 Treffer und höchstens 60 ms Streuung, sonst bittet Ohrwerk um einen neuen Versuch. Gespeichert wird der Median der Abweichung, begrenzt auf −80 bis 250 ms, getrennt nach Eingabeart (Tastatur, Touch, Maus, später MIDI). Die Einstellungen liegen lokal, gelten also je Gerät. Ohne Messung zieht Ohrwerk nichts ab und sagt das unter der Auswertung. Aus einer Lektion heraus gibt es dorthin keinen Link, weil das die Lektion abbrechen würde.
**Begründung:** Bluetooth-Kopfhörer, Touch-Verarbeitung und Tastaturen verzögern unterschiedlich stark (von wenigen bis über 200 ms). Der Median ist robust gegen einzelne Ausreißer. Getrennte Werte je Eingabeart, weil Mac-Tastatur und iPhone-Display sich deutlich unterscheiden.

### D-075 · 15.12.2026 · Tappen im Rhythmus-Kurs

**Entscheidung:** Jede Diktat-Einheit bekommt vor dem Meilenstein eine fünfte Lektion „Tappen“: Der Rhythmus klingt wie beim Diktat (beliebig oft wiederholbar), dann tappt man ihn aus dem Gedächtnis nach, mit einem Takt Einzähler und leisem Puls, aber ohne den Rhythmus selbst. Das Notenbild der Lösung erscheint erst nach der Antwort. Getappt wird ein Takt, in der Prüfungs-Einheit zwei (vier Takte aus dem Gedächtnis wären eine Merkaufgabe). Diese Lektion hängt hinten an, damit die Nummern der Lektionen 1–4 und damit gespeicherte Fortschritte gleich bleiben. Neu sind zwei Einheiten mit `rhythm.timing`: „Den Puls finden“ (Einheit 1: zum Klick, zum Groove) und „Timing-Präzision“ (Achtel, Offbeats, zwei Takte Stille durchhalten), mit eigenem Lernheft. Damit hat der Kurs 15 von 26 Einheiten in der Reihenfolge aus KURSE.md.
**Begründung:** Nachbauen und Nachtappen trainieren verschiedene Wege (Lesen bzw. Körper). Eine angehängte Stufe ändert keine bestehenden Lektions-IDs.

### D-076 · 15.12.2026 · Taktart hören

**Entscheidung:** `rhythm.meter` spielt eine kurze Phrase ohne Einzähler: eine Melodie aus Akkordtönen im Rhythmus und einen Basston auf jeder Eins, darunter die Folge I – IV – V – I. Ein Einzähler oder ein durchgehender Klick würde die Taktart verraten. Die Rhythmen kommen aus dem Rhythmus-Generator (ohne Pausen und Bindebögen, in Achteltakten nur Bausteine, die genau eine Gruppe füllen). Höchstens vier verschiedene Takte werden gebaut und dann wiederholt, insgesamt etwa 16 Viertel (3 bis 6 Takte). Mit Betonung ist die Eins lauter und hat eine Bassdrum, Gruppenanfänge sind mittellaut. „Ohne Betonung“ (`accent: 'off'`) macht alle Töne gleich laut, dann zeigen nur Basswechsel und Wiederholungen den Takt. Das Tempo ist so gewählt, dass die Achtel in allen Taktarten etwa gleich schnell laufen (160–250 pro Minute), damit die Geschwindigkeit nichts verrät. Taktarten mit Zweiergruppen heißen mit Gruppierung („7/8 (3+2+2)“). Die Lösung ist mit den Klicks der richtigen Taktart zu hören, „Deine Antwort“ mit den Klicks der gewählten, über dieselbe Musik.
**Begründung:** Taktart erkennt man an der Lage der schweren Zeiten und am harmonischen Rhythmus. Klicks der falschen Taktart über der Musik machen den Fehler unmittelbar hörbar.

### D-077 · 15.12.2026 · Tempo schätzen und Tempo-Gedächtnis

**Entscheidung:** `rhythm.tempo` spielt einen Groove mit Bass (Hi-Hat in Vierteln, Achteln oder, bis 100 BPM, Sechzehnteln) und bietet fünf Metronomzahlen nach Mälzel an. Grob (`precision: 'coarse'`) liegen sie vier Sprossen auseinander (etwa 20 %, also ±10 %), fein zwei Sprossen (etwa 10 %, ±5 %). Seit D-175 gibt es `exact`: benachbarte Sprossen (etwa 4 %, ±2 %). Das Ziel steht an zufälliger Stelle. Die Lösung nennt auch die italienische Bezeichnung (Adagio bis Presto). `rhythm.tempoMemory` spielt einen Groove, danach tappt man acht Schläge ohne Einzähler und ohne Begleitung. Die Aufnahme endet nach dem achten Tipp (neues Feld `maxTaps`). Das Tempo kommt aus der Ausgleichsgeraden durch alle Tipps. Bestanden bei ±8 % (grob) bzw. ±5 % (fein), mindestens sechs Tipps. Die Grafik legt das Zielraster an den ersten Tipp, so wird Schneller- oder Langsamerwerden als Drift sichtbar. Mit `distract: 'on'` folgt dem Groove ein zweiter, 15–25 % schneller oder langsamer.
**Begründung:** Wählen aus Metronomzahlen trainiert die Begriffe, die Musiker benutzen. Die Ausgleichsgerade ist robuster als der Abstand zwischen erstem und letztem Tipp. Die Störung prüft, ob das Tempo wirklich gespeichert ist.

### D-078 · 15.12.2026 · Unterteilung, Swing und Polyrhythmen

**Entscheidung:** `rhythm.subdivision`: ein Takt Klick, dann zwei Takte eine gleichmäßige Kette von 2 bis 7 Holzblock-Schlägen je Klick (erster betont). Das Tempo sinkt mit der Unterteilung, höchstens acht Noten pro Sekunde. `rhythm.swing`: Becken in Achteln, Bassdrum und Snare, Walking Bass und eine Klavierlinie in Pentatonik. Die erste Achtel bekommt 50 % (gerade), 58 % (leichter Swing), zwei Drittel (Triolen-Swing) oder 75 % (hart) des Schlags. `rhythm.polyrhythm`: oben Holzblock mit `a` Schlägen, unten ein tiefer Ton mit `b` Schlägen je Durchgang (3:2, 4:3, 5:4, 5:3, 7:4), die erste Zahl gehört immer zur hohen Stimme. Erkennen als Auswahl, mit `input: 'tap'` mit zwei Händen: links (F, linke Fläche) die tiefe, rechts (J, rechte Fläche) die hohe Stimme. Einzähler ist ein Durchgang mit beiden Stimmen, danach klickt nur die Eins, getappt werden drei Durchgänge und die Schluss-Eins. Bestanden, wenn jede Hand mindestens 85 % trifft und höchstens einen Tipp zu viel hat. „Deine Antwort“ spielt in allen drei Übungen dieselbe Musik in der gewählten Unterteilung, dem gewählten Gefühl bzw. Verhältnis.
**Begründung:** Gleichmäßige Ketten trennen das Zählen vom Rhythmuslesen. Swing klingt in einem Ensemble am deutlichsten. Bei Polyrhythmen ist die Zuordnung „Zahl vorn = hoch = rechte Hand“ die übliche Lehrweise am Schlagzeug.

### D-079 · 15.12.2026 · Notenbild mit Vorzeichen

**Entscheidung:** Noten im Notenbild können gespellt sein (`names`: Tonnamen mit Buchstabe, z. B. „Fis4“ ≠ „Ges4“), nicht nur MIDI-Zahlen. Vorzeichen setzt Ohrwerk nach der üblichen Regel: Die Vorzeichnung gilt immer, ein Vorzeichen vor der Note gilt bis zum Taktende für denselben Buchstaben in derselben Oktave, ein Auflösungszeichen hebt beides auf. Ungespellte Noten (Rhythmus, Notenlesen) bekommen wie bisher Kreuze. Die Vorzeichnung steht am Anfang jeder Zeile. Der Schlüssel richtet sich nach der mittleren Tonhöhe (ab h: Violinschlüssel).
**Begründung:** Musiklehre braucht die genaue Schreibweise: Übermäßige Quarte und verminderte Quinte klingen gleich, sehen aber verschieden aus. Mit MIDI-Zahlen allein ginge das verloren.

### D-080 · 15.12.2026 · Musiklehre-Übungen mit Notenbild

**Entscheidung:** Fünf neue Übungen, alle mit Auswahl-Antworten und ohne Hörphase. Ton gibt es nur auf Wunsch, denn hier wird gelesen, nicht gehört.
- `theory.interval`: Größe zählen (Stammtöne), genau benennen, oder einen Ton bilden. Beim Bilden stehen vier Schreibweisen zur Wahl (z. B. D, Dis, Disis, Des).
- `theory.key`: Dur- und Moll-Tonart an der Vorzeichnung erkennen, Vorzeichen zählen, Parallelen. Die Ablenker sind Nachbarn im Quintenzirkel, bei Parallelen zusätzlich die gleichnamige Tonart.
- `theory.chord`: Klangart bestimmen, Töne bilden, Symbol lesen, Umkehrungen mit Generalbass-Bezifferung. Dreiklänge meiden Fes, Ces, Eis und His, Optionstöne (9, 13, ♭9, ♯9, ♯11, ♭13, alt) liegen zwischen a und e¹.
- `theory.function`: Stufen und Funktionen (in Moll mit Dur-Dominante und vii° auf dem Leitton), vier Schlussarten, DD, (D), sN und Đ⁷ als mittlerer Akkord.
- `theory.scale`: zwölf Leitern als ganze Noten ohne Vorzeichnung, höchstens ein Vorzeichen je Note und höchstens fünf alterierte Töne (kein Es-Phrygisch).

In den Standard-Intervallen trägt jede Note höchstens ein Vorzeichen, Doppelkreuze gibt es nur als Ablenker. Die Lösung nennt immer die Töne mit Namen.
**Begründung:** So bleibt die Aufgabe beim Lesen und Denken, nicht bei seltenen Schreibweisen. Die Ablenker sind die typischen Fehler: falsche Seite des Quintenzirkels, gleichnamig statt parallel, gleicher Buchstabe mit falschem Vorzeichen.

### D-081 · 15.12.2026 · Akkordfolgen im Notenbild

**Entscheidung:** Kadenzen und Funktionsfolgen stehen im Violinschlüssel in enger Lage, alle Akkorde in einem Takt als ganze Noten. Der erste Akkord steht in Grundstellung um d¹, danach bewegt sich jede Stimme so wenig wie möglich (Lage zwischen a und a²). Der Bass klingt nur (E bis e), er steht nicht im Notenbild.
**Begründung:** Ein einzelnes System mit enger Lage ist für Anfänger lesbar. Der vierstimmige Satz mit Bass kommt im Polyphonie-Kurs.

### D-082 · 15.12.2026 · Antwortknöpfe ohne Umbruch im Wort

**Entscheidung:** Hat eine Beschriftung ein Wort ab 9 Zeichen („phrygisch“, „übermäßige“), stehen höchstens 2 bis 4 Knöpfe nebeneinander. Ab 12 Zeichen sind es wie bisher 2 bis 3. Tonfolgen wie „F – As – C“ und „auf V“ halten durch geschützte Leerzeichen zusammen.
**Begründung:** Nach der Antwort braucht das Häkchen Platz im Knopf. Vorher brach „phrygisch“ dadurch mitten im Wort um.

### D-083 · 15.12.2026 · Periode und Satz kommen mit dem Melodiediktat

**Entscheidung:** Musiklehre-Einheit 22 behandelt vorerst DD, (D), sN und Đ⁷. Die Formfragen zu Periode und Satz kommen in Phase 8b als zusätzliche Lektion am Ende der Einheit dazu, sobald der Melodie-Generator Vorder- und Nachsätze bauen kann.
**Begründung:** Formfragen brauchen echte achttaktige Melodien. Eine angehängte Lektion ändert keine bestehenden Lektions-IDs.

### D-084 · 15.12.2026 · Noteneingabe über Werte-Palette und Klaviatur

**Entscheidung:** Melodien werden über eine Notenwert-Palette (Ganze bis Sechzehntel, Punkt, Pause, Haltebogen) und die Klaviatur geschrieben, nicht durch Tippen auf die Notenlinien. Auf der Tastatur setzen C–H Töne (H = B), ↑/↓ verschieben den letzten Ton (mit Umschalt eine Oktave), 1–5 wählen Notenwerte, die Punkt-Taste punktiert, P setzt eine Pause, U deutet um, die Rücktaste löscht. Es gibt drei Modi: nur Tonhöhen (Rhythmus vorgegeben), nur Rhythmus (auf einer Linie) und beides.
**Begründung:** Hilfslinien und Zwischenräume sind auf 390 px zu kleine Ziele, die Klaviatur ist groß, eindeutig und klingt beim Antippen. Der Plan nennt „Klaviatur oder Notenlinien“; die Klaviatur deckt alle Töne ab.

### D-085 · 15.12.2026 · Schreibweise und Bewertung eingegebener Töne

**Entscheidung:** Ein Ton von der Klaviatur wird so geschrieben, wie er in der Tonart steht. Fremde Töne werden mit Kreuz geschrieben, sonst mit B, nie als Eis, His oder Doppelkreuz. „Umdeuten“ (U) wechselt zur enharmonischen Schreibweise. Die Auswertung vergleicht Tonhöhen nach MIDI-Nummer, die Schreibweise zählt nicht.
**Begründung:** Wer richtig hört, soll nicht an der Rechtschreibung scheitern. Die Lösung zeigt trotzdem die korrekte Schreibweise.

### D-086 · 15.12.2026 · Unfertige Eingabe mit unsichtbaren Platzhaltern

**Entscheidung:** Die Live-Vorschau füllt die noch leeren Zählzeiten mit unsichtbaren Platzhaltern (VexFlow-GhostNote). So stehen alle Takte von Anfang an da, und die Abstände bleiben beim Schreiben gleich. Lange Melodien brechen nach Phrasen um: 4 + 4 Takte, auf schmalen Bildschirmen 2 + 2. Ein Auftakt gehört zur ersten Phrase.
**Begründung:** Ohne Platzhalter würden wenige Noten über die ganze Breite gezogen und bei jeder Eingabe springen. Phrasen-Zeilen machen Vordersatz und Nachsatz sichtbar.

### D-087 · 15.12.2026 · „Nochmal“ im Meilenstein des Melodiediktats

**Entscheidung:** Lektionen erlauben beliebig viele Wiederholungen. Meilensteine des Melodiediktats erlauben 3 (Einheiten 1–8), 4 (Einheiten 9–15) bzw. 6 (acht Takte) Wiederholungen je Frage, der Springen-Test 3. Einheiten können das über `milestoneReplays` festlegen, Kurse über `jump.replays`.
**Begründung:** Ein Diktat nach einmaligem Hören ist unfair, auch in Aufnahmeprüfungen wird ein Diktat mehrfach vorgespielt. Längere Melodien bekommen mehr Durchgänge.

### D-088 · 15.12.2026 · Melodie-Generator: 12 Kandidaten statt 24

**Entscheidung:** Der Generator baut 12 Kandidaten je Melodie und nimmt den besten nach `melodyQuality`. Tonleiter-Tabellen und Schreibweisen werden zwischengespeichert.
**Begründung:** Mit 24 Kandidaten brauchte ein Diktat 5–20 ms und die Kursprüfungen liefen in die Zeitgrenze. Mit 12 Kandidaten dauert es etwa 1 ms; alle Generator-Tests (Regeln über viele Seeds) bleiben grün.

### D-089 · 15.12.2026 · Periode und Satz als Art von `theory.function`

**Entscheidung:** Die Formfragen sind eine weitere Art (`tfunc:form:period|sentence`) der Übung `theory.function`, keine eigene Übung. Sie stehen in Musiklehre-Einheit 22 als Lektion 5 „Periode und Satz“ vor dem Meilenstein, der sie mit abfragt. Die Lektionen 1–4 behalten ihre IDs. Jede Melodie wird geprüft: Erfüllt sie zufällig auch die andere Form, wird sie neu gebaut.
**Begründung:** Eine Kurs-Einheit hat genau eine Übung. Die Prüfung verhindert zweideutige Fragen.

### D-090 · 15.12.2026 · Hinweise warten bis nach der Lektion

**Entscheidung:** Während einer Lektion (Fokus-Layout ohne Tab-Leiste) zeigt die App keine Hinweise an. „Offline verfügbar“ und „Neue Version“ erscheinen erst danach.
**Begründung:** Auf dem Handy lag der Hinweis „Ohrwerk ist jetzt auch offline verfügbar“ über dem Weiter-Knopf (beim E2E-Lauf gefunden).

### D-091 · 15.12.2026 · Tonhöhenerkennung: pitchy, Glättung und Zerlegung in Noten

**Entscheidung:** Erkannt wird mit pitchy (McLeod-Methode) auf Fenstern von 2048 Samples, etwa 60-mal pro Sekunde. Ein Punkt zählt nur bei Klarheit ≥ 0,86, 60–1400 Hz und hörbarem Pegel. Danach glättet ein Median über 5 Punkte; Oktavsprünge einzelner Punkte werden zur Mitte des Fensters zurückgeklappt, einzelne Ausreißer fallen weg. Die Zerlegung in Noten trennt bei Pausen über 100 ms oder wenn die Tonhöhe sich über 60 Cent stabil ändert. Die Tonhöhe einer Note ist der Median ihres mittleren Teils (20–85 %), damit Ansatz und Ausklang nicht zählen.
**Begründung:** Gesungene Töne haben Vibrato, Schleifer und Atemgeräusche. Mit diesen Regeln erkennt der Test synthetische Stimmen mit Vibrato (±45 Cent) und Schleifer auf unter 12 Cent genau.

### D-092 · 15.12.2026 · Mikrofon ohne Filter, offen für die ganze Lektion

**Entscheidung:** Das Mikrofon läuft ohne Echo-Unterdrückung, Rauschfilter und automatische Lautstärke. Es hängt am Audio-Kontext der Engine, aber nicht am Ausgang (keine Rückkopplung). Ohrwerk fragt einmal pro Lektion. Nach der letzten Frage bleibt es 2 Sekunden offen und schließt dann, die Audio-Session geht zurück auf Wiedergabe. Kopfhörer werden empfohlen; wo das Klavier beim Singen mitspielt (zweite Stimme), steht der Hinweis als Warnung da.
**Begründung:** Die Filter verbiegen gesungene Töne und schneiden gehaltene Töne ab. Einmal fragen statt bei jeder Frage spart Zeit, und auf dem iPhone kostet jedes Umschalten der Audio-Session hörbare Aussetzer.

### D-093 · 15.12.2026 · Zeitausgleich beim Singen

**Entscheidung:** Jeder gemessene Punkt wird um Eingangs- und Ausgangslatenz und ein halbes Analysefenster nach vorn verschoben. Einsätze zählen innerhalb von ±200 ms als pünktlich; ein richtiger Ton zu spät oder zu früh gibt halbe Punkte.
**Begründung:** Ohne Ausgleich käme jeder Einsatz rund 60–100 ms zu spät an. 200 ms sind streng genug fürs Vom-Blatt-Singen und fair für Anfänger.

### D-094 · 15.12.2026 · Stimmumfang, Toleranz und Oktave

**Entscheidung:** Der Assistent sucht den tiefsten und höchsten bequemen Ton, je eine Sekunde ruhig gehalten. Der Umfang muss mindestens eine Quinte haben. Alle Gesangsübungen werden in diesen Umfang verschoben; ohne Messung nutzen sie eine mittlere Lage, und „Oktave egal“ ist an. Die Stimmlage (Bass bis Sopran) wird nur grob eingeordnet und als Orientierung bezeichnet. Toleranz ±50 Cent (Standard) oder ±25 Cent (streng).
**Begründung:** Bequeme Töne statt Extremen schonen die Stimme. Ohne Messung soll niemand an der Oktave scheitern, etwa eine tiefe Stimme, die hohe Klaviertöne nachsingt.

### D-095 · 15.12.2026 · Test-Mikrofon für Browser-Tests

**Entscheidung:** Mit Debug-Schalter und `ohrwerk.fakeMic` ersetzt ein Sägezahn-Oszillator das Mikrofon. Der Test gibt über `window.__ohrwerkFakeMic.sing(midi)` vor, was „gesungen“ wird. Erkennung, Glättung, Zerlegung und Auswertung laufen unverändert.
**Begründung:** So prüfen die E2E-Tests die ganze Kette, ohne dass ein echtes Mikrofon gebraucht wird.


### D-096 · 15.12.2026 · Gesangsübungen im Stimmumfang

**Entscheidung:** Jede Gesangsübung baut ihre Töne im gespeicherten Stimmumfang (ohne Messung: f bis a¹). Einzelne Töne und Tonfolgen werden zufällig in den Umfang gelegt. Tonleitern, Dreiklänge und Melodien bekommen eine Tonart, deren Grundton so liegt, dass alles hineinpasst. Vom-Blatt-Melodien werden bei Bedarf um Oktaven verschoben oder mit neuer Tonart neu gebaut (bis zu 12 Versuche). Die Kadenz bleibt immer in mittlerer Klavierlage, egal wie hoch oder tief gesungen wird.
**Begründung:** Niemand soll an Tönen scheitern, die die eigene Stimme nicht erreicht. Eine Kadenz in Bass- oder Sopranlage klänge dumpf oder schrill.

### D-097 · 15.12.2026 · Zwei Arten, Intervalle zu singen

**Entscheidung:** `sing.interval` (Kurs „Singen“) singt Startton und Zielton, `interval.sing` (Kurs „Intervalle“, Einheit 23) nur den Zielton zum gehörten Startton. „Einen Ton treffen“ blendet die Zielanzeige ab der zweiten Lektion aus (Parameter `guide: false`): Die Anzeige zeigt dann nur noch den eigenen Ton.
**Begründung:** Im Gesangskurs soll der Startton mitgeübt werden; im Intervallkurs geht es nur um den Abstand. Ohne Zielanzeige lernt man, sich auf das Ohr zu verlassen.

### D-098 · 15.12.2026 · Aufnahme: frei oder mit Einzähler

**Entscheidung:** Ohne Rhythmus (Nachsingen, Intervalle, Leitern, Stufen, Vom Blatt „Schritte“ und „Sprünge“) startet die Aufnahme mit „Singen“ und endet, sobald genug Töne da sind und eine Sekunde Stille folgt (spätestens nach 6 s plus 2,5 s je Ton; „Fertig“ und Enter beenden sofort). Ab „Rhythmus und Moll“ gibt es einen Takt Einzähler, das Metronom läuft weiter, und die Aufnahme endet nach dem letzten Takt. Hört Ohrwerk gar nichts, wird nicht abgegeben: Man kann es nochmal versuchen oder die Frage als falsch werten lassen. Die eigene Aufnahme kann man sich nach der Antwort anhören; sie bleibt nur bis zur nächsten Frage im Speicher.
**Begründung:** Frei singen ist für den Anfang entspannter; Einsätze im Takt gehören erst zum Vom-Blatt-Singen mit Rhythmus. Ein stummes Mikrofon soll nicht als Fehler zählen.

### D-099 · 15.12.2026 · Vom Blatt: Schlüssel nach Stimmlage

**Entscheidung:** Liegt die Mitte des Stimmumfangs unter h, steht die Melodie im Bassschlüssel, sonst im Violinschlüssel. Die Unterstimme singt halbe Noten (meist Akkordgrundtöne), das Klavier spielt die Oberstimme dazu; dort warnt der Kopfhörer-Hinweis.
**Begründung:** Tiefe Stimmen lesen in der Praxis im Bassschlüssel; Melodien mit vielen Hilfslinien wären unnötig schwer.

### D-100 · 15.12.2026 · Gesangseinheiten: wenige Fragen, kein Tempo

**Entscheidung:** Gesangsübungen haben keine Hörphase und keine Tempo-Lektionen; das Zeitziel liegt bei 60 Sekunden, es zählt nur die Genauigkeit. Lektionen haben 3–8 Fragen. Die Sing-Einheiten in den Kursen Intervalle (23), Akkorde (16) und Tonstufen (14) brauchen „Einen Ton treffen“ aus dem Kurs „Singen“ (oder den Springen-Test).
**Begründung:** Singen dauert pro Frage länger als Antippen, und unter Zeitdruck singt niemand sauber. Erst wer weiß, wie das Mikrofon funktioniert, soll in anderen Kursen singen müssen.

### D-101 · 15.12.2026 · Singen im Tagestraining abschaltbar

**Entscheidung:** Gesangskarten kommen ins Tagestraining wie alle anderen. Die Einstellung „Singen im Tagestraining“ (Standard: an) nimmt sie heraus, zum Beispiel unterwegs ohne Kopfhörer. Im Testmodus gibt es bei Gesangsfragen den Knopf „Perfekt singen (Test)“.
**Begründung:** Singen gehört zur Wiederholung dazu, aber nicht jede Umgebung erlaubt es. Der Testknopf macht Kurs- und Springen-Tests ohne Mikrofon möglich.

### D-102 · 15.12.2026 · Bestehen: Ergebnis und Tempo getrennt und sichtbar

**Problem:** Am Ende einer Tempo-Lektion (und im Meilenstein „Alle einfachen Intervalle“ mit Zeitziel) stand „Noch nicht ganz“, obwohl die Zusammenfassung „100 %“ zeigte. Langsame richtige Antworten zählten intern nur halb, angezeigt wurde aber die Trefferquote.
**Entscheidung:** Richtig ist immer voll richtig; Teilpunkte gibt es nur noch für knapp falsche Antworten (z. B. 3 von 4 Tönen). In Tempo-Lektionen kommt ein zweites, eigenes Kriterium dazu: Mindestens die Hälfte aller Fragen muss richtig und im Zeitziel beantwortet sein. Die Zusammenfassung zeigt beide Kriterien mit Häkchen („Ergebnis 100 % (nötig: 80 %)“, „Im Zeitziel: 5 von 12 (nötig: 6)“) und sagt bei fehlendem Tempo genau das. Das Zeitziel steht bei jeder Tempo-Frage als Hinweis über der Antwort, Meilensteine mit Zeitziel nennen es vorab, und die Statistik schreibt „alles richtig, Tempo-Ziel noch nicht erreicht“. Angezeigte Prozente werden abgerundet, damit nie „80 %“ neben „nicht bestanden“ steht.
**Begründung:** Wer alles richtig hat, soll sofort sehen, dass nur das Tempo fehlt – und vorher wissen, worauf es ankommt. Zwei klare Kriterien sind leichter zu verstehen als eine verrechnete Punktzahl.

### D-103 · 15.12.2026 · Klaviatur auf dem Handy in Reihen

**Problem:** Auf dem iPhone (hochkant) waren von drei Oktaven nur etwa sieben weiße Tasten zu sehen; der Rest ließ sich nur über einen schmalen Streifen oberhalb der Tasten seitlich scrollen. Gebrauchte Tasten waren so kaum erreichbar.
**Entscheidung:** Die Klaviatur misst ihre Breite. Passt der Umfang nicht mit mindestens 40 px je weißer Taste hinein, bricht sie in zwei bis vier Reihen um: oben die hohen, unten die tiefen Töne, getrennt nur vor C oder F (dort liegt keine schwarze Taste dazwischen), möglichst gleich lang; die erste Taste jeder Reihe trägt ihren Namen. Im Querformat (wenig Höhe) bleibt es bei einer Reihe mit mindestens 30 px je Taste. Nur sehr große Umfänge, die selbst in vier Reihen nicht passen, scrollen wie bisher. Ein E2E-Test prüft am Handy, dass jede Taste ohne seitliches Scrollen im Bild liegt.
**Begründung:** Beim Antworten soll man tippen, nicht suchen. Reihen sind auf schmalen Bildschirmen üblich (Klavier-Apps mit zwei Manualen) und halten die Tasten groß genug für den Finger.

### D-104 · 15.12.2026 · MIDI-Keyboard: Eingabe wie auf dem Bildschirm

**Entscheidung:** Web MIDI wird nur angeboten, wo der Browser es kann (Chrome, Edge, Firefox am Desktop); in Safari und auf dem iPhone fehlt die Karte in den Einstellungen ganz. Nach einmaligem Verbinden verbindet sich Ohrwerk beim Start selbst wieder; das Gerät ist wählbar („alle Eingänge“ als Standard). Gespielte Töne wirken wie Tipps auf die Bildschirmklaviatur (mit Anschlagstärke, wahlweise mit oder ohne Ohrwerk-Klang). Töne, die innerhalb von 60 ms zusammen angeschlagen werden, zählen als Akkord und ersetzen die bisherige Auswahl. Beim Tappen zählt jede Taste als Tap mit dem MIDI-Zeitstempel.
**Begründung:** Ein echtes Keyboard ist für „Nach Gehör spielen“ das natürlichste Werkzeug; es soll ohne eigene Bedienlogik funktionieren. Ein fehlender Knopf ist besser als einer, der in Safari nichts tut.

### D-105 · 15.12.2026 · Zwei Hände statt zweier Übungen pro Einheit

**Entscheidung:** Die Einheiten „Melodie und Akkorde“ und „Lead Sheet nach Gehör“ (KURSE.md: `byEar.melody` + `byEar.chords`) nutzen eine eigene Antwortart von `byEar.melody`: rechte Hand Melodie, linke Hand die Grundtöne der Akkorde, auf zwei Klaviaturen (mit MIDI: alles unter dem Teilungspunkt eine Quinte unter dem Grundton zählt links). Die Melodie muss Ton für Ton stimmen, die Grundtöne nur als Tonname (Oktave egal); bewertet wird der Anteil richtiger Töne beider Hände. Jede Einheit bleibt bei einer Übung.
**Begründung:** So wird genau das geübt, was man am Klavier tut, ohne das Kursmodell (eine Übung pro Einheit) aufzubrechen. Volle Akkorde mit links zu greifen, kommt in „Begleiten“ und „Pop-Folgen“ dran.

### D-106 · 15.12.2026 · Akkorde greifen: jede Lage zählt

**Entscheidung:** Bei `byEar.chords` zählt ein Griff, wenn er genau die Töne des Akkords enthält, egal in welcher Lage oder Umkehrung. Bei Vierklängen müssen Terz und Septime dabei sein (und die Quinte, wenn sie vermindert oder übermäßig ist); Grundton und reine Quinte dürfen fehlen, None und Tredezime dürfen dazu – so zählen auch Jazz-Griffe ohne Grundton. Die Lösung zeigt einen engen Griff ab einer Quarte unter dem Grundton.
**Begründung:** Begleiten heißt den richtigen Klang treffen, nicht eine bestimmte Lage. Pianisten spielen Vierklänge selten vollständig.

### D-107 · 15.12.2026 · Lieder zum Nachspielen: gemeinfrei, selbst gesetzt

**Entscheidung:** 14 gemeinfreie Lieder (Kinder- und Volkslieder, Beethovens „Ode an die Freude“, „Jingle Bells“, „Stille Nacht“, „Greensleeves“, „Drunken Sailor“) sind in C-Dur bzw. a-Moll notiert, mit eigener, schlichter Begleitung aus I, IV, V (bei „Stille Nacht“ auch V7). Unit-Tests prüfen jedes Lied: volle Takte, Umfang, Schluss auf dem Grundton, Begleitung passt auf die betonten Zählzeiten. In Lektionen erklingen die Lieder in wechselnden Tonarten. „Liedanfang“ spielt die erste Phrase, „ganzes Lied“ alles mit Begleitung, „zwei Hände“ die erste Phrase (vier Takte, nur Lieder mit Akkordwechsel darin), im Lead-Sheet-Teil acht Takte.
**Begründung:** Bekannte Melodien machen Spaß und sind das eigentliche Ziel des Kurses; geschützte Songs sind ausgeschlossen. Wechselnde Tonarten verhindern, dass man Tastenfolgen auswendig lernt statt hört.

### D-108 · 15.12.2026 · Transponieren: hören in einer, spielen in anderer Tonart

**Entscheidung:** `byEar.melody` mit „transponieren“ spielt die Melodie in einer Tonart und verlangt sie in einer anderen Tonart aus dem Tonartenkreis der Lektion, in der nächstgelegenen Lage (höchstens eine Quarte tiefer oder einen Tritonus höher). „Nur Referenz“ spielt den Grundakkord der Zieltonart, deren erster Ton markiert ist; „Richtige Antwort“ spielt die Lösung in der Zieltonart.
**Begründung:** So muss man in Stufen denken statt Tasten nachzuahmen – genau die Fähigkeit, die man beim Begleiten von Sängerinnen und Sängern braucht.

### D-109 · 15.12.2026 · Tontechnik: A/B-Vergleich mit Lautheitsausgleich

**Entscheidung:** Alle Tontechnik-Fragen sind A/B-Vergleiche derselben Quelle (rosa Rauschen als 4-Sekunden-Schleife oder ein neu erzeugter Zwei-Takt-Loop aus Schlagzeug, Bass und E-Piano, offline gerendert, Spitze −12 dBFS). Beide Seiten laufen gleichzeitig durch ihre Effektkette; umgeschaltet wird mit 10 ms Überblendung, also ohne Knacksen und ohne Neustart. Zuerst spielt Ohrwerk A, B, A, B (je 2,5 s); ein Druck auf A oder B (Knopf oder Taste) schaltet sofort um und wechselt ins freie Hören (bis 30 s). Das zählt nicht als Wiederholung, solange der Vergleich noch läuft. Bei EQ, Hall, Kompression und Verzerrung wird B vorab offline auf die K-bewertete Lautheit von A gebracht; bei Pegel und Panorama nicht, dort ist der Unterschied die Aufgabe. Hall wird an einem luftigen Loop (kurze Akkorde, keine Hi-Hat) geübt, damit die Fahne in den Pausen hörbar ist; „wie viel“ und „wie lang“ sind Vergleiche zweier verhallter Seiten statt absoluter Urteile.
**Begründung:** Direktes, nahtloses Umschalten ist die Arbeitsweise im Studio und macht kleine Unterschiede (1 dB, leichte Kompression) erst hörbar. Ohne Lautheitsausgleich hört man bei Kompression und Verzerrung nur „lauter“; das wäre geraten statt gehört. Absolute Urteile über Hallmengen hängen zu sehr von der Quelle ab.

### D-110 · 15.12.2026 · Verzerrung und Mix in einer Übung, Terzbänder mit Ausschnitt

**Entscheidung:** Einheit 10 („Verzerrung und Mix“) nutzt `eng.distortion` mit zwei Kartenfamilien: `dist:*` (welche Seite ist verzerrt?) und `fx:*` (welcher der sechs Effekte liegt auf B?). Beim EQ mit Terzbändern stehen höchstens sechs benachbarte Bänder zur Wahl; der Ausschnitt wird pro Frage gezogen, die Lösung liegt an beliebiger Stelle darin. Abgesenkte Terzbänder gibt es als Karten für freies Üben, der Kurs lehrt nur angehobene. Lernheft-Beispiele bekommen die Einstellungen der Einheit, damit „Oktavbänder (Musik)“ das Beispiel am Loop statt am Rauschen spielt.
**Begründung:** Eine Übung pro Einheit hält das Kursmodell einfach. 25 Antwortknöpfe passen auf kein Handy, und ein fester Ausschnitt um die Lösung würde sie verraten. Schmale Absenkungen um 15 dB sind selbst für Profis ein Grenzfall und gehören nicht in einen Lernpfad, der Spaß machen soll.

### D-111 · 18.12.2026 · Prüfungsmodus: zwei Profile, Punkte und Notenschlüssel

**Entscheidung:** Es gibt zwei Aufnahmeprüfungen: „Klassik“ (Intervalle, Akkorde, Umkehrungen, Kadenzen, Rhythmus-, Melodie-, zweistimmiges und Akkorddiktat, Vom-Blatt-Singen) und „Jazz/Pop“ (Intervalle, Jazz-Akkorde, Modi, Akkordfolgen, Zwischendominanten, Swing, Diktate mit chromatischer Melodie und Jazz-Harmonik, Vom-Blatt-Singen). Jeder Teil hat feste Fragenzahl, „Nochmal“-Limit, Zeit pro Frage und Punkte; Diktate geben über 40 % der Punkte. Teilrichtige Diktate geben anteilig Punkte, unbeantwortete Fragen null. Die Note folgt dem Schlüssel der Hochschulen in Drittelnoten: 1,0 ab 95 %, je 5 % eine Stufe, 4,0 ab 50 %, darunter 5,0. Rückmeldung gibt es erst am Ende (mit Lösung und eigener Antwort zum Nachhören), die Zeit läuft für die ganze Prüfung. Vom-Blatt-Singen hat 60 Sekunden Vorbereitungszeit und lässt sich abwählen.
**Begründung:** So fühlt sich die Prüfung wie eine echte Aufnahmeprüfung an: kein Zurück, kein sofortiges „Richtig“, begrenzte Wiederholungen. Teilpunkte bei Diktaten entsprechen der üblichen Bewertung. Singen abwählbar, weil nicht jede Umgebung ein Mikrofon erlaubt.

### D-112 · 18.12.2026 · Kurs „Prüfungsvorbereitung“: Probeläufe, dann Prüfungsbedingungen

**Entscheidung:** Der Kurs hat 10 Einheiten im Abschnitt „Prüfungsreife“ und setzt das Ende von Abschnitt 3 in allen elf Grundkursen voraus. Jede Einheit hat Prüfungslektionen statt normaler Lektionen: zuerst ein Probelauf (Rückmeldung nach jeder Antwort, kein Zeitlimit, eine Wiederholung mehr), dann Lektionen unter Prüfungsbedingungen. Bestanden ist eine Lektion ab 60 % (Note 3,3), damit man mit Reserve in die echte Prüfung geht; liegt das Ergebnis zwischen 50 und 60 %, sagt Ohrwerk, dass es in der echten Prüfung schon gereicht hätte. Diktate gibt es mit vier und acht Takten. Die Generalproben sind je eine komplette Prüfung, aufgeteilt in zwei Hälften zum Vorüben. Prüfungseinheiten haben kein Gold und keinen Springen-Test.
**Begründung:** Erst das Format ohne Druck kennenlernen, dann unter echten Bedingungen üben: So entsteht Sicherheit statt Prüfungsangst. Gold und Springen ergeben bei Prüfungssimulationen keinen Sinn, weil es keine Karten gibt, die sitzen müssen.

### D-113 · 18.12.2026 · Datenbank Version 3: Prüfungen und eigene Übungen

**Entscheidung:** Neue Tabellen `exams` (Ergebnis je Prüfung mit Punkten je Teil, Note, Bedingungen, Kursbezug) und `customExercises` (gespeicherte eigene Übungen). Die Migration von Version 2 legt nur die Tabellen an; Backups enthalten beide Tabellen und werden beim Laden geprüft.
**Begründung:** Prüfungsverlauf und eigene Übungen sollen über Geräte per Backup mitwandern und im Dashboard auswertbar sein.

### D-114 · 18.12.2026 · Einstufungstest: Abschnitt für Abschnitt

**Entscheidung:** Der Einstufungstest prüft einen Kurs ab der aktuellen Einheit Abschnitt für Abschnitt. Jeder Abschnitt ist ein kurzer Springen-Test (2 Fragen je Einheit, 6 bis 10, bei Diktat- und Gesangskursen höchstens so viele wie deren Springen-Test), falsche Fragen kommen nicht wieder, bestanden ab 85 % wie beim Springen. Bestanden heißt: alle Einheiten bis zum Abschnittsende gelten als übersprungen (nicht Gold); danach fragt Ohrwerk, ob es mit dem nächsten Abschnitt weitergehen soll. Beim ersten nicht bestandenen Abschnitt steigt man ein. „Alle Grundkurse nacheinander“ geht die Kurse in der Reihenfolge der Übersicht durch; vor jedem Kurs kann man ihn auslassen oder aufhören. Fortschritt geht nie zurück. Die Fragen legen wie beim Springen neue Karten fürs Tagestraining an.
**Begründung:** Wer schon etwas kann (z. B. Rhythmus als Schlagzeuger), soll nicht bei null anfangen müssen, aber auch nichts überspringen, was nicht sitzt. Abschnitte sind groß genug für eine verlässliche Aussage und klein genug, dass ein Fehlversuch nicht viel kostet. Die Karten sorgen dafür, dass Übersprungenes trotzdem wiederholt wird.

### D-115 · 18.12.2026 · Eigene Übungen aus Kurs-Einheiten

**Entscheidung:** Eigene Übungen werden aus Einheiten beliebiger Kurse zusammengestellt (auch gesperrte, frei üben darf man alles). Gleiche Übungen mit gleichen Einstellungen werden zu einem Teil zusammengefasst; einzelne Karten lassen sich in der Feinauswahl abwählen. Dazu kommen Fragenzahl (10/20/30/50), „Nochmal“-Limit (beliebig, bis 3, einmal), „Falsche wiederholen“, Klangfarben und Lage. Gespeichert werden die Auswahl (zum Bearbeiten) und die fertigen Teile (zum Starten), damit eine Übung auch nach Kursänderungen startbar bleibt. Eigene Übungen zählen für Statistik und Karten-Wiederholung, legen aber keine neuen Karten an und haben kein Bestehen.
**Begründung:** Über 200 Einheiten decken jede Übungsart samt passender Bausteine und Einstellungen ab; ein eigener Editor pro Übungsart (über 60) wäre unübersichtlich und fehleranfällig. Einheiten-Namen sind aus den Kursen vertraut.

### D-116 · 18.12.2026 · Dashboard in vier Reitern

**Entscheidung:** Die Statistikseite hat vier Reiter (Überblick, Kurse, Details, Karten); der gewählte Reiter steht in der Adresse (`?ansicht=…`). Der Wochenrückblick vergleicht die letzten 7 Tage mit den 7 Tagen davor statt Kalenderwochen. Stärken und Schwächen beruhen auf den letzten 20 Versuchen je Karte (ab 5 Versuchen, Grenze 85 %), Wiederholungen innerhalb einer Sitzung zählen nicht. Genauigkeit je Kurs kommt aus den Sitzungen, das Tempo je Kurs aus dem Median der Lektions-Mediane. Reaktionszeit, Verwechslungen und Trefferquote gibt es je Übungsart (Auswahlliste), weil sich Zeiten verschiedener Übungen nicht sinnvoll mischen lassen. Das Verwechslungsraster zeigt die acht am häufigsten beteiligten Karten (Zeile: erklang, Spalte: geantwortet) mit Zahlen in jeder Zelle und einem Farbton in vier Stufen. Timing-Präzision ist der Wochen-Median der Streuung aus getappten Rhythmus-Durchgängen. Alle Diagramme haben eine Reihe, eine Achse und eine aufklappbare Tabelle mit allen Werten.
**Begründung:** Ein gleitender 7-Tage-Vergleich ist an jedem Wochentag fair, ein halber Montag gegen eine volle Vorwoche wäre entmutigend. Die letzten Versuche zeigen den aktuellen Stand statt alter Fehler. Zahlen in den Zellen und Tabellen machen alles ohne Farbe und mit Screenreader lesbar.

### D-117 · 18.12.2026 · Backup zusammenführen und CSV-Export

**Entscheidung:** Beim Laden eines Backups ist „Zusammenführen“ vorgewählt, „Ersetzen“ bleibt als zweite Wahl. Zusammenführen behält alles auf dem Gerät und fügt nur Neues hinzu: Versuche, Sitzungen, Lektionen, Prüfungen, Messungen und Eselsbrücken erkennt Ohrwerk an Zeitpunkt und Inhalt wieder; Verweise auf Sitzungen bekommen die neuen Nummern. Bei Lernkarten gilt der zuletzt wiederholte Stand (FSRS-Zustände lassen sich nicht mischen), beim Fortschritt einer Einheit zählt alles, was auf einem der Geräte bestanden ist (übersprungen nur, wenn sie nirgends richtig gelernt wurde). Tage, die es schon gibt, wachsen um die neu übernommenen Versuche, Sitzungszeiten und Lektionen; ein zweites Einlesen derselben Datei ändert nichts. Einstellungen bleiben beim Zusammenführen unverändert. Beschädigte Zeilen werden verworfen und im Dialog gezählt; Backups älterer Schemas werden wie bisher ergänzt (Karten aus Versuchen, fehlende Tabellen leer). Der CSV-Export schreibt jeden Versuch als Zeile mit Semikolon, Dezimalkomma und BOM (deutsches Excel, Numbers), Klartext-Namen und Kennungen nebeneinander; Zellen, die wie Formeln beginnen, werden entschärft.
**Begründung:** Wer auf iPhone und Mac übt, will beide Stände zusammen sehen, ohne etwas zu verlieren. Ersetzen ist für den Umzug auf ein neues Gerät gedacht. Doppelte Einträge würden Statistik und Wiederholungen verfälschen, deshalb muss Zusammenführen beliebig oft wiederholbar sein.

### D-118 · 19.12.2026 · Kurse gegengelesen: Üben bleibt im Pool der Einheit

**Entscheidung:** Hat eine Einheit einen eigenen Pool, holt „Üben“ bekannte Vergleichskarten nur noch aus diesem Pool. Bisher kamen in „Alle Zwischendominanten“ und „Moll-Farben in Dur“ beim Üben Akkorde dazu, die im Mischen und im Meilenstein gar nicht mehr vorkommen (etwa V/V oder ii neben den Zwischendominanten). Beim Gegenlesen aller 15 Kurse wurden außerdem zehn Lernheft-Texte fachlich präzisiert (u. a. verminderter Septakkord aus drei kleinen Terzen, Auflösung der 5 in drei Schritten, Mollarten von der 5 zur Oktave, Lernhilfen für Intervalle im Notenbild und für Umkehrungen) und Angaben an die tatsächlichen Inhalte angepasst (Ganze Volkslieder: 8–24 Takte). Reihenfolge, Voraussetzungen und Zeitziele blieben unverändert: Sie steigen in jedem Kurs stetig an.
**Begründung:** Üben soll genau das vorbereiten, was Mischen und Meilenstein abfragen. Fremde Antworten machen die Lektion schwerer, ohne etwas für die Einheit zu bringen.


### D-119 · 19.12.2026 · Ladezeit: gemessen, Aufbau bleibt

**Entscheidung:** Der Aufbau der Pakete bleibt, wie er ist. Gemessen wurde die größte sichtbare Darstellung (LCP) der Startseite:

| Profil | LCP |
|---|---|
| Desktop ohne Drosselung | etwa 0,2 s |
| iPhone-ähnlich, WLAN mit 10 Mbit/s | etwa 0,6 s |
| Installiert, aus dem Service Worker, selbst bei 4-fach gebremster CPU und langsamem 4G | etwa 0,4 s |
| Allererster Besuch bei 4-fach gebremster CPU und langsamem 4G (1,6 Mbit/s) | 2,9 s |

Lighthouse meldet:

| Bereich | Desktop | Handy |
|---|---|---|
| Leistung | 99 | 77–80 |
| Barrierefreiheit | 100 | 100 |
| Best Practices | 100 | 100 |
| SEO | 100 | 100 |

Vorher stand SEO bei 91. Das lag nur an der fehlenden `robots.txt`, die jetzt in `public/` liegt. Die Handy-Werte simulieren ein langsames Gerät mit langsamem 4G.

Ein neuer E2E-Test hält die Startseite unter 2 s.

**Begründung:** Den ersten Besuch über langsames Mobilfunknetz bremst die Datenmenge: rund 380 KB gzip, davon allein Kursdaten mit Lernheften und Übungslogik etwa 125 KB. Die Startseite braucht beides für „Weiter lernen“. Die Texte (`strings.de.ts`, etwa 18 KB gzip im Hauptpaket) auszulagern brächte dort weniger als 0,1 s, kostet aber einen Umbau aller Seiten. Jeder weitere Start kommt aus dem Speicher und liegt deutlich unter einer Sekunde.

### D-120 · 19.12.2026 · Handy quer und Screenreader-Stichprobe

**Entscheidung:** Für niedrige Fenster (höchstens 500 px hoch, also vor allem Handys im Querformat) gibt es die Variante `short:`. In Lektionen werden dort Kopf, Abstände und Abspielknopf (56 statt 96 px) kleiner, damit die Eingabe weiter oben beginnt. Die Prüfliste fürs echte iPhone steht in `docs/IPHONE.md`.

Die Screenreader-Stichprobe lief über den Barrierefreiheitsbaum einer Lektion. Dabei wurden zwei Punkte geändert:

- Sichtbare Tastenhinweise (⏎, Leertaste, Enter, ?) sind für Screenreader ausgeblendet. Die Kürzel stehen dafür in `aria-keyshortcuts`.
- Der Zähler im Lektionskopf bleibt während der Rückmeldung bei der beantworteten Frage. Bisher sprang er sofort auf die nächste. Der Fortschrittsbalken liest sich als „3 von 8 beantwortet“.

**Begründung:**

- Im Querformat stand die Klaviatur fast ganz unter dem Rand. Hochkant bleibt alles wie gehabt.
- Ein Knopf „Weiter Return-Symbol“ oder ein Absatz, der nur „Leertaste“ heißt, verwirrt beim Vorlesen.
- „Frage 2 von 8“ über der Rückmeldung zu Frage 1 passt nicht zusammen.

### D-121 · 19.12.2026 · Mehr Freude beim Lernen, ohne Punkte und Pop-ups

**Entscheidung:** Lektionen geben mehr Rückmeldung. Es bleibt bei dem, was die Vorgabe erlaubt: keine Erfahrungspunkte, kein Konfetti-Gewitter, keine Pop-ups.

- **Serie:** Ab drei richtigen Antworten in Folge zeigt die Rückmeldung „N richtig in Folge“ mit Flamme. Bei 5, 10, 20, 30 … gibt es ein kurzes Extra-Lob. Die Zusammenfassung nennt die beste Serie.
- **Rückmelde-Klänge:** Nach jeder Antwort spielt ein kurzer Klang auf dem Bus „Rückmeldungen“: zwei helle Tupfer für richtig, ein weicher, dumpfer für falsch. Eine bestandene Lektion schließt mit vier Tupfern, die heller werden. Alle drei sind gefiltertes Rauschen ohne Tonhöhe; ein Browser-Test prüft das (Klarheit unter 0,5, ein Sinuston liegt über 0,9). In der Prüfung, die erst am Ende auswertet, gibt es keine Klänge. Der vorhandene Lautstärkeregler „Rückmeldungen“ regelt sie, ganz links sind sie aus.
- **Lektionsende:** Beim Bestehen lösen sich einmal ein Ring und zehn Funken vom Abzeichen. Bei reduzierter Bewegung bleiben sie unsichtbar. Bei 100 % steht „Perfekt: alles richtig!“ dabei.
- **Tagesziel:** Die Lektion oder das Tagestraining, das das Tagesziel erreicht, zeigt einen ruhigen Hinweis samt Streak.

**Begründung:**

- Kleine, häufige Bestätigungen machen Üben angenehmer, ohne vom Hören abzulenken.
- Ein tonaler Erfolgsklang wäre nach jeder Frage ein Bezugston. Im Kurs „Absolutes Gehör“ würde er die Übung verraten, in allen anderen Kursen das Tonhöhengedächtnis stören.
- Serie und beste Serie belohnen Konzentration, Punkte würden dagegen Masse belohnen.

### D-122 · 19.12.2026 · Design-Pass: Kurssymbole, Lernpfad, Wochenleiste

**Entscheidung:**

- **Kurssymbole:** Jeder Kurs hat ein eigenes Symbol in einem Fortschrittsring (`CourseBadge`): Intervalle Pfeile auf und ab, Rhythmus eine Trommel, Singen ein Mikrofon und so weiter. Der Ring steht in der Kursliste, im Kopf der Kursseite und in „Weiter lernen“. Er ist nur Schmuck, der Fortschritt steht immer auch als Text daneben.
- **Kursliste:** Kurse, die schon laufen, haben einen violetten Rand und den Knopf „Weiter“. Ab 1280 px Breite stehen die Karten in zwei Spalten, damit die 15 Kurse nicht so weit nach unten reichen.
- **Lernpfad:** Die Einheiten hängen an einer Linie mit Wegpunkten. Abgeschlossene Einheiten haben einen Haken, Gold-Einheiten einen Stern, offene ihre Nummer. Die aktuelle Einheit ist gefüllt und hat einen Lichthof. Gesperrte Karten sind flacher und blasser, damit die offene Einheit heraussticht. Jede offene Karte zeigt einen kleinen Strich je Lektion, bestandene in Grün. Ein Pfeil zeigt, dass sich die Karte aufklappen lässt.
- **Startseite:**
  - „Weiter lernen“ hat einen leichten Verlauf, Kurssymbol und Lektionsstriche.
  - Tagesziel und Streak stehen auch auf dem Handy nebeneinander.
  - Der Streak hat eine Wochenleiste: die letzten sieben Tage, Lerntage mit Flamme. Screenreader hören stattdessen „Lerntage in den letzten 7 Tagen: N“.
  - „So lernst du hier“ und „Als App installieren“ lassen sich aufklappen. Bis zur dritten Lektion sind sie offen, danach zu.

**Begründung:**

- Die Seiten waren richtig, aber gleichförmig: 15 gleiche Kurskarten, 28 gleiche Einheitenkarten.
- Symbole und ein sichtbarer Weg helfen beim Orientieren. Die Wochenleiste belohnt regelmäßiges Üben leise, ohne Pop-up.
- Wer schon lernt, braucht die Einführung nicht mehr ganz oben.
- Alle Farben kommen aus den vorhandenen Tokens. Die Axe-Prüfungen in hell und dunkel laufen weiter.

### D-123 · 19.12.2026 · Prüfrunden und Tiefenprüfung; Handy-Klaviatur bei 9 weißen Tasten

**Entscheidung:**

- **Tiefenprüfung (`npm run e2e:deep`):** Eine zweite Playwright-Konfiguration spielt Lektionen aller 15 Kurse vollständig mit richtigen Antworten durch, am Desktop und auf dem Handy. Sie läuft nicht in der CI, weil sie 30–60 Minuten dauert.
  - Sie meldet: eine richtige Antwort, die als falsch gilt; ein Ergebnis, das trotz nur richtiger Antworten nicht „Bestanden“ ist; Tasten außerhalb des Bildschirms; seitliches Scrollen; Konsolenfehler; Text wie „undefined“ oder „{note}“.
  - Ein zweiter Teil öffnet 19 Seiten hoch- und querkant, hell und dunkel, leer und mit Daten.
  - Steuerung über Umgebungsvariablen: `DEEP_COURSE`, `DEEP_UNIT`, `DEEP_LESSONS` (`first`, `last`, `all`, `ends`), `DEEP_SHARDS`, `DEEP_WAIT`, `DEEP_REPORT`. Der Bericht nennt die Zahl der gespielten Lektionen und Fragen, damit ein leerer Fehlerbericht nicht täuscht.
- **Fehler aus Runde 2, behoben:** Auf dem Handy lag in „Nach Gehör spielen“ (Melodie und Akkorde, Lead Sheet) die Klaviatur der linken Hand teilweise außerhalb des Bildschirms.
  - Ursache: Die Reihenaufteilung (`keyboardRows`) lässt Tasten bis 8 % schmaler werden, damit nicht unnötig eine zweite Reihe entsteht. Die Darstellung einer einzelnen Reihe rechnete aber ohne diese Toleranz.
  - Bei genau 9 weißen Tasten auf 358 px galt die Reihe deshalb als passend, wurde aber 396 px breit gezeichnet. Sie scrollte seitlich, und die tiefsten Tasten waren abgeschnitten.
  - Jetzt nutzen beide dieselbe Regel (`fitsInRow`). Das ergänzt D-103.
  - Den Streifen zum Wischen über einer einzelnen Reihe gibt es nur noch, wenn sie wirklich scrollt. Passt sie, stand dort nur ein zweites Mal die C-Beschriftung, die schon auf der Taste steht (Runde 3).
  - Neue Tests: ein Unit-Test über alle Umfänge und Breiten, dass jede zugelassene Reihe auch passt. Ein E2E-Test prüft im Lead Sheet und in „Melodie und Akkorde“ bei jeder Frage, dass alle Tasten beider Hände sichtbar sind. Er schlägt ohne die Korrektur fehl.
- **Kein Fehler:** „Noch nicht ganz“ in Blitzrunden kommt nur vor, wenn man antwortet, bevor der Klang überhaupt startet. Dann gibt es keine Reaktionszeit, und die Antwort zählt nicht als schnell. Das ist gewollt (D-011, D-102), denn Raten soll das Tempoziel nicht erfüllen.

**Begründung:**

- Die bisherigen E2E-Tests klicken Tasten an. Playwright scrollt sie dabei vorher in den Blick, deshalb fiel der Fehler dort nicht auf.
- Nur wer jede Lektion wirklich einmal spielt, findet Fehler, die von Zufall und Bildschirmbreite abhängen.

### D-124 · 19.12.2026 · Prüfrunde 3: neuer Tag bei offener App, ehrliche Meldung ohne Vorschlag

**Entscheidung:**

- **Neuer Tag bei offener App:** Eine App auf dem Home-Bildschirm bleibt oft über Nacht im Speicher. Bisher zeigte die Startseite am nächsten Morgen noch den Vortag als „heute“: Tagesziel erreicht, falscher Tag in der Wochenleiste, alte Zahl fälliger Karten.
  - Jetzt liefert `useDayKey` den heutigen Tag. Er wechselt um Mitternacht und immer, wenn die App wieder in den Vordergrund kommt (`visibilitychange`, `focus`). Tageskarten, Streak und Tagestraining rechnen dann neu.
  - Ein E2E-Test lässt die Uhr im Browser über Nacht vorlaufen (`page.clock`).
- **„Weiter lernen“ ohne Vorschlag:** Zusatzkurse werden weiter nie empfohlen (KURSE.md 1.3). Die Meldung sagt jetzt aber, was stimmt:
  - Alle Kurse fertig: „Alle Kurse sind geschafft – großartig! …“
  - Nur die Kernkurse fertig: Die offenen Zusatzkurse werden genannt, mit Link zu den Kursen. Vorher stand dort „Alle verfügbaren Lektionen sind geschafft“, obwohl noch drei Kurse offen waren.
  - Kernkurse offen, aber ihre nächste Einheit braucht erst etwas aus einem anderen Kurs: ein Hinweis auf die Kursübersicht.
- **Updates für die Home-Bildschirm-App:** Kommt die App aus dem Hintergrund zurück und ist online, fragt sie nach einer neuen Version, höchstens einmal pro Stunde. Wie bisher erscheint dann der Hinweis „Neue Version“, während einer Lektion erst danach. Vorher prüfte der Browser fast nur beim Neuladen, und eine App, die nur aus dem Hintergrund geholt wird, blieb wochenlang auf dem alten Stand.
- **Tiefenprüfung erweitert:**
  - Jede Zusammenfassung wird gegen ihre eigenen Kriterien geprüft: „Bestanden“ genau dann, wenn „Ergebnis N % (nötig: M %)“ und gegebenenfalls „Im Zeitziel“ erfüllt sind.
  - `DEEP_MODE=wrong-first` beantwortet die erste Frage jeder Lektion absichtlich falsch, passend zur Antwortart: Taste, Akkord, Folge, zwei Hände, Auswahl oder Diktat. Geprüft wird, dass die Antwort als falsch gilt, dass die Rückmeldung keinen kaputten Text zeigt und dass die Lektion sauber endet.
  - Der Bericht zählt Lektionen, geprüfte Kriterien und absichtlich falsche Antworten.
  - Mit nur richtigen Antworten muss das Ergebnis 100 % sein. Teilpunkte („2 von 3 Schritten richtig“) zählen als nicht richtig.
  - `DEEP_SETTINGS` setzt Einstellungen für den Lauf, etwa englische Notennamen, wissenschaftliche Oktaven, kurze Intervallnamen, Solmisation, Funktionstheorie, helles Design und 150 % Schrift. So werden auch Beschriftungen und Platzbedarf abseits der Standardeinstellungen geprüft.
- **Strengere E2E-Prüfung der Rückmeldung:** Die Tests suchten die Überschrift „Richtig“ ohne `exact`. Diese Suche passte auch auf „1 von 2 Schritten richtig“, sodass eine richtige Antwort mit Teilpunkten unbemerkt geblieben wäre. Jetzt prüfen alle Tests genau „Richtig“. Bemerkt hat das der neue Falsch-Modus: Er meldete in den Intervallketten „falsch als richtig gewertet“. Die App wertete dort aber korrekt „1 von 2 Schritten richtig“, nur die Suche war zu locker.
- **Unit-Tests in deutscher Zeit:** Vitest läuft mit `TZ=Europe/Berlin` (über eine gesetzte TZ-Variable änderbar). So prüfen die Tests Sommerzeit und Mitternacht so, wie sie beim Lernen vorkommen. Die ganze Suite lief zusätzlich in Auckland und Los Angeles fehlerfrei.

**Begründung:**

- Beide Fehler fallen nur in bestimmten Lagen auf: am Morgen nach einer offenen Nacht, oder nach Monaten, wenn alle Kernkurse fertig sind. Gerade dann soll die App nichts Falsches sagen, denn Lob für nicht Geschafftes oder ein falsches „alles fertig“ untergräbt das Vertrauen in den Fortschritt.
- Die neuen E2E-Tests schlagen gegen den alten Stand fehl und laufen mit der Korrektur durch.

### D-125 · 19.12.2026 · Große Schrift und schmale Handys: nichts ragt heraus, nichts überdeckt sich

**Ausgangslage:** Die Seitenprüfung mit `DEEP_SETTINGS` (150 % Schrift) fand auf dem Handy im Hochformat zu breite Seiten:

| Seite | Ursache |
|---|---|
| Start | Wochenpunkte der Serie passten nicht in die halbe Karte |
| Kursliste | Lange Kurstitel („Prüfungsvorbereitung“) machten die Spalte breiter als den Bildschirm |
| Kursseite | Lektionstitel liefen unter den Knopf „Starten“/„Wiederholen“, das traf auch 390 px bei normaler Schrift |
| Statistik | Kacheln zu schmal; versteckte Vorlesetexte der Verwechslungstabelle schoben die Seite um 48 px auf |

Eine neue Prüfung meldet zusätzlich Text, der aus seinem Kasten läuft, und Wörter, die ohne Trennung mitten im Wort umbrechen.

**Entscheidung:**

- **Breiten in rem statt fester Spalten.** rem wächst mit der eingestellten Textgröße. Raster und Container-Abfragen schalten deshalb bei großer Schrift von selbst auf weniger Spalten:
  - Kennzahl-Kacheln (`StatGrid`): eine, zwei oder vier Spalten.
  - Tageskarten der Startseite: nebeneinander oder untereinander.
  - Schnellzugriffe.
  - Kurskarten: Titel unter dem Abzeichen, auf allen Karten gleich.
  - Kursseite: Bei sehr wenig Platz entfallen die Pfad-Kreise.
- **Zeilen mit Knöpfen brechen um, statt zu quetschen.** Der Titel bekommt als Mindestbreite sein längstes Wort (`wordBasis`, in `ch`). Passt das nicht neben den Knopf, rutscht der Knopf darunter. Das gilt für:
  - Lektionen, Einstufung, Eselsbrücken und Lernheft-Lieder;
  - Prüfungen und die letzten Lektionen in der Statistik;
  - Karten mit Aktionen.
- **Kursseite auf dem Handy:**
  - Der Zickzack des Lernpfads ist flacher.
  - „Wiederholen“ zeigt unter 19 rem Breite nur das Symbol; der Name bleibt für Screenreader im `aria-label`.
  - Auf dem 430-px-iPhone mit normaler Schrift steht weiter das Wort.
- **Umbruch und Trennung:**
  - `overflow-wrap: break-word` im ganzen Dokument ist das letzte Netz: Ein Wort, das allein nicht in die Zeile passt, bricht um, statt herauszuragen.
  - Automatische Silbentrennung gilt nur für Titel in schmalen Zeilen (Utility `hyphenate`): nur Wörter ab 12 Zeichen, je Teil mindestens 5. Allgemeine Silbentrennung wurde verworfen, weil sie zusammen mit `text-wrap: balance` sogar „Wei-ter lernen“ trennte.
  - Der Kurstitel „Prüfungsvorbereitung“ hat ein weiches Trennzeichen. Der Fenstertitel lässt es weg (`windowTitle`).
- **Scrollbereiche bekommen `position: relative`.** Sonst ragen absolut positionierte Vorlesetexte (`sr-only`) aus dem Bereich und verbreitern die Seite.
- **Knöpfe nie breiter als ihr Platz** (`max-w-full`).

**Prüfung:**

- Neuer E2E-Test „große Schrift (150 %)“ auf Desktop und Handy, mit Daten: keine zu breite Seite, kein Text außerhalb seines Kastens. Er schlägt gegen den alten Stand fehl.
- Die Seitenprüfung läuft auch mit `DEEP_SETTINGS`.
- Eine einmalige Prüfung über 13 Kombinationen aus Breite (320–1440 px) und Schriftgröße (100–150 %) mit allen Kursseiten und allen Statistik-Reitern fand nichts mehr. Geprüft wurden Überbreite, herausragender Text und Wörter, die ohne Trennung umbrechen.

**Begründung:** Große Schrift ist eine Einstellung der App selbst. Wer sie braucht, soll dieselbe App bekommen, nur größer, nicht eine, in der Knöpfe Wörter verdecken oder die Seite seitlich wackelt.

### D-126 · 19.12.2026 · Prozente neben „bestanden“ werden abgerundet, auch in der Statistik

**Anlass:** Die Lektionszusammenfassung und die Prüfungsauswertung runden schon ab. Zwei Stellen in der Statistik rundeten noch kaufmännisch:

- die Zeilen der letzten Prüfungen („Note 4,0 · 50 % der Punkte“ bei 49,6 %, daneben „nicht bestanden“);
- die letzten Lektionen („100 % richtig“, obwohl nicht alles richtig war).

**Entscheidung:** Überall, wo eine Zahl neben bestanden oder nicht bestanden steht, wird abgerundet (`percentDown`). Reine Trefferquoten ohne Grenze bleiben kaufmännisch gerundet.

**Prüfung:**

- Unit-Test für `percent` und `percentDown`.
- Die Tiefenprüfung der Kurse prüft jetzt auch die Prüfungsauswertung der Prüfungsvorbereitung. Mit nur richtigen Antworten muss die volle Punktzahl und die Note 1,0 herauskommen. Bisher wurde dort nur „Bestanden“ geprüft.

**Begründung:** Das ist dieselbe Sorte Widerspruch wie „100 %, aber nicht bestanden“ (D-102). Er soll an keiner Stelle der App vorkommen.

### D-127 · 19.12.2026 · Übersichtlichere Navigation: Suche, Üben-Übersicht, Kursgruppen, Sprungmarken

**Anlass:** Wunsch nach einem übersichtlicheren Design, „sodass man alles findet“. Die Bestandsaufnahme fand:

- **Üben:** Prüfungsmodus, Kontrast-Training, Hörschwelle, Stimmumfang und Eselsbrücken lagen unter einem langen Formular für Intervalle.
- **Lernen:** Auf dem Handy waren es rund 5.000 px große Karten ohne Ordnung.
- **Einstellungen:** eine Spalte von fast 5.000 px ohne Sprungmarken.
- **Startseite:** Die Schnelllinks wiederholten die Navigation (Üben, Statistik, Kurse).
- **Sound-Check und Über Ohrwerk:** kein Weg zurück und keine Markierung in der Navigation.
- **Suche:** Es gab keine.

**Entscheidung:**

- **Suche** (`/#/suche`):
  - Sie findet Seiten und Werkzeuge, alle Kurse, alle Einheiten und alle Einstellungsbereiche.
  - Groß- und Kleinschreibung, Umlaute, ß und weiche Trennstriche spielen keine Rolle. Jedes Wort muss passen.
  - Treffer im Titel zählen mehr als in der Beschreibung. Die Gruppe mit dem besten Treffer steht oben; bei „Akkorde“ ist das der Kurs, nicht der Sound-Check.
  - Ohne Suchwort zeigt sie Vorschläge und alle Bereiche auf einen Blick.
  - Erreichbar über das Suchfeld in der Seitenleiste, die Taste `/` und die Lupe im Seitenkopf auf dem Handy. Der Suchbegriff steht in der Adresse.
- **Üben** ist eine Übersicht in vier Gruppen, je als Linkliste:
  - Gezielt wiederholen (Tagestraining, Kontrast-Training);
  - Frei üben (Intervalle, eigene Übungen);
  - Prüfen und messen (Prüfungsmodus, Hörschwelle, Stimmumfang);
  - Nachschlagen und ausprobieren (Eselsbrücken, Sound-Check).
  - Das Intervall-Formular hat eine eigene Seite (`/#/ueben/intervalle`).
- **Lernen** ordnet die Kurse in vier Gruppen:
  - Hören (die Kernkurse);
  - Wissen und Rhythmus;
  - Anwenden (Nach Gehör, Melodiediktat, Singen, Prüfungsvorbereitung);
  - Zusatzkurse (Absolutes Gehör, Mehrstimmiges Hören, Tontechnisches Hören).
  - Die Karten sind kompakter: Fortschritt und Abschnitt in einer Zeile, die Beschreibung auf zwei Zeilen gekürzt, „Weiter“ beim begonnenen Kurs.
  - Die ganze Karte ist anklickbar. Der Link sitzt auf dem Titel, damit der Vorlesename der Kursname ist.
- **Einstellungen** bekommen Sprungmarken zu allen Bereichen. Am Mac kleben sie oben; der Sprungabstand wird gemessen, weil die Leiste je nach Breite umbricht. `?bereich=` springt direkt hin, so verlinkt die Suche.
- **Rückwege und Markierung:**
  - Alle Unterseiten von Üben, Sound-Check und Über Ohrwerk haben einen Rücklink.
  - Die Navigation markiert Üben auch auf dem Sound-Check und Einstellungen auch auf Über Ohrwerk.
- **Startseite:**
  - Die Schnelllinks führen zu Zielen, die nicht schon in der Navigation stehen: Intervalle üben, Prüfungsmodus, Eselsbrücken, Sound-Check.
  - Die Weiterlernen-Karte beginnt mit ihrer Überschrift statt mit einer Kleinzeile darüber.
- **Bausteine:** neue Linkliste (`LinkList`, `LinkRow`, `ListSection`) und `BackLink`. Sie ersetzen gleich große Kachelraster als Seitenstruktur.

**Prüfung:**

- Unit-Tests für die Suche: Normalisierung, Mindestlänge, Rangfolge, Linkformat, Vollständigkeit des Index, jede Kursgruppe genau einmal.
- Unit-Tests für die Navigationsmarkierung.
- Neue E2E-Tests für die Suche: Taste `/` am Mac, Lupe am Handy, „backup“ führt zu Einstellungen › Daten, Einheit ohne Umlaute finden und öffnen, Vorschläge, kein Treffer.
- Die neuen Seiten sind in der axe-Prüfung (hell und dunkel), in der Prüfung auf Überbreite und in der Prüfung mit 150 % Schrift.
- Fotos auf Handy (430 px) und Mac (1440 px) vor und nach dem Umbau.

**Begründung:** Wer etwas sucht, soll es in höchstens zwei Schritten finden: über die Navigation und eine geordnete Übersicht, oder direkt über die Suche. Gruppen mit Überschrift und einem Satz Erklärung lassen sich schneller überfliegen als gleich große Kacheln. Der Rest des Designs (Farben, Schrift, Karten) bleibt, wie er ist.

### D-128 · 20.12.2026 · Abschnitt 6 „Meisterschaft“: Kurse enden erst bei voller Sicherheit

**Anlass:** Rückmeldung, dass man nach einem abgeschlossenen Kurs noch nicht so gut ist, wie man werden kann, zum Beispiel beim absoluten Gehör. Eine Bestandsaufnahme bestätigte das:

- Die Kurse endeten in Abschnitt 5 mit 85 % im Meilenstein.
- Viele Übungsstufen kamen in keinem Kurs vor, zum Beispiel abgesenkte Terzbänder, Moll-Tonarten mit mehr als vier Vorzeichen, Optionsakkorde bauen, Funktionen in Moll und lange Unterstimmen.
- Klangfarben, Lagen und Tonarten waren oft auf Klavier, mittlere Lage und wenige Vorzeichen beschränkt.

**Entscheidung:**

- **Abschnitt 6 „Meisterschaft“** in allen Kursen außer der Prüfungsvorbereitung. Er kommt nach Abschnitt 5 und endet mit einer **Meisterrunde** (beim absoluten Gehör: Meisterprüfung).
- **Strengere Grenzen** (`src/content/courses/mastery.ts`):
  - Abschnitt 6: 85 % je Lektion und 90 % im Meilenstein;
  - Meisterrunde: 95 %;
  - Meisterrunden mischen alle Klangfarben (Klavier, E-Piano, Orgel, Sinus, Pad), wo die Übung Klangfarben kennt.
- **Umfang:** 264 → 360 Einheiten. Neu je Kurs:
  - Intervalle 28 → 34;
  - Tonhöhe 10 → 20;
  - Absolutes Gehör 12 → 26;
  - Musiklehre 22 → 28;
  - Akkorde 27 → 33;
  - Tonleitern 19 → 24;
  - Tonstufen 21 → 27;
  - Harmonik 27 → 36;
  - Nach Gehör 14 → 20;
  - Rhythmus 26 → 33;
  - Melodiediktat 16 → 21;
  - Singen 15 → 22;
  - Mehrstimmiges Hören 7 → 12;
  - Tontechnisches Hören 10 → 14.
  - Die Einheiten stehen in KURSE.md (Spalte Ph. = **M**).
- **Neue Übungsstufen:**
  - **Absolutes Gehör:** `pitch.absolute` hat neue Arten, nämlich kurze Töne, verstimmte Töne (15–35 Cent), der untere Ton eines Zweiklangs, der Grundton eines Akkords, die Tonart einer Kadenz und der letzte Ton einer Melodie. Neu ist auch `sing.absolute`: einen genannten Ton ohne Vorgabe singen, die Oktave ist egal. Ältere gespeicherte Fragen ohne Art gelten als einzelner Ton.
  - **Intervalle:** Ketten mit 7 und 8 Tönen.
  - **Tonhöhe:**
    - gleich oder anders bis 10 und 5 Cent;
    - Intonation gegen Referenz bis 10 Cent, über Drone bis 3 Cent;
    - Ton finden in zwei weiteren Oktaven und frei: von einem beliebigen Bezugston höchstens eine Oktave entfernt.
  - **Rhythmus:**
    - neue Diktatstufen in 6/8, 9/8 und 12/8;
    - ungerade Takte;
    - eine Meisterstufe mit vier Takten in vielen Taktarten.
  - **Melodiediktat:**
    - alle Tonarten (bis sechs Vorzeichen);
    - Moll mit Chromatik;
    - lange Basslinien;
    - zweistimmig über vier Takte;
    - eine Meisterstufe.
    - Lässt sich in einer Tonart keine chromatische Melodie bauen, würfelt der Generator Tonart, Takt und Form neu; der letzte Versuch geht ohne Chromatik. Vorher scheiterte die Meisterstufe in etwa 4 % der Fälle.
  - **Singen:**
    - Vom Blatt in allen Tonarten und auf Meisterniveau (acht Takte, Chromatik, Sprünge bis zur Oktave, 6/8);
    - die Unterstimme über acht Takte;
    - Akkordtöne aus vermindertem und übermäßigem Dreiklang, großem Sept-, Mollsept- und halbvermindertem Septakkord.
    - Der Vom-Blatt-Generator fängt gescheiterte chromatische Versuche ab, statt abzubrechen.
  - **Mehrstimmiges Hören:** zweistimmige Sätze mit sechs Bewegungen.
- **Jede Übungsstufe kommt vor:**
  - Musiklehre, Mehrstimmiges Hören und Tontechnisches Hören lehren jetzt alle Karten ihrer Übungen. Für die Tontechnik ersetzt das die Ausnahme aus D-110: Abgesenkte Terzbänder haben jetzt eine eigene Einheit.
  - Ein Test prüft das.

**Nebenbei gefundene Fehler:**

- **Falscher oder fehlender Ton (Tonleitern):** Die Frage nannte die Tonleiter nicht. Bei Modi war deshalb unklar, welcher Ton falsch ist. Jetzt steht die gemeinte Tonleiter in der Frage.
- **Ähnlichkeit zweistimmiger Sätze:** Mit sechs Bewegungen wäre sie negativ geworden; jetzt ist sie mindestens 0,1.
- **Lernheft-Texte geprüft und korrigiert:**
  - VI und iv in Moll;
  - Tempo-Gedächtnis: 5 %, nicht 2 BPM;
  - Kreuz oder Auflösungszeichen beim Leitton in Moll;
  - kleine Sexte abwärts;
  - Sprungweite in der Meisterstufe.

**Prüfung:**

- Kurstests mit den neuen Einheitenlisten.
- Ein neuer Test für alle Kurse prüft: Abschnitt 6 steht am Ende, die Meisterrunde zuletzt, 95 % in der Meisterrunde, mindestens 85 % / 90 % davor.
- Jede Einheit liefert 200 lösbare Fragen je Lektion. Das Zeitlimit dafür ist 30 s, weil achttaktige Melodien länger brauchen.
- Proben über viele Zufallswerte: neue Diktat- und Vom-Blatt-Stufen scheitern nie und liegen immer im Stimmumfang.

**Begründung:** Wer einen Kurs abschließt, soll das Thema wirklich können: in jeder Tonart, Lage und Klangfarbe, auch bei feinen Unterschieden und unter Zeitdruck. Alle bisherigen Einheiten bleiben erhalten; gespeicherter Fortschritt hängt an ihren Kennungen und bleibt gültig. Wer einen Kurs schon abgeschlossen hatte, macht mit den neuen Einheiten am Ende weiter. Eingeschobene Einheiten (beim absoluten Gehör „Weiße Tasten in drei Oktaven“) sind als „neu“ markiert.

### D-129 · 20.12.2026 · Gesamtprüfung nach der Meisterschaft: Bindebögen, Unterstimme am Handy, Lernheft-Fakten

**Anlass:** Nach D-128 wurde die ganze App noch einmal durchgesehen: alle 96 Lernhefte aus Abschnitt 6 gelesen, die neuen Lektionen am Handy (390 px) und am Mac (1440 px) fotografiert und die Tiefenprüfung über alle neuen Einheiten laufen gelassen.

**Gefundene und behobene Fehler:**

- **Bindebögen auf den Rhythmus-Bausteinen fehlten:** Ein Bogen wurde nur gezeichnet, wenn eine nächste Note folgte. Auf den Knöpfen sah deshalb „Viertel übergebunden“ genau aus wie „Viertel“. Dasselbe galt für „zwei Achtel, die zweite übergebunden“ und „punktierte Viertel übergebunden“. In der Einheit „Überbindungen“ und in jedem Diktat mit Bindebögen konnte man die Knöpfe nur raten. Jetzt bekommt eine übergebundene Note ohne Folgenote einen kurzen offenen Bogen (VexFlow „laissez vibrer“). Das gilt auch für den letzten Baustein eines angefangenen Diktats. Ein Browser-Test prüft beide Fälle.
- **Zweistimmiges Diktat über vier Takte: Unterstimme am Handy nicht eingebbar.** Die Unterstimme liegt eine Oktave unter dem Grundton der Oberstimme und bis zu fünf Stufen darüber. Bei hohem Grundton (d²) reichte sie bis a¹. Die Klaviatur der Eingabe zeigt im Bassschlüssel aber nur C bis g¹. Am Handy (feste Ausschnitte) ließ sich der Ton gar nicht eingeben; die Tiefenprüfung am Handy hat das gefunden. Jetzt:
  - Der Ausschnitt der Klaviatur je Schlüssel steht als `DICTATION_KEYBOARD` an einer Stelle. Die Eingabe und der Generator nutzen ihn beide.
  - `generateLowerVoice` nimmt einen erlaubten Umfang und wählt nur Töne darin.
  - Ein Test erzeugt für jede Diktatstufe 300 Diktate und prüft, dass jeder Ton jeder Stimme auf der Klaviatur liegt. Eine Probe über 3000 Diktate je zweistimmiger Stufe ergab keinen Fehlschlag beim Erzeugen; die Unterstimme liegt jetzt zwischen D und g¹.
  - Die anderen Klaviatur-Eingaben (Nach Gehör, Akkorde greifen, Intervalle spielen, Ton finden) berechnen ihren Ausschnitt aus den Tönen der Frage und waren nicht betroffen.
- **Lernheft-Fakten:**
  - Polyrhythmen tappen: „Pass the golden butter“ ist der Merksatz für 4:3, nicht für 3:2. Für 3:2 gilt „Nicht so schwie-rig“, wie in Einheit 23.
  - Modulation: Statt „die Subdominante braucht ein ♭“ heißt es jetzt: In der Dominante kommt ein erhöhter Ton dazu, in der Subdominante ein erniedrigter.
  - Lokrisch ist eindeutig „phrygisch mit verminderter Quinte“.
  - Grundton bei Bs: Die Ausnahme F-Dur (nur ein B) ist genannt.
  - Satz in allen Klangfarben: klarere Erklärung, warum Orgel, Sinus und Pad schwerer sind.
- **Einstufungstest (E2E):** erwartet „von 6 Abschnitten“.

**Kein Fehler, aber dokumentiert:** Mit `DEEP_WAIT` unter 400 ms antwortet die Tiefenprüfung, bevor die Lektion abspielt (sie startet nach 350 ms). Eine Antwort vor dem Hören zählt richtigerweise nicht als schnell, also bestehen Blitz-Meilensteine dann nicht. Mit 600 ms bestehen sie. Der Hinweis steht jetzt in der Tiefenprüfung.

**Prüfung:**

- Tiefenprüfung am Mac über alle 80 neuen und geänderten Einheiten (erste und letzte Lektion), dazu alle Seiten in hell und dunkel: 51 von 53 bestanden. Die zwei anderen sind die erklärten Blitz-Meilensteine; mit 600 ms bestehen sie.
- Tiefenprüfung am Handy mit absichtlich falscher erster Antwort über die Meisterrunden und die 20 eingabereichsten neuen Einheiten: 52 von 53 bestanden. Der eine Fehlschlag war die Unterstimme oben. Nach der Korrektur bestehen alle acht Lektionen von „Zweistimmig: vier Takte“ und der Meisterrunde am Handy.
- Fotos der neuen Lektionen am Handy und am Mac: kein seitliches Überlaufen, keine Konsolenfehler.

### D-130 · 21.12.2026 · Tagestraining: kurze Häppchen, „Heute dabei“ und Themen herausnehmen

**Anlass:** Im Tagestraining kam dieselbe Art Frage bis zu acht Mal hintereinander, z. B. „Welcher Notenwert ist das?“. Außerdem soll nicht alles aus den Lektionen auch im Tagestraining abgefragt werden; Notenwerte und Pausen zum Beispiel gar nicht. Rückfragen ergaben:

- Auswahl über einen Schalter pro Kurs **und** einen Knopf direkt in der Frage;
- standardmäßig nur Notenwerte und Pausen draußen;
- kurze Häppchen mit viel Abwechslung;
- Auswahl beim Start des Trainings, gespeichert.

**Entscheidung:**

- **Kurze Häppchen:** höchstens 4 Fragen am Stück zum selben Thema (vorher Blöcke von 4–8). Ein Thema ist eine Übungsart, z. B. „Intervalle bestimmen“ oder „Notenwerte und Pausen“. Zwei Blöcke desselben Themas folgen nie aufeinander, solange es rechnerisch geht. Geht es nicht (ein Thema hat mehr Blöcke als alle anderen zusammen), werden seine Blöcke gleichmäßig verteilt. Die sechs Fragen zum stärksten Verwechslungspaar kommen in zwei Häppchen zu je drei.
- **Kein Thema füllt das Training:** Jedes Thema bekommt höchstens ein Viertel der Zeit, bei zwei oder drei Themen die Hälfte bzw. ein Drittel. Erst wenn die anderen Themen nichts mehr hergeben, darf eins die restliche Zeit füllen. Sonst würde das Training bei wenigen Themen unnötig kurz.
- **Startbildschirm:** Statt sofort loszulegen, zeigt das Tagestraining zuerst die Zahl der Fragen, die Dauer und die Aufteilung, dazu „Heute dabei“ mit allen Kursen, die Lernkarten haben. Über „Anpassen“ gibt es einen Schalter pro Kurs. Die Auswahl wird gespeichert (`dailyExcludedCourses`), der Plan rechnet sofort neu. Ist nichts ausgewählt, lässt sich nicht starten; die Schalter sind dann gleich offen.
- **Knopf in der Frage:** Unter jeder Frage im Tagestraining steht „‚Thema‘ nicht mehr im Tagestraining“. Er nimmt nur dieses Thema heraus, nicht den ganzen Kurs: die offene Frage und alle späteren Fragen des Themas fallen weg. Das Thema wird gespeichert (`dailyExcludedTopics`). Ein Hinweis mit „Rückgängig“ bleibt bis zur nächsten Antwort stehen; Rückgängig holt die Fragen zurück. Herausgenommene Themen stehen auf dem Startbildschirm unter „Nicht im Tagestraining“ und lassen sich dort wieder aufnehmen.
- **Standard:** „Notenwerte und Pausen“ (`theory.rhythm`, so heißt die Übungsart jetzt überall) ist von Anfang an draußen, auch für alle, die schon Einstellungen haben (Einstellungen Version 11). Wer es wieder aufnimmt, behält das.
- Die Startseite zählt „fällig“ und „Lernkarten“ nur für Karten, die nach der Auswahl ins Tagestraining kommen.

**Technik:** `planDaily` plant in zwei Durchgängen: erst mit Themen-Deckel, dann ohne für die Restzeit. `interleaveBlocks` wählt das nächste Thema gewichtet zufällig und erzwingt das große Thema, wenn es sonst später zweimal hintereinander käme. `dropExercise` im Sitzungs-Runner nimmt offene Fragen einer Übung heraus und kürzt die geplante Reihenfolge. `buildDailyTraining` plant aus einmal geladenen Karten, damit die Schalter ohne Neuladen wirken.

**Prüfung:**

- Unit-Tests für Blockgrößen, die Mischung über 300 Zufallsfälle, den Themen-Deckel, das Auffüllen bei wenigen Themen, die Auswahl nach Kursen und Themen, das Herausnehmen in der Sitzung und die Einstellungen samt Übernahme alter Daten.
- Eine Probe mit 163 echten Karten aus fünf Kursen (Musiklehre mit 132 davon): 75 Fragen, längster Lauf 4, kein Thema über 18 Fragen.
- E2E am Mac und am Handy: Kurs abwählen, neu laden (gespeichert), alles abwählen (Start gesperrt), in der Frage herausnehmen, rückgängig, wirklich herausnehmen, nächste Runde, wieder aufnehmen; Barrierefreiheit geprüft.

### D-131 · 21.12.2026 · Neues Design „Klangfiguren“

**Anlass:** Das Design gefiel noch nicht. Auf Rückfrage störten: überall gleiche Kästen, es fühlt sich nicht nach Musik an, die Fragen wirken langweilig. Bloß nicht: kindisch oder comichaft, nüchtern wie ein Amt, unruhig und bunt, schwerer lesbar. Bleiben muss nur „Dunkel als Standard“. Geübt wird abends am iPhone, unterwegs und gemischt am Mac.

**Richtungswahl:** Sieben Bildwelten standen zur Wahl: Urtext-Notensatz, Plattenhüllen im ECM-Stil, Konzertprogramm, Klangfiguren (Chladni), Proberaum-Setlist, visuelle Musik (Fischinger/Kandinsky), Philharmonie Scharoun. Das Auswahlverfahren des Design-Werkzeugs zog Platz 4, die Klangfiguren. Die Vergleichsbilder des Werkzeugs ließen sich aus der Cloud-Umgebung nicht laden (Server gesperrt). Darum lief die Wahl ohne Gegenvorschläge und ohne Qualitäts-Tafeln. Nicht gewählt wurden die „Nachtausgabe“ (Notenheft-Blau mit Serifenschrift, wirkt aber vertraut redaktionell) und der vertraute Standard-App-Look.

**Entscheidung:**

- **Welt:** Ernst Chladnis Klangfiguren. Sand auf einer schwingenden Platte sammelt sich auf den Knotenlinien. Die App ist diese Platte bei Nacht: dunkler Grünspan-Schiefer als Grund, Sand-weiße Schrift, Messing als einzige Akzentfarbe für Handlung und Fortschritt. Hell ist dieselbe Platte bei Tag. Richtig/Falsch bleiben Blaugrün/Zinnober (Okabe-Ito) mit Icon und Wort.
- **Schrift:** Schibsted Grotesk (OFL-1.1, selbst gehostet über `@fontsource-variable/schibsted-grotesk`, rund 68 KB für Latein und Latein erweitert, offline im Cache), fette Überschriften, Tabellenziffern.
- **Die Platte (`SoundPlate`):** Jede Frage spielt auf einer runden Platte, der Abspielknopf ist das Messing-Medaillon in der Mitte. Während der Ton läuft, zittert der Sand los. Nach der Antwort legt er sich in rund 950 ms in die Figur der richtigen Antwort, bei reduzierter Bewegung sofort. Auf der Startseite zeigt die Platte die Figur des Tages, so weit gefüllt wie das Tagesziel. Am Lektionsende ist die Figur ganz (bestanden) oder halb fertig.
- **Figuren (`chladni.ts`):** Die Figuren werden aus `cos(nπx)cos(mπy) ± cos(mπx)cos(nπy)` berechnet, die Knotenlinien per Marching Squares als SVG. Jede Antwort einer Frage bekommt ihre eigene, gut unterscheidbare Figur (`choiceModes`, zwölf ausgesuchte Formen zuerst). Dieselbe Figur erscheint nach der Antwort auf der Platte. Die Einheiten im Kurspfad zeigen ihre Figur aus Sandkörnern, von Einheit zu Einheit reicher.
- **Aufbau:** Offene Abschnitte und Listen mit Haarlinien statt Kästen. Flächen gibt es nur noch für Dinge, die man anfasst: Antwortknöpfe, die Platte, Hauptknöpfe, Einstellungsgruppen, die aufgeklappte Einheit. Knöpfe, Chips und Navigation sind rund. Keine Überzeilen über Überschriften, kein Konfetti, keine Punkte.
- **Kleinigkeiten:** Auswahl-Segmente brechen am Handy gleichmäßig zwei pro Zeile um statt mit einem einzelnen Nachzügler. Textauswahl, Einfügemarke, Scrollbalken und Formular-Akzent sind in den Designfarben. Das Lernheft liest sich als Text mit Hörbeispielen als runde Knöpfe.
- `DESIGN.md` beschreibt das System mit allen Werten, `.impeccable/design.json` ist die maschinenlesbare Fassung, `PRODUCT.md` den Produktrahmen.

**Prüfung:**

- Kontrast-Unit-Tests für alle neuen Farbpaare (Schrift auf Rail und Platte, Sand auf Platte und Fläche) in beiden Designs.
- Unit-Tests für die Figuren: Reihenfolge, Knotenlinien, verschiedene Figuren je Frage, Sand bleibt auf der Platte, Absetzen senkt die Schwingung.
- Bilder am Handy (390 px) und am Mac (1440 px) von Start, Kurs, Frage, Rückmeldung, Lektionsende, Üben, Statistik, Einstellungen, Lernheft und Suche, hell und dunkel.
- Abschlussprüfung nach der Checkliste des Design-Werkzeugs in zwei Runden. Der dafür vorgesehene Prüf-Agent war hier nicht verfügbar, die Prüfung lief deshalb im selben Durchgang. Funde: Antwortfiguren am Handy kaum zu unterscheiden, Tagesplatte am Handy zu klein; beide behoben. Der Detektor meldete keine Befunde.
- `npm run check` grün; alle 166 E2E-Tests grün. Dabei fielen drei Punkte auf, die behoben sind: Kontrast der aktiven Suche im hellen Design, Überlauf der Tagesplatte bei 150 % Schrift, ein Test, der noch die alte Rahmenfarbe prüfte.

### D-132 · 22.12.2026 · Rundgang durch die ganze App

**Anlass:** „Gehe die App durch und verbessere alles, was es zu verbessern gibt.“

**Vorgehen:** Jede Seite und jede Antwortart am Handy (390 px) und am Mac (1440 px) fotografiert, dunkel und hell, mit Fortschritt und freigeschalteten Einheiten. Dazu eine automatische Suche nach zu breiten Inhalten bei 390 px, 320 px und 150 % Schrift.

**Gefunden und geändert:**

- **Antworten gingen verloren, wenn eine Lernkarte kaputt war.** Eine Karte mit ungültigem Gedächtniszustand (etwa Schwierigkeit 0 aus einer bearbeiteten Sicherung) ließ FSRS abbrechen. Dann wurde der ganze Versuch nicht gespeichert, und die Statistik zeigte „0 Fragen“. Jetzt begrenzt `srs.ts` solche Werte auf den gültigen Bereich. Schlägt das Aktualisieren der Karte trotzdem fehl, bleibt der Versuch samt Tageszahlen gespeichert. Fehler beim Speichern landen in der Konsole statt still verschluckt zu werden.
- **Tabellenziffern im Fließtext.** In Schibsted Grotesk machen Tabellenziffern auch Doppelpunkt, Komma und Punkt so breit wie eine Ziffer. Das ergab „Abschnitt 1 : Erste Schritte“, „Version 0 . 1 . 0“ und „22 . 12 .“. Tabellenziffern gelten jetzt nur noch für Uhren, Live-Werte und Tabellenspalten.
- **Prüfungsablauf am Handy abgeschnitten.** Die fünfspaltige Tabelle war breiter als das Handy, die Spalte „Punkte“ war nur durch seitliches Wischen zu sehen. In schmalen Flächen erscheint der Ablauf jetzt als Liste („10 Fragen · 1× nochmal · 3 min“, Punkte rechts), ab 24 rem als Tabelle (Container-Abfrage, wächst mit der Schriftgröße).
- **Kontrast-Training ohne Paar** zeigte eine Fehlermeldung. Jetzt erscheinen dort die aktuellen Verwechslungen zur Auswahl. Der Rückweg hieß fälschlich „Einstellungen ändern“ und heißt jetzt „Zum Üben“.
- **Antwortraster mit Nachzüglern.** 4 Antworten standen als 3 + 1, die 7 Notennamen als 3 + 3 + 1. Am Mac brachen „große Sekunde“ und Ähnliches in zwei Zeilen um. Das neue `answer-grid` füllt die Reihen gleichmäßig (2 × 2, 4 + 3) und setzt eine kürzere letzte Reihe in die Mitte. Wie viele Spalten es höchstens gibt, richtet sich am Handy nach dem längsten Wort und auf breiten Schirmen nach der ganzen Beschriftung. Dasselbe gilt für die Felder bei Folgen („Akkord 1–4“ jetzt in einer Reihe).
- **Gesperrter Hauptknopf** sah als halb durchsichtiges Messing trüb braun aus. Jetzt ist er eine ruhige Fläche und leuchtet erst, wenn die Antwort vollständig ist.
- **Vorgegebener Ton auf der Klaviatur** war noch violett aus dem alten Design. Jetzt ist er Patina-Blau aus der Welt der Klangplatte.
- **Statistik-Reiter** passten bei 320 px nicht ganz. Sie sind jetzt enger gesetzt, und der gewählte Reiter bleibt sichtbar, wenn die Leiste scrollt (große Schrift, Link auf `?ansicht=karten`).
- **Einstufungstest und Prüfungsmodus** wirkten mit lauter Kästen schwer. Erklärungen, Kurslisten, Ablauf und Verlauf stehen jetzt in offenen Abschnitten mit Haarlinie wie im Lernheft. Kästen bleiben nur, wo man etwas einstellt oder startet.

**Bewusst gelassen:** Die Startseite zeigt Begrüßung und „So lernst du hier“ bis zur dritten Lektion (gewollt für den Einstieg). „Tempo –“ am Lektionsende erschien nur bei den Klicks in null Sekunden der Testläufe.

**Prüfung:** Unit-Tests für das gleichmäßige Raster. Die Suche nach zu breiten Inhalten meldet nur noch die scrollbare Reiterleiste bei 150 % Schrift (gewollt). Kontrollbilder am Handy (390 und 430 px) und am Mac. Der E2E-Test zum Prüfungsablauf prüft am Handy die Liste und am Mac die Tabelle.

### D-133 · 22.12.2026 · Nachtkonzert: die Platte als echtes Ding, die App als Raum

**Anlass:** „Jetzt nochmal alles schöner machen und krass, also auf extremem Niveau.“ Gewählt wurden „Echt und musiksynchron“ für die Klangplatte und „Nachtkonzert überall“ für die ganze App.

**Entscheidung:**

- **Die Platte ist ein Gegenstand.** Gedrehtes Metall mit Drehrillen, leichter Patina, Glanz in zwei Keilen und einer hellen Kante, alles von einer Lampe oben links beleuchtet (−118°). Der Sand liegt als Körner in drei Tönen mit eigenem Schatten. Hüpft ein Korn, wandert sein Schatten. In der Mitte sitzt ein Messing-Medaillon mit Gravurring und Drehspuren als Abspielknopf. Gezeichnet wird auf einem Canvas ohne neue Bibliothek (`plate-sim.ts` für die Physik, `plate-paint.ts` fürs Malen). Die festen Schichten werden einmal je Größe und Design gemalt, die Schleife läuft nur, solange sich etwas bewegt.
- **Musiksynchron.** Jeder Toneinsatz schickt eine Welle von der Mitte durch den Sand, genau dann, wenn er zu hören ist (Einsätze aus `PlaybackHandle.notes`, Zeit aus `engine.heardTime`). Das Medaillon wird im selben Moment angeschlagen.
- **Keine Welle verrät die Antwort** (`plate-waves.ts`). Ohne Wellen: Rhythmus (die Einsätze wären die Lösung), Melodiediktat und Tontechnik. Nur der erste Anschlag: Akkorde, Tonleiter-Arten, Harmonik, Mehrstimmiges und Akkorde nach Gehör (gestrummte Töne würden die Stimmenzahl verraten). Alle Einsätze, wo die Zahl der Töne ohnehin bekannt ist: Intervalle, Tonhöhen, Tonstufen und Ähnliches.
- **Nach der Antwort** rauscht der Sand in 1150 ms in die Figur der richtigen Antwort. Gleichzeitig zeichnet sich dieselbe Figur in feinen blaugrünen Linien auf dem richtigen Knopf, hinter Häkchen und Wort. Bei der nächsten Frage übernimmt die neue Platte den liegenden Sand (`carry`), und er springt in 620 ms aus der Figur zurück ins lose Streubild, während schon der erste Ton erklingt.
- **Sparsam zeichnen.** Jede Frage baut ihre Platte neu auf. Metall, Medaillon und Körner werden aber nur einmal je Größe und Farbschema gemalt und dann wiederverwendet. Die Körner werden als ImageBitmap gestempelt, das ist in Chromium rund ein Fünftel schneller. Im Ruhezustand läuft keine Bildschleife (gemessen: 0 Bilder pro Sekunde).
- **Nachtkonzert.** Hinter jeder Seite liegen warmes Lampenlicht von oben, ein tieferer Grund unten und feines Sandkorn (ein SVG-Rauschen, fest stehend, ohne Mischmodi, damit das iPhone beim Scrollen nichts rechnen muss). Lernen, Üben, Statistik und Einstellungen haben je ihre eigene große Klangfigur im Kopf, aus Sandpunkten, vom Rand angeschnitten. Sie rieselt beim Öffnen von der Mitte aus ein.
- **Seitenwechsel** über Reacts `<ViewTransition>` (React 19.3). React Router hat seine eigenen Übergangs-Funktionen in Version 8 zugunsten davon abgekündigt. Vorwärts weicht die alte Seite zurück und die neue steigt auf. Zurück oder eine Ebene hinauf sinkt die alte, und die neue taucht auf. Die Richtung kommt aus `page-transitions.ts`. Öffnet man einen Kurs, fliegen Abzeichen und Titel aus der Zeile in den Kopf der Kursseite und beim Zurückgehen wieder hinein. Navigation und Hintergrund stehen still, nur die Markierung des aktiven Punkts gleitet zum neuen Punkt (`use-glide.ts`). Damit die Kursseite schon beim ersten Zeichnen fertig ist, merkt sich `useProgress` den letzten Stand.
- **Bewusst ohne Übergang:** Weiterleitungen und das Zurück des Browsers. Bei Letzterem schreibt React die Seite absichtlich sofort, damit die Scrollposition stimmt, und Safari animiert die Wischgeste ohnehin selbst. Die Zurück-Links der App animieren.
- **Startseite.** Um die Tagesplatte liegt eine gravierte Skala (`PlateDial`, 60 Striche). Lange Striche teilen das Tagesziel, das Geschaffte leuchtet messingfarben auf, im Takt des Sandes. Die Woche ist eine Reihe kleiner Platten: An jedem Lerntag liegt die Figur dieses Tages darin, heute trägt einen Messingring. Das ersetzt die Flammen-Punkte.
- **Lektionsende als Finale.** Größere Platte, dieselbe Skala füllt sich bis zum Ergebnis, ein langer Strich markiert die Bestehensgrenze (blaugrün, sobald erreicht). Die Prozentzahl zählt mit, Screenreader hören gleich den Endwert. Dann kommt das Siegel, neue Inhalte erscheinen nacheinander. Kein Konfetti.
- **Ruhig bleiben:** Alles bewegt sich nur auf eine Handlung hin. Bei „Bewegung reduzieren“ steht jeder Endzustand sofort da, auch ohne Verzögerungen (die globale Regel setzt jetzt auch `animation-delay` und `transition-delay` auf 0) und ohne Seitenübergänge.

**Prüfung:**

- Unit-Tests für die Sand-Physik (Welle, Absetzen, Anteil, Lockern, Summen, alles bleibt auf der Platte), die Wellen-Regeln und Einsätze sowie die Richtung der Seitenwechsel. Kontrast-Tests für Schrift unter Lampenlicht und Grund.
- Bilder am Handy (430 px) und am Mac (1440 px), dunkel und hell: Platte in Ruhe, beim Klingen und nach der Antwort, Startseite mit Skala und Wochenplatten, Lektionsende bestanden und nicht bestanden, Hauptseiten mit Figuren. Seitenwechsel als verlangsamte Bildfolge (Kurs öffnen, Zurück-Link, Reiterwechsel). „Bewegung reduzieren“ geprüft: Skala, Siegel und Zahl stehen sofort, kein Übergang.
- Zeitvergleich alt gegen neu mit denselben 66 E2E-Tests: Die neue Fassung braucht im Testbrowser ohne Grafikkarte rund ein Drittel länger, vor allem weil pro Bild über 2000 Sandkörner per Software gezeichnet werden. Im selben Browser hält die Platte trotzdem 50–60 Bilder pro Sekunde, auf echten Geräten zeichnet die Grafikkarte. Damit der Server-Check nicht an seine Grenze stößt, darf der Prüf-Job jetzt 30 statt 20 Minuten laufen (bisher brauchte er rund 14).
- `npm run check` grün, alle E2E-Tests grün.

### D-134 · 23.12.2026 · Lernen mit Schwung: das Gefühl von Duolingo, im eigenen Design

**Anlass:** „Die App braucht das Feeling von Duolingo, ohne das Design zu übernehmen. Übernimm einfach das, was das Feeling erzeugt, aber unser Design jetzt ist schon ganz gut.“

**Was das Gefühl erzeugt** (und was davon passt): ein fester Rhythmus aus Antwort, Prüfen und Weiter, immer an derselben Stelle. Sofortige Rückmeldung, die man hört, sieht und am Handy spürt. Tasten, die nachgeben. Lob, das sich nicht wiederholt. Eine sichtbare Serie, die einen kleinen eigenen Moment bekommt. Ein Pfad, der zeigt, wo es weitergeht. Bewusst **nicht** übernommen werden Punkte (XP), Herzen, Ligen und Ranglisten. Sie widersprechen der Vorgabe „leise Motivation“ (D-029), und Herzen würden das Üben bestrafen. XP oder Tagesaufgaben lassen sich später ergänzen, wenn das gewünscht ist.

**Entscheidung:**

- **Lektionsrhythmus.** Am Handy liegt „Prüfen“ in einer festen Leiste unten in der Daumenzone. Nach der Antwort gleitet an genau dieser Stelle das Rückmeldeblatt hoch (420 ms mit leichtem Nachfedern), mit „Weiter“ am selben Platz. Das Blatt ist für richtig blaugrün und für falsch zinnoberrot getönt (`--sheet-right`/`--sheet-wrong` über der Fläche, beide im Kontrasttest). Damit nichts verdeckt wird, hält ein Platzhalter den Inhalt darüber erreichbar. Liegt die Antwort unter dem Blatt (etwa die Klaviatur), rollt die Seite sie einmal ins Bild. Am Mac sitzen Blatt und Knopf im Fluss unter der Antwort und blenden nur sanft ein, weil eine feste Leiste dort die Klaviatur verdeckte.
- **Hören, sehen, spüren.** Die Rückmeldeklänge bleiben ohne Tonhöhe (D-018/D-121: Ein Ton würde das Gehör für die nächste Frage verfälschen). Sie sind jetzt aber rhythmisch gebaut wie eine kleine Schlagzeugfigur: richtig ein heller Doppelschlag, falsch zwei dumpfe Schläge, ab drei richtigen in Folge ein Dreier-Wirbel, am Lektionsende ein kurzer Wirbel mit Becken. Dazu kommt Vibration (`haptics.ts`): `navigator.vibrate` auf Android und auf dem iPhone ab iOS 18 der Trick mit dem versteckten Schalter, der ein kurzes Antippen auslöst. Abschaltbar unter Einstellungen › Klang › Vibration.
- **Tastenhub.** Antwortknöpfe und Hauptknöpfe geben beim Drücken nach: 2 px tiefer, etwas kleiner, der weiche Schatten fällt zur Kontaktlinie zusammen. Beim Loslassen federn sie zurück (`key-travel`). Den „Lippen“-Schatten von Duolingo (harter Versatz ohne Unschärfe) verbietet unsere Gestaltungsregel, deshalb entsteht der Eindruck aus Bewegung und Schatten. Die richtige Antwort hüpft einmal, eine falsche schüttelt sich kurz.
- **Lob und Serie.** Die Überschrift im Blatt wechselt: „Richtig!“, „Genau!“, „Sauber!“, „Gut gehört!“ … Ab drei in Folge kommen kräftigere Worte („Stark!“, „Läuft!“). Dasselbe Wort kommt nie zweimal hintereinander. Screenreader hören immer „Richtig:“ vorweg. Ab drei richtigen in Folge glänzt der Fortschrittsbalken messinghell, ein Lichtstreif läuft einmal je Schritt durch, und neben dem Balken steht eine kleine Flamme mit der Zahl.
- **Der Lerntag-Moment.** Nach der ersten Lektion des Tages (auch Tagestraining und Prüfungslektionen; beim Einstufungstest erst nach der ganzen Einstufung, nicht zwischen den Abschnitten) schiebt sich zwischen Zusammenfassung und nächsten Schritt ein eigener Bildschirm: Die Flamme glimmt im Medaillon auf, der Zähler rollt wie ein Zählwerk eine Zahl weiter, und in der Wochenreihe zeichnet sich die Figur des heutigen Tages in ihre Platte. Dazu ein Satz zum Meilenstein (3, 7, 14, 30, 50, 100 … 365 Tage) oder „Morgen geht es mit Tag N weiter“. Beim erreichten Tagesziel gibt es einen zweiten, kleineren Moment („Tagesziel erreicht“). Der Hinweis in der Zusammenfassung entfällt dafür. Technisch fängt `DayMomentGate` den ersten Klick auf eine Aktion der Zusammenfassung ab („Nächste Lektion“, „Zum Kurs“, „Nochmal“ …). Nach dem Moment führt „Weiter“ genau diese Aktion aus, man landet also dort, wo man hinwollte. Gemerkt wird nur, ob der Moment heute schon gezeigt wurde (localStorage). Ohne Speicher entscheidet die Zahl der Lektionen.
- **Pausentage.** Alle sieben Lerntage in Folge kommt ein Pausentag dazu, höchstens zwei liegen bereit. Fehlt ein ganzer Tag, springt einer ein: Die Serie hält, der Tag zählt aber nicht mit. Alles ergibt sich aus den gespeicherten Lerntagen (`computeStreak`), es gibt kein neues Feld, und Backups bleiben gleich. In den Wochenplatten trägt ein geretteter Tag ein Schild. Die Startseite sagt „Gestern hat ein Pausentag deine Serie gehalten“ und wie viele bereitliegen, die Statistik ebenso.
- **Kurspfad.** Über der nächsten Lektion senkt sich ein messingfarbener Wegweiser „Hier geht’s weiter“, und die Seite rollt diese Lektion in die Mitte. Kommt man aus einer bestandenen Lektion zurück, springt deren Wegpunkt einmal ein, danach kommt der Wegweiser. Hat die Lektion die Einheit abgeschlossen, springt das Häkchen der Einheit ein. Gemerkt wird das nur für diesen Tab und zehn Minuten (sessionStorage).
- **Ruhig bleiben:** Jede Bewegung antwortet auf eine Handlung und läuft einmal. Bei „Bewegung reduzieren“ steht alles sofort da, der Zähler zeigt gleich die neue Zahl. Kein Konfetti, keine Pop-ups. Alle neuen Text-Grund-Paare (Blatt-Tönungen) stehen im Kontrasttest.

**Prüfung:**

- Unit-Tests: Pausentage (verdienen, Höchstzahl, retten, zu lange Lücke, ohne sieben Tage keiner), Meilensteine, Lerntag-Moment (einmal am Tag, Tagesziel als eigener Moment, Ziel 1 in einem Moment, siebter Tag mit Pausentag, geretteter Vortag), Lobworte (kein Wort zweimal hintereinander, kräftige Liste getrennt), Vibration (Muster, iOS-Schalter ohne Bubbling, Einstellung aus), gerade bestandene Lektion.
- Klang-Tests im Browser: Lautheit, Spitze und Ausklang aller vier Rückmeldeklänge unter den Grenzen der Klavierreferenz.
- E2E: Der erste Lerntag-Moment wird in Lektion, Springen-Test, Tagestraining, Prüfungslektion und Einstufungstest geprüft (Fokus auf der Überschrift, a11y-Scan), dazu der Tagesziel-Moment und die Pausentage auf der Startseite.
- Kontrollbilder am Handy (375, 390, 430 px) und am Mac (1440 px), dunkel und hell: Blatt richtig und falsch, Klaviatur nicht verdeckt, Serien-Moment (Tag 1, Tag 7 mit Pausentag, geretteter Tag), Kurspfad mit Wegweiser.
- `npm run check` grün, alle E2E-Tests grün.

### D-135 · 23.12.2026 · Lernhilfen: mehr lernen, ohne mehr zu üben

**Anlass:** „Füge noch ganz viele Sachen in die App hinzu, die beim Lernen helfen.“ Es sollte zwei Arten geben: Hilfen, die man sieht und aktiv benutzt, und Hilfen, die auf andere Weise wirken, ohne die App groß zu verändern – „dass man quasi unterbewusst einfach mehr und besser lernt“.

**Grundlage:** Was beim Hörenlernen nachweislich hilft: direktes Vergleichen (Kontrast), sofortige Rückmeldung mit dem richtigen Klang, verteiltes Wiederholen, Schlaf nach dem Üben, wechselnde Klangfarben (Variabilität), Verknüpfung mit dem Alltag und häufiges, beiläufiges Hören. Alles bleibt leise (D-029): keine Pop-ups, keine Punkte, kein Druck.

**Entscheidung – Hilfen zum Benutzen:**

- **Hörtipp in der Frage** (Taste H): zwei bis drei kurze Tipps je Übungsart (`hearing-tips.ts`, alle 64 Übungen), worauf man hören kann. Nur, wenn Rückmeldung sofort kommt, also nicht in Prüfungen.
- **Hörmerkmale:** ein Satz, woran man einen Klang erkennt (`sound-traits.ts`: Intervalle, Akkorde, Tonleitern, Stufen, Kadenzen). Er steht nach einem Fehler für die richtige und die eigene Antwort, in der Hörphase, beim Nebenbei-Hören und im Klanglexikon.
- **Lösung nach Fehlern vorspielen:** Nach einer falschen Antwort erklingt die richtige Lösung nach 750 ms einmal von selbst (nur kurze Klänge bis 4,5 s; abschaltbar). „Unterschied hören“ spielt die eigene und die richtige Antwort direkt nacheinander.
- **Fehler-Rückblick am Lektionsende:** bis zu sechs Fehler mit „Anhören“ und „Vergleichen“. Dazu ein Fortschritts-Spiegel („Beim ersten Versuch am … hattest du 60 %. Heute: 85 %.“), nur bei mindestens 5 Prozentpunkten Zuwachs; im Tagestraining gegen das erste Training mit mindestens acht Fragen, das mindestens eine Woche zurückliegt. Ab 30 Übungsminuten an einem Tag kommt einmal der Hinweis auf eine Pause.
- **Nebenbei hören** (`/ueben/nebenbei`): Ohrwerk spielt bekannte Klänge, man rät still mit, dann erscheint der Name, auf Wunsch angesagt von der Sprachausgabe des Geräts (nur lokale deutsche Stimmen). 3, 5 oder 10 Minuten, Display bleibt an, pausiert beim App-Wechsel. Aus einer Einheit (Link im Lernheft) oder aus allen eigenen Karten, wackelige Karten öfter.
- **Klanglexikon** (`/ueben/klaenge`, seit D-136 Teil der Klangbibliothek): alle Intervalle (aufwärts, abwärts, zusammen, bis zur Doppeloktave), Akkorde, Tonleitern, Stufen und Kadenzen in Dur und Moll zum Anhören, jedes Mal auf einem zufälligen Grundton. Mit Hörmerkmal und den eigenen bzw. vorinstallierten Eselsbrücken. „Zwei Klänge vergleichen“ spielt beide auf demselben Grundton nacheinander (über `answerPlayback` der Übungslogik).
- **Feste Übungszeit:** Uhrzeit und Wochentage in den Einstellungen. „In den Kalender eintragen“ erzeugt eine Kalenderdatei (`.ics`, wöchentlich wiederkehrend mit Erinnerung, `calendar.ts`). iPhone und Mac übernehmen sie in den Kalender – Erinnerungen ohne Konto, Server oder Push-Dienst. Die Startseite nennt die Zeit an Übungstagen.

**Entscheidung – Hilfen, die nebenbei wirken:**

- **Heute fürs Ohr** auf der Startseite (abschaltbar): der **Ton des Tages** (wechselt täglich, in zwölf Tagen jeder Ton einmal) zum Vorsummen und Nachhören, das **Alltags-Ohr** mit einer kleinen Höraufgabe für unterwegs (46 Aufgaben, passend zu den begonnenen Kursen; „Gemacht“ und „Andere Aufgabe“, die Aufgabe bleibt den ganzen Tag dieselbe) und ab 18 Uhr die **Abendrunde**: drei Minuten Nebenbei-Hören nur mit den Klängen von heute, weil sich Gehörtes vor dem Schlafen besonders gut festigt.
- **Klangfarben-Wechsel im Tagestraining:** Sitzt eine Gruppe sicher (60 % der Karten mit Stabilität ab 21 Tagen), klingt sie in der Hälfte der Fragen nach E-Piano oder Orgel statt nach der gewohnten Stimme. Nur bei Übungen, deren Antwort nicht am Instrument hängt (Intervalle, Akkorde, Umkehrungen, Tonleitern, Stufen, Kadenzarten); Einheiten mit fester Klangfarbe und Kontrast-Drills bleiben unverändert. Der Startbildschirm sagt es in einem Satz.
- **Lernprinzipien** auf der Startseite um vier ergänzt: Fehler schärfen das Ohr, Pausen und Schlaf, das Ohr übt überall, nebenbei hören.

**Nebenbei behoben:**

- **Tastaturfokus unter festen Leisten (WCAG 2.4.11):** Die Sprungleiste der Einstellungen klebt am Mac oben und ist dort zwei Reihen hoch. Wer mit Umschalt+Tab nach oben ging, landete mit dem Fokus ganz unter ihr. Die Seite hält jetzt oben so viel Platz frei, wie die Leiste hoch ist (`scroll-padding-top`, gemessen, folgt dem Umbruch); der Sprung zu einem Bereich rechnet denselben Abstand selbst, damit er nicht doppelt zählt. Ebenso hält am Handy und am iPad die Tab-Leiste unten Platz frei (`scroll-padding-bottom`, nur solange sie zu sehen ist). Ein E2E-Test geht per Tastatur durch die Einstellungen und prüft, dass nichts unter einer Leiste verschwindet; ohne die Korrektur schlägt er fehl.
- **Online-Prüfung:** Der Ubuntu-Paketspiegel lieferte zeitweise nur 20 kB/s; die Browser-Installation brauchte 18 Minuten für Schriftarten, die Ohrwerk nicht braucht, und die Prüfung riss ihr Zeitlimit. Chromium kommt jetzt ohne Systempakete; die werden nur noch nachinstalliert, wenn der Browser ohne sie nicht startet. Zeitlimit 40 statt 30 Minuten als Reserve.

**Bewusst nicht:** Push-Benachrichtigungen (bräuchten einen Server; der Kalendertermin erinnert stattdessen), Online-Stimmen für die Ansage, Liedausschnitte (nur Titel, Urheberrecht), Punkte oder Belohnungen für die Alltagsaufgaben.

**Prüfung:**

- Unit-Tests: Hörtipps für jede Übung, Hörmerkmale, Fehlerliste, Fortschritts-Spiegel und Pausenhinweis, Nebenbei-Hören (Gewichte, keine direkte Wiederholung, Gruppen), Stimmenwahl und Ansagetexte, Ton des Tages (alle zwölf Töne in zwölf Tagen), Alltagsaufgaben (nur echte Kurse, nie die von gestern zuerst, „Andere Aufgabe“ ohne Doppelte), Kalenderdatei (nächster Termin, Wiederholung, Zeilen über 75 Byte gefaltet), Klangfarben-Wechsel, Klanglexikon (jeder Klang in jeder Ansicht spielbar und vergleichbar).
- E2E am Handy und am Mac: Tastaturfokus nie unter einer festen Leiste; Hörtipp, Merkmal und Fehler-Rückblick in der ersten Lektion; Nebenbei hören aus einer Einheit, Pause, Leertaste, leer und unbekannte Einheit; Heute fürs Ohr mit Ton des Tages, Alltags-Ohr über Neuladen und neuen Kurs hinweg, Abendrunde nur abends und mit Klängen von heute, Übungszeit nur an Übungstagen; Kalenderdatei herunterladen und Inhalt prüfen; Klanglexikon mit Vergleich, Adresse je Art und Suche; axe auf allen neuen Seiten in hell und dunkel.
- Kontrollbilder am Handy (390 px) und am Mac (1440 px).
- `npm run check` grün, alle E2E-Tests grün.

### D-136 · 24.12.2026 · Klangbibliothek: alles zum Anhören

**Anlass:** „Baue auch ein Segment ein, wo man so alle Akkorde und alle Tonschritte und alles, was man so lernt, einfach hören kann.“ Das Klanglexikon aus D-135 hatte nur fünf Arten (Intervalle, Akkorde, Tonleitern, Stufen, Kadenzen) und lag unter „Werkzeuge“ versteckt.

**Entscheidung:**

- Aus dem Klanglexikon wird die **Klangbibliothek** (`/ueben/klaenge`): 392 Klänge aus allen Kursen in zehn Bereichen mit eigener Seite (`/ueben/klaenge/<bereich>`): Intervalle (72), Akkorde (41), Tonleitern (35), Stufen (48), Harmonik (65), Tonhöhe (31), Rhythmus (34), Mehrstimmig (15), Klangtechnik (37) und Lieder (14). Ohne Fragen und ohne Wertung; nichts davon zählt für Statistik, Karten oder Kurse.
- **Was drin ist** (`areas.ts`): Die Bereiche nehmen ihre Klänge aus den Übungen selbst (`allItems()` der Übungslogik), so fehlt nichts und nichts ist erfunden. Gruppen je Bereich, zum Beispiel Drei-, Vier- und erweiterte Klänge, Umkehrungen, Bass und Oberstimme; leitereigene und chromatische Stufen in Dur, Moll, Dorisch und Mixolydisch; Akkordstufen, Schlüsse, Akkordfolgen, chromatische Akkorde und Modulationen in Dur und Moll; die zwölf Töne, Melodieverläufe und Verstimmungen; einfache, zusammengesetzte und ungerade Taktarten, Tempo, Unterteilungen, Swing und Polyrhythmen; Stimmenzahl, Bewegung und Stimmen; Lautstärke, Panorama, EQ, Hall, Kompression und Verzerrung; die Volkslieder in Dur und Moll.
- **Wie es klingt** (`sound.ts`): wie in den Fragen. Intervalle, Akkorde, Tonleitern, Stufen und Harmonik erklingen jedes Mal auf einem anderen Grundton. Wo die Übung eine Lösung zum Vorspielen hat, kommt diese (Stufen mit Kadenz und Auflösung zum Grundton). Die Klangtechnik spielt A, B, A, B; danach schaltet man mit A und B selbst um, mit demselben A/B-Spieler wie in den Fragen.
- **Bedienung:** Die ganze Zeile spielt ab, noch einmal Antippen hält an. „Alle anhören“ spielt eine Gruppe am Stück mit kurzer Pause; der klingende Eintrag ist markiert, rollt mit und wird für Screenreader angesagt. Ab vier Gruppen gibt es eine Sprungleiste. „Zwei Klänge vergleichen“ spielt zwei Klänge direkt nacheinander, bei derselben Übung auf demselben Grundton; der Vergleich ist zugeklappt, damit die Liste am Handy gleich im ersten Bild beginnt. Richtung (Intervalle) und Tonart (Stufen, Harmonik) sind wählbar.
- **Hörmerkmale für alles:** Den Satz, woran man einen Klang erkennt (D-135), gibt es jetzt für alle Bereiche (`sound-traits-extra.ts`); nur die zwölf Töne und die Lieder haben keinen. Intervalle zeigen dazu die Eselsbrücken.
- **Gut zu finden, ohne sechsten Tab:** Üben hat einen eigenen Abschnitt „Anhören“ mit Klangbibliothek, Nebenbei hören und den zehn Bereichen als Knöpfe. Lernen zeigt die Bibliothek als zweiten Einstieg neben dem Einstufungstest. Jede Kursseite führt mit „Klänge anhören“ direkt in ihren Bereich. Die Suche findet die Bibliothek und jeden Bereich (auch mit „Tonschritte“ oder „Lexikon“). Alte Adressen (`?art=…`) leiten in den passenden Bereich weiter.

**Nebenbei:** Die Suche stellt einen genau getroffenen Titel nach vorn. Sonst stand bei „Akkorde“ der Bereich „Klangbibliothek: Akkorde“ vor dem Kurs, weil Seiten etwas mehr zählen als Kurse.

**Bewusst nicht:** Aufgaben ohne festen Klang zum Nachhören (Diktate, Singen, Tappen, Musiklehre). Beim EQ nur die neun Oktavbänder; die feineren Terzbänder bleiben den Fragen vorbehalten. Kein eigener Tab, damit die Navigation bei fünf Zielen bleibt.

**Prüfung:**

- Unit-Tests: Jede Gruppe ist in jeder Ansicht gefüllt und enthält nur echte Klänge ihrer Übung; Adressen, Texte, alte Adressen und Kurs-Zuordnung; eindeutige Namen; ein Hörmerkmal für jeden Klang außer Tönen und Liedern; jeder Klang lässt sich erzeugen (A/B genau in der Klangtechnik); Stufen klingen wie die Lösung in der Frage; Vergleich auf demselben Grundton; Suche nach Bibliothek, Bereichen und genauem Titel.
- E2E am Handy und am Mac: vom Üben in einen Bereich, anhören und anhalten, Richtung wechseln, Vergleich mit Ansage „Jetzt: …“, gleiche Klänge gesperrt; Sprungleiste setzt den Fokus, „Alle anhören“ läuft weiter und hält an; A/B in der Klangtechnik; alte Adresse, Suche „tonschritte“ und Kursseite. axe auf Übersicht, Stufen und Klangtechnik in hell und dunkel.
- Kontrollbilder am Handy (390 px) und am Mac (1440 px).
- `npm run check` grün, alle E2E-Tests grün.

### D-137 · 24.12.2026 · Sicherheit: Umentscheiden vor „Prüfen“

**Anlass:** „Schau doch vielleicht bei Aufgaben, wo man erst einlockt und dann bestätigt, wie oft sich jemand umentscheidet, und ermittle so, wie sicher er sich ist.“

**Entscheidung:**

- **Wo gezählt wird:** nur bei Aufgaben mit Auswählen und „Prüfen“: eine Taste (Intervalle spielen, Ton finden, Tasten, Stimmen), Akkord greifen, Folgen (Intervallketten, Tonfolgen, Stimmbewegungen), Melodie nachspielen, Rhythmus aus Bausteinen, Melodiediktat, zwei Hände und Akkordfolgen. Antworten per Antippen werten sofort, dort gibt es kein Hin und Her; Reaktionszeit und Wiederholungen messen die Sicherheit dort wie bisher.
- **Was als Umentscheiden zählt:** eine andere Taste statt der gewählten, eine gewählte Akkordtaste wieder abwählen, „Zurück“ oder die Rücktaste, Löschen im Diktat und bei zwei Händen, ein neuer Akkord vom MIDI-Keyboard mit anderen Tönen. Nicht: Oktavlage und Schreibweise ändern (Pfeiltasten, Umdeuten), Anhören, Hilfen.
- **Wie sicher** (`certainty.ts`): ohne Umentscheiden „sicher“; bis zu einer Korrektur je vier Teile der Antwort „kurz umentschieden“ (mindestens eine: eine bei einer Taste, zwei bei acht Tönen); darüber „unsicher“.
- **Was daraus folgt:**
  - Wiederholung: Ein unsicherer Treffer zählt für die Lernkarte als „schwer“ und kommt früher wieder; kurz umentschieden ist nie „leicht“. Punkte, Bestehen und Serie hängen nur an der Antwort.
  - Rückmeldung: eine leise Zeile unter der Lösung, „Einmal umentschieden.“ oder „3-mal umentschieden: noch nicht ganz sicher. Das kommt früher wieder dran.“ Nach einem Fehler „Zwischendurch hattest du schon die richtige Antwort.“, wenn sie vorher vollständig dastand (eine Taste, eine ganze Melodie, Folge oder ein ganzer Rhythmus). Bei sicheren Antworten keine Zeile.
  - Schwanken als leichte Verwechslung: Eine verworfene Antwort, die eine andere Karte wäre, zählt halb für die Kontrast-Drills (Üben › Verwechslungen zeigt „2× geschwankt“), aber nicht in der Verwechslungs-Heatmap der Statistik.
  - Lektionsende: „Nochmal anhören“ nimmt nach den Fehlern bis zu drei unsichere Treffer mit („richtig, aber unsicher“, zum Anhören, ohne Vergleich).
  - Statistik: „Sicher getroffen“ je Übung im Reiter Details („5 von 7 Treffern ohne Umentscheiden“). Der CSV-Export hat zwei neue Spalten am Ende: „Umentschieden vor Prüfen“ und „Sicherheit“.
- **Gespeichert** am Versuch (`changes`, `certainty`, `wavered`), alles optional: alte Versuche und Sicherungen bleiben gültig, eine neue Datenbankversion ist nicht nötig.
- Das Lernheft der ersten Nachspiel-Einheit sagt es offen: Ausprobieren bleibt erlaubt, Umentscheiden ist kein Fehler.

**Bewusst nicht:** Punktabzug oder Nicht-Bestehen wegen Umentscheiden, Zählen bei Antippen-Fragen, eine eigene Einstellung „erst bestätigen“ für Auswahlfragen (würde jede Antwort um einen Tipp verlangsamen) und Lob für sichere Antworten (leise Motivation, D-029).

**Prüfung:**

- Unit-Tests: Stufen und Spielraum, verworfene Antworten (Schwanken, schon richtig gehabt, doppelte), echte Übung „Intervalle spielen“, Bewertung mit Sicherheit, halbes Gewicht ohne Heatmap, Kontrast-Drill ab drei Schwankungen, Anteil sicherer Treffer, Rückblick mit unsicheren Treffern, CSV-Spalten, Zählen in der Frage (Akkordtaste abwählen, verworfene vollständige Tonfolge) und die Zeilen der Rückmeldung.
- E2E am Handy und am Mac: erste Nachspiel-Lektion mit einmal und zweimal „Zurück“, Zeilen in der Rückmeldung mit axe, unsicherer Treffer im Rückblick mit „Anhören“ und ohne „Vergleichen“, Kachel in der Statistik.
- Kontrollbilder am Handy (390 px) und am Mac (1440 px).
- `npm run check` grün, alle E2E-Tests grün.

### D-138 · 24.12.2026 · Gesamtdurchsicht: Fehler und Verbesserungen

**Anlass:** „Suche jetzt nochmal die ganze App nach Fehlern und Verbesserungsoptionen ab.“

**Vorgehen:** alle automatischen Prüfungen und die Tiefenprüfung (jeder Kurs Lektion für Lektion am Mac und am Handy, jede Seite hell und dunkel, hoch und quer, leer und mit Daten); alle Texte maschinell (2 092, nach dem Aufräumen 2 070: Platzhalter, ungenutzte Schlüssel, Tippfehler, Typografie); Code-Durchsicht der riskanten Stellen; jede Seite am Handy (430 px) und am Mac (1440 px) in hell und dunkel; aus jedem Kurs Anfang, Mitte und Meisterrunde am Handy mit Frage und Rückmeldung; Ladezeit, Offline und Bundle.

**Gefunden und behoben:**

- **Startseite und Tagestraining nannten verschiedene Längen:** Die Startseite zeigte die eingestellte Dauer („etwa 15 min“), das Training die geplante („etwa 3 min“), solange es noch wenige Karten gibt. Beide planen jetzt gleich (`buildDailyTraining`, `plannedMinutes`), die Startseite zeigt „2 fällig · 16 Fragen · etwa 3 min“ statt der Zahl aller Lernkarten.
- **Suche ohne Suchwort:** Die Übersicht kannte Klangbibliothek und Nebenbei hören nicht. Die Liste liegt jetzt bei den Sucheinträgen (`SEARCH_OVERVIEW`), ein Test hält jedes Werkzeug unter „Üben“ darin.
- **Säulendiagramme der Statistik:** Werte über den Säulen ragten über Nachbarsäulen und stießen aneinander („86 %85 %“ am Mac). Ein Wert bleibt jetzt in der Breite seiner Säule und bricht dort um („75“ über „min“), über der höchsten Säule ist dafür Platz.
- **Trefferquote je Intervall:** Die kleinen Balken unter den Werten hatten in der rechtsbündigen Spalte die Breite 0 und waren unsichtbar. Jetzt haben sie eine feste Breite.
- **Gleich breite Ziffern:** In Schibsted Grotesk werden damit auch Doppelpunkt, Komma und Punkt ziffernbreit („4 : 05“, „1 , 9 s“). Neuer Baustein `Figures`: Ziffern gleich breit, diese Satzzeichen schmal. Genutzt in der Lektionsuhr, im Prüfungs-Countdown, in der Vorbereitungszeit beim Vom-Blatt-Singen, bei „Nebenbei hören“ und in den Wertetabellen der Diagramme. Das Uhrzeit-Feld der Übungszeit kommt ohne aus.
- **Zeilen, die mit „·“ anfangen** (Tagestraining, Einstufung und überall, wo Angaben aneinandergereiht werden): Der Trenner `SEP` hält den Punkt mit einem geschützten Leerzeichen am vorigen Wort, in allen Texten und zusammengesetzten Zeilen.
- **Lektionsnamen und Pfeile:** „Üben 2“ oder „Mischen 3“ brechen nicht mehr zwischen Wort und Zahl um, „große Terz ↑“ in Intervallketten nicht mehr vor dem Pfeil. `longestWord` zählt das geschützte Leerzeichen mit, damit die Breite im Kurspfad stimmt.
- **Einstufungstest:** Die Zeile je Kurs brach mitten in „6 Abschnitte“ um. Jetzt zwei Zeilen: wo es losgeht und wie viele Abschnitte und Fragen.
- **Zurück-Links:** Einstufungstest und Prüfungsmodus hatten keinen. Der Editor für eigene Übungen hieß „Zurück zum Üben“, alle anderen Seiten „Üben“. Jetzt einheitlich.
- **Texte:** 22 ungenutzte Texte entfernt, doppeltes Suchwort („tippen tippen“) korrigiert.
- **Letztes Backup:** Alles liegt nur auf dem Gerät, aber nirgends stand, ob und wann zuletzt gesichert wurde. Unter „Backup speichern“ steht jetzt ruhig „Letztes Backup: vor 12 Tagen.“ oder „Noch kein Backup gespeichert.“, ohne Mahnung und ohne Pop-up. Der Zeitpunkt liegt in `localStorage` (`ohrwerk.lastBackup`), gehört also zum Gerät und kommt nicht mit ins Backup.
- **Klangbibliothek bei großer Schrift:** Die Zahl der Klänge brach von ihrem Wort weg („Tonleitern 35“ / „Klänge“). Zahl und Wort bleiben jetzt zusammen. Der Test für große Schrift besucht jetzt auch Klangbibliothek und Nebenbei hören.
- **iPhone-Checkliste:** Die Vibration (ab iOS 18) lässt sich nur am echten Gerät prüfen und steht jetzt in `docs/IPHONE.md`.
- **Klaviertasten bei „richtig“ und „falsch“:** Im Dunkelmodus sind Grün und Orange hell, die Beschriftung der Taste („c¹“) war aber weiß, mit nur etwa 2 : 1 Kontrast. Sie steht jetzt in der Grundfarbe, wie schon an anderen Stellen der App (dunkel 10 : 1 und 7,8 : 1, hell 5,6 : 1 und 5,4 : 1). Aufgefallen ist es, weil der Barrierefreiheits-Test nur dann rot wurde, wenn zufällig die beschriftete C-Taste die Lösung war.
- **Springen-Test ließ Übungsarten aus:** Reichten die Fragen nicht für alle Karten, wurde rein nach Gewicht gezogen, und eine Übungsart mit wenigen Karten (etwa das Akkorddiktat beim Springen in der Harmonik) konnte ganz fehlen. Jetzt kommt jeder Teil einer Sitzung mindestens einmal dran (`planTargets` mit `group`). Bei Sitzungen aus nur einem Teil bleibt die Auswahl genau wie bisher (Test).
- **Tiefenprüfung:** Sie besucht jetzt auch alle Kursseiten, alle Bereiche der Klangbibliothek, Intervall-Training, Prüfungsmodus, Nebenbei hören, die Suche und eine unbekannte Bibliotheksseite. Die Seitenfigur im Kopf darf über den Rand laufen (reine Zierde, vom Layout abgeschnitten, ohne Scrollen). Die Prüfung auf zu breite Inhalte zählt sie deshalb nicht mehr mit.

**Geprüft ohne Befund:** Platzhalter aller Texte; Tageswechsel und Zeitumstellung (`dayKey`, `previousDay`); Zugriffe auf `localStorage`; Aufräumen von Timern und Listenern; Ton nach Unterbrechung (Anruf, Hintergrund); doppelte Antworten; Speicherfehler am Lektionsende; Start-Bundle 157 KB (gzip), Notenbild erst bei Bedarf, Klänge offline vorgeladen.

**Bewusst nicht:** „Streak“ bleibt der Name der Kachel (so steht es in der Vorgabe), im Fließtext bleibt „Serie“. Zahl und Einheit („95 %“, „3 min“) bleiben trennbar, sonst passen die Werte in schmalen Säulen nicht mehr.

**Prüfung:** Typen, Lint, Formatierung und Build grün; 108 Testdateien mit 2 021 Unit-Tests, Audio-Tests 71 von 71; alle End-to-End-Tests am Mac und am Handy (190), die beiden Funde oben danach wiederholt grün (Sicherheits-Test 8 von 8 in Folge). Tiefenprüfung am Mac: alle 15 Kurse Lektion für Lektion, 718 Lektionen mit 7 457 Fragen, kein Befund; alle Seiten hell und dunkel, hoch und quer, leer und mit Daten. Durchgespielt am Handy: aus jedem Kurs Anfang, Mitte und Meisterrunde (45 Lektionen). Bildschirmfotos aller Seiten bei 430 und 1440 px in hell und dunkel und bei 150 % Schrift durchgesehen.

### D-139 · 24.12.2026 · Liederbuch: ganze Lieder nach Gehör spielen

**Anlass:** „Arbeite jetzt auch einfach an der App weiter, denk dir sinnvolle Sachen und Verbesserungen aus und lass dir Zeit.“ Das Ziel ist Klavier nach Gehör. Im Kurs „Nach Gehör spielen“ kommen Lieder aber nur als einzelne Fragen vor, meist mit der ersten Phrase. Ein Lied von vorn bis hinten herauszuhören, es dann auswendig zu spielen und in eine andere Tonart zu bringen, ging bisher nirgends. Genau so lernt man nach Gehör spielen.

**Entscheidung:**

- **Liederbuch** unter Üben (`/ueben/lieder`) mit 22 gemeinfreien Liedern in drei Stufen:
  - *Leicht* (10 Lieder) bleibt in der Dur-Tonleiter (Test).
  - *Mittel* (9) hat Sprünge und Auftakte.
  - *Anspruchsvoll* (3) hat große Sprünge, Halbtöne und lange Bögen.
  - Acht Lieder sind neu: „Schlaf, Kindlein, schlaf“, „Kuckuck, Kuckuck“, „Fuchs, du hast die Gans gestohlen“, „Amazing Grace“, „Auld Lang Syne“, „We Wish You a Merry Christmas“, „Zum Geburtstag viel Glück“ und der Anfang von „Für Elise“.
  - Jedes Lied ist in Abschnitte von 3 bis 12 Tönen geteilt, die den Phrasen folgen. Ein Test prüft, dass sie das Lied lückenlos abdecken und die erste Phrase an einer Grenze endet.
- **Liedseite** (`/ueben/lieder/<lied>`): Das Lied lässt sich anhören, mit oder ohne Begleitung (Grundton und Akkord je Takt), und die Tonart lässt sich wählen. Dazu die zwei Wege und der Fortschritt.
- **Heraushören** (`…/heraushoeren`): Ton für Ton, Abschnitt für Abschnitt, auf der Bildschirmklaviatur oder per MIDI.
  - Der erste Ton ist vorgegeben. Ab dem zweiten Abschnitt steht der letzte Ton davor als Anker vorn, und „Abschnitt anhören“ beginnt mit ihm. Vor dem ersten Anhören erklingt der Grundakkord.
  - Es zählt die genaue Tonhöhe samt Oktave. Eine falsche Taste zeigt sofort, ob der Ton höher oder tiefer liegt. Der Anker darf ohne Fehler noch einmal klingen („c¹ kennst du schon“).
  - Hilfen: „Nächster Ton“ markiert die gesuchte Taste (einmal je Ton), „Langsamer“ spielt mit zwei Dritteln des Tempos. Der Anhören-Knopf wird beim Abspielen zu „Anhalten“, „Langsamer“ beginnt immer neu.
  - Tastenkürzel wie in den Lektionen: Leertaste hört an und hält an, L spielt langsamer, Enter geht nach einem Abschnitt weiter. Auf einer Klaviertaste mit Fokus spielt die Leertaste die Taste selbst.
  - Nach jedem Abschnitt eine Pause: Er erklingt im Zusammenhang mit Begleitung, „Weiter“ geht zum nächsten. „Weiter“ bekommt den Fokus, damit Enter auch nach einem Mausklick auf eine Taste weiterführt.
  - Der Stand wird gespeichert: Die Liedseite bietet „Weiter bei Abschnitt 2 von 5“ und „Von vorn beginnen“.
- **Am Stück** (`…/am-stueck`): aus dem Kopf bis zum Ende, ohne Pausen und ohne Notennamen.
  - Die Richtung erscheint erst ab dem zweiten Fehlversuch an einer Stelle. Nach dem vierten zeigt Ohrwerk die Taste; das zählt als Hilfe. Anhören mitten im Lied zählt einmal je Abschnitt als Hilfe.
  - **Auswendig** heißt höchstens ein Fehler oder eine Hilfe im ganzen Lied.
  - „Noch einmal“ beginnt einen neuen Durchgang, auch wenn die Adresse gleich bleibt.
- **Tonarten:**
  - Neben dem Original (Dur in C, Moll in a) gibt es die sechs nächsten Tonarten bis drei Vorzeichen, Kreuz vor B: G, F, D, B, A, Es bzw. e, d, h, g, fis, c. Die Lage bleibt nah am Original.
  - Die Klaviatur zeigt je Lied und Tonart alle Töne und den Grundton mit etwas Rand, mindestens gut eine Oktave, an weißen Tasten begrenzt.
  - Am breitesten ist Greensleeves in c-Moll (a bis h²); auch dort ist am Handy jede Taste erreichbar (E2E).
- **Meilensteine** je Lied: herausgehört, auswendig, in mehreren Tonarten (auswendig in zwei).
  - Danach schlägt die Seite die nächste Tonart vor, die noch nicht sitzt. Das Ende von „Am Stück“ führt direkt hinein („In G-Dur spielen“).
  - Begründung auf der Seite: In einer neuen Tonart liegen die Töne auf anderen Tasten. Wer das Lied trotzdem spielt, hört in Stufen.
  - In der Übersicht zeigen drei Punkte bei jedem Lied den Stand.
- **Daten:** neue Tabelle `songProgress` (Datenbank Version 4; bestehende Daten bleiben, Test). Sie speichert, wann ein Lied herausgehört wurde, das beste Ergebnis je Tonart und wo es weitergeht.
  - Das Backup prüft und bereinigt die Einträge.
  - Beim Zusammenführen gilt das frühere Herausgehört, je Tonart das bessere Ergebnis und beim Weitermachen der neuere Stand.
- **Tagesziel und Serie:**
  - Ein ganz gespieltes Lied zählt wie eine Lektion, auch beim Zusammenführen. Danach kommt wie bei den Lektionen der Lerntag-Moment (Serie, Tagesziel). In den Einstellungen steht es beim Tagesziel.
  - Die Übungszeit läuft als eigene Sitzungsart `songbook` mit. Karten, Kursfortschritt und Trefferquoten bleiben unberührt.
- **Zu finden:**
  - Üben › Frei üben (erste Zeile)
  - Kopf der Kursseite „Nach Gehör spielen“
  - Suche (Liederbuch und jedes Lied einzeln)
  - Klangbibliothek › Lieder („Lieder selbst spielen im Liederbuch“). Die Klangbibliothek hat die neuen Lieder ebenfalls und zählt jetzt 400 Klänge.
- **Nebenbei behoben:**
  - Das Hörbeispiel „Kuckuck, Kuckuck“ für die kleine Terz abwärts hatte den Rhythmus vertauscht (kurz-lang statt lang-kurz).
  - Der Test, ob die Begleitung zur Melodie passt, prüfte Moll-Lieder mit C-Dur-Akkorden. Jetzt prüft er sie in a-Moll. Ein betonter Vorhalt, der sich schrittweise in einen Akkordton auflöst, zählt als passend.

**Bewusst nicht:**

- Kein Notenbild: Es geht ums Hören. Notennamen stehen nur bei Tönen, die schon gefunden oder vorgegeben sind.
- Keine Rhythmusbewertung: Es zählt die Tonhöhe, Rhythmus übt der Rhythmus-Kurs.
- Keine Karten im Tagestraining: Das Liederbuch ist freies Üben.
- Keine Liedtexte und keine Lieder unter Urheberrecht.

**Prüfung:**

- Typprüfung, Lint und Formatierung ohne Befund.
- 2042 Unit-Tests grün. Neu dabei: 14 für das Liederbuch, 4 für Datenbank, Backup und Zusammenführen, 2 für die Liederdaten und 1 für die Suche. Dazu 71 Audio-Tests im Browser.
- E2E `songbook.spec.ts` (10 Tests, Handy und Mac):
  - der ganze Weg vom Üben über Heraushören mit Weitermachen, Tastenkürzeln, Serien-Moment und Tagesziel bis „Am Stück“ in G-Dur
  - Fehler zählen
  - die breiteste Klaviatur (Greensleeves in c-Moll) am Handy
  - unbekannte Adressen
  - axe auf Übersicht, Liedseite, Trainer, Abschnittsende und Liedende
- axe auf allen Seiten, hell und dunkel, an Handy und Mac.
- Bildschirmfotos bei 390 und 1440 px, dunkel und hell, auch mit 150 % Schrift: nichts abgeschnitten, kein seitliches Scrollen, jede Taste erreichbar (auch in fis-Moll, Es-Dur und c-Moll).

### D-140 · 24.12.2026 · Begleiten: Akkorde zu den Liedern heraushören und aus dem Kopf setzen

**Anlass:** Weiterarbeit an der App („denk dir sinnvolle Sachen und Verbesserungen aus“). Mit dem Liederbuch spielt man die Melodie nach Gehör. Wer ein Lied auf dem Klavier begleiten will, braucht aber auch die Akkorde darunter. Im Kurs gibt es das nur als einzelne Frage (Einheit 17 „Ganze Lieder begleiten“). Ein ganzes Lied Akkord für Akkord herauszuhören und die Begleitung dann aus dem Kopf zu setzen, ging bisher nicht.

**Entscheidung:**

- **Begleiten** bei 19 der 22 Lieder, zusammen 184 Akkordwechsel. Ohne Begleitung bleiben „Bruder Jakob“ (ein Kanon auf einem Akkord), „Greensleeves“ und „Drunken Sailor“ (ohne gesetzte Akkorde).
- **Zeilen:** Die Akkordwechsel folgen den Abschnitten der Melodie. Je Lied gibt es eine bis acht Zeilen mit mindestens zwei Wechseln.
  - Gleiche Akkorde hintereinander werden zusammengefasst. V und V⁷ gelten als derselbe Akkord.
  - Ein Test prüft, dass die Zeilen alle Wechsel lückenlos abdecken. Derselbe Akkord zweimal hintereinander kommt nur nach einer Pause in der Begleitung vor.
- **Auswahl:** I, IV und V (in Moll i, iv und V) und dazu die Akkorde, die das Lied sonst braucht, nach Stufen geordnet.
  - Bei „Amazing Grace“ kommt vi dazu, bei „We Wish You a Merry Christmas“ ii, iii und vi. Steht im Lied nur V⁷, heißt der Knopf auch so.
  - Jeder Knopf zeigt den Akkordnamen und die Stufe, römisch oder als Funktion wie in den Einstellungen.
- **Akkorde heraushören** (`…/akkorde/heraushoeren`): Zeile für Zeile mit Melodie und Begleitung.
  - Vor dem ersten Anhören erklingt der Grundakkord.
  - Ein getippter Akkord klingt kurz an. Ist er falsch, bleibt das Feld offen, und der Hinweis rät, auf den tiefsten Ton zu hören.
  - Hilfen: „Nur diese Stelle“ spielt den gesuchten Akkord mit seiner Stelle der Melodie. „Akkord zeigen“ markiert ihn (einmal je Akkord, zählt als Hilfe).
  - Nach jeder Zeile eine Pause: Die Zeile erklingt mit allen Akkorden, „Weiter“ bekommt den Fokus.
- **Aus dem Kopf begleiten** (`…/akkorde/aus-dem-kopf`): Man hört nur die Melodie und setzt die Akkorde von vorn bis zum Ende, ohne Pausen.
  - Nach zwei Fehlversuchen an einer Stelle ist der richtige Akkord markiert; das zählt als Hilfe.
  - **Die Begleitung sitzt** mit höchstens einem Fehler oder einer Hilfe im ganzen Lied.
- **Eingabe:**
  - Knöpfe oder die Tasten 1 bis 6 in der Reihenfolge der Auswahl, wie bei den Antworten in den Lektionen. Die Leertaste hört an und hält an, Enter geht nach einer Zeile weiter.
  - Am Mac (ab 40 rem Breite) liegt darunter eine Klaviatur von der Quinte unter dem Grundton bis zur None darüber. Drei gleichzeitig gehaltene Töne zählen als gegriffener Akkord, auf der Bildschirmklaviatur wie per MIDI. Jede Umkehrung zählt.
  - Ein Dreiklang braucht genau seine drei Töne. Beim Septakkord reichen Terz und Septime; Grundton und Quinte dürfen fehlen.
  - Ein gegriffener Akkord außerhalb der Auswahl (etwa a-Moll bei „Mary“) zählt als falsche Antwort. So merkt man, dass der Griff angekommen ist. Zwei Töne, lose Töne und Cluster zählen nicht.
  - Am Handy hochkant passt diese Klaviatur nur in zwei Reihen. Dort zeigt ein flaches Griffbild die Töne des gefundenen Akkords, getippt wird in der Auswahl.
  - Unter der Auswahl steht der Griff des zuletzt gefundenen Akkords, etwa „Griff für F: F – A – C“.
- **Ende:** Die Begleitung steht als Akkordzeilen mit Stufen zum Mitspielen da und lässt sich mit dem ganzen Lied anhören.
  - Nach dem Heraushören führt „Jetzt aus dem Kopf begleiten“ weiter, nach einer sitzenden Begleitung „In G-Dur begleiten“ in die nächste Tonart.
  - Die Tonarten sind dieselben wie bei der Melodie: das Original und die sechs nächsten bis drei Vorzeichen.
- **Liedseite:** neuer Abschnitt „Begleiten“ mit beiden Wegen und dem Stand je Tonart, dazu ein vierter Meilenstein „Begleitung sitzt“.
  - In der Übersicht hat jedes Lied mit Begleitung einen vierten Punkt. Die Zeile unter dem Titel nennt den Stand von Melodie und Begleitung.
- **Daten:** zwei neue Felder in `songProgress`: wann die Akkorde herausgehört wurden und das beste Ergebnis je Tonart. Eine neue Datenbankversion braucht es dafür nicht.
  - Das Backup prüft und bereinigt beide Felder.
  - Beim Zusammenführen gilt das frühere Herausgehört und je Tonart das bessere Ergebnis.
- **Tagesziel und Serie:** Eine ganz gesetzte Begleitung zählt wie eine Lektion, mit Lerntag-Moment. Die Übungszeit läuft als `songbook` mit.
- **Suche:** „Akkorde“, „begleiten“ und „Begleitung“ finden das Liederbuch und jedes Lied.
- **Aufgeräumt:** Der Kopf der Trainer-Seiten (`TrainerHeader`) und die Übungssitzung (`useSongSession`) sind jetzt gemeinsame Bausteine von Lied- und Akkord-Trainer.
- **Nebenbei behoben:** Auf der Kursseite „Nach Gehör spielen“ ragte am Handy hochkant der Knopf „Liederbuch“ über den Rand (seit D-139). Die Knopfzeile im Seitenkopf ist jetzt höchstens so breit wie die Seite und bricht um.

**Bewusst nicht:**

- Keine Rhythmusbewertung: Es zählt, welcher Akkord kommt, nicht wann.
- Keine Lage als Aufgabe: Jede Umkehrung zählt, Lagen übt der Kurs „Akkorde“.
- Keine neuen Begleitungen für „Greensleeves“ und „Drunken Sailor“: Sie bräuchten Akkorde wie VII und III. Damit würden sich auch die Kurs-Übungen mit diesen Liedern ändern. (Seit D-167 haben beide eine Begleitung, die Kurs-Übungen mit dem Liedanfang bleiben gleich.)
- Keine Karten im Tagestraining, wie beim Liederbuch.

**Prüfung:**

- Typprüfung, Lint und Formatierung ohne Befund.
- 2054 Unit-Tests grün. Neu sind 11 für Zeilen, Auswahl, Griffe, Griff-Erkennung (auch außerhalb der Auswahl), beide Wege und den Stand. Dazu kommt einer für Datenbank, Backup und Zusammenführen, zwei weitere sind erweitert. Dazu 71 Audio-Tests im Browser.
- E2E `songbook-chords.spec.ts` (10 Tests, Handy und Mac):
  - der ganze Weg von der Liedseite über Heraushören mit Tastenkürzeln, Hilfe, Zeilenpause und Akkordzeilen bis „Aus dem Kopf“ und weiter in G-Dur, dazu Meilenstein und Übersicht
  - Aufdecken nach zwei Fehlern und „Noch einmal“
  - am Mac Akkorde mit mehreren Fingern greifen (Grundstellung, Umkehrung, falscher Griff, Akkord außerhalb der Auswahl; zwei Töne und ein Cluster zählen nicht), am Handy das Griffbild
  - Lieder ohne Akkorde und unbekannte Adressen
  - axe auf Trainer, Hilfe, Zeilenende und Ende
- Alle 210 E2E-Tests grün (Handy und Mac, auch offline). Der Test mit 150 % Schrift prüft jetzt auch Liederbuch, Liedseite und die Kursseite „Nach Gehör spielen“.
- Tiefenprüfung aller Seiten mit drei neuen Adressen (hoch und quer, hell und dunkel, leer und mit Daten, an Handy und Mac): Sie hat den Überstand am Seitenkopf gefunden, nach der Korrektur 16 von 16 grün.
- Der Kurs „Nach Gehör spielen“ komplett am Handy durchgespielt (Tiefenprüfung, 38 Lektionen, 260 Fragen): jede Lektion richtig bewertet, kein Befund.
- Bildschirmfotos bei 390 und 1440 px, dunkel und hell, auch mit 150 % Schrift: nichts abgeschnitten, kein seitliches Scrollen.

### D-141 · 25.12.2026 · Im Takt begleiten: die Akkorde zur laufenden Melodie setzen

**Anlass:** Weiterarbeit an der App („denk dir sinnvolle Sachen und Verbesserungen aus“). Mit D-140 weiß man, welcher Akkord wohin gehört, aber nicht, ob man ihn rechtzeitig greift. Beim echten Begleiten läuft die Musik weiter: Der Wechsel muss auf den Schlag kommen. Dafür hatte das Liederbuch noch keinen Weg.

**Entscheidung:**

- **Im Takt begleiten** (`…/akkorde/im-takt`) bei denselben 19 Liedern wie D-140, als dritter Weg im Abschnitt „Begleiten“.
  - Ohrwerk zählt ein und spielt die Melodie. Man setzt jeden Akkord genau dann, wenn er wechselt, und lässt ihn klingen bis zum nächsten.
  - Am Ende steht, welche Wechsel im Takt saßen.
- **Einzähler:** ein Takt, bei 6/8 zwei Takte, dazu der Auftakt. Er klickt bis zum ersten Ton der Melodie, die Eins betont.
  - Im Lied klicken leise Schläge mit („Klick im Lied“, an und abschaltbar; `klick=aus` in der Adresse).
  - **Langsamer** spielt mit drei Vierteln des Tempos (`tempo=langsam`). Das zählt fürs Tagesziel, aber nicht als Bestwert.
- **Eingabe mit der Zeit des Anschlags:**
  - Knöpfe zählen beim Herunterdrücken, nicht erst beim Loslassen. Die Tasten 1 bis 6 zählen mit der Zeit des Tastendrucks.
  - Am MIDI-Keyboard zählt ein gegriffener Akkord ab seinem ersten Ton. Töne innerhalb von 120 ms gelten als ein Griff, jede Umkehrung zählt. Wer gebunden umgreift, setzt den neuen Akkord mit seinem letzten Ton.
  - Die gemessene Tipp-Latenz je Eingabeart (Einstellungen › Rhythmus) wird abgezogen. Ist noch keine gemessen, weist die Seite darauf hin.
  - Ein getippter Akkord klingt eine Oktave tiefer weiter, bis der nächste kommt (die linke Hand). Am MIDI-Keyboard klingen die eigenen Töne.
  - Vor dem Start lassen sich die Akkorde ausprobieren, das zählt nichts.
- **Bewertung je Wechsel:**
  - **Im Takt** heißt höchstens 120 ms neben dem Schlag, sonst **zu früh** oder **zu spät**.
  - Das Fenster eines Wechsels beginnt die halbe Lücke zum vorigen Wechsel vor ihm, höchstens einen halben Takt. Kommt darin kein passender Akkord, ist er **verpasst**.
  - Ein anderer Akkord im Fenster zählt als **falsch**. Derselbe Akkord noch einmal und der vorige Akkord bis zum Wechsel stören nicht. V und V⁷ gelten als derselbe Akkord.
  - Wackler sind zu früh, zu spät, verpasst und falsch zusammen. **Die Begleitung sitzt im Takt** mit höchstens einem Wackler.
  - Dazu die Neigung: Liegen die Wechsel im Mittel mehr als 25 ms vor oder nach dem Schlag, steht da „Du eilst“ oder „Du schleppst“, mit dem Wert in ms.
- **Während des Spielens:**
  - Oben stehen der Einzähler als große Zahl, danach „Takt 3 von 8“ und die Zählzeiten als Punkte.
  - Darunter die Akkorde wie in einem Leadsheet: je Zeile gleich viele Takte, jedes Feld so breit, wie der Akkord klingt. Am Handy sind es bei 4/4 zwei Takte je Zeile, sonst vier.
  - Zu sehen sind nur die aktuelle und die nächste Zeile. Eine Laufleiste zeigt, wo die Musik gerade ist; bei reduzierter Bewegung springt sie schlagweise.
  - Ein gespielter Wechsel zeigt sofort sein Ergebnis, ein verpasster, sobald sein Fenster vorbei ist. Ein Akkord, der aus der Zeile davor weiterklingt, steht leise am Zeilenanfang.
  - Am Handy liegen die Akkordknöpfe unten im Daumenbereich. Dafür gibt es die neue Hilfsklasse `focus-fill` für Fokus-Seiten.
  - Ein Bildschirmleser sagt nur die Abschnitte an („Einzähler“, „Die Melodie läuft.“), nicht jeden Takt: Das spräche sonst über die Musik.
  - Escape bricht ab, Enter oder Leertaste startet. Wechselt man in eine andere App, bricht der Durchgang ab, weil die Zeiten sonst nicht mehr stimmen.
- **Ende:**
  - Angezeigt werden „2 von 5 Wechseln im Takt“, die Wackler nach Art und die Neigung.
  - Danach folgt ein Urteil in vier Stufen: sitzt, fast, braucht noch Runden („Hör auf die Eins“), zu wenig gespielt.
  - Darunter liegt die ganze Zeitleiste mit Zeichen je Wechsel (Haken, Pfeil nach links oder rechts mit ms, Strich, Kreuz für falsche Akkorde) und einer Legende. Form und Wort tragen die Bedeutung, nicht nur die Farbe.
  - Nächster Schritt: Sitzt es, geht es in die nächste Tonart. Sitzt es langsamer, folgt „Im Tempo des Liedes“, sonst „Noch einmal“ oder „Langsamer“.
- **Zählt** nur, wenn mindestens die Hälfte der Wechsel gespielt wurde. Dann zählt der Durchgang wie eine Lektion, mit Lerntag-Moment, und die Übungszeit läuft als `songbook` mit. Jeder nächste Schritt geht über den Lerntag-Moment.
- **Liedseite:**
  - Der Abschnitt „Begleiten“ hat einen dritten Eintrag mit dem besten Ergebnis je Tonart.
  - Dazu kommt ein fünfter Meilenstein „Im Takt begleitet“, und die Übersicht zeigt fünf Punkte.
  - Der Stand heißt dann „Begleitung im Takt“. Nach „Aus dem Kopf begleiten“ führt „Jetzt im Takt begleiten“ weiter.
- **Daten:** neues Feld `chordsTimedBest` in `songProgress` (wenigste Wackler je Tonart), ohne neue Datenbankversion. Das Backup prüft und bereinigt es, beim Zusammenführen gilt je Tonart das bessere Ergebnis.
- **Suche:** „im Takt“, „mitspielen“ und „Timing“ finden das Liederbuch und jedes Lied.
- **Nebenbei behoben (D-140):** Am Handy hochkant hat die Akkord-Seite statt der Klaviatur ein Griffbild. Damit fehlte auch der Empfänger für das MIDI-Keyboard, und gegriffene Akkorde kamen nicht an. Die Seite hört jetzt selbst zu.

**Bewusst nicht:**

- Kein Anschlagsmuster: Bewertet wird der Wechsel, nicht ein Rhythmus innerhalb des Taktes.
- Keine Bewertung, wie lange ein Akkord klingt: Das Loslassen zählt nicht.
- Kein Mikrofon: Akkorde vom eigenen Klavier zu erkennen, wäre zu unsicher für eine Bewertung auf 120 ms.
- Keine Karten im Tagestraining, wie beim übrigen Liederbuch.

**Prüfung:**

- Typprüfung, Lint und Formatierung ohne Befund.
- 2080 Unit-Tests grün. Neu sind 22 für Pulse, Einzähler, Begleitspur, Fenster, Bewertung, Neigung, Griff-Erkennung mit Anschlagszeit, Zeitleiste und den Vorschlag der nächsten Tonart. Dazu kommen 3 für Stand und Wackler-Text und einer für Datenbank, Backup und Zusammenführen, zwei weitere sind erweitert. Dazu 71 Audio-Tests im Browser.
- E2E `songbook-timed.spec.ts` (7 Tests, Handy und Mac):
  - MIDI-Keyboard mit genauen Anschlagszeiten: pünktlich, 60 ms spät (noch im Takt), 300 ms zu früh. Geprüft werden Auswertung, Neigung, Urteil und die nächste Tonart über den Lerntag-Moment, dazu Stand und fünfter Meilenstein auf der Liedseite.
  - dunkel mit normaler Schrift, hell mit 150 %: kein seitliches Scrollen, axe vor dem Start, beim Spielen und am Ende. Dazu ein falscher Akkord, ein zu später und ein verpasster Wechsel.
  - Tippen: von der Liedseite über Ausprobieren, „Langsamer“, Enter und Escape (Fokus zurück auf „Los geht’s“) und einen ganzen Durchgang bis zurück zum Lied
  - zu wenig gespielt: zählt nicht, „Langsamer“ führt auf die passende Adresse
  - Lieder ohne Begleitung und unbekannte Lieder
  - axe auf einem Lied in F-Dur, bereit und beim Spielen
- `songbook-chords.spec.ts` hat einen Test mehr: MIDI-Akkorde am Handy ohne Klaviatur (die behobene Lücke).
- Alle 226 E2E-Tests (Handy und Mac, auch offline): im ersten Lauf 225 grün. Ein älterer MIDI-Test in einer Akkord-Lektion wackelte unter Last: Der erste Griff kam an, bevor die Klaviatur zuhörte. Er schickt den Griff jetzt erneut, bis er ankommt, und ist danach stabil grün.
- Tiefenprüfung aller Seiten mit drei neuen Adressen (hoch und quer, hell und dunkel, leer und mit Daten, an Handy und Mac): 16 von 16 grün.
- Bildschirmfotos bei 390 und 1440 px, dunkel und hell, auch mit 150 % Schrift. Danach geändert:
  - Felder, in denen ein Akkord weiterklingt, zeigen ihn jetzt leise.
  - „Fast im Takt“ stand auch bei vielen Wacklern; jetzt gibt es vier Urteile.
  - Die Akkordknöpfe liegen am Handy unten.
  - Die nächste Zeile ist nicht mehr durchscheinend (Kontrast).
  - Der Rahmen „jetzt“ erscheint nur in der laufenden Zeile.

### D-142 · 25.12.2026 · Heraushören: eigene Aufnahmen langsamer, in Schleife und mit Zeit zum Nachspielen

**Anlass:** Weiterarbeit an der App („denk dir sinnvolle Sachen und Verbesserungen aus“). Wer Klavier nach Gehör lernt, will am Ende echte Stücke heraushören, nicht nur die Lieder aus dem Liederbuch. Dafür braucht man ein Werkzeug, das eine Stelle immer wieder spielt, langsamer und ohne dass sie tiefer klingt, und das Zeit zum Nachspielen lässt. Bisher brauchte man dafür eine andere App, und die Notizen lagen woanders.

**Entscheidung:**

- **Heraushören** (`/ueben/heraushoeren`) unter Üben › Frei üben, direkt nach dem Liederbuch. Die Suche findet es unter „heraushören“, „transkribieren“, „mp3“, „Schleife“, „langsamer“ und ähnlichen Wörtern.
- **Aufnahme hinzufügen:** eine Audio- oder Videodatei bis 100 MB (MP3, M4A, AAC, WAV, AIFF, CAF, FLAC, OGG, Opus, WebM, MP4, M4V, MOV).
  - Ohrwerk prüft Größe und Art und fragt dann den Browser, ob er die Datei abspielen kann. Leere, zu große, falsche und kaputte Dateien werden in einem Satz erklärt.
  - Die Datei bleibt auf dem Gerät. Stand und Datei liegen in zwei neuen Tabellen (`recordings`, `recordingFiles`, Datenbank Version 5), damit das Merken der Stelle nicht jedes Mal die ganze Datei neu schreibt. Beim Hinzufügen bittet Ohrwerk den Browser um dauerhaften Speicher.
  - **Nicht im Backup:** Die Sicherungsdatei bliebe sonst nicht klein genug zum Hin- und Herschicken, und die Originaldatei hat man ohnehin. Das steht in der Liste, bei „Daten“ in den Einstellungen und im Dialog „Backup laden“. Beim Ersetzen durch ein Backup bleiben die Aufnahmen erhalten.
  - Die Liste zeigt die zuletzt geöffnete Aufnahme zuerst, mit Länge, Größe und Zahl der Abschnitte, darunter den belegten Speicher.
- **Spieler** (`/ueben/heraushoeren/:id`, Konzentrationsmodus ohne Navigation):
  - **Wellenbild als Schieberegler:** Tippen oder Ziehen springt. Mit der Tastatur springen die Pfeile 5 s, Bild auf und ab 30 s, Pos1 und Ende an Anfang und Schluss.
  - Das Wellenbild wird einmal berechnet (1000 Spitzen) und mit der Aufnahme gespeichert. Das gilt für Stücke bis 10 Minuten, denn der Browser dekodiert intern in voller Abtastrate, und das soll auch ein kleineres iPhone schaffen. Längere Stücke bekommen einen schlichten Balken. Gespielter Teil und Abspielkopf laufen über eine CSS-Variable mit, ohne dass die Seite neu zeichnet.
  - **Tempo** 50 bis 100 % in 5-%-Schritten, dazu Knöpfe für 50, 75 und 100 %. Die Tonhöhe bleibt (`preservesPitch`).
  - **Schleife:** „Anfang setzen“ und „Ende setzen“, während die Musik läuft (Tasten A und B). „Ende“ ohne Anfang nimmt die 5 Sekunden davor. Beide Punkte lassen sich in Zehntelsekunden verschieben, und die Schleife ist mindestens 0,25 s lang. Mit dem Ende läuft sie sofort; „Schleife wiederholen“ (Taste L) schaltet sie aus und wieder an.
  - **Pause vor der Wiederholung:** keine, kurz (2 s) oder „Zum Nachspielen“. Dann ist es so lange still, wie die Stelle im gewählten Tempo dauert (1,5 bis 30 s). Unten steht „Jetzt du“ mit den Sekunden, die noch bleiben; „Weiter“ überspringt die Pause.
  - **Abschnitte:** Die Schleife lässt sich als Abschnitt merken („Abschnitt 1“, „Abschnitt 2“ …), umbenennen und löschen, mit „Rückgängig“ gleich danach. Antippen übt den Abschnitt in Schleife; der laufende ist markiert.
  - **Töne suchen:** eine Klaviatur über zwei Oktaven, verschiebbar, auch mit MIDI-Keyboard. Die zuletzt gespielten Töne stehen darunter („Gespielt: c¹ e¹ g¹“) und gehen mit einem Tipp in die Notizen.
  - **Notizen** je Aufnahme (zum Beispiel Tonart, Akkorde, erste Töne). Sie speichern sich nach einer kurzen Pause beim Tippen, beim Verlassen des Feldes, beim Wechsel in eine andere App und beim Schließen.
  - **Bedienleiste unten**, auch dann in Reichweite, wenn man weiter unten auf der Klaviatur spielt: 5 s zurück, Abspielen, 5 s vor, die Zeit und die Schleife. Ist die Leiste in `rem` gemessen zu schmal (kleines Handy, große Schrift), steht die Zeit in einer eigenen Zeile darüber.
  - **Ohrwerk merkt sich alles:** Stelle, Tempo, Schleife, Pause, Abschnitte und Notizen. Beim nächsten Öffnen geht es an derselben Stelle weiter.
  - Am Mac: Leertaste, Pfeile, A, B und L, nicht in Textfeldern. Die Aufnahme ist bei der Mediensteuerung des Geräts angemeldet (Media Session: Abspielen, Pause, Springen). Solange die Musik läuft, bleibt der Bildschirm an.
  - Umbenennen und Löschen unter „Mehr zu dieser Aufnahme“. Löschen fragt vorher nach.
- **Ehrliche Übungszeit:** Es zählt nur, solange die Seite sichtbar ist und die Musik oder die Pause zum Nachspielen läuft, und 20 Sekunden nach jedem Ton auf der Klaviatur. Liegen lassen zählt nicht. Die Zeit landet als Sitzung `transcribe` ohne Fragen im Tagesziel, ab einer Sekunde und höchstens eine Stunde je Sitzung.
- **Nebenbei behoben:** Die schwarzen Tasten der Bildschirmklaviatur lagen auf derselben Ebene wie feste Seitenköpfe und schoben sich beim Scrollen darüber. Die Klaviatur hat jetzt eine eigene Ebene (`isolate`).

**Bewusst nicht:**

- Kein Transponieren und kein Equalizer: Das ginge nur über Web Audio. Dann spielt Safari am iPhone nicht mehr zuverlässig über den Sperrbildschirm, und lange Dateien müssten ganz in den Speicher. Langsamer ohne andere Tonhöhe kann das Audio-Element selbst, und das reicht zum Heraushören.
- Keine automatische Ton- oder Akkorderkennung: Das Heraushören ist die Übung.
- Keine Cloud und kein Teilen: Die Aufnahme verlässt das Gerät nicht.
- Nicht im Backup und keine Karten im Tagestraining.
- Kein Videobild: Von Videos zählt nur der Ton.

**Prüfung:**

- Typprüfung, Lint und Formatierung ohne Befund.
- 2106 Unit-Tests grün. Neu sind 17 für Schleife (Anfang, Ende, Feinjustieren, Grenzen), Abspielen, Pause, Tempo, Zeiten, Abschnittsnamen, Dateiprüfung und Wellenbild. Dazu kommen 4 für die Datenbank (Migration von Version 4, Stand und Datei getrennt, nicht im Backup und erhalten beim Ersetzen, Übungszeit gedeckelt) und 4 für die ehrliche Übungszeit (nur bei laufender Musik, 20 Sekunden nach einem Ton, nichts bei unsichtbarer Seite, nichts unter einer Sekunde). Ein Suchtest ist neu, einer angepasst. Dazu 71 Audio-Tests im Browser.
- E2E `transcribe.spec.ts` (6 Tests, Handy und Mac, Aufnahme als WAV im Test erzeugt):
  - über Üben hinein, Aufnahme laden, abspielen, Schleife setzen, „Jetzt du“ und „Weiter“, Abschnitt merken, Tempo, Klaviatur in die Notizen; nach dem Neuladen ist alles noch da; Liste mit Länge und Abschnitt; axe und keine Konsolenfehler
  - am Mac Leertaste, A, B, L und Pfeil; am Handy „Ende“ ohne Anfang. Dazu Umbenennen, Abschnitt umbenennen, löschen und zurückholen, Abschnitt antippen, Aufnahme löschen mit Rückfrage
  - Textdatei, kaputte MP3 und unbekannte Aufnahme werden erklärt
  - Übungszeit: drei Sekunden Musik zählen, die stille Zeit danach nicht
  - axe hell und dunkel während „Jetzt du“
- Die Liste ist in der axe-Prüfung aller Seiten (hell und dunkel), Liste und unbekannte Aufnahme sind in der Tiefenprüfung.
- Alle 238 End-to-End-Tests am Mac und am Handy grün, nach den letzten Änderungen `transcribe.spec.ts` und die axe-Prüfung aller Seiten noch einmal.
- Tiefenprüfung aller Seiten mit den zwei neuen Adressen (hoch und quer, hell und dunkel, leer und mit Daten, an Handy und Mac): 16 von 16 grün.
- Bildschirmfotos bei 320, 390, 430 und 1440 px, dunkel und hell, mit 100, 120 und 150 % Schrift. Danach geändert:
  - Bei 150 % zerfiel die Zeit in der Bedienleiste in eine senkrechte Zeichenspalte, und „Jetzt du“ wurde zu „J.“. Jetzt rückt die Zeit in eine eigene Zeile.
  - Die Feinregler für Anfang und Ende stießen bei großer Schrift aneinander. Sie stehen jetzt untereinander, sobald nebeneinander kein Platz ist.
  - Schwarze Tasten über dem festen Kopf (siehe oben).
  - Am Handy steht „läuft gerade“ beim Abschnitt nur noch für Bildschirmleser, damit die Zeitangabe nicht umbricht.
  - Kopf und Bedienleiste verdecken keine Elemente mehr, zu denen man mit Tab springt (Scroll-Abstand oben und unten).
- Durchsicht des Codes, danach geändert:
  - Lief die Musik im Hintergrund weiter und hielt man sie über den Sperrbildschirm an und spielte weiter, zählte Zeit bei unsichtbarer Seite mit. Jetzt zählt sie erst wieder ab dem Moment, in dem die Seite sichtbar ist.
  - Das Wellenbild entsteht nur noch für Stücke bis 10 statt 20 Minuten (Speicher am iPhone, siehe oben).
  - Kannte der Browser die Länge noch nicht (manche iPhones melden sie erst beim Abspielen), stand in der Liste „0:00“. Jetzt steht dort nur die Größe, bis die Länge bekannt ist.
  - Notizen, die man kurz vor dem Wechsel in eine andere App getippt hatte, speicherten sich erst nach der Rückkehr. Am iPhone kann die Seite im Hintergrund vorher beendet werden, deshalb speichert jetzt schon der Wechsel. Im Browser nachgeprüft: Nach dem Wechsel stehen die Notizen nach 0,15 s in der Datenbank, ohne Wechsel erst nach der üblichen Pause.
  - Ein Platzhalter im ersten E2E-Test hätte Konsolenfehler verschluckt. Jetzt prüfen alle Tests ausdrücklich, dass keine auftreten.

### D-143 · 25.12.2026 · Lieder auffrischen: Auswendiges kommt in wachsenden Abständen wieder

**Anlass:** Weiterarbeit an der App. Die Lernkarten kommen im Tagestraining wieder, bevor man sie vergisst (FSRS, D-010). Die Lieder im Liederbuch kamen bisher nicht wieder: Ein Lied, das heute auswendig sitzt, ist nach ein paar Wochen ohne Spielen wieder weg. Eine ruhige Erinnerung, welches Lied gerade dran ist, hält das Repertoire am Leben, auch wenn man abends nur kurz am iPhone übt.

**Entscheidung:**

- **Jedes Lied, das auswendig sitzt** (am Stück mit höchstens einem Vertipper, D-139), bekommt denselben Gedächtnisstand wie eine Lernkarte. Es gelten dieselben FSRS-Einstellungen wie im Tagestraining: 90 % Behalten als Ziel, kein Zufallsversatz.
  - Der Stand liegt in `songProgress.review`. Die Datenbank bleibt auf Version 5, weil das Feld nicht durchsucht wird.
  - Er ist im Backup. Ein unvollständiger Stand fällt beim Laden weg, der Rest der Zeile bleibt.
  - Beim Zusammenführen zweier Geräte gilt, wie bei den Karten, der zuletzt wiederholte Stand.
- **Was zählt:** nur „Am Stück“ mit der Melodie.
  - Ohne Fehler zählt als „gut“, ein Vertipper als „schwer“, mehr als „nicht gewusst“. Hilfen zählen wie Fehler.
  - Wie bei den Karten zählt nur der erste Durchgang des Tages. Wer danach weiterspielt, verschlechtert nichts.
  - Ein wackliger Durchgang in einer Tonart, die noch nie saß, ist Transponieren und kein Vergessen. Der Plan bleibt dann, wie er ist.
  - Heraushören (mit Hilfen) und Begleiten zählen nicht.
- **Abstände:**
  - Das erste Mal kommt das Lied nach 3 Tagen wieder, mit einem Vertipper nach 2.
  - Bei sicheren Durchgängen wachsen die Abstände (3, 14, 57 Tage). Es sind höchstens 60 Tage, denn ohne Deckel kämen nach dem dritten Mal ein halbes Jahr und mehr, und das ist für die Finger zu lang.
  - Wackelt ein Lied in einer Tonart, die schon saß, kommt es am nächsten oder übernächsten Tag wieder.
- **Ältere Stände:** Lieder, die schon vor D-143 auswendig saßen, gelten als zuletzt sicher gespielt, als ihr Stand zuletzt gespeichert wurde. Dieser abgeleitete Plan wird in der Datenbank festgehalten, bevor Begleiten oder Weitermachen beim Heraushören das Speicherdatum verschiebt. Sonst rückte das Auffrischen mit.
- **Anzeige:**
  - **Liederbuch:** oben „Zum Auffrischen“.
    - Höchstens drei Lieder stehen dort, das am längsten fällige zuerst. Bei jedem steht „Zuletzt vor 12 Tagen am Stück gespielt“, dazu die Tonart, wenn es nicht das Original ist.
    - Die Zeile führt direkt zu „Am Stück“, in der Originaltonart, falls sie sitzt, sonst in der ersten, die sitzt.
    - Bei mehr als drei Liedern steht darunter „Danach sind noch 2 weitere dran.“
    - Ist nichts fällig, nennt eine ruhige Zeile das nächste Lied und wann es dran ist.
  - **Startseite:** nach dem Tagestraining der Block „Lieder auffrischen“, nur wenn etwas fällig ist. Er nennt das am längsten fällige Lied und hat den Knopf „Am Stück spielen“, dazu den Link „2 weitere im Liederbuch“.
  - **Liedseite:** In einer Tonart, die sitzt, sagt „Am Stück spielen“ entweder „Zum Auffrischen dran“ oder „Auswendig in C-Dur · Auffrischen in 12 Tagen“.
  - **Ende eines Durchgangs:** „Zum Auffrischen kommt das Lied in 14 Tagen wieder.“
  - Die Suche findet das Liederbuch auch unter „auffrischen“, „wiederholen“ und „vergessen“.
- **Ohne Springen:** Daten, die erst nach einem Seitenwechsel ankommen, zeichnet React erst nach dem Übergang (View Transitions, D-133).
  - Im Liederbuch erschien der Abschnitt deshalb eine halbe Sekunde nach der Liste und schob sie um seine Höhe nach unten (gemessen: 575 ms).
  - Jetzt hält ein Speicher den Fortschritt aller Lieder ständig aktuell. Die Dexie-Abfrage startet beim ersten Gebrauch und läuft weiter, auch während des Spielens. Liste und Abschnitt stehen im ersten Bild (gemessen: gleichzeitig).
- **Nebenbei behoben:** Bei großer Schrift auf einem kleinen Handy (320 px, 150 %) brachen „Tagestraining“ und „Lieder auffrischen“ in den Startblöcken mitten im Wort um. Neben der Platte blieben 152 px, „Tagestraining“ braucht 191. Reicht der Platz in rem gemessen nicht, steht die Platte jetzt über dem Text (Container-Abfrage). Bei 390 px und 150 % bleibt sie daneben, denn dort passt es.
- **Aufgeräumt:**
  - Was die Datenbank vom Liederbuch braucht (`CLEAN_MAX`, `cleanKeys`, `SongProgress`), liegt jetzt in `song-progress.ts`. So rechnet sie den Plan, ohne Lieder und Klänge zu laden.
  - Der FSRS-Kern kennt jetzt einen Gedächtnisstand ohne Kartenangaben (`SrsMemory`, `newMemory`, `reviewMemory`). Die Karten nutzen denselben Weg, ihr Verhalten ist unverändert.

**Bewusst nicht:**

- Kein Pop-up, keine Mitteilung und keine Zahl an der Navigation. Der Block erscheint nur, wenn etwas dran ist, und verschwindet nach dem Spielen.
- Keine Lieder im Tagestraining: Sie brauchen die Klaviatur und ein paar Minuten, das Tagestraining besteht aus kurzen Häppchen.
- Begleiten frischt die Melodie nicht auf. Es übt etwas anderes.
- Keine Einstellung: Wer keine Lieder auswendig kann, sieht nichts davon.

**Prüfung:**

- Typprüfung, Lint und Formatierung ohne Befund.
- 2122 Unit-Tests grün. Neu sind 16:
  - 11 für die Auffrisch-Logik: Bewertung, Start erst mit dem ersten sicheren Durchgang, nur einmal am Tag, wachsende und gedeckelte Abstände, langsamer mit Vertipper, Wackler in sicherer und in neuer Tonart, alte Stände, fällig nach Kalendertag, Reihenfolge, Tonart zum Auffrischen.
  - 3 für die Übersicht: Reihenfolge und Tonart, nächstes Lied, nichts ohne auswendige Lieder.
  - 2 für die Datenbank: Plan nach dem Spielen am Stück, Plan alter Stände festhalten.
  - Backup- und Zusammenführungstests prüfen jetzt auch den Gedächtnisstand.
  - Dazu 71 Audio-Tests im Browser.
- E2E `songbook.spec.ts`:
  - Neuer Test (Handy und Mac): Zwei fällige Lieder, eins davon ein alter Stand und eins sitzt nur in G-Dur, stehen am Start und oben im Liederbuch, mit axe.
  - Die Liedseite sagt „dran“. Nach einem sicheren Durchgang kommt das Lied mehr als fünf Tage später wieder, und die Liedseite nennt denselben Abstand.
  - Danach bleibt nur das andere Lied übrig.
  - Der bestehende Test prüft zusätzlich die Zeile am Ende des ersten auswendigen Durchgangs und die ruhige Zeile im Liederbuch.
- Die gemeinsamen Testdaten (Statistik, Tiefenprüfung, große Schrift) enthalten jetzt auch Lieder: eins fällig, eins sitzt, eins angefangen.
- Alle 240 End-to-End-Tests am Mac und am Handy grün.
- Tiefenprüfung aller Seiten (hoch und quer, hell und dunkel, leer und mit Daten, an Handy und Mac): 16 von 16 grün.
- Bildschirmfotos bei 320, 430 und 1440 px, dunkel und hell, auch mit 150 % Schrift. Gemessen und behoben: das Springen der Liste und das Umbrechen mitten im Wort (siehe oben).

### D-144 · 26.12.2026 · Falscher Ton im Lied: hören, wo eine bekannte Melodie nicht stimmt, ohne Klavier

**Anlass:** Weiterarbeit an der App. Du übst oft abends am iPhone oder unterwegs. Das Liederbuch (D-139 bis D-143) braucht aber die Klaviatur: Heraushören, am Stück spielen und Begleiten gehen am Handy nur mit Tippen auf kleinen Tasten, unterwegs kaum. Dabei steckt in jedem dieser Schritte dieselbe Fähigkeit: das Lied innerlich hören und merken, wenn etwas nicht dazu passt. Diese Fehlersuche geht auch nur mit den Ohren, mit Kopfhörern im Bus.

**Entscheidung:**

- **Eine Runde** hat 6 kurze Stellen aus verschiedenen Liedern des Liederbuchs, jede in einer zufälligen Tonart aus dem Liederbuch.
  - Eine Stelle sind zwei aufeinanderfolgende Abschnitte eines Liedes, meist zwei Textzeilen.
  - Meist klingt darin ein Ton falsch. Du tippst auf den Ton, an dem es nicht stimmt, oder auf „Kein falscher Ton“, dann auf „Prüfen“.
- **Welche Lieder:**
  - Ohne Übung nur Lieder aus der leichten Stufe: Die bekannten Kinderlieder hat man im Ohr.
  - Jedes Lied, das du im Liederbuch anfängst, kommt dazu, auch aus den schweren Stufen. Lieder, an denen du schon geübt hast, kommen öfter dran: angefangen doppelt so oft wie ein neues, herausgehört dreimal, auswendig viermal so oft.
  - In einer Runde kommt kein Lied zweimal, solange es genug Lieder gibt.
- **Der falsche Ton:**
  - „Deutlich“ (Standard): einen Halbton daneben und nicht in der Tonart. In Moll gelten alle drei Formen als Tonart, damit ein erhöhter sechster oder siebter Ton nicht als Fehler durchgeht. Das fällt meist sofort auf.
  - „Fein“: der Nachbarton aus der Tonleiter, einen Halb- oder Ganzton daneben. Er passt in die Tonart, man hört ihn nur, wenn man das Lied kennt. Möglichst nicht der Ton, der direkt davor oder danach kommt: Sonst klingt es nur, als wäre ein Ton verrutscht.
  - Die ersten beiden Töne stimmen immer, damit das Ohr einen Halt hat. Sie sind als leere Kreise gezeichnet und nicht wählbar.
  - Geändert werden nur leitereigene Töne. Chromatische Töne im Lied (etwa das Dis in „Für Elise“) bleiben, wie sie sind.
  - Töne kürzer als ein halber Schlag ändern sich nur, wenn die Stelle keine längeren hat. Sonst wäre der Fehler kaum zu hören.
- **Raten reicht nicht:** Eine Stelle stimmt mit 20 % Wahrscheinlichkeit ganz, nie die erste und höchstens zwei je Runde. So ist „Kein falscher Ton“ eine echte Antwort.
- **Anzeige:**
  - Jeder Ton ist ein Punkt, so hoch, wie er klingen soll, verbunden zur Melodielinie, ein Abschnitt je Zeile.
  - Beim Abspielen hebt sich der gerade klingende Ton hervor, im Takt der Wiedergabe. So weiß man, auf welchen Punkt man tippen muss.
  - In der Frage stehen keine Noten und keine Tonnamen. Die Melodie hat man im Kopf, die Linie zeigt nur, wo man ist.
- **Klang:**
  - Mit Begleitung (Standard, bei allen Liedern mit Akkorden) klingen die Akkorde des Liedes darunter.
  - Ohne Begleitung klingt vorher der Grundakkord, damit die Tonart im Ohr ist.
  - „Langsamer“, Leertaste (abspielen und anhalten) und L (langsamer) wie in den Lektionen.
  - Schwierigkeit und Begleitung merkt sich die App.
- **Nach dem Prüfen:**
  - Die Lösung nennt Ton, Richtung und Abstand in der Schreibweise der Tonart: „Der 8. Ton war einen Halbton zu hoch: Cis statt C.“ Bei einer Stelle ohne Fehler: „Diesmal stimmte jeder Ton.“
  - Im Bild steht ein Haken über dem falschen Ton und ein Kreuz an deiner Wahl. Die Legende darunter sagt, was was ist, also nicht nur Farbe.
  - Lag die Wahl genau einen Ton daneben: „Knapp daneben: Der falsche Ton kam direkt danach.“
  - Zum Nachhören gibt es „Mit Fehler“, „Richtig“ und „Unterschied hören“ (erst mit Fehler, kurze Pause, dann richtig). Dabei steht über der Melodie „Jetzt: mit Fehler“ oder „Jetzt: richtig“.
  - Umentscheidungen vor dem Prüfen zählen wie in den Lektionen (D-137).
- **Ende der Runde:**
  - Ganz oben steht das Ergebnis, etwa „5 von 6 gefunden“, mit ruhigem Lob.
  - Darunter stehen alle Stellen der Runde mit ihrem Ergebnis. Jede lässt sich noch einmal anhören: mit Fehler als Unterschied zum Original, ohne Fehler so, wie sie war.
  - Bei „Deutlich“ mit höchstens einem Fehler kommt der Hinweis auf „Fein“.
  - Weiter geht es mit „Neue Runde“ oder „Zum Liederbuch“.
- **Tagesziel:** Eine Runde zählt wie ein ganzes Lied als Lektion, mit der Übungszeit. Die Sitzung speichert Stellen und Treffer. Eine abgebrochene Runde zählt als Übungszeit, nicht als Lektion.
- **Zu finden:**
  - im Liederbuch im neuen Abschnitt „Ohne Klavier“ ganz oben,
  - unter Üben bei „Frei üben“ direkt nach dem Liederbuch,
  - in der Suche, auch unter „Fehler“, „schief“, „unterwegs“, „ohne Klavier“ und „Kopfhörer“.
  - Der Name ist „Falscher Ton im Lied“, weil es im Kurs Tonleitern schon die Einheiten „Falscher Ton“ gibt. Die Suche zeigte sonst dreimal denselben Namen.
- **Ohne Maus:** Die Töne sind eine Auswahlgruppe. Pfeiltasten wandern, ohne zu wählen. Leertaste oder Klick wählt. Enter wählt und prüft beim zweiten Mal. Für Bildschirmleser heißt jeder Ton „Ton 5“, nach dem Prüfen mit „klang falsch“ oder „deine Wahl“. Die Erklärung über der Melodie gehört zur Auswahl.
- **Nebenbei:**
  - Die Rückmeldung der Lektionen kann jetzt Lösungen ohne „Richtig war:“ zeigen, die Hörknöpfe auch nach richtigen Antworten und mit eigenen Beschriftungen. Bestehende Fragen sehen aus wie vorher.
  - Jede neue Stelle und das Ergebnis beginnen oben auf der Seite. Am kleinen Handy stand man sonst nach „Weiter“ mitten in der Melodie.
  - Ein Test von „Heraushören“ (D-142) scheiterte unter Last ab und zu. Er las die Position in ganzen Sekunden (abgerundet), die Schleife beginnt aber auf die Zehntelsekunde genau. So lag das Ende manchmal nur eine Zehntelsekunde hinter dem Anfang, und die App lehnte die Schleife zu Recht als zu kurz ab. Der Test wartet jetzt zwei ganze Sekunden.

**Bewusst nicht:**

- Keine Klaviatur und kein Mikrofon: Es soll mit Kopfhörern unterwegs gehen.
- Nur falsche Tonhöhen, keine falschen Rhythmen. Ein verschobener Rhythmus ist eine eigene Fähigkeit, und bei Liedern, die man nur ungefähr im Ohr hat, wäre er nicht eindeutig.
- Kein Zeitdruck, keine Punkte, keine Serie über Runden.
- Die Runde frischt keine Lieder auf (D-143). Auffrischen heißt, das Lied am Klavier zu spielen.
- Keine unbekannten Lieder: Ohne innere Vorstellung gäbe es nichts zu vergleichen. Schwerere Lieder kommen erst dazu, wenn du sie im Liederbuch anfängst.
- Kein Platz im Tagestraining: Die Stellen sind keine Lernkarten, und eine Runde dauert länger als ein Häppchen.

**Prüfung:**

- Typprüfung, Lint und Formatierung ohne Befund.
- 2143 Unit-Tests grün. Neu sind 21:
  - 16 für die Logik: Töne der Tonart (Moll mit allen drei Formen), „Deutlich“ nie leitereigen, „Fein“ möglichst nicht der Nachbar, erste Töne und chromatische Töne bleiben, jedes Lied hat in jeder Tonart und Stufe eine Stelle mit möglichem Fehler, Stelle aus zwei Abschnitten, falscher Ton passt zur Stufe, Stelle ohne Fehler, Runde mit sechs verschiedenen Liedern (erste mit Fehler, höchstens zwei ohne), Liederauswahl ohne und mit Übung, gleiche Saat gleiche Runde, Auswertung mit „knapp daneben“, Klang mit und ohne Fehler, Grundakkord ohne Begleitung, Schreibweise der Lösung.
  - 2 für die Schreibweise eines um einen Halbton geänderten Tons.
  - 2 für die Datenbank: Eine Runde zählt Zeit und Lektion genau einmal, auch nach Backup und Zusammenführen.
  - 1 für die Einstellungen.
  - Dazu 71 Audio-Tests im Browser.
- E2E `wrong-note.spec.ts`, 3 neue Tests an Handy und Mac:
  - Eine ganze Runde vom Üben aus: Schwierigkeit umschalten, eine falsche Wahl mit Lösung, Markierung und „Unterschied hören“, dann „5 von 6 gefunden“ mit Hinweis auf „Fein“. Sitzung und Tagesziel stehen in der Datenbank, der Lerntag-Moment erscheint.
  - Tastatur und „Kein falscher Ton“ in einer festen Runde: wandern ohne Wählen, Leertaste wählt, Enter prüft und geht weiter, der Fokus springt richtig.
  - axe auf Start, Frage, Auswahl, Rückmeldung und Ergebnis, dazu der Eintrag im Liederbuch.
- Alle 246 End-to-End-Tests am Mac und am Handy grün. Der Test von „Heraushören“ lief nach der Korrektur (siehe oben) dreimal hintereinander grün.
- Tiefenprüfung aller Seiten, jetzt mit der neuen Seite (hoch und quer, hell und dunkel, leer und mit Daten, an Handy und Mac): 16 von 16 grün.
- Bildschirmfotos einer ganzen Runde bei 320 px mit 150 % Schrift, 430 px hoch und quer und 1440 px, dunkel und hell. Gesehen und behoben: Der klingende Ton war zu unauffällig, der Haken stieß an tiefe Punkte, nach „Weiter“ stand man am kleinen Handy mitten in der Melodie, und im Rückblick wurden lange Liedtitel abgeschnitten.

### D-145 · 26.12.2026 · Stufen im Lied: hören, auf welcher Stufe eine bekannte Melodie steht, ohne Klavier

**Anlass:** Weiterarbeit an der App. „Falscher Ton im Lied“ (D-144) übt das innere Hören ohne Klavier. Zum Nachspielen nach Gehör gehört noch ein zweiter Schritt: zu wissen, wo man in der Tonart steht. Der Kurs „Tonstufen“ übt das mit erfundenen Tonfolgen nach einer Kadenz. In echten Liedern klingt eine Stufe aber anders, weil die Melodie davor zu ihr hinführt. Wer im Lied hört „hier steht die 5“, findet den Ton am Klavier, ohne zu suchen. Auch das geht nur mit den Ohren, unterwegs mit Kopfhörern.

**Entscheidung:**

- **Eine Runde** hat 8 Stellen aus verschiedenen Liedern des Liederbuchs. Alle 22 Lieder sind dabei.
  - Erst klingt eine Kadenz in der Tonart wie im Kurs „Tonstufen“, dann eine Stelle aus einem Lied. Die Melodie bleibt auf einem Ton stehen, er klingt mindestens zwei Schläge lang.
  - Du wählst die Stufe dieses Tons, dann „Prüfen“.
  - Eine Stelle sind wie bei D-144 bis zu zwei aufeinanderfolgende Abschnitte. Gefragt ist frühestens der dritte Ton.
- **Stufen:**
  - „1 · 3 · 5“ (Standard): Grundton, Terz und Quinte, die Töne des Grundakkords.
  - „1–5“: dazu die 2 und die 4. „1–7“: alle sieben Stufen der Tonleiter.
  - In Moll heißen die Knöpfe 1, 2, ♭3, 4, 5, ♭6 und ♭7.
  - Jede Stufe der Auswahl kommt in einer Runde gleich oft dran, gemischt und nie zweimal hintereinander. Fehlt eine Stufe in allen Liedern, entfällt sie.
  - Gefragt sind nur leitereigene Töne, die mindestens einen halben Schlag dauern. Chromatische Töne (etwa in „Für Elise“) und der erhöhte siebte Ton in Moll sind nie gefragt: Sie haben keinen eigenen Knopf.
- **Welche Lieder und Tonarten:**
  - Lieder, die du im Liederbuch übst, kommen öfter: angefangen doppelt, herausgehört dreimal, auswendig viermal so oft wie ein neues. Neue Lieder kommen auch dran, denn die Stufe lässt sich auch in einem unbekannten Lied hören.
  - Kein Lied kommt zweimal in einer Runde.
  - Die Tonarten des Liederbuchs wechseln reihum, keine kommt öfter als zweimal. So bleibt die Stufe im Ohr und nicht ein bestimmter Ton.
- **Anzeige:**
  - Vor dem Prüfen ist jeder Ton ein Punkt auf einer waagerechten Linie, Zeile für Zeile wie im Lied, nur bis zum gefragten Ton. Der gefragte Ton ist ein Ring mit „?“ darunter. Höhen zeigt die Linie noch nicht, sonst verriete sie die Stufe.
  - Beim Abspielen hebt sich der klingende Ton hervor.
  - Nach dem Prüfen gleiten die Punkte in ihre Höhen, und die ganze Stelle erscheint mit der Stufe unter jedem Ton. So sieht man, wie sich die Melodie durch die Tonart bewegt. Der gefragte Ton ist farbig, die Knöpfe zeigen Haken und Kreuz.
  - Die Stufen heißen wie in den Einstellungen: Zahlen, Silben (do, re, mi) oder Tonnamen der Tonart. Bei Silben und Tonnamen steht die Zahl klein darunter.
- **Klang:**
  - Mit Begleitung (Standard) klingen die Akkorde des Liedes unter der Melodie. Der Akkord unter dem gefragten Ton klingt mit ihm aus.
  - Ohne Begleitung klingt nach der Kadenz nur die Melodie. Das ist etwas schwerer.
  - „Noch einmal“, „Langsamer“, Leertaste und L wie in den Lektionen. Stufen und Begleitung merkt sich die App.
- **Nach dem Prüfen:**
  - Die Auflösung klingt von selbst: vom Ton schrittweise zum Grundton, wie im Kurs „Tonstufen“. So hört man, wohin die Stufe will.
  - Die Lösung nennt Stufe, Ton und Tonart: „Die Melodie blieb auf Stufe 5 stehen: B in Es-Dur.“ Lag die Wahl eine Stufe daneben, heißt es: „Knapp daneben: Das ist die Nachbarstufe.“
  - Nach einem Fehler gibt es „Mit deiner Stufe“ (die Stelle endet auf der gewählten Stufe), „Wie im Lied“ und „Unterschied hören“ (erst deine Stufe, kurze Pause, dann das Original). Dabei steht über der Melodie, welche Fassung gerade klingt. Darunter stehen die Hörmerkmale beider Stufen aus dem Kurs, etwa „Stufe 5: Stabil und offen wie ein zweites Zuhause.“
  - „Auflösung“ und „Ganze Stelle“ gibt es auch nach richtigen Antworten.
  - Umentscheidungen vor dem Prüfen zählen wie in den Lektionen (D-137).
- **Ende der Runde:**
  - Ganz oben steht das Ergebnis, etwa „7 von 8 Stufen erkannt“, mit ruhigem Lob. Bei höchstens einem Fehler kommt der Hinweis auf die nächste Auswahl.
  - „Deine Stufen“ zeigt für jede Stufe, wie oft sie richtig war, Moll getrennt.
  - Darunter stehen alle Stellen der Runde zum Nachhören.
- **Tagesziel:** wie bei D-144. Eine Runde zählt als Lektion, mit der Übungszeit. Eine abgebrochene Runde zählt nur als Übungszeit.
- **Zu finden:** im Liederbuch unter „Ohne Klavier“, unter Üben direkt nach „Falscher Ton im Lied“ und in der Suche, auch unter „Stufe“, „Tonstufen“, „Grundton“, „Solmisation“ und „unterwegs“.
- **Ohne Maus:** Die Stufen sind eine Auswahlgruppe wie bei D-144: Pfeiltasten wandern, Leertaste oder Klick wählt, Enter auf der gewählten Stufe prüft. Dazu wählen die Ziffern 1 bis 7 die Stufe direkt, in Moll die 3 also die ♭3. Für Bildschirmleser heißt jeder Knopf „Stufe 5“, mit Silben oder Tonnamen etwa „Stufe 5, sol“. Nach dem Prüfen wird die Melodie als Liste ihrer Stufen vorgelesen.
- **Nebenbei:**
  - Am Handy bleibt über dem Rückmeldeblatt immer ein Fenster zur Aufgabe, bei allen Übungen. Bisher konnte das Blatt bei 320 px Breite mit 150 % Schrift alles bis zum Kopf der Seite verdecken. Jetzt bleiben darüber mindestens 12 rem frei, 192 Pixel bei normaler Schrift, mit größerer Schrift entsprechend mehr. Auf großen Handys ändert sich kaum etwas: Am iPhone 14 Pro Max ist das Blatt höchstens 6 Pixel niedriger.
  - „Falscher Ton im Lied“ und „Stufen im Lied“ teilen sich jetzt die Stellen, die Runde mit Tagesziel und die Wiedergabe mit dem mitlaufenden Punkt.

**Bewusst nicht:**

- Keine Klaviatur und kein Mikrofon: Es soll mit Kopfhörern unterwegs gehen. Den Ton am Klavier suchen kann man danach im Liederbuch.
- Keine chromatischen Stufen. Sie kommen in den Liedern zu selten vor, um eine Runde zu füllen. Der Kurs „Tonstufen“ übt sie gezielt.
- Keine Tonnamen in der Frage: Wer den Ton benennen kann, braucht die Stufe nicht zu hören.
- Kein Zeitdruck, keine Punkte, keine Serie über Runden. Die Runde frischt keine Lieder auf (D-143).
- Kein Platz im Tagestraining: Die Stellen sind keine Lernkarten, und eine Runde dauert länger als ein Häppchen.

**Prüfung:**

- Typprüfung, Lint und Formatierung ohne Befund.
- 2158 Unit-Tests grün. Neu sind 15:
  - 14 für die Logik: Stufen je Auswahl, Stufe jedes Tons (in Moll vom Mollgrundton aus, das Dis in „Für Elise“ als ♯4 ohne Platz in der Tonleiter), nur leitereigene und nicht zu kurze Töne ab dem dritten, für jede Stufe Lieder auch ohne Fortschritt, jede Stufe gleich oft und nie zweimal hintereinander aus verschiedenen Liedern mit wechselnden Tonarten (über 40 Startwerte und alle drei Auswahlen), „1 · 3 · 5“ auch in Moll, gleicher Startwert gleiche Runde mit Vorrang für geübte Lieder, feste Kadenz je Stelle, Klang bis zum gefragten Ton mit Halten, Begleitung unter dem letzten Ton, eigene Antwort in der nächsten Lage, Auflösung und ganze Stelle, Bewertung mit Abstand in der Tonleiter, Zählung je Stufe.
  - 1 für die Einstellungen: Grundton, Terz und Quinte mit Begleitung zu Beginn, alte Daten ergänzt.
  - Dazu 71 Audio-Tests im Browser.
- E2E `song-degrees.spec.ts`, 4 neue Tests an Handy und Mac:
  - Eine ganze Runde vom Üben aus: Auswahl umschalten, flache Linie vor dem Prüfen, eine falsche Wahl mit Lösung, Markierung, Melodie mit Stufen und „Unterschied hören“, dann „7 von 8 Stufen erkannt“ mit Hinweis auf „1–5“. Sitzung und Tagesziel stehen in der Datenbank, der Lerntag-Moment erscheint.
  - Tastatur in einer festen Runde: Ziffern außerhalb der Auswahl tun nichts, die Ziffer der Lösung wählt, Pfeile und Pos1/Ende wandern ohne Wählen, Enter prüft und geht weiter, der Fokus springt richtig.
  - „1–7“ ohne Begleitung: Beides bleibt nach dem Neuladen, die Frage hat sieben Knöpfe mit Namen für Bildschirmleser.
  - axe auf Start, Frage, Auswahl, Rückmeldung und Ergebnis, dazu der Eintrag im Liederbuch.
- Alle 254 End-to-End-Tests am Mac und am Handy grün.
- Tiefenprüfung aller Seiten, jetzt mit der neuen Seite (hoch und quer, hell und dunkel, leer und mit Daten, an Handy und Mac): 16 von 16 grün.
- Bildschirmfotos einer ganzen Runde bei 320 px mit 150 % Schrift, 390 und 430 px hoch, 932 px quer und 1440 px, dunkel und hell, mit Zahlen, Silben und Tonnamen. Gesehen und behoben: Das Rückmeldeblatt verdeckte am kleinen Handy mit großer Schrift die ganze Aufgabe (siehe oben). Im Querformat lagen die Stufenknöpfe unter dem Rand; jetzt sind Titel und Zeilen dort kompakter und der Hinweis entfällt. Der klingende Punkt folgte der Musik zu träge, weil er die langsame Bewegung der Höhen mitmachte. Die Tonarten wiederholten sich in einer Runde manchmal; jetzt wechseln sie reihum.

### D-146 · 26.12.2026 · Grundton im Lied: das Zuhause einer bekannten Melodie finden, ohne Kadenz

**Anlass:** Weiterarbeit an der App. „Stufen im Lied“ (D-145) übt, wo eine Melodie in ihrer Tonart steht. Dort sagt eine Kadenz vorher, welche Tonart gilt. Im Alltag spielt niemand vorher eine Kadenz: Ein Lied im Radio oder jemand, der summt, fängt einfach an. Der erste Schritt beim Nachspielen nach Gehör ist deshalb, den Grundton selbst zu finden. Erst dann lassen sich die anderen Töne als Stufen hören. Auch das geht nur mit den Ohren, unterwegs mit Kopfhörern.

**Entscheidung:**

- **Eine Runde** hat 8 Stellen aus verschiedenen Liedern des Liederbuchs, alle 22 Lieder sind dabei. Eine Stelle sind wie bei D-144 und D-145 bis zu zwei aufeinanderfolgende Abschnitte.
  - Die Stelle klingt ohne Kadenz und ohne Akkord vorweg.
  - Darunter stehen die Töne zur Wahl. Welcher ist der Grundton?
- **Der letzte Ton verrät es nicht:** Die Hälfte der Stellen einer Runde endet auf dem Grundton, die andere nicht, gemischt. Von den 86 möglichen Stellen enden 36 auf dem Grundton, die anderen meist auf der 5 oder der 3. Jedes Lied hat Stellen beider Art.
- **Töne zur Wahl:**
  - „3 Töne“ (Standard): der Grundton, die 5 und in Dur die 4 oder die 6, in Moll die ♭3.
  - „5 Töne“: in Dur 1, 3, 4, 5 und 6, in Moll 1, ♭3, 4, 5 und ♭7.
  - Neben dem Grundton stehen die Töne, die sich am ehesten wie ein Zuhause anfühlen: die 5 (viele Zeilen enden auf ihr), die 6 in Dur und die ♭3 in Moll (Grundton der parallelen Tonart, die alle Töne teilt), die 4 und die 3.
- **Lage:**
  - Die Töne liegen in einer Oktave um den letzten Ton der Stelle, höchstens eine kleine Sexte von ihm entfernt. So schließt jeder ausprobierte Ton glatt an.
  - Das Fenster verschiebt sich zufällig um bis zu zwei Halbtöne: Der Grundton ist mal der tiefste, mal der höchste, mal einer dazwischen.
- **Ausprobieren:**
  - Ein Tipp auf einen Ton wählt ihn und spielt ihn als Schluss: das Ende der Stelle (die letzte Zeile, mindestens vier Töne), danach der Ton, zwei Schläge lang.
  - Der Grundton klingt nach Ankommen, die anderen nach „es geht noch weiter“.
  - Weil Wählen hier Ausprobieren heißt, zählen Umentscheidungen nicht als Unsicherheit (anders als D-137). Auch „Zwischendurch hattest du schon die richtige Antwort“ erscheint hier nicht.
- **Anzeige:**
  - Vor dem Prüfen stehen Titel und Abschnitt da, aber nicht die Tonart: Ihr Name verriete den Grundton.
  - Die Stelle ist eine Reihe von Punkten auf einer waagerechten Linie, Zeile für Zeile wie im Lied, zum Mitlesen beim Hören. Der klingende Ton hebt sich hervor, auch beim Ausprobieren.
  - Die Töne zur Wahl sind Knöpfe von tief nach hoch, jeder mit einem Punkt auf einem Stiel in seiner Höhe. Die Abstände sind wie gehört, innerhalb einer Oktave über dem tiefsten Ton.
  - Die Knöpfe heißen „Ton 1“ bis „Ton 5“. Sind sie zu schmal (fünf Töne auf kleinen Handys, große Schrift), steht nur die Zahl darin.
  - Nach dem Prüfen gleiten die Punkte in ihre Höhen, mit der Stufe unter jedem Ton. Die Grundtöne der Stelle sind hervorgehoben.
  - Die Knöpfe zeigen dann Stufe und Tonnamen. Im Punkt des Grundtons steht ein Haken, bei der falschen Wahl ein Kreuz. Die Tonart erscheint unter dem Titel.
- **Klang:**
  - Ohne Begleitung (Standard) klingt nur die Melodie, als würde jemand das Lied summen.
  - Mit Begleitung klingen die Akkorde des Liedes mit, das ist leichter. Unter dem ausprobierten Ton liegt kein Akkord, sonst wäre die Antwort sofort zu hören.
  - „Noch einmal“, „Langsamer“, Leertaste und L wie in den Lektionen. Auswahl und Begleitung merkt sich die App.
- **Nach dem Prüfen:**
  - Von selbst klingt eine Kadenz in der Tonart, danach ihr Grundton in der Lage der Auswahl.
  - Die Lösung nennt Grundton, Tonart und Schluss, etwa „Der Grundton ist D: Die Stelle steht in D-Dur. Sie endet aber auf Stufe 5.“
  - Nach einem Fehler steht die Wahl mit Stufe und Ton da, dazu ein Satz, warum dieser Ton täuscht. Etwa für die 5: „Die 5 ist die häufigste Verwechslung: Viele Zeilen enden auf ihr wie auf einem Komma, den Punkt setzt erst der Grundton.“
  - Nach einem Fehler gibt es außerdem „Mit deinem Ton“, „Mit dem Grundton“ und „Unterschied hören“ (erst dein Ton als Schluss, dann der Grundton). Dabei steht über der Melodie, was gerade klingt.
  - „Kadenz und Grundton“ und „Ganze Stelle“ gibt es auch nach richtigen Antworten. Die ganze Stelle hat ohne Begleitung den Grundakkord vorweg.
- **Ende der Runde:**
  - Ganz oben steht das Ergebnis, etwa „7 von 8 Grundtönen gefunden“, mit ruhigem Lob.
  - Bei höchstens einem Fehler kommt ein Hinweis auf den nächsten Schritt: erst „5 Töne“, dann ohne Begleitung.
  - „Deine Runde“ trennt Stellen mit Grundton am Schluss von den anderen. Wer nur auf den letzten Ton hört, trifft fast nur die ersten.
  - Dazu kommen die Stellen in Moll und mit welchen Stufen der Grundton verwechselt wurde, etwa „2-mal Stufe 5“.
  - Darunter stehen alle Stellen der Runde zum Nachhören.
- **Tagesziel:** wie bei D-144 und D-145. Eine Runde zählt als Lektion, mit der Übungszeit.
- **Zu finden:** im Liederbuch unter „Ohne Klavier“, unter Üben direkt nach „Stufen im Lied“ und in der Suche. Dort auch unter „Grundton“, „Tonika“, „Tonart finden“, „Zuhause“, „Schlusston“ und „unterwegs“. Das Zeichen ist ein Anker: Das Haus steht schon für die Startseite.
- **Ohne Maus:**
  - Die Töne sind eine Auswahlgruppe: Pfeiltasten wandern (nach oben und rechts zum höheren Ton), Pos1 und Ende springen, Enter auf dem gewählten Ton prüft. Die Ziffern 1 bis 3 oder 1 bis 5 wählen den Ton direkt und spielen ihn.
  - Für Bildschirmleser heißt jeder Knopf etwa „Ton 1 von 3, der tiefste“, nach dem Prüfen „Ton 2: Stufe 1, D, der Grundton“.
- **Nebenbei:**
  - Die Punktreihe der Stelle ist jetzt ein gemeinsamer Baustein von „Stufen im Lied“ und „Grundton im Lied“. „Stufen im Lied“ sieht genauso aus wie vorher.
  - Wie oft ein Lied drankommt und wie die Tonarten wechseln, teilen sich jetzt alle drei Werkzeuge ohne Klavier.

**Bewusst nicht:**

- Keine Kadenz vor der Stelle: Genau die soll das Ohr ersetzen.
- Keine Tonart und keine Tonnamen vor dem Prüfen.
- Kein Akkord unter dem ausprobierten Ton.
- Keine eigene Frage nach Dur oder Moll: Die Molllieder sind dabei, die Bilanz zeigt sie getrennt.
- Kein Zeitdruck, keine Punkte, keine Serie über Runden. Die Runde frischt keine Lieder auf (D-143) und hat keinen Platz im Tagestraining.

**Prüfung:**

- Typprüfung, Lint und Formatierung ohne Befund.
- 2168 Unit-Tests grün. Neu sind 10:
  - 9 für die Logik: neben dem Grundton die Töne, die sich am ehesten wie zu Hause anfühlen (je Auswahl, in Dur und Moll), Lage in einer Oktave um die Melodie mit dem Grundton mal tief, mal hoch (über viele Startwerte), Stelle, Schluss und Lösung, Runde aus acht verschiedenen Liedern mit je vier Stellen mit und ohne Grundton am Schluss und wechselnden Tonarten, gleicher Startwert gleiche Runde mit Vorrang für geübte Lieder, Klang ohne Kadenz und ohne Grundakkord (auf Wunsch begleitet), Ausprobieren ab der letzten Zeile mit mindestens vier Tönen, Kadenz mit Grundton und ganze Stelle, Bilanz nach Schluss der Stelle, in Moll und mit den Verwechslungen.
  - 1 für die Einstellungen: drei Töne ohne Begleitung zu Beginn, umschaltbar, alte Daten ergänzt.
  - Dazu 71 Audio-Tests im Browser.
- E2E `song-tonic.spec.ts`, 4 neue Tests an Handy und Mac:
  - Eine ganze Runde vom Üben aus: Auswahl umschalten, keine Tonart und flache Linie vor dem Prüfen, einen anderen Ton ausprobieren und umentscheiden, eine falsche Wahl mit Lösung, Satz zur Verwechslung, Markierung, Tonart und Melodie mit Stufen. Dann „7 von 8 Grundtönen gefunden“ mit Hinweis auf „5 Töne“ und der Bilanz (je „von 4“, „einmal Stufe …“). Sitzung und Tagesziel stehen in der Datenbank.
  - Tastatur in einer festen Runde: Ziffern über der Zahl der Töne tun nichts, eine Ziffer wählt, Pfeile und Pos1/Ende wandern, Enter prüft und geht weiter.
  - „5 Töne“ mit Begleitung: Beides bleibt nach dem Neuladen, fünf Knöpfe mit Namen für Bildschirmleser, vor und nach dem Prüfen.
  - axe auf Liederbuch, Start, Frage, Auswahl, Rückmeldung und Ergebnis.
- „Stufen im Lied“ nach dem Umbau der Punktreihe: alle 8 Tests grün, Bildschirmfotos unverändert.
- Alle 262 End-to-End-Tests am Mac und am Handy grün.
- Tiefenprüfung aller Seiten, jetzt mit der neuen Seite (hoch und quer, hell und dunkel, leer und mit Daten, an Handy und Mac): 16 von 16 grün.
- Bildschirmfotos einer ganzen Runde bei 320 px mit 150 % Schrift, 390 und 430 px hoch, 932 px quer und 1440 px, dunkel und hell, mit Zahlen, Silben und Tonnamen, mit drei und fünf Tönen. Gesehen und behoben:
  - Die Punkte der Töne schwebten ohne Halt im Knopf. Jetzt steht jeder auf einem Stiel, so liest sich die Höhe als Tonhöhe.
  - „Ton 1“ brach bei fünf Tönen am kleinen Handy mit großer Schrift um. Jetzt steht dort nur die Zahl.
  - Haken und Kreuz standen vor dem Namen und schoben ihn zur Seite. Jetzt sitzen sie im Punkt.
  - Mit großer Schrift war ein Knopf höher als das Fenster über dem Rückmeldeblatt. Das Bild der Tonhöhen wächst jetzt nicht mehr mit der Schrift.
  - „Verwechselt mit“ brach in der Bilanz Wort für Wort um. Jetzt rückt die Zeile bei wenig Platz unter ihre Überschrift.
  - „Sie endet auch auf ihm“ war unklar, jetzt heißt es „Sie endet auch auf dem Grundton“.

### D-147 · 26.12.2026 · Rhythmus im Lied: den Rhythmus einer bekannten Zeile aus dem Kopf klopfen

**Anlass:** Weiterarbeit an der App. Die drei Werkzeuge ohne Klavier (D-144 bis D-146) üben Tonhöhen: falsche Töne, Stufen, Grundton. Wer eine Melodie nach Gehör nachspielt, scheitert aber genauso oft am Rhythmus: Die Töne stimmen, doch lange Töne werden zu kurz, und punktierte Stellen klingen gerade. Die Rhythmus-Lektionen arbeiten mit erfundenen Rhythmen. Hier geht es um die Lieder, die man spielen will. Klopfen geht überall, im Bus genauso wie abends am iPhone.

**Entscheidung:**

- **Eine Runde** hat 6 Zeilen aus verschiedenen Liedern des Liederbuchs, alle 22 Lieder sind dabei. Eine Zeile ist genau ein Abschnitt des Liedes, 4 bis 12 Töne. So passt sie ins Gedächtnis.
  - Lieder, die du im Liederbuch übst, kommen öfter dran, wie bei D-144 bis D-146.
  - Abschnitte mit abwechslungsreichem Rhythmus (verschiedene Notenwerte) werden öfter gewählt als solche aus lauter Vierteln.
- **Ablauf:**
  - Die Zeile klingt einmal von selbst, über einem leisen Puls. Vorher zählt ein Takt ein.
  - Bis zum Klopfen stehen die Töne als gleichmäßige Punkte da: Wie lang sie sind, soll das Ohr hören, nicht das Auge.
  - „Jetzt klopfen“ (oder Enter): ein Takt Einzähler, dann ein Tipp für jeden Ton. Es zählen die große Fläche, die Leertaste, F, D, J, K und das MIDI-Keyboard. Die Zeit des Anschlags zählt, abzüglich der gemessenen Latenz.
  - Bei einem Auftakt läuft der Puls nach dem Einzähler weiter bis zum ersten Ton. Im 6/8-Takt zählt der Einzähler zwei punktierte Viertel.
- **Beim Klopfen:**
  - „Nur Puls“ (Standard): Der Rhythmus kommt aus dem Gedächtnis, nur der leise Puls hält den Takt.
  - „Mit Melodie“: Die Melodie klingt mit. Das ist leichter und gut zum Einstieg.
  - Tempo „Wie im Lied“ (Standard) oder „Langsamer“ (drei Viertel davon). Beides merkt sich die App.
- **Bewertung:**
  - Ein Ton gilt als im Takt, wenn der Tipp höchstens ein Drittel des kürzesten Abstands der Zeile danebenliegt, mindestens 60 und höchstens 120 ms. Bei lauter Vierteln sind das 120 ms, bei einer punktierten Stelle wie im Geburtstagslied 60 ms.
  - Geschafft ist eine Zeile, wenn höchstens ein Ton danebenliegt: zu früh, zu spät, fehlt, oder ein Tipp zu viel. Ein fester Prozentwert hätte kurze Zeilen bestraft: Bei vier Tönen wäre schon ein Ausrutscher durchgefallen.
  - Die Tipps werden den Tönen zugeordnet wie in den Rhythmus-Lektionen. Dort richtet sich das Fenster nach den zwei engsten Tönen. Liegt ein Ton weit von seinen Nachbarn, gehört ihm ein übrig gebliebener Tipp in seiner Nähe trotzdem: höchstens 250 ms entfernt und weniger als 45 % des Abstands zum näheren Nachbarn. So heißt ein Tipp, der 170 ms zu spät kam, „zu spät“ (ein Ausrutscher) und nicht „fehlt“ mit „ein Tipp zu viel“ (zwei).
  - Ob jemand eilt oder schleppt, sagt der Median der Abweichungen: Ein einzelner Ausreißer macht noch kein Schleppen.
- **Rhythmusbild nach dem Klopfen:**
  - Jeder Ton steht an seinem Platz im Takt, als Punkt mit einem Balken bis zum nächsten Ton: Lange Töne sind lange Balken. Dazu Taktstriche und ein Lineal der Zählzeiten.
  - Deine Tipps stehen als Striche darüber.
  - Treffer sind grün, zu früh oder zu spät rot, ein fehlender Ton ist ein leerer roter Ring. Die Farben sind das farbenblind-sichere Paar der App. Unter jedem Ton daneben steht außerdem seine Nummer, und die Liste in der Rückmeldung sagt dasselbe in Worten.
  - Für Bildschirmleser beschreibt ein Satz die Zeile Ton für Ton, etwa „Ton 2: fehlt“.
- **Rückmeldung:**
  - Geschafft: ein Lob, darunter etwa „Alle 7 Töne im Takt.“
  - Sonst steht oben etwa „5 von 7 Tönen im Takt“ und darunter „Daneben: Ton 3 zu spät (+170 ms), Ton 5 fehlt.“ Dazu leiser, ob du im Mittel auf dem Schlag liegst, eilst oder schleppst.
  - „So hast du geklopft“ spielt die Melodie an deinen Tipps, „Wie im Lied“ das Original. „Unterschied hören“ spielt erst deine Fassung und nach einer kurzen Pause das Original. Darüber steht, was gerade klingt, und der klingende Ton hebt sich im Rhythmusbild hervor.
  - „Noch einmal klopfen“ ist ein Übungsversuch: Für die Runde zählt der erste.
  - „Abweichung in Millisekunden“ klappt die Grafik der Rhythmus-Lektionen auf.
- **Ende der Runde:** etwa „5 von 6 Zeilen im Takt“, mit ruhigem Lob. Bei höchstens einem Fehler ein Vorschlag für den nächsten Schritt: erst „Nur Puls“, dann das Liedtempo. „Deine Runde“ zählt die Töne im Takt und sagt, wo du im Mittel liegst. Darunter stehen alle Zeilen zum Nachhören.
- **Tagesziel:** wie bei D-144 bis D-146. Eine Runde zählt als Lektion, mit der Übungszeit.
- **Zu finden:** im Liederbuch unter „Ohne Klavier“, unter Üben direkt nach „Grundton im Lied“ und in der Suche. Dort auch unter „klopfen“, „nachklopfen“, „tappen“, „im Takt“, „Einzähler“, „Timing“ und „unterwegs“. Das Zeichen ist eine Hand.
- **Am Handy:** Die Fläche liegt dort, wo vorher „Jetzt klopfen“ stand: Der Daumen ist schon da. Im Querformat rückt sie beim Klopfen ganz ins Bild, danach steht das Rhythmusbild über dem Rückmeldeblatt.
- **Nebenbei:**
  - Im 6/8-Takt zeigte der Einzähler eine Zählzeit zu früh „Jetzt!“: Er zählte in Vierteln, die Klicks kamen in punktierten Vierteln. Eine Aufgabe kann jetzt sagen, wie lang eine Zählzeit des Einzählers ist. Das betrifft auch das Rhythmusdiktat zum Tappen im 6/8-Takt.
  - Die Rückmeldung kann statt „Leider falsch“ eine eigene Überschrift tragen. Hier steht dort, wie viele Töne im Takt waren.

**Bewusst nicht:**

- Keine Noten. Das Rhythmusbild zeigt Längen auch für alle, die Rhythmen nicht lesen. Noten lesen üben die Lektionen.
- Keine Tonhöhen beim Klopfen: Ein Tipp für jeden Ton, egal wie hoch.
- Keine eigene Toleranz je Ton. Eine Toleranz für die ganze Zeile hält Rhythmusbild, Liste und Grafik einig.
- Kein Klatschen ins Mikrofon. Das bleibt eine Idee für später.
- Bildschirmleser sagen beim Klopfen den Einzähler und den Start an, aber nicht jeden Tipp: Sprache über dem Klopfen stört beim Hören. Der Zähler der Tipps ist nur zu sehen.
- Kein Zeitdruck, keine Punkte, keine Serie über Runden. Die Runde frischt keine Lieder auf (D-143) und hat keinen Platz im Tagestraining.

**Prüfung:**

- Typprüfung, Lint und Formatierung ohne Befund.
- 2179 Unit-Tests grün. Neu sind 11:
  - 9 für die Logik: Einzähler mit Auftakt (für alle Lieder und Abschnitte liegt der erste Ton im zweiten Takt), Klopfaufgabe mit Puls, Einzähler, Fenster und auf Wunsch Melodie, langsamer, 6/8 mit punktierten Vierteln; Frage, Spanne und Längen der Töne; Toleranz bei Vierteln, punktiert und Achteln; Bewertung mit Treffern, zu früh, zu spät, fehlenden und zusätzlichen Tipps, ein Ausrutscher geschafft, zwei nicht, auch bei vier Tönen; Zuordnung übrig gebliebener Tipps bei weiten Nachbarn, mit Grenze und Reihenfolge; deine Fassung an deinen Tipps; Runde aus sechs Liedern mit Vorrang für abwechslungsreiche Abschnitte und geübte Lieder; Bilanz.
  - 1 für die Einstellungen: anfangs nur der Puls im Liedtempo, umschaltbar, alte Daten ergänzt.
  - 1 für den Einzähler des Rhythmusdiktats im 6/8-Takt.
  - Dazu 71 Audio-Tests im Browser.
- E2E `song-rhythm.spec.ts`, 5 neue Tests an Handy und Mac:
  - Eine ganze Runde vom Liederbuch aus: Standard-Einstellungen und Hinweis zur Latenz, gleichmäßige Punkte vor dem Klopfen, eine Zeile im Takt mit Lob, eine mit zwei fehlenden Tönen (Überschrift, Liste, leere Ringe, Satz für Bildschirmleser, Vergleich, aufklappbare Abweichungen), „Noch einmal klopfen“ mit Abbrechen und Übungsversuch. Dann „5 von 6 Zeilen im Takt“ mit Bilanz. Sitzung und Tagesziel stehen in der Datenbank.
  - Echtes Klopfen mit der Leertaste, zeitlich genau geplant: Einzähler, Zähler der Tipps, jeder Tipp einem Ton zugeordnet, „Unterschied hören“ mit „Jetzt: dein Rhythmus“ und danach „Jetzt: wie im Lied“. Viermal wiederholt an Handy und Mac, immer grün.
  - „Mit Melodie“ und „Langsamer“ bleiben nach dem Neuladen, eine ganze Runde mit dem Vorschlag „Nur Puls“, „Neue Runde“ nach der Tagesserie.
  - Zu finden unter Üben und in der Suche („nachklopfen“).
  - axe auf Start, Frage, beim Klopfen, Rückmeldung mit aufgeklappten Abweichungen und Ergebnis.
- Alle 272 End-to-End-Tests am Mac und am Handy grün.
- Tiefenprüfung aller Seiten, jetzt mit der neuen Seite (hoch und quer, hell und dunkel, leer und mit Daten, an Handy und Mac): 16 von 16 grün.
- Bildschirmfotos einer ganzen Runde mit echtem Klopfen bei 320 px mit 150 % Schrift, 390 und 430 px hoch, 932 px quer und 1440 px, dunkel und hell, mit Puls und mit Melodie. Gesehen und behoben:
  - Die Längen der Töne waren als dünne Linie kaum zu sehen. Jetzt hat jeder Ton einen Balken bis kurz vor den nächsten, die Zählzeiten stehen als Lineal am unteren Rand.
  - Beim Klopfen hoben sich die schon getippten Punkte kaum ab. Jetzt treten die übrigen zurück.
  - Im Querformat verschwand das Rhythmusbild nach dem Klopfen unter Kopf und Rückmeldeblatt. Jetzt rückt die Fläche beim Klopfen ganz ins Bild. Danach kommt das Rhythmusbild zurück. „Noch einmal klopfen“ und die Abweichungen stehen in einer Reihe, bei wenig Höhe ohne Legende.
  - Ein 170 ms zu später Tipp hieß in manchen Zeilen „fehlt“ und „ein Tipp zu viel“, und die Zeile fiel durch. Jetzt heißt er „zu spät“ (siehe Bewertung).

### D-148 · 26.12.2026 · Daneben kommt wieder: Stellen, die danebenlagen, kommen in der nächsten Runde wieder

**Anlass:** Weiterarbeit an der App. In den Lektionen kommen falsche Antworten in derselben Lektion wieder, und das Tagestraining fragt Schwieriges früher ab („Wiederholen, wenn es zählt“ unter „So lernst du hier“). Die vier Werkzeuge ohne Klavier (D-144 bis D-147) zogen dagegen jede Runde frisch aus dem Liederbuch. Eine Stelle, die danebenlag, kam nur zufällig wieder, oft erst nach vielen Runden.

**Entscheidung:**

- **Was zählt:** der erste Versuch einer Stelle.
  - Liegt er daneben, merkt sich Ohrwerk die Stelle: Lied und Abschnitt, bei „Stufen im Lied“ auch den gefragten Ton, dazu die Tonart, in der sie klang.
  - Gelingt sie später beim ersten Versuch, fällt sie weg, in welcher Tonart auch immer: In jeder ist es dieselbe Stelle.
  - „Noch einmal klopfen“ in „Rhythmus im Lied“ ändert daran nichts, wie schon beim Ergebnis der Runde.
  - Gemerkt wird gleich nach dem Prüfen. Auch eine abgebrochene Runde zählt.
- **Nächste Runde:** Bis zu zwei gemerkte Stellen kommen wieder, die ältesten zuerst, je Lied höchstens eine.
  - Die übrigen kommen in den Runden danach.
  - Je Werkzeug merkt sich Ohrwerk höchstens zwölf Stellen. Kommen mehr dazu, fällt die älteste weg.
  - Jede Stelle kommt in einer anderen Tonart wieder als der, in der sie danebenlag. Es zählt das Ohr, nicht die Erinnerung an einen Ton, und bei „Grundton im Lied“ nicht die Lösung von damals. Bei sieben Tonarten je Tongeschlecht käme sonst jede siebte Stelle in derselben wieder.
  - Die übrigen Stellen der Runde ziehen ihre Tonart wie vorher reihum. Die ausgelassene Tonart bleibt im Beutel und kommt später dran.
- **Jedes Werkzeug behält seine Regeln:**
  - **Falscher Ton:** Die Stelle steht an einem zufälligen Platz. Sie hat einen neuen falschen Ton oder stimmt ganz, wie jede andere Stelle, sonst verriete der Hinweis, dass ein Ton falsch ist. Die erste Stelle der Runde hat weiter immer einen Fehler, und höchstens zwei Stellen stimmen ganz. Passt in der gezogenen Tonart kein falscher Ton, nimmt Ohrwerk die Originaltonart und danach die übrigen, nie aber die von damals.
  - **Stufen im Lied:** Gefragt ist derselbe Ton. Er kommt, wenn seine Stufe an der Reihe ist: So bleiben die Stufen gleich oft dran und nie zweimal hintereinander. Kommt die Stufe in der Runde sicher noch einmal, wartet er mit halber Chance. So steht er nicht immer vorn.
  - **Grundton im Lied:** Die Stelle bekommt einen zufälligen Platz mit demselben Schluss. So endet weiter genau die Hälfte auf dem Grundton.
  - **Rhythmus im Lied:** Die Zeile steht an einem zufälligen Platz.
  - Passt eine Stelle gerade nicht, bleibt sie gemerkt und kommt wieder, sobald sie passt. Ein Beispiel ist die 4 bei der Auswahl „1 3 5“.
- **Anzeige:** ruhig und mit dem Zeichen vom Auffrischen der Lieder (D-143), denn auch hier kommt etwas wieder dran.
  - Am Start steht, nur wenn es welche gibt, etwa „2 Stellen, die beim letzten Mal danebenlagen, kommen in dieser Runde wieder.“ Bei „Rhythmus im Lied“ heißen sie Zeilen.
  - In der Frage steht unter Titel und Abschnitt „Lag beim letzten Mal daneben“.
  - Am Ende steht etwa „Eine Stelle, die beim letzten Mal danebenlag, sitzt jetzt.“ Lag in der Runde etwas daneben, folgt „Was danebenlag, kommt in den nächsten Runden wieder, bis es sitzt.“
  - In der Liste der Runde steht bei gemerkten Stellen „sitzt jetzt“ oder „kam wieder“.
- **Speicher:** Die gemerkten Stellen liegen im Fortschritt des Liedes, als Feld neben den Bestwerten.
  - So braucht es keine neue Tabelle und keine neue Backup-Version. Ältere Versionen von Ohrwerk lesen ein neues Backup weiter.
  - Backup und Zusammenführen kennen das Feld. Beim Zusammenführen gilt je Stelle der spätere Eintrag.
  - Eine gemerkte Stelle ändert nicht, wann ein Lied zuletzt geübt wurde: Davon hängt bei alten Ständen ab, wann ein Lied zum Auffrischen dran ist.
  - Ein Lied, das man nur aus einem Werkzeug kennt, gilt im Liederbuch weiter als neu. Sein Eintrag verschwindet, sobald nichts mehr wiederkommt.

**Bewusst nicht:**

- Keine eigene Übung „Fehler üben“. Die Stellen kommen in der normalen Runde mit, zwischen neuen: Gemischt lernt man nachhaltiger als im Block.
- Keine Zahl im Liederbuch oder auf der Startseite. Gemerkte Stellen sind kein Rückstand, den man abarbeiten muss.
- Kein Satz gleich in der Rückmeldung. Er stünde neben Lösung und Vergleich und lenkte vom Hören ab. Das Ende der Runde fasst zusammen.

**Prüfung:**

- Typprüfung, Lint und Formatierung ohne Befund.
- 2198 Unit-Tests grün. Neu sind 19:
  - 6 für die gemerkten Stellen: gleiche Stelle je Werkzeug, Reihenfolge, Auswahl der ältesten (eine je Lied, Unpassendes übersprungen), Mischen ohne Zufall, wenn nichts wiederkommt, die Tonart gehört nicht zur Stelle, Zusammenführen und Bereinigen (eine unlesbare Tonart fällt allein weg).
  - 6 für den Speicher: merken und wegfallen (der leere Eintrag verschwindet), die Tonart von damals (die letzte zählt, ein Treffer in jeder Tonart löst), Fortschritt und Auffrischen bleiben unberührt, höchstens zwölf je Werkzeug, Zusammenführen und Backup.
  - 3 für die Tonarten reihum: erst alle, dann von vorn; ohne Tonart zum Auslassen dieselbe Folge wie vorher; die ausgelassene kommt später dran, auch wenn sie als letzte im Beutel lag.
  - 4 für die Runden, je Werkzeug einer: bis zu zwei Stellen wieder, verschiedene Lieder, an wechselnden Plätzen und in wechselnden Tonarten, nie in der von damals, auch nicht in der Originaltonart bei „Falscher Ton“. Die Regeln des Werkzeugs bleiben, ohne gemerkte Stellen ist die Runde dieselbe wie vorher.
  - Dazu 71 Audio-Tests im Browser.
- E2E `song-again.spec.ts`, 4 neue Tests an Handy und Mac:
  - „Falscher Ton“ zweimal hintereinander: Die verpasste Stelle steht mit ihrer Tonart in der Datenbank, kommt in der nächsten Runde genau einmal wieder, in einer anderen Tonart und mit Hinweis, und sitzt danach. Der Eintrag verschwindet, und am Start steht nichts mehr.
  - „Stufen im Lied“: Hinweis am Start und in der Frage, gefragt ist derselbe Ton in einer anderen Tonart, axe ohne Befund.
  - „Grundton im Lied“: Nicht in der Tonart von damals. Wieder daneben, dann „kam wieder“, und die Stelle bleibt gemerkt, jetzt mit der neuen Tonart.
  - „Rhythmus im Lied“: Die Zeile kommt in einer anderen Tonart wieder und sitzt.
- Alle 280 End-to-End-Tests am Mac und am Handy grün. Die Testdaten von Statistik und Tiefenprüfung haben jetzt gemerkte Stellen, an Liedern mit Fortschritt.
- Tiefenprüfung aller Seiten (hoch und quer, hell und dunkel, leer und mit Daten, an Handy und Mac): 16 von 16 grün.
- Bildschirmfotos von Start, Frage und Ende bei 430 px dunkel und hell und bei 1440 px.

### D-149 · 26.12.2026 · Fortschritt sichern: Die Startseite erinnert leise an ein Backup

**Anlass:** Weiterarbeit an der App. Ohrwerk hat keinen Server, alles liegt im Browser des Geräts. Geht das iPhone verloren, wird die App vom Home-Bildschirm gelöscht oder räumt Safari einen normalen Tab nach einigen Tagen ohne Nutzung auf, ist der Lernstand weg. Ein Backup gab es bisher nur unter Einstellungen → Daten, und dort stand seit D-138 nur, wie alt das letzte ist. Wer nicht von selbst daran dachte, sicherte nie.

**Entscheidung:**

- **Wann:** sobald seit dem letzten Backup an mindestens fünf Tagen geübt wurde.
  - Ein Übungstag ist ein Tag mit Übungszeit, Fragen oder Lektionen.
  - Ohne Backup zählen alle Übungstage. Nach einem Backup zählen nur die Tage danach, und die Erinnerung kommt frühestens nach 30 Tagen. Wer etwa einmal im Monat sichert, sieht sie nie.
  - Gerechnet wird in Kalendertagen, auch bei „Später“. Zu welcher Uhrzeit gesichert wurde, spielt keine Rolle.
- **Wo:** am Ende der Startseite, unter „Heute fürs Ohr“. Der Aufbau ist derselbe wie bei den Abschnitten darüber: Haarlinie, runde Platte, Überschrift, ein Satz, Knöpfe.
  - Das Zeichen auf der Platte ist grau statt messingfarben, denn Sichern ist kein Lernfortschritt. Messing trägt nur der Pfeil auf dem Knopf: Speichern ist die Handlung.
  - Der Satz sagt, worum es geht: „6 Übungstage liegen bisher nur in diesem Browser. Ein Backup als Datei bewahrt sie, auch wenn das Gerät verloren geht.“ Nach einem früheren Backup: „Letztes Backup vor 31 Tagen, seitdem 6 Übungstage. Ein neues Backup bewahrt auch sie.“
- **Knöpfe:**
  - „Backup speichern“ speichert direkt hier, genau wie in den Einstellungen; beide nutzen denselben Code. Danach steht an der Stelle der Knöpfe: „Gespeichert. Am sichersten liegt die Datei an einem zweiten Ort, etwa in iCloud Drive.“ Wie in den Einstellungen bittet Ohrwerk dabei um dauerhaften Speicher.
  - „Später“ hält die Erinnerung zwei Wochen zurück: „In zwei Wochen erinnert Ohrwerk wieder. Sichern geht jederzeit unter Einstellungen → Daten.“
  - Der gedrückte Knopf ist danach weg, deshalb geht der Fokus auf diese Zeile. Beim nächsten Besuch ist der Abschnitt verschwunden.
- **„Ersetzen“ zählt als Backup:** Nach dem Laden mit „Ersetzen“ sind die Daten genau die der Datei.
  - Ohrwerk merkt sich deren Zeitpunkt als letztes Backup. Sonst behauptete die Startseite nach dem Umzug auf ein neues Gerät, alles liege nur in diesem Browser.
  - Eine Datei, die älter ist als das letzte Backup, ändert nichts. Eine aus der Zukunft (falsch gehende Uhr am anderen Gerät) zählt als jetzt.
- **Speicher:** Wie lange „Später“ gilt, liegt in localStorage, wie das letzte Backup selbst (D-138). Beides gehört zum Gerät und kommt nicht mit ins Backup.
- **Aufgeräumt:** Die beiden gleichen Hilfen zum Herunterladen (Backup und CSV, Kalenderdatei der Übungszeit) sind jetzt eine.

**Bewusst nicht:**

- Kein Fenster und kein Hinweis beim Öffnen der App. Die Erinnerung steht dort, wo man ohnehin vorbeikommt, und unterbricht keine Übung (D-029).
- Kein „Nie wieder erinnern“. Sie kommt höchstens alle zwei Wochen und nur nach fünf Übungstagen, und ein verlorener Lernstand wiegt schwerer. Wer regelmäßig sichert, sieht sie gar nicht.
- „Zusammenführen“ zählt nicht als Backup. Danach liegen hier Tage von zwei Geräten, und die eigenen sind weiter nirgends sonst gesichert.
- Kein automatisches Backup. Ohne Server müsste die App selbst Dateien schreiben, und Browser erlauben das nur nach einem Tipp.
- Kein Teilen-Menü statt des Downloads auf dem iPhone. Der Download ist derselbe wie in den Einstellungen und steht schon in der Checkliste fürs iPhone; ein zweiter Weg ließe sich hier nicht am echten Gerät prüfen.

**Prüfung:**

- Typprüfung, Lint und Formatierung ohne Befund.
- 2204 Unit-Tests grün. Neu sind 6:
  - 5 für die Erinnerung: erst ab fünf Übungstagen (derselbe Tag zählt einmal), nach einem Backup erst nach einem Monat und nur mit den Tagen danach, in Kalendertagen unabhängig von der Uhrzeit, nur Tage mit Übung, „Später“ hält zwei Wochen zurück (kaputte Werte werden übergangen).
  - 1 für „Ersetzen“: zählt mit dem Zeitpunkt der Datei, ein älteres ändert nichts, eine falsch gehende Uhr zählt als jetzt, ohne lesbaren Zeitpunkt bleibt es beim letzten.
  - Dazu 71 Audio-Tests im Browser.
- E2E `backup-reminder.spec.ts`, 4 neue Tests an Handy und Mac:
  - Mit vier Übungstagen still, mit fünf da, axe ohne Befund. „Backup speichern“ lädt eine Datei mit allen fünf Tagen herunter, der Fokus steht auf „Gespeichert …“. Nach dem Neuladen still, in den Einstellungen „Letztes Backup: heute.“
  - „Später“ mit der Tastatur: Fokus auf dem Hinweis, zwei Wochen gemerkt, nach dem Neuladen still, nach Ablauf wieder da.
  - Backup vor 20 Tagen: still. Vor 31 Tagen: „Letztes Backup vor 31 Tagen, seitdem 8 Übungstage.“ Tage vor dem Backup zählen nicht.
  - „Zusammenführen“ ändert nichts, „Ersetzen“ zählt mit dem Zeitpunkt der Datei, danach ist die Startseite still.
- Alle 288 End-to-End-Tests am Mac und am Handy grün. Mit den Testdaten von Statistik und Tiefenprüfung steht die Erinnerung jetzt auf der Startseite und wird dort mitgeprüft.
- Tiefenprüfung aller Seiten (hoch und quer, hell und dunkel, leer und mit Daten, an Handy und Mac): 16 von 16 grün.
- Bildschirmfotos bei 430 px dunkel und hell und bei 1440 px: fällig, gespeichert und später.

### D-150 · 26.12.2026 · Intervall im Lied: Wie weit springt die Melodie?

**Anlass:** Weiterarbeit an der App. Im Kurs „Intervalle“ klingen zwei Töne für sich, ohne Zusammenhang. Beim Nachspielen nach Gehör ist die Frage aber immer dieselbe: Wie weit liegt der nächste Ton? Die vier Werkzeuge ohne Klavier (D-144 bis D-147) üben falsche Töne, Stufen, Grundton und Rhythmus in Liedern, den Abstand zweier Töne mitten in einer Melodie aber nicht.

**Entscheidung:**

- **Die Aufgabe:** Eine Stelle aus einem Lied des Liederbuchs klingt und bleibt nach einem Schritt der Melodie stehen. Der zweite Ton des Schritts klingt lang. Gefragt ist, welches Intervall dieser letzte Schritt war.
  - Die Stelle beginnt am Anfang ihres Abschnitts, vor dem Schritt liegt mindestens ein Ton. Der zweite Ton dauert mindestens einen halben Schlag.
  - Keine Kadenz: Ein Abstand braucht keine Tonart, und ohne Kadenz klingt die Stelle wie im Lied.
- **Drei Stufen:** „bis Terz“ (kleine und große Sekunde und Terz), „bis Quinte“ (dazu Quarte und Quinte) und „bis Oktave“ (dazu die Sexten, die kleine Septime und die Oktave).
  - Gezählt in den 22 Liedern: kleine Sekunde 141 Stellen in 18 Liedern, große Sekunde 354 in 22, kleine Terz 108 in 17, große Terz 67 in 15, Quarte 43 in 15, Quinte 29 in 11. Selten sind kleine Sexte (3 Stellen in 2 Liedern), große Sexte (7 in 5), kleine Septime (2 in 1) und Oktave (3 in 2).
  - Damit sich die seltenen nicht als „das Lied mit dem großen Sprung“ merken lassen, teilen sich die beiden Sexten einen Platz und kleine Septime und Oktave einen zweiten. Bei „bis Oktave“ kommt je Runde also eine Sexte und eine Septime oder Oktave, dazu jedes der sechs häufigen Intervalle einmal.
- **Eine Runde:** acht Stellen aus verschiedenen Liedern, in wechselnden Tonarten.
  - Die Plätze kommen gleich oft dran, nie derselbe zweimal hintereinander.
  - Bei jedem Intervall wechseln aufwärts und abwärts. Ein Lied, das in der Runde noch nicht dran war, geht der Richtung vor.
  - Lieder, die man im Liederbuch übt, kommen öfter dran, wie in den anderen Werkzeugen.
  - Bei „bis Oktave“ kommt ein Lied selten zweimal in einer Runde vor, in etwa jeder fünfzigsten: Sexten und Septimen stehen nur in wenigen Liedern.
- **Antworten:** Knöpfe mit dem Kürzel groß („k3“), darunter der Name, wenn lange Intervallnamen eingestellt sind. Auf der Tastatur wählen die Ziffern 1 bis 9 und die 0 für das zehnte, die Pfeile wandern, Enter prüft. Die Leertaste spielt die Stelle noch einmal, L langsamer.
- **Vor dem Prüfen** liegen die Punkte auf einer Linie, nur bis zum gefragten Ton, denn die Höhe verriete den Sprung. Der Ton davor ist hervorgehoben, unter dem letzten steht „?“.
- **Nach dem Prüfen:**
  - Die zwei Töne klingen von selbst für sich, ohne Begleitung und in festem Maß: der erste einen Schlag, der zweite zwei, bei 90 Schlägen pro Minute, wie schnell das Lied auch ist. So hört man den Schritt ohne das Lied drumherum. „Die zwei Töne“ und „Ganze Stelle“ spielen sie wieder.
  - Die ganze Stelle entfaltet sich zur Melodie, unter jedem Ton der Schritt in ihn hinein („=“ für denselben Ton). Bildschirmleser hören die Schritte als Satz.
  - Die Lösung nennt Intervall, Richtung und beide Töne: „Der letzte Schritt war eine große Sekunde abwärts, von g¹ nach f¹.“
  - Nach einem Fehler kommen die Hörmerkmale beider Intervalle und die Eselsbrücke zum richtigen Intervall in seiner Richtung (aus dem Kurs). „Mit deinem Intervall“ spielt die Stelle mit dem Schritt deiner Antwort, „Unterschied hören“ erst deine Fassung, dann wie im Lied.
  - Lag die Antwort einen Halbton daneben, steht das dabei: „Knapp daneben: Der Schritt war einen Halbton größer.“
- **Am Ende:** wie viele Intervalle erkannt wurden, ein Satz dazu und der Vorschlag für die nächste Stufe. „Deine Intervalle“ zeigt Treffer je Intervall, darunter stehen alle Stellen zum Nachhören. Eine Runde zählt fürs Tagesziel wie ein Lied.
- **Daneben kommt wieder (D-148):** Ein verpasster Schritt kommt in einer der nächsten Runden wieder, derselbe Schritt in einer anderen Tonart, sofern er zur gewählten Stufe gehört.
- **Einstellungen:** Stufe und Begleitung bleiben gemerkt. Anfangs „bis Terz“ ohne Begleitung, denn mit der Melodie allein hört man das Intervall am klarsten. Die Umentscheidungen vor dem Prüfen zählen wie überall (D-137).
- **Einträge:** im Liederbuch unter „Ohne Klavier“, unter Üben und in der Suche.
- **Gemeinsam mit Stufen im Lied:** Beide bauen die Stelle mit dem gehaltenen letzten Ton und der mitklingenden Begleitung mit derselben Funktion.
- **Große Schrift:**
  - Die Knöpfe messen ihren Platz in rem (Container-Abfragen), große Schrift zählt also mit.
  - Ab 3,375 rem je Knopf stehen Haken oder Kreuz neben dem Kürzel und der Name darunter. Sonst steht nur das Kürzel darin, und das Zeichen rückt nach dem Prüfen darunter.
  - Zehn Knöpfe stehen zu fünft in zwei Reihen. Am kleinen Handy mit großer Schrift stehen sie zu viert, die letzten zwei in der Mitte. Sechs Knöpfe stehen zu dritt, ab 26 rem zu sechst.
- **Punktreihe (auch in Stufen und Grundton im Lied):** Die Beschriftungen unter den Punkten werden kleiner, wenn die Spalten für den längsten Text zu schmal sind (viele Töne, kleines Handy, große Schrift). Vorher liefen bei 320 px mit 150 % „gr2“ und „k3“ ineinander.

**Bewusst nicht:**

- Keine Richtung zum Antworten. Die Richtung hört und sieht man fast immer, gefragt ist die Größe. Die Lösung nennt die Richtung trotzdem.
- Kein Tritonus und keine große Septime. Kein Lied des Liederbuchs hat sie als Schritt, und ausgedachte Stellen gehören nicht in ein Liederbuch.
- Keine Prime. Ein wiederholter Ton ist kein Schritt, den man raten müsste.
- Kein Klavier zum Antworten. Das Werkzeug ist für unterwegs, nachspielen lässt sich im Liederbuch selbst.

**Prüfung:**

- Typprüfung, Lint und Formatierung ohne Befund.
- `npm run check` grün: 2220 Unit-Tests, davon 16 neu (15 für die Logik in vier Gruppen: welche Schritte gefragt werden, eine Runde, Klang, Auswertung; dazu einer für die Einstellungen), 71 Audio-Tests, Build.
- `e2e/song-interval.spec.ts` mit 5 Tests an Handy und Mac: eine Runde von Üben aus mit knapp daneben, Tastatur, „bis Oktave“ mit Begleitung über einen Neustart, große Schrift am 320-px-Handy (nichts ragt aus Knöpfen oder Punktreihe), Barrierefreiheit mit axe. Dazu einer in `e2e/song-again.spec.ts`: Derselbe Schritt kommt in einer anderen Tonart wieder. Alle 300 E2E-Tests grün.
- Tiefenprüfung aller Seiten mit der neuen Seite: 16 von 16 grün (hoch und quer, hell und dunkel, leer und mit Daten).
- Bildschirmfotos bei 320 px (100 und 150 % Schrift), 390 px (dunkel und hell) und 430 px sowie bei 1440 px: Start, Frage, falsch, richtig, Ergebnis, alle drei Stufen, lange und kurze Intervallnamen. Gesehen und behoben: Mit 150 % Schrift ragten Kürzel und Namen aus den Knöpfen, bei 320 px liefen die Beschriftungen unter den Punkten ineinander (siehe oben).

### D-151 · 26.12.2026 · Große Schrift ohne Bruch

**Anlass:** Weiterarbeit an der App. Die Textgröße lässt sich in den Einstellungen bis 150 % stellen. Eine Prüfsonde hat alle Seiten, die Werkzeuge des Liederbuchs, Lektionen jeder Übungsart aus allen 15 Kursen und die wichtigsten Abläufe bei 320, 390 und 430 px mit 100 und 150 % Schrift durchsucht. Bei 320 px mit 150 % brachen fast 500 Wörter mitten im Wort um, ohne Trennstrich: allein 491 in Antwortknöpfen („Quin“ über „te“), dazu Titel, Schalter, Hinweise und Zahlen der Statistik. In der Hörphase waren 19 Beispiele abgeschnitten.

**Entscheidung:**

- **Antwortknöpfe nach Schriftbreite:** Wie viele Knöpfe nebeneinander stehen, richtet sich nach dem längsten Namen, gemessen in der App-Schrift. Eine Tabelle kennt die Breite jedes Zeichens (gegen ganze Wörter geprüft: höchstens 1,5 % zu breit), daraus folgt die Mindestbreite eines Knopfs.
  - Passt ein Name nicht, wird er höchstens auf 85 % verkleinert. Reicht das nicht, gibt es eine Spalte weniger, die Reihen bleiben gleichmäßig gefüllt.
  - Bei 100 % Schrift bleibt alles wie vorher.
- **Hörphase:** Die Beispiele stehen untereinander, lange Namen trennen mit Strich.
- **Notenwerte im Melodiediktat** stehen auf schmalem Platz zu dritt und zu zweit, „Sechzehntel“ ist ganz zu lesen.
- **Kopf der Fokus-Seiten:** Lektion, Liedtrainer, Anhören und Aufnahme teilen jetzt einen Kopf.
  - Titel und Stand haben zwei Zeilen. Wird der Kopf schmal, steht der Titel über die ganze Breite, mit bis zu drei Zeilen, und trennt lange Wörter mit Strich („Dominantsept-akkord“).
  - Er wächst wie die Titelleiste am iPhone nur begrenzt mit: Titel bis 20 px, Stand und Uhr bis 17 px. Der Inhalt darunter wächst voll mit.
- **Seitenkopf:** Der Titel wird nur so weit kleiner, dass sein längstes Wort in eine Zeile passt, nie unter 1,125 rem. Neben der Lupe steht nur der Titel, die Einleitung läuft darunter über die volle Breite.
- **Untere Leiste:** Sie wächst wie bei iOS kaum mit. Die Beschriftung bleibt einzeilig und wird nur so groß, dass „Einstellungen“ in seine Spalte passt.
- **Reiter** blenden am Rand weich aus, wo weitere folgen, statt als „Detai…“ abgeschnitten zu wirken.
- **Klangbibliothek:** „Alle anhören“ rückt unter den Gruppentitel, wenn daneben kein ganzes Wort mehr passt. Der Titel bricht der Reihe nach um.
- **Hinweise und der Stand über der Notenzeile:** Der Text läuft über die ganze Breite, die Knöpfe rücken darunter nach rechts.
- **Schalter:** Beschriftung und Schalter teilen sich eine Zeile, die Beschreibung läuft darunter über die volle Breite. Passt das längste Wort der Beschriftung nicht neben den Schalter, rückt er unter sie, wie bei iOS mit sehr großer Schrift. Vorher brach „Bewegung“ als „Bewegun-g“. Auch bei normaler Schrift steht die Beschreibung jetzt unter dem Schalter statt daneben.
- **Regler:** Der Wert bricht nicht um („60 %“). **Lizenzen:** Ist die Zeile zu schmal, rückt die Lizenz unter den Namen, statt „Apache-2.0“ zu zerbrechen.
- **„Ton einschalten“:** „Tippe zum Starten“ bleibt in einer Zeile.
- **Silbentrennung mit Maß:** Die neue Klasse `hyphenate` trennt nur Wörter ab 12 Buchstaben, mit mindestens 4 vor und nach dem Strich; kürzere bleiben ganz. Sie gilt in Listen, Rückmeldung, Zusammenfassungen der Einheiten, Kartenbeschreibungen, Texten der Klangbibliothek, Kennzahlen der Kurse und in der Einstufung.
- **Nummer am Wort:** „Kennenlernen 2“ hängt mit geschütztem Leerzeichen am Wort (D-138). Damit hielt der Browser „Kennenlernen 2“ für ein Wort mit Ziffer, trennte es nicht und brach es als „Kennenlerne“ über „n 2“. Jetzt steht die Nummer mit normalem Leerzeichen in einem Stück, das nicht umbricht: „Kennen-“ über „lernen 2“, im Kurspfad, im Kopf der Lektion und im Verlauf der Statistik.
- **Verwechslungen:** Auf dem Handy brechen die Zeilennamen um und bleiben beim seitlichen Wischen stehen. Bei 390 und 430 px passt das Raster jetzt ganz; bei 320 px mit 150 % wischt man ein Stück. Am Rechner stehen die Namen wie bisher in einer Zeile.
- **Kleineres:**
  - Tastenkürzel fallen in schmalen Knöpfen weg, statt über dem Text zu liegen.
  - Das Säulendiagramm rechnet in rem und lässt „min“ ganz.
  - Das Tagesziel rückt unter die Platte, wenn daneben „Lektionen“ nicht passt.
  - Listenzeilen stellen den Zusatz unter die Beschreibung und lassen danach das Symbol weg.
  - Im Kurspfad steht der Wegpunkt oben bündig neben Titel und Stand. „Hier geht’s weiter“ hängt an der Zeile und schwebt nicht mehr über dem Titel daneben, wenn die Zeile mit großer Schrift höher wird.
  - Farbmuster der Gestaltungsseite und Titel mit Anzahl brechen sauber um.
- **Umschalten in rem:** Alle diese Wechsel sind Container-Abfragen in rem und folgen damit der Textgröße. Media-Abfragen bleiben für die Gerätebreite.
- **Neue Testreihe** `e2e/large-text.spec.ts`, bei 320 und 390 px mit 150 % am Handy:
  - Seiten: Klangbibliothek (Rhythmus, Akkorde, Intervalle, Tonleitern), zwei Kurse, Prüfungen, Lieder, Einstellungen, Über, Gestaltung und alle Reiter der Statistik.
  - Sechs Lektionen mit Hörphase, Antwortraster und Notenwerten.
  - Kein Wort bricht mitten im Wort. Wo Silbentrennung an ist, muss ein Trennstrich stehen; die Testreihe erkennt ihn am Kasten des gezeichneten Strichs. Nichts ragt aus einem Knopf, Antwortnamen sind höchstens auf 85 % verkleinert.

**Bewusst nicht:**

- Beschreibungen in Listen und in der Kursübersicht bleiben auf zwei Zeilen gekürzt. Sie sind Wegweiser, der volle Text steht auf der Seite dahinter.
- Sehr lange Lektionstitel werden im festen Kopf nach drei Zeilen gekürzt. Im Kurspfad stehen sie ganz.
- Eigenheiten der Silbentrennung im Browser („Dominants-eptnonakkord“) bleiben.
- Knöpfe dürfen bei 320 px mit 150 % zwei oder drei Zeilen haben („Zum Sound-Check“).
- Native Auswahllisten kürzen lange Einträge („Intervalle be…“). Das macht das System.
- Liednamen in den Ergebnislisten der Werkzeuge stehen bei 320 px mit 150 % auf bis zu fünf Zeilen, sauber getrennt („Weih-nachts-mann“). Der Platz neben Häkchen und Anhören-Knopf ist dort so schmal.

**Prüfung:**

- Typprüfung, Lint und Formatierung ohne Befund.
- `npm run check` grün: 2237 Unit-Tests, davon 17 neu (fünf für die Spaltenzahl, zehn für die Breite in der App-Schrift, zwei für die Nummer am Wort), 71 Audio-Tests, Build.
- `e2e/large-text.spec.ts` mit 4 Tests am Handy (320 und 390 px, je Seiten und Lektionen). Dass sie anschlägt, ist geprüft: Gegen einen Zwischenstand ohne die letzten Korrekturen meldet sie 19 Brüche (Schalter, Statistik, Lizenzen, Kurspfad). Ohne die Spaltenbremse meldet sie verkleinerte Antwortnamen („Prime“ auf 73 %), ohne Bremse und Schriftmessung brechende Wörter. Alle 308 E2E-Tests grün (304 bestanden, 4 am Rechner übersprungen: die Reihe für große Schrift gilt nur am Handy).
- Tiefenprüfung aller Seiten: 16 von 16 grün (hoch und quer, hell und dunkel, leer und mit Daten).
- Prüfsonde nach den Änderungen: In den Lektionen bei 320 px mit 150 % bricht kein Antwortname mehr (vorher 491), keine Hörphase ist abgeschnitten (vorher 19), bei 430 px bricht nichts. Auf allen Seiten bei 320 px mit 150 % bleiben zwei Meldungen, beide Umbrüche an einem weichen Trennstrich („Prüfungs-“ über „vorbereitung“), auf dem Bildschirmfoto richtig. In den Werkzeugen und Abläufen bricht kein Wort.
- Bildschirmfotos bei 320 px mit 150 %, 390 px mit 100 % und 430 px mit 150 % von Lektionen, Kopf, Einstellungen, Statistik, Lizenzen, Kurspfad und Verwechslungen (diese auch bei 1440 px). Gesehen und behoben: „Kennenlerne“ über „n 2“ im Kurspfad und Zeilennamen der Verwechslungen, die beim Wischen verschwanden (siehe oben).

### D-152 · 26.12.2026 · Singen im Lied: erst singen, dann spielen

**Anlass:** Weiterarbeit an der App. Wer nach Gehör spielt, hört oft den Rat: Was du singen kannst, findest du am Klavier viel leichter. Das Liederbuch übt Heraushören, Spielen und Begleiten am Klavier und dazu die Werkzeuge ohne Klavier, singen kann man die Lieder dort aber nicht. Der Kurs „Singen“ übt Töne, Intervalle und Blattsingen, keine ganzen Lieder.

**Entscheidung:**

- **Zwei Arten auf jeder Liedseite,** im neuen Abschnitt „Singen“ zwischen „So lernst du das Lied“ und „Begleiten“:
  - „Nachsingen“: Ohrwerk spielt jede Zeile vor, du singst sie nach.
  - „Aus dem Kopf singen“: Nur der erste Ton jeder Zeile klingt, zwei Schläge lang. Den Rest singst du aus dem Gedächtnis.
  - Vor der ersten Zeile klingt einmal der Grundakkord, damit die Tonart steht.
  - Die Zeilen sind die Abschnitte des Liedes wie beim Heraushören, 3 bis 8 je Lied.
- **Gewertet wird nur die Tonhöhe.** Gesungen wird frei, ohne Metronom, auf „la“ oder gesummt. Es zählt die Folge der Töne, nicht der Rhythmus.
  - Gleiche Töne hintereinander zählen als einer. „Ent-chen“ auf einem Ton darf gebunden oder abgesetzt klingen. Die Zeile „a a a a g“ hat für die Wertung zwei Töne, die Rückmeldung zeigt sie ebenso („1 von 2 Tönen getroffen“).
  - Die Aufnahme endet nach einer kurzen Pause, sobald genug Töne gesungen sind. Gezählt wird dabei wie in der Wertung, abgesetzte gleiche Töne beenden sie also nicht mitten in der Zeile.
  - Toleranz und „Oktave egal“ folgen den Einstellungen der Gesangslektionen. Ein zusätzlicher Ton, etwa ein Schleifer, macht die Zeile nicht falsch, wie in den Gesangslektionen.
- **Lage für die Stimme:** Das Lied klingt in der gewählten Tonart, um ganze Oktaven in den Stimmumfang gelegt. Die Lage gilt für das ganze Lied, sonst spränge es mitten drin um eine Oktave. Ohne gemessenen Stimmumfang gilt eine mittlere Stimme (f bis a¹).
  - Ragt das Lied danach mehr als einen Halbton über den Umfang, schlägt Ohrwerk vor der ersten Zeile die Tonart des Liederbuchs vor, in der es am besten passt: „In F-Dur singen“. Ohne gemessenen Umfang steht „Stimmumfang messen“ dabei.
  - Beispiel: „Stille Nacht“ ragt in C-Dur für eine mittlere Stimme fünf Halbtöne hinaus, in F-Dur einen.
  - Ein Test prüft alle Lieder in allen Tonarten des Liederbuchs für drei Stimmlagen: Ein Vorschlag ist immer eine andere Tonart, in der das Lied besser liegt, und wo es schon passt, gibt es keinen. Ein zweiter prüft jede Zeile jedes Liedes: Die Vorgabe spielt genau die Zieltöne, und richtig gesungen gilt sie als getroffen.
- **Je Zeile:**
  - Die Vorgabe klingt von selbst, sobald Ton und Mikrofon bereit sind.
  - Beim Nachsingen gibt es „Zeile anhören“ und „Langsamer“, aus dem Kopf „Anfangston“ und „Zeile vorspielen“. Vorgespielt zählt die Zeile nicht als auf Anhieb gesungen. Nach dem ersten Versuch lässt sich die ganze Zeile auch aus dem Kopf anhören.
  - Während der Aufnahme spielt Ohrwerk nichts, die Knöpfe zum Anhören sind gesperrt.
  - Die Rückmeldung ist die der Gesangslektionen: Kurve, Ton für Ton mit Abweichung in Cent, „Deine Aufnahme“, dazu „So klingt die Zeile“. Darüber steht „Zeile 2 sitzt auf Anhieb.“, „Jetzt sitzt Zeile 2.“ oder „3 von 4 Tönen getroffen“. Kam kein Ton an, steht „Diesmal ohne Ton“ da.
  - Neben „Weiter“ steht „Nochmal singen“. Nach einem Fehler ist „Nochmal singen“ der Hauptknopf, nach einem Treffer „Weiter“; Enter löst den Hauptknopf aus. Am Handy steht der Hauptknopf unten am Daumen, am Rechner rechts. Das ist neu in der gemeinsamen Rückmeldung; Lektionen nutzen es nicht und bleiben, wie sie sind.
  - Weiter geht es nach einem Versuch, auch nach einem Fehler. Eine Zeile, die nicht sitzt, hält den Durchgang nicht auf.
- **Mikrofon:** Es bleibt für den ganzen Durchgang offen, auch während der Rückmeldung. „Mikrofon einschalten“ tippt man einmal je Lied, nicht vor jeder Zeile. Auf dem Ergebnis geht es nach zwei Sekunden aus (D-092).
- **Am Ende:**
  - „„Alle meine Entchen“ nachgesungen“, wie viele Zeilen auf Anhieb saßen, ein Satz dazu. Darunter die Zeilen zum Nachhören: auf Anhieb, beim Wiederholen, nach dem Vorspielen (aus dem Kopf) oder noch nicht getroffen. Nur die gerade klingende Zeile zeigt „Anhalten“.
  - Der nächste Schritt: Nach dem Nachsingen kommt „Jetzt aus dem Kopf singen“. Danach geht es ans Klavier: „Jetzt am Klavier heraushören“, an der gemerkten Stelle, oder „Jetzt am Klavier spielen“, wenn das Lied schon gefunden ist.
  - Saßen weniger als zwei Drittel der Zeilen auf Anhieb, ist „Noch einmal“ der Hauptknopf und der nächste Schritt rückt daneben.
  - Ein Durchgang zählt fürs Tagesziel wie ein Lied, mit Lerntag-Moment (D-134), und die Zeit zählt als Übungszeit im Liederbuch.
- **Gemerkt** wird je Lied und Art das beste Ergebnis: die wenigsten Zeilen, die nicht auf Anhieb saßen. Es gilt für alle Tonarten zusammen, denn die Stimme singt in jeder Tonart dieselben Stufen.
  - Die Liedseite zeigt es unter beiden Einträgen: „Bestes Ergebnis: 4 von 5 Zeilen auf Anhieb“ oder „Sitzt: alle Zeilen auf Anhieb“.
  - Neues Feld `singBest` in `songProgress`, mit Backup und Zusammenführen (der kleinere Wert gewinnt). Es ist nicht indiziert, eine neue Datenbankversion braucht es nicht.
  - Singen ändert nichts am Auffrischen (D-143). Fällig wird ein Lied erst, wenn man es am Klavier spielen kann.
- **Adressen:** `#/ueben/lieder/<lied>/singen/nachsingen?tonart=C` und `…/singen/aus-dem-kopf`. Eine unbekannte Art führt zur Liedseite, ein unbekanntes Lied ins Liederbuch.
- **Suche:** „singen“, „nachsingen“, „summen“, „Stimme“ und „aus dem Kopf“ finden das Liederbuch und jedes Lied.

**Bewusst nicht:**

- Kein Rhythmus in der Wertung. Wer ein Lied singt, singt es in seinem Tempo; den Rhythmus übt „Rhythmus im Lied“ (D-147).
- Keine Liedtexte. Das Liederbuch hat nur Melodien (D-107), gesungen wird auf „la“.
- Keine eigene Lage je Zeile (siehe oben).
- Kein „Daneben kommt wieder“ (D-148) für gesungene Zeilen. Ein Durchgang ist ein ganzes Lied, die Liste am Ende zeigt, welche Zeilen noch wackeln.
- Kein eigener Eintrag unter Üben. Singen gehört zum Lied und beginnt auf der Liedseite.

**Prüfung:**

- Typprüfung, Lint und Formatierung ohne Befund.
- `npm run check` grün: 2252 Unit-Tests, davon 15 neu (12 für die Logik in vier Gruppen: Lage für die Stimme, Vorgabe, Aufgabe und Wertung, Durchgang; einer für gleiche Töne beim freien Singen; zwei für das gemerkte Ergebnis mit Backup und Zusammenführen), 71 Audio-Tests, Build.
- `e2e/song-sing.spec.ts` mit 3 Tests an Handy und Mac, mit dem Test-Mikrofon: Nachsingen von der Liedseite aus (gebunden, eine Quarte daneben, nochmal abgesetzt, Ergebnis, Tagesziel, bestes Ergebnis auf der Liedseite, Fokus, Barrierefreiheit mit axe), aus dem Kopf (Tonart-Vorschlag, Anfangston, vorgespielt, stille Aufnahme, „Noch einmal“) und unbekannte Adressen. Dazu einer in `e2e/large-text.spec.ts` bei 320 und 390 px mit 150 %: Liedseite, Vorgabe mit Tonart-Vorschlag, Rückmeldung mit zwei Knöpfen, Ergebnis. Alle 318 E2E-Tests grün (312 bestanden, 6 am Rechner übersprungen: die Reihe für große Schrift gilt nur am Handy).
- Tiefenprüfung aller Seiten mit drei neuen Adressen (Nachsingen, aus dem Kopf in G-Dur, unbekannte Art): 16 von 16 grün.
- Bildschirmfotos bei 430 px dunkel, 1440 px hell und 320 px mit 150 % hell: Liedseite, Vorgabe, Tonart-Vorschlag, vorgespielt, richtig, falsch, ohne Ton, Ergebnis. Gesehen und behoben: Im Ergebnis zeigten alle Zeilen „Anhalten“, sobald eine klang; jetzt nur die klingende. Eine vorgespielte Zeile hieß „beim Wiederholen“; jetzt „nach dem Vorspielen“. Nach „Weiter“ lag der Fokus nirgends; jetzt liegt er auf der neuen Zeile.

### D-153 · 26.12.2026 · Welches Lied? Lieder an ein paar Tönen erkennen

**Anlass:** Weiterarbeit an der App. Nach Gehör spielen kann man nur, was man im Kopf hat. Alle Werkzeuge mit Liedern nennen das Lied vorher: Man weiß, was kommt, und sucht nur einen Ton, eine Stufe oder einen Rhythmus darin. Ob man ein Lied an ein paar Tönen wiedererkennt, auch in einer anderen Tonart oder mitten aus dem Lied, übt keines. Dazu hatte „Frei üben“ unter Üben acht feste Einträge, sechs davon mit Liedern, dazu die eigenen Übungen.

**Entscheidung:**

- **Die Aufgabe:** Eine Stelle aus einem Lied des Liederbuchs klingt, und man wählt aus vier Liedern, welches es ist. Eine Stelle sind zwei Abschnitte des Liedes, wie bei „Falscher Ton“.
- **Was klingt,** einstellbar:
  - „Melodie“: die Stelle wie im Lied, nur ohne Begleitung.
  - „Nur Töne“: alle Töne gleich lang, ohne Pausen, gleichmäßig bei 132 Schlägen pro Minute. Das Lied verrät sich nur durch seine Tonfolge.
  - „Nur Rhythmus“: alle Töne auf einer Höhe, dem mittleren Ton der Stelle, damit sie in ihrer Lage bleibt. Die Eins jedes Taktes klingt etwas lauter, sonst ginge der Takt verloren. Das ist am schwersten, denn an den Tönen erkennt man ein Lied viel eher als am Rhythmus.
- **Welche Stelle,** einstellbar: „Anfang“ (die ersten zwei Abschnitte, dort erkennt man ein Lied am leichtesten) oder „Mittendrin“ (zwei Abschnitte aus der Mitte oder vom Ende). Alle 22 Lieder haben mindestens eine Stelle mittendrin.
- **Die Lieder zur Wahl** gleichen dem richtigen in dem, was man hört. Sonst verriete schon der Takt oder Dur und Moll die Antwort.
  - Bei „Melodie“ zuerst Lieder mit gleichem Takt und Tongeschlecht, dann gleichem Tongeschlecht, dann gleichem Takt. Bei „Nur Töne“ zählt das Tongeschlecht, bei „Nur Rhythmus“ der Takt.
  - Das Liederbuch hat 13 Lieder im 4/4-Takt in Dur, 4 im 3/4-Takt in Dur, 2 im 6/8-Takt in Dur, 2 im 3/4-Takt in Moll und eines im 4/4-Takt in Moll. Nachgezählt über alle Lieder: Bei „Melodie“ passen in 77 % der Fragen alle drei anderen Lieder in Takt und Tongeschlecht, bei „Nur Töne“ in 86 % im Tongeschlecht, bei „Nur Rhythmus“ in 91 % im Takt. Die übrigen haben zu wenige Geschwister, etwa die drei Lieder in Moll.
- **Eine Runde:** acht Stellen, jede aus einem anderen Lied. Die Tonarten des Liederbuchs wechseln reihum wie in den anderen Werkzeugen. Lieder, die man im Liederbuch übt, kommen öfter dran, als Stelle wie als Wahl: Was man übt, kennt man.
- **Vor dem Prüfen** verrät nichts das Lied: Statt des Titels steht „Welches Lied ist das?“ da, keine Tonart, und die Punkte liegen auf einer Linie, nur so viele, wie die Stelle Töne hat. Darunter ein Satz zur Klangart („Nur der Rhythmus verrät das Lied.“).
- **Antworten:** vier Knöpfe mit den Titeln, am Handy untereinander, ab 28 rem zu zweit. Auf der Tastatur wählen die Ziffern 1 bis 4, die Pfeile und Pos1/Ende wandern, Enter prüft. Die Leertaste spielt die Stelle noch einmal oder hält sie an, L spielt sie langsamer. Die Umentscheidungen vor dem Prüfen zählen wie überall (D-137).
- **Nach dem Prüfen:**
  - Titel, Stelle und Tonart stehen da, die Punkte gleiten in ihre Höhen. Die Knöpfe zeigen mit Haken und Kreuz, welches Lied richtig war und welches gewählt; Bildschirmleser hören „richtig“ und „deine Wahl“ dazu.
  - Die Stelle klingt von selbst wie im Lied, mit Begleitung, wo das Lied eine hat.
  - „Ganzes Lied“ spielt das ganze Lied in der Tonart der Stelle. Die Punkte leuchten, sobald die Stelle kommt: So hört man, wo sie im Lied steht, und lernt ein Lied kennen, das man noch nicht kannte.
  - „Wie gefragt“ spielt die Stelle noch einmal so, wie sie gefragt war, aber nur bei „Nur Töne“ und „Nur Rhythmus“. Bei „Melodie“ wäre es fast dasselbe wie „Wie im Lied“.
  - Die Lösung: „Das war „Hänschen klein“, Anfang in G-Dur.“ Nach einem Fehler steht darunter „Du hast „Alle meine Entchen“ gewählt.“, dazu „Anfang deiner Wahl“ (der Anfang des gewählten Liedes mit demselben Grundton) und „Unterschied hören“: erst dieser Anfang, dann nach einer kurzen Pause die Stelle, jedes in seinem eigenen Tempo. Darüber steht, was gerade klingt.
- **Am Ende:** wie viele Lieder erkannt wurden, ein Satz dazu und, wenn höchstens eines danebenlag, der Vorschlag für die nächste Stufe: von „Melodie“ zu „Nur Töne“ zu „Nur Rhythmus“, danach „Mittendrin“. Darunter alle Stellen zum Nachhören, die Titel führen zur Liedseite, bei Fehlern mit der eigenen Antwort. Eine Runde zählt fürs Tagesziel wie ein Lied, mit Lerntag-Moment (D-134).
- **Daneben kommt wieder (D-148):** Eine Stelle, die danebenlag, kommt in einer der nächsten Runden wieder, in einer anderen Tonart und mit neuen Liedern zur Wahl, sofern sie zum gewählten Ort passt (Anfang oder mittendrin). Der Hinweis „kommt wieder“ erscheint erst nach dem Prüfen, sonst verriete er das Lied.
- **Einstellungen:** Klangart und Ort bleiben gemerkt. Anfangs „Melodie“ vom „Anfang“.
- **Üben neu gegliedert:** Der neue Abschnitt „Mit Liedern“ folgt auf „Gezielt wiederholen“. Er sammelt das Liederbuch, „Welches Lied?“ und die fünf Werkzeuge ohne Klavier. Unter „Frei üben“ bleiben Heraushören, „Intervalle frei üben“ und die eigenen Übungen.
- **Weitere Einträge:** im Liederbuch an erster Stelle unter „Ohne Klavier“ und in der Suche („Welches Lied“, „Lied erkennen“, „Quiz“, „raten“).
- **Gemeinsam mit den anderen Werkzeugen:** Runde, Punktreihe, Mitlaufen der Punkte und „Daneben kommt wieder“ kommen aus denselben Bausteinen, ebenso Stellen, Tonarten und wie oft ein Lied drankommt.

**Bewusst nicht:**

- Keine Begleitung in der Frage. Bei „Nur Töne“ und „Nur Rhythmus“ verriete sie, was fehlen soll. Drei Lieder haben keine Begleitung und wären daran zu erkennen.
- Kein Titel zum Eintippen. Vier zur Wahl gehen unterwegs mit einer Hand, und Tippfehler wären keine Hörfehler.
- Keine neuen Lieder nur für dieses Werkzeug. Ein Volkslied kommt erst ins Liederbuch, wenn jede Note sicher stimmt.
- Kein Klavier zum Antworten. Das Werkzeug ist für unterwegs.

**Prüfung:**

- Typprüfung, Lint und Formatierung ohne Befund.
- `npm run check` grün: 2270 Unit-Tests, davon 18 neu (16 für die Logik in drei Gruppen: Stellen und Lieder zur Wahl, Runde mit „Daneben kommt wieder“, Klang; einer für die Einstellungen, einer für die Suche), 71 Audio-Tests, Build.
- `e2e/song-which.spec.ts` mit 5 Tests an Handy und Mac: eine Runde von Üben aus mit einem Fehler („Unterschied hören“, „Ganzes Lied“, Ergebnis, Tagesziel, gemerkte Stelle), Tastatur, „Nur Rhythmus“ mittendrin über einen Neustart mit „Wie gefragt“, große Schrift am 320-px-Handy (nichts ragt aus den Knöpfen), Barrierefreiheit mit axe vom Liederbuch bis zum Ergebnis. Dazu einer in `e2e/song-again.spec.ts` (eine verpasste Stelle kommt in einer anderen Tonart wieder und sitzt) und einer in `e2e/large-text.spec.ts` bei 320 und 390 px mit 150 %. Alle 334 E2E-Tests grün (326 bestanden, 8 am Rechner übersprungen: die Reihe für große Schrift gilt nur am Handy).
- Tiefenprüfung aller Seiten mit der neuen Seite: 16 von 16 grün.
- Bildschirmfotos bei 430 px dunkel (Melodie vom Anfang), 1440 px hell (Nur Rhythmus, mittendrin) und 320 px mit 150 % (Nur Töne): Start, Frage, gewählt, falsch, richtig, Unterschied, ganzes Lied, Ergebnis, Üben mit „Mit Liedern“. Gesehen und behoben: „Wie im Lied“ stand oben und in der Rückmeldung; oben steht jetzt „Ganzes Lied“. In der Rückschau stand bei jedem Treffer „erkannt“; jetzt steht nur bei Fehlern etwas da, die eigene Antwort. Die Einleitung versprach eine andere Tonart als im Liederbuch, die Tonarten wechseln aber reihum; jetzt steht „in wechselnden Tonarten“ da.

### D-154 · 26.12.2026 · Liederbuch-Prüfung nach fünfzehn Ausbaustufen

**Anlass:** Seit der letzten großen Prüfung (D-138) kamen im Liederbuch fünfzehn Stufen dazu (D-139 bis D-153): Trainer, Begleiten, Im Takt, Heraushören, Auffrischen, sechs Werkzeuge ohne Klavier, Daneben kommt wieder, Singen im Lied. Jede wurde für sich geprüft. Ob sie zusammen wie aus einem Guss wirken, prüft diese Runde.

**Geprüft:**

- **Bildschirmrundgang:** alle Seiten des Liederbuchs (Übersicht, Liedseite, Trainer, Begleiten, Im Takt, Singen, Heraushören, Üben) und jedes der fünf Werkzeuge mit Antwortknöpfen von Start über Frage, Wahl, Fehler und Treffer bis zum Ergebnis. Das in drei Größen: 430 px dunkel (iPhone 14 Pro Max), 1440 px hell (Mac) und 320 px hell mit 150 % Schrift. „Rhythmus im Lied“ wird getippt statt gewählt und lief nur in seinen Tests mit. Ohne Fehler in der Konsole, nirgends seitlicher Überlauf. Nach dem Prüfen liegt der Fokus in allen fünf auf „Weiter“. Rückmeldung, Ergebnis und Rückschau sind gleich aufgebaut.
- **Code der gemeinsamen Bausteine** und der sechs Werkzeugseiten:
  - Zeitgeber werden beim Verlassen gelöscht, der Klang hält an, und eine abgebrochene Runde zählt nur die Übungszeit.
  - Gemerkte Stellen zu Liedern oder Abschnitten, die es nicht mehr gibt, etwa aus einem alten Backup, fallen in allen sechs Planern still weg.
  - Die Ziffern wählen in allen vier Werkzeugen mit Knöpfen.
  - Jedes Werkzeug hat einen Eintrag in der Suche.

**Befund und Entscheidung:**

- **Liedtitel in der Rückschau:** Nur bei „Welches Lied?“ führten sie zur Liedseite, in den anderen fünf Werkzeugen waren sie reiner Text. Jetzt führen sie überall dorthin, über einen gemeinsamen Baustein (`ReviewSongTitle`). Wer bei einer Stelle danebenlag, kann das Lied dort gleich Ton für Ton heraushören.

**Bewusst nicht:**

- Keine Ziffern bei „Falscher Ton“. Dort wählt man einen Punkt der Melodie, in zwei Zeilen und ohne Nummern. Ihn abzuzählen ginge langsamer als mit den Pfeilen.
- Die Liedseite führt weiter zurück ins Liederbuch, nicht ins Werkzeug. Das Ergebnis ist schon gespeichert, und die Liedseite gehört ins Liederbuch.
- Nach dem Prüfen rollt die Seite am Handy so, dass Antworten und Rückmeldung zu sehen sind. Der Titel darüber darf dabei unter den Kopf gleiten, wie beim Scrollen von Hand.
- Unterschiedliche Rundenlängen bleiben: „Falscher Ton“ und „Rhythmus im Lied“ fragen sechs Stellen, die übrigen acht.

**Prüfung:**

- Typprüfung, Lint und Formatierung ohne Befund.
- `npm run check` grün: 2270 Unit-Tests, 71 Audio-Tests, Build. Neue Unit-Tests braucht es nicht: Geändert hat sich nur, wie die Seiten den Titel zeigen.
- In den E2E-Tests der fünf übrigen Werkzeuge prüft je eine neue Zeile, dass jede Stelle der Rückschau einen Link zu ihrem Lied hat. „Welches Lied?“ prüfte das schon. Alle 334 E2E-Tests grün (326 bestanden, 8 am Rechner übersprungen).
- Tiefenprüfung aller Seiten: 16 von 16 grün.

### D-155 · 26.12.2026 · Improvisieren: frei spielen mit einer kleinen Band

**Anlass:** Weiterarbeit an der App. Alle Werkzeuge fragen etwas ab oder lassen etwas nachspielen, und immer gibt es eine richtige Antwort. Nach Gehör spielen heißt aber auch, über Akkorde frei zu spielen und dabei zu hören, was passt. Dafür gab es nichts. Allein am Klavier fehlt der Klang, an dem man hört, ob ein Ton passt.

**Entscheidung:**

- **Die Band:** Schlagzeug, Bass und E-Piano spielen eine Akkordfolge im Kreis, bis man anhält. Ein Akkord je Takt, alles im 4/4-Takt.
  - „Pop“: I–V–vi–IV, die vier Akkorde vieler Popsongs.
  - „Kadenz“: I–IV–V–I.
  - „Moll“: i–VI–III–VII in der Paralleltonart der gewählten Dur-Tonart, bei C also in a-Moll.
  - „Blues“: zwölf Takte mit Septakkorden im Shuffle.
  - Gerade Folgen haben den Akkord auf 1 und 3, den Bass auf Grundton und Quinte und Achtel in der Hi-Hat. Der Blues hat den Akkord auf 2 und 4, einen Boogie-Bass (Grundton, Terz, Quinte, Sexte) und Triolen in der Hi-Hat. Die Akkorde haben eine glatte Stimmführung, jede Runde klingt gleich.
  - Sechs Tonarten (C, G, F, D, B, Es, in Moll a, e, d, h, g, c) und drei Tempi: „Ruhig“ (72 Schläge pro Minute), „Mittel“ (92), „Flott“ (112).
- **Lückenlos im Kreis:** Die Seite plant die Band Takt für Takt, 1,2 Sekunden im Voraus, und schaut fünfmal pro Sekunde nach. So geht eine Runde ohne Naht in die nächste über, und das Schlagzeug lässt sich auch im Spiel aus- und einschalten: Es gilt ab dem nächsten geplanten Takt. Ist es für einen Takt nach einem Ruckler schon zu spät, fällt er aus, statt verspätet nachzuklingen. Beim Verlassen der Seite verstummt die Band. Beim Wechsel in eine andere App oder beim Sperren des Handys hält sie an und zeigt die Auswertung.
- **Akkordblatt:** die Folge mit Taktstrichen wie auf einem Leadsheet, vier Takte je Zeile und am Ende der Schlussstrich. Unter jedem Akkord steht seine Stufe, römisch oder als Funktion, wie in den Einstellungen gewählt.
  - Während die Band spielt, leuchten im klingenden Takt die Schläge in Messing, und die anderen Takte treten zurück. Oben steht die Runde („Runde 2“).
  - Die Akkordnamen werden in schmalen Takten kleiner, statt abgeschnitten zu werden. So passt „Mib7“ auch mit 150 % Schrift auf ein 320 px breites Handy.
  - Die Ziffer in „I⁷“ ist echt hochgestellt. Die Hausschrift hat kein „⁷“, und der Browser setzte sonst die ganze Stufe in eine Ersatzschrift.
- **Hilfe auf der Klaviatur,** in drei Stufen und auch im Spiel umschaltbar:
  - „Akkordtöne“: Blau getönt sind die Töne, die fast immer passen: Dur- oder Moll-Pentatonik, beim Blues die Blues-Tonleiter. Ein Punkt zeigt die Töne des Akkords, der gerade klingt. Er springt einen Viertelschlag vor dem Taktstrich weiter, damit man rechtzeitig hinkommt.
  - „Tonleiter“: nur die Tönung.
  - „Ohne“: keine Markierung, man hört selbst, was passt.
  - Die Farbe steht nie allein. Bildschirmleser hören zur Taste „passt fast immer“ oder „Ton des Akkords“, und unter der Klaviatur erklärt eine Legende Tönung und Punkt. Ohne Band klingt kein Akkord, dann zeigt die Klaviatur höchstens die Tönung.
- **Spielen:** auf der Bildschirmklaviatur (zwei Oktaven ab c¹) oder mit einem MIDI-Keyboard. Ist „Töne über Ohrwerk abspielen“ aus, klingt der Ton nur am Keyboard und zählt trotzdem mit. Die gemessene Tipp-Latenz der Eingabeart wird abgezogen, damit ein Ton auf der Eins auch auf der Eins zählt.
- **Auswertung nach dem Anhalten,** ruhig und ohne Note:
  - „Gespielte Töne“.
  - „Passend zur Band“, mit Anteil. Es passt jeder Akkordton, jeder Ton des getönten Tonvorrats und jeder übrige Ton der Tonart, etwa das F in C-Dur, das nicht getönt ist. Nur Töne außerhalb der Tonart passen nicht. Beim Blues gehören Moll- und Dur-Blues-Tonleiter zur Tonart.
  - „Takte mit Akkordton auf der Eins“: In wie vielen Takten mit einem Ton auf der Eins war es ein Ton des neuen Akkords? Auf der Eins heißt: ab einem Viertelschlag davor bis einen halben Schlag danach.
  - Darunter genau ein Vorschlag:
    - Weniger als acht Töne: einfach mitspielen, ein Ton pro Takt reicht.
    - Weniger als 70 % passend: eine Runde auf den getönten Tasten bleiben. Ohne Hilfe heißt der Vorschlag, die Hilfe einzuschalten.
    - Ab vier Takten mit einem Ton auf der Eins, davon in weniger als der Hälfte ein Akkordton: genau darauf achten, mit Hilfe „Akkordtöne“ auf die Tasten mit Punkt.
    - Sonst weniger Hilfe. „Mit weniger Hilfe weiterspielen“ stellt die nächste Stufe ein und startet die Band. Ohne Hilfe heißt der Vorschlag: eine andere Begleitung oder Tonart.
- **Einstellungen:** Begleitung, Tonart und Tempo lassen sich nur ändern, solange die Band pausiert, damit eine Runde in sich stimmt. Hilfe und Schlagzeug gehen auch im Spiel. Alles bleibt gemerkt (Einstellungen Version 13). Anfangs Pop in C-Dur, „Mittel“, „Akkordtöne“, mit Schlagzeug.
- **Übungszeit:** Sie zählt wie beim Heraushören, solange die Band spielt und bis 20 Sekunden nach jedem eigenen Ton, als eigene Sitzung ohne Fragen.
- **Einträge:** unter Üben in „Frei üben“ nach Heraushören und in der Suche („improvisieren“, „jam“, „frei spielen“, „solo“, „Begleitung“, „Band“, „Blues“).

**Bewusst nicht:**

- Keine Note, keine Punkte, kein Richtig oder Falsch. Beim Improvisieren gibt es das nicht, und eine Wertung lenkt vom Hören ab.
- Die Tönung zeigt nicht die ganze Tonart, nur die Pentatonik oder die Blues-Tonleiter. Mit diesen fünf oder sechs Tönen klingt fast alles, auch ohne zu wissen, welcher Akkord gerade klingt. Die übrigen Töne der Tonart zählen in der Auswertung trotzdem als passend.
- Kein Mitschnitt zum Nachhören. Die Auswertung braucht nur Zeitpunkt und Höhe jedes Tons. Wer sich hören will, nimmt mit dem Handy auf und lädt die Datei ins Heraushören.
- Keine eigenen Akkordfolgen. Vier Folgen decken die häufigsten Fälle ab, und Akkorde einzugeben wäre am Handy mühsam.
- Kein frei wählbares Tempo. Drei Stufen genügen und lassen sich unterwegs mit einer Hand umstellen.
- Keine Bewertung des Rhythmus außer der Eins. Wann ein Ton „im Groove“ liegt, ist beim freien Spiel Geschmack.

**Prüfung:**

- Typprüfung, Lint und Formatierung ohne Befund.
- `npm run check` grün: 2287 Unit-Tests, davon 17 neu (16 für die Logik: Folgen und Tonarten, Begleitung in allen Stilen und Tonarten mit Lage von Bass und Akkorden, Stimmführung, Schlagzeug, Takte im Kreis, Hervorhebung, Bewertung, Auswertung und Vorschläge; einer für die Einstellungen), 71 Audio-Tests, Build.
- `e2e/improvise.spec.ts` mit 7 Tests an Handy und Mac. Die Töne fallen dort genau auf Schläge der laufenden Band: Der Testmodus verrät, wann ein Schlag zu hören ist.
  - Von Üben aus starten: Akkordblatt, Tönung, mitwandernde Punkte, gesperrte Einstellungen.
  - Eine Runde mit Akkordtönen auf jeder Eins und einem H zu F-Dur: 8 von 8 passend, 4 von 4 Takten, Vorschlag „weniger Hilfe“, die Band startet mit „Tonleiter“ neu.
  - Töne außerhalb der Tonart (Vorschlag „auf den getönten Tasten bleiben“) und eine stille Runde (Vorschlag „mitspielen“).
  - Blues in F-Dur mit zwölf Takten und Blues-Tonleiter, Moll in d-Moll, Hilfe „Ohne“, Schlagzeug im Spiel.
  - Die Band läuft in die zweite Runde, verstummt beim Verlassen, die Übungszeit ist gespeichert.
  - axe in hellem und dunklem Design: bereit, spielend und nach der Runde.
- Dazu je ein Eintrag in `e2e/large-text.spec.ts` (150 % bei 320 und 390 px) und in der Tiefenprüfung. Alle 348 E2E-Tests grün (340 bestanden, 8 am Rechner übersprungen: die Reihe für große Schrift gilt nur am Handy). Tiefenprüfung aller Seiten mit der neuen Seite: 16 von 16 grün.
- Bildschirmfotos bei 430 px dunkel (Pop in C-Dur), 1440 px hell (Blues in F-Dur) und 320 px hell mit 150 % Schrift (Blues in Es-Dur, auch mit Solfège): bereit, spielend und Auswertung. Gesehen und behoben:
  - Mit großer Schrift waren die Akkordnamen am schmalen Handy abgeschnitten („E…“). Jetzt werden sie in schmalen Takten kleiner.
  - In der Auswertung brachen die Werte mitten im Wert um („4 (44“ / „%)“). Jetzt umbricht nur die Beschriftung.
  - Die Stufe „I⁷“ stand in einer fremden Ersatzschrift. Jetzt ist die Ziffer echt hochgestellt.
  - „Hell sind …“ war zweideutig, weil weiße Tasten immer hell sind. Jetzt heißt es „Blau getönt ist …“.
  - Die Auswertung zählte das F zu C-Dur als „außerhalb der Tonart“, obwohl es dazugehört. Jetzt zählen alle Töne der Tonart als passend, und die Legende sagt „passt fast immer“ statt „passt zur Tonart“.

### D-156 · 26.12.2026 · Echo: vorspielen und nachspielen mit der Band

**Anlass:** Weiterarbeit an der App. Beim Improvisieren (D-155) spielt man frei. In den Kursen und im Liederbuch spielt man Melodien nach, aber ohne Band und mit so viel Zeit, wie man will. Beim Musizieren mit anderen bleibt diese Zeit nicht: Man hört eine kurze Phrase und spielt sie im nächsten Takt zurück. So lernen viele Musiker nach Gehör, im Jazz und im Blues heißt das „Call and Response“. Die Band aus D-155 war schon da.

**Entscheidung:**

- **Ablauf:** Die Band aus „Improvisieren“ spielt im Kreis, mit denselben vier Begleitungen, sechs Tonarten und drei Tempi. Die Takte wechseln sich ab: Im ersten spielt das Klavier eine kurze Melodie vor, im zweiten spielt man sie nach. Jede Melodie kommt zweimal, dann folgt die nächste. Die Takte zählen über die Runden weiter, so geht das auch im zwölftaktigen Blues auf.
- **Melodien:** Ohrwerk erfindet sie fortlaufend. Zwei hintereinander sind nie gleich, und jede hat mindestens zwei verschiedene Töne.
  - Sie bestehen aus den Tönen, die beim Improvisieren blau getönt sind: Dur- oder Moll-Pentatonik, beim Blues die Blues-Tonleiter. Beim Blues fehlt außer auf „Schwer“ die verminderte Quinte. Sie klingt nur im Vorbeigehen gut, und nachspielen soll man, was gut klingt.
  - Lage d¹ bis g², mitten auf der Klaviatur der Seite. Jede Melodie beginnt auf einem Ton des Akkords, über dem sie zuerst erklingt, und endet möglichst auf einem Akkordton. So klingt sie fertig.
  - Kein Ton beginnt nach Schlag 3, und mit dem Taktstrich ist die Melodie zu Ende. So bleibt Zeit, den Anfang des eigenen Taktes zu erwischen. Im Shuffle klingen die Achtel ternär wie bei der Band.
  - „Leicht“: zwei oder drei Töne in Vierteln und Halben, jeder zum Nachbarn im Tonvorrat.
  - „Mittel“: drei oder vier Töne, mit Achteln und Schritten bis zum übernächsten Ton.
  - „Schwer“: vier oder fünf Töne, mit Synkopen und Sprüngen bis zum dritten Ton.
- **Die Vorlage** klingt in der Klangfarbe der Klaviatur und lauter als die Band. Sie wird mit der Band Takt für Takt geplant und liegt dadurch genau im Takt.
- **Rückmeldung nach jedem Nachspielen:** Es zählen die Töne ab einem Viertelschlag vor dem Takt bis einen Viertelschlag vor dem nächsten. Was man beim Vorspielen mitspielt, zählt nicht.
  - „Genau.“: dieselben Töne in derselben Reihenfolge, auch eine Oktave höher oder tiefer. Dazu „Auch im Rhythmus.“, wenn jeder Ton höchstens 0,3 Schläge neben seiner Stelle in der Vorlage lag, sonst „Der Rhythmus war noch anders.“
  - „Fast.“: ab drei Tönen genau ein Ton anders, zu viel oder fehlend, und die Rückmeldung sagt, welches. Bei zwei Tönen wäre ein anderer Ton schon die Hälfte.
  - „Daneben.“: sonst, mit dem Hinweis, ob wenigstens der erste Ton stimmte.
  - „Nichts gespielt.“, mit dem Hinweis, wann man dran ist.
  - Die Rückmeldung steht da, während die Vorlage danach klingt, mit Zeichen, Farbe und Wort. Bildschirmleser sagen sie an, ohne die Vorlage zu unterbrechen. Beim Nachspielen ist der Platz frei.
- **Wer dran ist:** Groß in der Mitte steht „Hör zu“ mit einem Ohr oder „Jetzt du“ mit einer Hand in Messing, beim zweiten Mal „Noch einmal hören“ und „Noch einmal du“. Es wechselt einen Viertelschlag vor dem Taktstrich, wie die Punkte beim Improvisieren. Oben steht die Melodie („Melodie 2“). Das Akkordblatt zeigt unter jedem Takt „Hören“ oder „Du“, Bildschirmleser hören „das Klavier spielt vor“ oder „du spielst nach“.
- **Hilfe auf der Klaviatur,** auch im Spiel umschaltbar:
  - „Tasten“: Beim Vorspielen leuchtet jede Taste in Messing, solange sie klingt. Blau getönt ist der Tonvorrat der Melodien.
  - „Tonleiter“: nur die Tönung.
  - „Ohne“: keine Markierung.
  - Beim Nachspielen leuchtet nie etwas. Bildschirmleser hören zur Taste „kommt in den Melodien vor“ oder „klingt gerade“, und unter der Klaviatur erklärt eine Legende beides.
- **Auswertung nach dem Anhalten,** ruhig und ohne Note: „Nachgespielt“ (Takte mit eigenen Tönen von allen Nachspiel-Takten), „Davon genau“ mit Anteil, „Davon fast“ und „Genau und im Rhythmus“. Darunter steht genau ein Vorschlag. Sein Knopf stellt ihn gleich ein und startet die Band.
  - Weniger als vier nachgespielte Takte: einfach mitspielen.
  - Unter 40 % genau: eine leichtere Stufe. Auf „Leicht“ die Hilfe „Tasten“, dann das Tempo „Ruhig“. Geht es nicht leichter: mit dem ersten Ton anfangen.
  - Ab 80 % genau: Lag in weniger als der Hälfte der genauen Takte auch der Rhythmus richtig, kommt der Rhythmus dran. Sonst weniger Hilfe, ohne Hilfe die nächste Stufe, und auf „Schwer“ ohne Hilfe weiter zum Improvisieren.
  - Dazwischen: dranbleiben.
- **Zum Nachhören:** bis zu drei Melodien der Runde, die in keinem Versuch genau saßen, mit ihren Tönen als Namen und einem Zeichen je Versuch. „Anhören“ spielt eine Melodie mit ihrem Takt der Band vor, ohne Schlagzeug.
- **Einstellungen:** Begleitung, Tonart, Tempo und Schlagzeug teilt Echo mit Improvisieren. Neu sind Stufe und Hilfe, anfangs „Leicht“ und „Tasten“ (Einstellungen Version 14). Stufe, Begleitung, Tonart und Tempo lassen sich nur in der Pause ändern, Hilfe und Schlagzeug auch im Spiel.
- **Übungszeit** wie beim Improvisieren, als eigene Sitzung „Echo“ ohne Fragen.
- **Einträge:** unter Üben in „Frei üben“ nach Improvisieren, in der Suche („echo“, „nachspielen“, „vorspielen“, „call and response“, „Ruf und Antwort“, „lick“) und in „Alles auf einen Blick“.
- **Gemeinsam mit Improvisieren:** Die Band nimmt je Takt zusätzliche Töne an (die Vorlage) und sagt, welchen Schlag man gerade hört. Die Einstellungen der Band und das Akkordblatt sind gemeinsame Bausteine, und das Akkordblatt kann unter jedem Takt eine Zeile zeigen.

**Bewusst nicht:**

- Keine Noten und keine Tonnamen beim Spielen, denn es geht ums Hören. Erst unter „Zum Nachhören“ stehen die Tonnamen der verpassten Melodien.
- Kein Warten, bis man nachgespielt hat. Die Band spielt weiter wie im echten Zusammenspiel; wer mehr Zeit braucht, stellt „Ruhig“ ein. Ohne Band und ohne Zeitdruck gibt es das Nachspielen im Kurs „Nach Gehör spielen“ und im Liederbuch.
- Keine Wertung, wie lange ein Ton gehalten wird. Am Klavier verklingt ein Ton ohnehin, und beim Nachspielen zählt, welcher Ton wann kommt.
- Keine Lieder als Vorlage. Erfundene Melodien gehen nie aus und lassen sich nicht auswendig lernen. Lieder gibt es im Liederbuch.
- Keine Punkte, keine Serie, keine Note (D-029). „Genau“ ist eine Rückmeldung, keine Wertung.

**Prüfung:**

- Typprüfung, Lint und Formatierung ohne Befund.
- `npm run check` grün: 2305 Unit-Tests, davon 18 neu (17 für die Logik: Ablauf der Takte, Fenster und fällige Takte, Tonvorrat mit und ohne verminderte Quinte, 60 Melodien je Begleitung, Tonart und Stufe mit Tonzahl, Anfang, Lage, Schrittweite und Schluss, gleicher Seed gleiche Melodien, Hervorhebung, Vorlage im Shuffle, Nachhören, Bewertung mit Oktave, Rhythmus, „fast“, „daneben“ und Shuffle, Auswertung und alle Vorschläge; einer für die Einstellungen), 71 Audio-Tests, Build.
- `e2e/echo.spec.ts` mit 7 Tests an Handy und Mac. Die Töne fallen dort genau auf Schläge der laufenden Band, und im Testmodus verrät die Seite ihre Melodien.
  - Von Üben aus starten: Rollen im Akkordblatt, Tönung, die leuchtende Taste der Vorlage, „Jetzt du“ ohne Leuchten, gesperrte Einstellungen.
  - Genau nachgespielt und im Rhythmus, dann daneben: Rückmeldung, Status und Versuch je Takt, beim Nachspielen leerer Platz, Auswertung mit 2 von 2 und dem Vorschlag „mitspielen“.
  - Viermal daneben auf „Mittel“: Vorschlag „Leicht“ mit Knopf, beide Melodien unter „Zum Nachhören“ mit Tönen und Versuchen, „Anhören“ an und aus.
  - Einstellungen: Hilfe in drei Stufen mit Legende, Blues in F-Dur mit zwölf Takten, Tonvorrat ohne und auf „Schwer“ mit verminderter Quinte, alles gemerkt.
  - Verlassen: Die Band verstummt, die Übungszeit ist als Sitzung „Echo“ gespeichert.
  - axe in hellem und dunklem Design: bereit, mit Rückmeldung und nach der Runde.
  - Dreimal hintereinander mit vier gleichzeitigen Browsern: 42 von 42 grün.
- Dazu je ein Eintrag in `e2e/large-text.spec.ts` (150 % bei 320 und 390 px) und in der Tiefenprüfung. Alle 362 E2E-Tests grün (354 bestanden, 8 am Rechner übersprungen: die Reihe für große Schrift gilt nur am Handy). Tiefenprüfung aller Seiten mit der neuen Seite: 16 von 16 grün.
- Bildschirmfotos bei 430 px dunkel, 1440 px hell und 320 px dunkel mit 150 % Schrift: bereit, Vorspielen mit leuchtender Taste, „Genau“, Nachspielen, „Daneben“ und Auswertung. Gesehen und behoben:
  - Mit großer Schrift waren „Hören“ und „Du“ am schmalen Handy abgeschnitten („H…“). Jetzt wachsen sie wie die Akkordnamen mit der Breite des Taktes.
  - Unter „Zum Nachhören“ brach „Melodie 2“ neben dem Knopf mitten im Wort um. Jetzt rutscht der Knopf unter die Melodie.
  - Der Hinweis bei zu wenigen Takten sprach von einer „Auswertung“, obwohl die Zahlen schon dastanden. Jetzt heißt es: „Für einen Vorschlag, wie es weitergeht, …“.
  - Die Zeichen für die Versuche waren Listenpunkte mit der Rolle „Bild“, dann ist die Liste für Bildschirmleser keine Liste mehr (axe). Jetzt steht das Bild im Listenpunkt.
  - In „Alles auf einen Blick“ (Suche ohne Suchbegriff) fehlte Echo. Das fiel der Prüfung aus D-138 auf, die dort jedes Werkzeug unter Üben erwartet.

### D-157 · 26.12.2026 · Echo am Handy: die Klaviatur in einer Reihe

**Anlass:** Durchsicht von Echo nach dem Push. Am Handy hochkant passt die Klaviatur mit zwei Oktaven nur in zwei Reihen: unten c¹ bis h¹, oben c² bis c³. Die Melodien lagen zwischen d¹ und g², also mitten über der Trennstelle. Ein Schritt von a¹ nach c², auf dem Klavier fast Nachbartasten, hieß am Handy: von der unteren Reihe rechts in die obere ganz links. Beim Nachspielen nach Gehör zählt aber genau die Richtung: Höher heißt weiter rechts.

**Entscheidung:**

- **Kernbereich der Klaviatur:** Die Klaviatur kennt einen Kernbereich. Bräuchte sie in ihrer ganzen Breite mehrere Reihen, zeigt sie nur ihn. Echo nimmt als Kernbereich die Lage der Melodien. Hochkant steht die Klaviatur damit von 360 px Breite an in einer Reihe von e¹ bis f². Quer, am iPad und am Mac bleiben es zwei Oktaven in einer Reihe.
  - Im Kernbereich dürfen die weißen Tasten bis gut 34 px schmal werden statt knapp 37 px wie sonst. Nur so passen neun Tasten auch bei 360 und 375 px in eine Reihe (Android-Handys, iPhone SE und mini). Eine Reihe, in der höher immer rechts liegt, wiegt beim Nachspielen mehr als drei Pixel Breite. Erst unter 360 px stehen es zwei Reihen, getrennt vor c².
  - Im Kernbereich trägt auch die erste Taste ihren Namen („e¹“). Sonst hält man die Taste ganz links leicht für ein C.
  - Tab, Pfeiltasten, Pos1 und Ende bleiben im gezeigten Bereich.
  - Ein MIDI-Keyboard zählt weiter mit allen Tasten, auch eine Oktave tiefer oder höher.
- **Lage der Melodien:** e¹ bis f² statt d¹ bis g², neun weiße Tasten. Die Mitte bleibt gleich, und der Tonvorrat hat je nach Tonart und Stufe fünf bis sieben Töne.
- **Schluss auf einem Akkordton:** Am Rand des Tonvorrats hat ein Ton nur einen Nachbarn. Dann ließ sich der Schluss nicht immer auf einen Akkordton legen, auf „Leicht“ in B-Dur nur noch bei 40 von 60 Melodien. Jetzt wird eine solche Melodie bis zu sechsmal neu erfunden. In allen 72 Fällen (vier Begleitungen, sechs Tonarten, drei Stufen) enden damit 60 von 60 Melodien auf einem Akkordton. Unter 60 Melodien sind auf „Leicht“ im Schnitt 20 verschiedene (vorher 25), auf „Mittel“ 53 (vorher 56), auf „Schwer“ fast alle.
- **Dabei behoben (alle Klaviaturen):** Die Klaviatur merkt sich, welche Taste per Tab erreichbar ist: anfangs c¹, danach die zuletzt gewählte. Im Sound-Check und beim Heraushören lag diese Taste nach zweimal „Eine Oktave höher“ außerhalb der Klaviatur. Dann war keine Taste mehr per Tab zu erreichen. Jetzt ist es immer die Taste im gezeigten Bereich, die der gemerkten am nächsten liegt.

**Bewusst nicht:**

- Improvisieren behält zwei Oktaven, am Handy in zwei Reihen. Beim freien Spiel zählt die größere Lage mehr, und keine Melodie gibt einen Weg von Ton zu Ton vor.
- Keine Klaviatur, die seitlich scrollt: Dabei rutschen Tasten aus dem Bild, genau das war am Handy schon einmal ein Problem.
- Keine noch schmaleren Tasten, um auch bei 320 px eine Reihe zu erzwingen: Mit 30 px wären die Tasten hochkant zu schmal für den Finger.

**Prüfung:**

- `npm run check` grün: 2306 Unit-Tests. Neu darin:
  - Der Tonvorrat steht im Test mit der neuen Lage.
  - Der Test für den Schluss verlangt 54 statt 42 von 60 Melodien auf einem Akkordton.
  - Ein Test für die Reihen im Kernbereich nimmt die gemessenen Breiten: eine Reihe bei 430, 375 und 360 px, zwei bei 320 px.
- `e2e/echo.spec.ts`: Am Handy (390 px) steht eine Reihe von e¹ bis f², die erste Taste beschriftet, am Mac zwei Oktaven. Die Tönung wird im jeweils gezeigten Bereich geprüft. Die falschen Töne im Test sind jetzt fis und gis, weil das cis am Handy nicht mehr auf der Klaviatur liegt.
- `e2e/keyboard.spec.ts`: Im Sound-Check bleibt nach zweimal „Eine Oktave höher“ genau eine Taste per Tab erreichbar, und die Pfeiltaste geht von ihr aus weiter.
- Alle 364 E2E-Tests grün (356 bestanden, 8 übersprungen), Tiefenprüfung 16 von 16 grün.
- Gemessen bei Echo, Breite der weißen Tasten:

  | Bildschirmbreite | Klaviatur | weiße Taste |
  |---|---|---|
  | 430 px | eine Reihe | 42 px |
  | 390 px | eine Reihe | 38 px |
  | 375 px | eine Reihe | 36 px |
  | 360 px | eine Reihe | 34 px |
  | 320 px | zwei Reihen | 54 px |
  | 932 × 430 px quer | zwei Oktaven | 47 px |
  | Mac 1440 px | zwei Oktaven | 45 px |

  Nirgends läuft etwas seitlich über.
- Bildschirmfotos: 430 px dunkel (Vorspielen, e¹ leuchtet), 390 px hell (Nachspielen), 320 px dunkel mit 150 % Schrift.

### D-158 · 26.12.2026 · Melodien nachspielen am Handy: die Klaviatur in einer Reihe

**Anlass:** Nach D-157 nachgerechnet, wie oft die Klaviatur in den Lektionen „Nach Gehör spielen“ am iPhone in zwei Reihen steht. Die Ansicht zeigt alle Töne der Melodie und die Oktave über dem Grundton. Dazu kommen drei Halbtöne Luft unten und zwei oben, insgesamt mindestens 17 Halbtöne. Das sind 11 bis 16 weiße Tasten, bei zwei Händen für die rechte Hand 9 bis 18. Am iPhone 14 Pro Max passen hochkant aber nur zehn in eine Reihe. Gezählt wurden 2670 Fragen: alle Karten der Übung, je 30 Würfe, Tonarten bis sechs Vorzeichen. 84 % standen in zwei Reihen, und bei 64 % sprang die Melodie zwischen den Reihen hin und her. Getrennt wird vor C oder F, also oft mitten in der Melodie.

**Entscheidung:**

- **Kernbereich für Melodien:** Jede Melodiefrage gibt der Klaviatur einen Kernbereich: alle Töne der Melodie und die Oktave über dem Grundton, ohne Luft. Bräuchte die ganze Ansicht Reihen, zeigt die Klaviatur nur ihn, wie bei Echo seit D-157 und mit denselben etwas schmaleren Tasten (gut 34 px).
  - Bei zwei Händen gilt das für die rechte Hand.
  - Die linke Hand mit den Grundtönen bleibt, wie sie ist; dort zählt nur der Tonname.
- **Die Oktave gehört immer dazu:** Bleibt eine Melodie in der Oktave über dem Grundton, sind die Ränder genau diese Oktave und verraten nichts über die Töne. Geht sie darüber oder darunter hinaus, endet der Kernbereich genau am äußersten Ton. Das verrät etwas mehr als die bisherige Luft von zwei bis drei Halbtönen. Am Handy wiegt eine Reihe schwerer; quer, am iPad und am Mac bleibt die Luft.
- **Eine Rundung für alle:** Die Rundung auf weiße Tasten steckt jetzt in einer gemeinsamen, getesteten Funktion (`keyboardSpan`).

**Ergebnis am iPhone 14 Pro Max**, hochkant, gerechnet mit der gemessenen Breite der Klaviatur (380 px):

| Karten | Fragen | zwei Reihen (vorher → jetzt) | Melodie über zwei Reihen (vorher → jetzt) |
|---|---|---|---|
| Fünf Töne | 150 | 150 → 0 | 78 → 0 |
| Dur, Moll, Transponieren | 180 | 180 → 19 | 159 → 15 |
| Liedanfänge | 660 | 660 → 137 | 454 → 66 |
| Ganze Lieder | 600 | 600 → 138 | 566 → 129 |
| Zwei Hände (rechte Hand) | 1050 | 624 → 60 | 449 → 60 |
| Lead Sheet | 30 | 17 → 0 | 13 → 0 |
| Zusammen | 2670 | 2231 → 354 | 1719 → 270 |

Auf 390 px breiten Handys sinkt der Anteil der Melodien über zwei Reihen von 73 auf 23 %.

**Bewusst nicht:**

- Keine Trennung nach der Melodie, also keine Reihen, die so liegen, dass die Melodie in einer bleibt: Die Reihen wären sehr ungleich lang, und bei Liedern über mehr als zehn weiße Tasten hilft auch das nicht.
- Andere Übungen mit Klaviatur behalten ihre Reihen (Intervalle spielen, Akkorde greifen, Tonleitern): Dort spielt man einzelne Töne oder Griffe, keine Melodie.
- Grundtöne im Bass ebenso: Dort zählt nur der Tonname, die Reihen stören nicht.

**Prüfung:**

- `src/ui/session/keyboard-view.test.ts` (neu, 4 Tests):
  - Kernbereich und Rundung auf weiße Tasten.
  - In jeder Melodiefrage liegt der Kernbereich in der Klaviatur und enthält alle Töne, bei zwei Händen nie unter der Trennstelle.
  - Am iPhone stehen alle Fragen mit fünf Tönen in einer Reihe, Liedanfänge sowie Dur, Moll und Transponieren zu über 70 %.
- `e2e/keyboard.spec.ts`: In der Lektion „Einen Ton nachspielen“ zeigt die Klaviatur am Handy (390 px) den Kernbereich in einer Reihe. Er umfasst höchstens 14 Halbtöne und alle Töne der Melodie. Am Mac steht die ganze Klaviatur da.
- Im Browser bei 430 px: Fünf Töne, Liedanfang, ganzes Lied und zwei Hände standen je in einer Reihe, die weißen Tasten 48 bis 63 px breit. Bei 390 px stand ein ganzes Lied über elf weiße Tasten in zwei Reihen, die anderen in einer.
- `npm run check` grün: 2310 Unit-Tests, davon 4 neu, 71 Audio-Tests, Build. Alle 364 E2E-Tests grün (356 bestanden, 8 am Rechner übersprungen), Tiefenprüfung aller Seiten: 16 von 16 grün.

### D-159 · 26.12.2026 · Liederbuch am Handy: die Klaviatur in einer Reihe

**Anlass:** Nach D-158 die übrigen Klaviaturen am iPhone nachgemessen. Im Liedtrainer („Heraushören“ und „Am Stück“) zeigt die Klaviatur alle Töne des Liedes und den Grundton mit zwei Halbtönen Luft, mindestens 17 Halbtöne. Das sind 11 bis 16 weiße Tasten, am iPhone 14 Pro Max passen hochkant aber nur zehn in eine Reihe. So stand die Klaviatur bei jedem der 22 Lieder in jeder der sieben Tonarten in zwei Reihen. In 138 der 154 Fälle lag die Melodie auf beiden Reihen. „Alle meine Entchen“ in C-Dur etwa beginnt unten (a bis e¹) und springt mit dem f¹ in die obere Reihe.

**Entscheidung:**

- **Kernbereich wie in den Lektionen (D-158):** alle Töne des Liedes und die Oktave über dem Grundton, ohne Luft, auf weiße Tasten gerundet. Bräuchte der ganze Ausschnitt am Handy Reihen, zeigt die Klaviatur nur den Kernbereich. Er gilt wie der Ausschnitt für das ganze Lied, damit nichts springt.
- **Nie über den Ausschnitt hinaus:** Geht ein Lied weit unter den Grundton, reicht schon der Ausschnitt nicht bis zur Oktave darüber, und der Kernbereich endet ebenso. Bei „Bruder Jakob“ in C-Dur ist das g bis h¹.
- **Eine Regel für beide:** Kernbereich und Rundung auf weiße Tasten stehen jetzt in `src/ui/components/keyboard-core.ts` und gelten für Lektionen und Liederbuch.

**Ergebnis**, gerechnet mit der gemessenen Breite der Klaviatur (380 px bei 430 px Bildschirmbreite, 340 px bei 390 px), über 22 Lieder in je sieben Tonarten:

| Bildschirm | zwei Reihen (vorher → jetzt) | Melodie über zwei Reihen (vorher → jetzt) |
|---|---|---|
| iPhone 14 Pro Max, 430 px | 154 → 16 | 138 → 16 |
| 390 px | 154 → 86 | 138 → 84 |

- Bei 430 px bleiben nur die drei schweren Lieder mit großem Umfang zweireihig: Greensleeves und Für Elise in jeder Tonart, Stille Nacht in B- und Es-Dur. Alle leichten und mittleren Lieder stehen in einer Reihe.
- Bei 390 px passen nur neun weiße Tasten in eine Reihe. Lieder über mehr als eine Oktave bleiben dort zweireihig, haben aber weniger und breitere Tasten, etwa „Bruder Jakob“ in G-Dur 57 statt 49 px.

**Bewusst nicht:**

- Keine schmaleren Tasten als gut 34 px (D-157), auch nicht für die letzten zweireihigen Lieder.
- Begleiten bleibt, wie es ist: Am Handy zeigt es statt der Klaviatur ein Griffbild.
- Heraushören eigener Aufnahmen bleibt bei zwei Oktaven mit Oktavknöpfen. Ohne bekannte Melodie gibt es keinen Kernbereich.

**Prüfung:**

- `src/pages/songbook/song-keyboard.test.ts` (neu, 2 Tests), für jedes Lied in jeder Tonart:
  - Der Kernbereich liegt in der Klaviatur, beginnt und endet auf weißen Tasten, enthält alle Töne und den Grundton und reicht bis zur Oktave darüber, soweit die Klaviatur reicht. Luft gibt es nur durch die Rundung.
  - Am iPhone stehen alle leichten und mittleren Lieder in einer Reihe, die schweren in höchstens zwei.
- `src/ui/components/keyboard-core.test.ts` (neu, 3 Tests): Rundung, Kernbereich einer Melodie (aus `keyboard-view.test.ts` verschoben) und Einpassen in die Klaviatur.
- `e2e/songbook.spec.ts`:
  - „Alle meine Entchen“ beim Heraushören: am Handy der Kernbereich c¹ bis c² in einer Reihe, am Mac die ganze Klaviatur (a bis e²).
  - Die falschen Töne in drei Tests liegen jetzt im Kernbereich (cis¹ und gis¹ statt h).
- Im Browser bei 430 px:
  - In einer Reihe: Entchen in C-Dur (c¹ bis c², Tasten 48 px), Bruder Jakob in G-Dur (d bis g¹, 35 px), Stille Nacht in F-Dur (f¹ bis h², 35 px).
  - Greensleeves in a-Moll in zwei Reihen (a bis f², 48 px).
  - Bei 390 px stand Entchen in einer Reihe, die drei anderen in zwei. Am Mac ist alles wie bisher.
- `npm run check` grün: 2314 Unit-Tests, davon 4 neu, 71 Audio-Tests, Build. Alle 364 E2E-Tests grün (356 bestanden, 8 am Rechner übersprungen), Tiefenprüfung aller Seiten: 16 von 16 grün.

### D-160 · 26.12.2026 · Alle Klaviatur-Fragen am Handy in einer Reihe

**Anlass:** D-158 hat Intervalle, Akkorde und Grundtöne im Bass bewusst zweireihig gelassen („einzelne Töne oder Griffe, keine Melodie“). Nachgezählt über alle übrigen Klaviatur-Fragen der Lektionen, jede Karte mit zehn Würfen: Am iPhone standen sie ausnahmslos in zwei Reihen. Oft lagen gerade die Tasten, auf die es ankommt, in verschiedenen Reihen: beim Intervall Startton und Ziel in 48 % der Fragen, beim Akkord der Griff in 79 %. Dann sieht man den Abstand nicht, den man lernen soll; eine Quinte aufwärts beginnt unten rechts und endet oben links.

Dabei fiel noch etwas auf: Bei „Grundtöne im Bass“ begann die Klaviatur drei Halbtöne unter dem tiefsten Grundton der Basslinie, bei „Melodie und Akkorde“ die linke Hand zwei darunter. Wer auf den Rand achtete, erfuhr so etwas über die Lösung.

**Entscheidung:**

- **Ein Kernbereich für jede Klaviatur-Frage**, wie für Melodien seit D-158. Bräuchte die ganze Klaviatur Reihen, zeigt sie nur ihn. Er hängt nur von dem ab, was die Frage vorgibt:
  - **Intervalle spielen:** die Oktave in Spielrichtung und ein Halbton mehr, damit die Oktave nicht am Rand liegt. Das sind immer neun weiße Tasten. Aufwärts steht der Startton links am Rand, abwärts rechts.
  - **Ton finden:** vom Bezugston C bis zum D eine None darüber. Beim freien Bezugston liegt das Ziel bis eine Oktave darüber oder darunter, das sind 15 weiße Tasten; dort bleibt es bei zwei Reihen.
  - **Musiklehre an der Klaviatur:** Taste finden zwischen c¹ und c², Stufe und Bauplan der Durtonleiter vom Grundton bis zur Oktave, sonst eine Oktave um die markierte Taste. Am Rand der Klaviatur wird diese Oktave hineingeschoben, nicht abgeschnitten.
  - **Akkorde nachspielen:** Grundton bis Oktave. Es zählt nur der Tonname, also lässt sich jede Umkehrung greifen.
  - **Grundtöne im Bass:** die Oktave der Basslage. Dort legt die App alle Grundtöne hin, ab einer Duodezime unter dem Grundton (`BASS_DROP`, jetzt eine gemeinsame Konstante für Begleitung, Bass und Klaviatur).
  - **Akkorde nach Gehör:** eine Oktave ab der Quarte unter dem Grundton, wo auch die Lösungsgriffe beginnen.
- **Bass und linke Hand verraten nichts mehr:** Ihre Klaviatur hängt nur noch von der Tonart ab, nicht von der Basslinie. Das gilt auch am Mac.

**Ergebnis**, gerechnet mit der gemessenen Breite der Klaviatur (380 px bei 430 px Bildschirmbreite, 340 px bei 390 px). „Zerrissen“ heißt: Die Tasten, auf die es ankommt, liegen in verschiedenen Reihen.

| Übung (worauf es ankommt) | Fragen | zwei Reihen, 430 px | zerrissen, 430 px | zwei Reihen, 390 px | zerrissen, 390 px |
|---|---|---|---|---|---|
| Intervalle spielen (Start und Ziel) | 240 | 240 → 0 | 116 → 0 | 240 → 0 | 137 → 0 |
| Ton finden (Bezugston und Ziel) | 180 | 180 → 10 | 108 → 8 | 180 → 10 | 107 → 7 |
| Musiklehre (markierte und gesuchte Tasten) | 410 | 410 → 0 | 86 → 0 | 410 → 0 | 86 → 0 |
| Akkorde nachspielen (Griff) | 160 | 160 → 0 | 126 → 0 | 160 → 0 | 126 → 0 |
| Grundtöne im Bass (Basslinie) | 60 | 60 → 0 | 51 → 0 | 60 → 0 | 51 → 0 |
| Akkorde nach Gehör (Lösungsgriffe) | 280 | 280 → 0 | 262 → 0 | 280 → 0 | 278 → 0 |

- Zweireihig bleiben nur die Fragen mit freiem Bezugston („Ton finden von jedem Ton aus“), in der Zählung 10 von 180.
- Die weißen Tasten sind etwa so breit wie vorher in zwei Reihen: bei 430 px 42 bis 48 px, bei 390 px 38 bis 43 px. Nur beim Bass waren sie vorher breiter, bis 63 px.

**Bewusst nicht:**

- **Die Richtung beim Nachspielen bleibt am Mac verborgen**, am Handy verrät die Klaviatur sie jetzt. Die Lektionen trennen ohnehin „aufwärts“ und „abwärts“; nur im Tagestraining und beim freien Üben mit beiden Richtungen fällt am Handy dieses kleine Rätsel weg. Dafür steht das Intervall als Abstand in einer Reihe da, und den soll man finden. Eine Oktave nach beiden Seiten wären 15 weiße Tasten, am iPhone 14 Pro Max nur gut 25 px breit.
- Keine Änderung am Mac, am iPad und quer: Dort passt die ganze Klaviatur in eine Reihe. Ausnahme sind Bass und linke Hand, deren Rand jetzt nichts mehr verrät.
- „Ton finden von jedem Ton aus“ bleibt zweireihig (siehe oben).

**Prüfung:**

- `src/ui/session/keyboard-view.test.ts` (5 neue Tests), über alle Karten der sechs Übungen mit je zehn Würfen:
  - Jede Frage hat einen Kernbereich mit allen vorgegebenen und gesuchten Tasten. Wo nur der Tonname zählt, steht jeder darauf.
  - Am iPhone (380 und 340 px) bräuchte jede Frage zwei Reihen, ihr Kernbereich passt in eine.
  - Nachspielen: Der Startton steht am Rand, und ein Halbton zu weit liegt noch auf der Klaviatur.
  - Fragen mit denselben Vorgaben zeigen dieselben Tasten. Mit dem alten Ausschnitt beim Bass schlägt dieser Test fehl.
  - Zwei Hände: links die ganze Basslage, gleich für jede Basslinie.
- E2E in Musiklehre, Intervalle spielen, Begleiten und Grundtöne im Bass: am Handy der Kernbereich in einer Reihe, am Mac die ganze Klaviatur, nirgends Reihen. Die Testhilfe greift Akkordfolgen jetzt nach Tonnamen auf den sichtbaren Tasten.
- Im Browser nachgemessen, 430 px dunkel und 390 px hell: „Intervalle spielen“ aufwärts und abwärts, „Dreiklänge nachspielen“, „Ton finden: ganze Oktave“, „Ganz- und Halbtonschritte“, „Die Durtonleiter“, „Grundtöne im Bass“ und „Begleiten mit I, IV, V“ stehen in einer Reihe. Die weißen Tasten sind 42 bis 48 px breit (390 px: 38 bis 43 px), jede gesuchte Taste liegt darauf, beim Begleiten jeder gesuchte Tonname. Keine Fehler in der Konsole.
- `npm run check` grün: 2319 Unit-Tests, davon 5 neu, 71 Audio-Tests, Build. Alle 364 E2E-Tests grün (356 bestanden, 8 am Rechner übersprungen), Tiefenprüfung aller Seiten: 16 von 16 grün.

### D-161 · 26.12.2026 · Klaviatur-Fragen am Handy ohne Scrollen

**Anlass:** Seit D-160 steht jede Klaviatur-Frage am Handy in einer Reihe. Ganz zu sehen war sie beim Start trotzdem selten. Oben stehen Aufgabe, Klangplatte (192 px), Stand und Hilfen, darunter die Antwort, und unten liegt fest die „Prüfen“-Leiste (88 px). Die untere Hälfte der Tasten, wo man sie gut trifft und wo ihre Namen stehen, lag oft hinter der Leiste. Wer spielen wollte, musste erst nach unten rollen und zum nochmal Hören wieder nach oben zur Platte.

Nachgemessen in vier Fensterhöhen, wie sie Safari am iPhone ungefähr hat: 430 × 740 und 390 × 664 mit eingeblendeten Leisten, 430 × 839 und 390 × 763 mit eingeklappten. Gezählt ist, wie viele Pixel der Klaviatur beim Start einer Frage unter der Leiste lagen (vorher → nachher):

| Lektion | 430 × 839 | 430 × 740 | 390 × 763 | 390 × 664 |
|---|---|---|---|---|
| Intervalle spielen: aufwärts | 0 → 0 | 46 → 0 | 67 → 0 | 166 → 0 |
| Ton finden: ganze Oktave | 0 → 0 | 74 → 0 | 95 → 0 | 194 → 0 |
| Dreiklänge nachspielen | 19 → 0 | 118 → 0 | 95 → 0 | 194 → 0 |
| Einen Ton nachspielen | 67 → 0 | 166 → 0 | 187 → 0 | 286 → 0 |
| Melodien im Fünftonraum | 67 → 0 | 166 → 0 | 187 → 0 | 286 → 0 |
| Grundtöne im Bass | 43 → 0 | 142 → 0 | 163 → 0 | 262 → 0 |
| Begleiten mit I, IV, V | 139 → 0 | 238 → 0 | 259 → 0 | 358 → 0 |
| Melodie und Akkorde (zwei Klaviaturen) | 497 → 85 | 596 → 184 | 641 → 185 | 740 → 284 |
| Melodiediktat „Der Fünftonraum“ (drei Reihen) | 449 → 212 | 548 → 212 | 661 → 225 | 760 → 324 |

**Entscheidung:**

- **Die Frage rollt beim Start so weit, dass die Antwort ganz über der Leiste steht**, mit 12 px Luft. Das geschieht einmal, sobald die Leiste steht, noch vor dem ersten Bild, also ohne Ruck. Steht schon alles im Bild, rollt nichts. Die Seite rollt aber nie so weit, dass der Anfang der Antwort unter dem Kopf verschwindet, der oben stehen bleibt. Ist die Antwort höher als der Platz dazwischen, beginnt sie direkt unter dem Kopf. Das gilt nur am Handy hochkant, wo die Leiste fest unten liegt.
- **Abspielen auch in der Daumenzone:** Links neben „Prüfen“ liegt am Handy ein runder Abspielknopf (56 px). Er tut dasselbe wie die Klangplatte und heißt wie sie, erst „Abspielen“, dann „Nochmal“. In der Prüfung zeigt er, wie oft man noch hören darf. Rollt die Platte aus dem Bild, muss niemand zum Hören nach oben.
- **Kleinere Klangplatte bei Fragen mit „Prüfen“-Leiste:** am Handy 128 statt 192 px, das Medaillon 48 statt 64 px. Dann muss weniger weit gerollt werden, und die Platte bleibt öfter im Bild. Bei Auswahlfragen, beim Tippen und beim Singen gibt es keine Leiste; dort bleibt sie groß.
- **Die Klaviatur wächst mit großer Schrift nicht mehr mit**, nur ihre Beschriftung. Sie ist eine Spielfläche für die Hand. Bei 150 % war sie 240 statt 160 px hoch. Selbst mit dem Einrollen lag dann bei „Einen Ton nachspielen“ am kleinsten iPhone fast ein Drittel der Tasten unter der Leiste.
- **Das Rückmeldeblatt richtet sich nach dem gemessenen Kopf**, nicht mehr nach festen 96 px. Mit großer Schrift ist der Kopf bis zu 186 px hoch, und die Antwort konnte beim Nachrollen darunter rutschen. Leiste und Blatt rechnen mit derselben kleinen Funktion (`revealBy`).
- **MIDI-Sätze nur mit MIDI-Keyboard:** „Begleiten“ und „Melodie und Akkorde“ erklärten jedem das MIDI-Keyboard, auch am iPhone, das kein Web MIDI kann. Diese Sätze erscheinen jetzt nur, wenn ein Keyboard bereit ist. Beim Begleiten spart das am Handy eine Zeile über der Klaviatur.

**Ergebnis:** Jede Frage mit einer Klaviatur steht beim Start ganz über der Leiste, in allen vier Höhen. Beim Begleiten gilt das auch für „Akkord übernehmen“. Die Frage rollt dafür höchstens so weit, dass die Klangplatte teilweise unter den Kopf rückt, und der Abspielknopf unten übernimmt ihre Aufgabe. Mit 150 % Schrift stehen bei „Intervalle spielen“, „Einen Ton nachspielen“ und „Grundtöne im Bass“ ebenfalls alle Tasten über der Leiste. Zu hoch bleiben „Melodie und Akkorde“ mit zwei Klaviaturen und das Melodiediktat, dessen Klaviatur noch drei Reihen hat.

**Bewusst nicht:**

- Keine Änderung am Mac, am iPad und quer: Dort steht „Prüfen“ im Fluss unter der Antwort. Nichts rollt beim Start, und es gibt keinen zweiten Abspielknopf.
- Antworten, die höher sind als der Platz zwischen Kopf und Leiste, werden nicht gestaucht. Kleinere Tasten wären schwerer zu treffen. Sie beginnen unter dem Kopf, der Rest liegt eine kurze Bewegung tiefer.
- Die Hilfen (Langsamer, Nur Referenz, Hörtipp) bleiben, wo sie sind. Sie rollen höchstens unter den Kopf.
- Kein Mitrollen während der Antwort: Die Seite rollt nur einmal beim Start einer Frage. Wer selbst scrollt, wird nicht zurückgeholt.
- Die Klaviatur des Melodiediktats braucht einen eigenen Kernbereich, der nichts über die Melodie verrät. Das ist ein eigener Schritt.

**Prüfung:**

- `src/ui/session/reveal.test.ts` (4 neue Tests): Steht schon alles im Bild, rollt nichts; sonst genau so weit, dass die Antwort mit 12 px Luft über der Leiste steht; nie so weit, dass ihr Anfang unter den Kopf rückt; nie nach oben.
- Neuer E2E-Test am Handy in der knappsten Höhe (390 × 664), „Grundtöne im Bass“:
  - Beim Start stehen alle Tasten zwischen Kopf und Leiste, auch nach „Weiter“ bei drei weiteren Fragen.
  - Der Abspielknopf unten ist da, heißt nach dem ersten Hören „Nochmal“ und spielt die Frage noch einmal. axe ohne Befund.
  - Am Rechner gibt es ihn nicht.
  - Ohne das Einrollen schlägt der Test fehl.
- Im Browser nachgemessen (siehe Tabelle), dazu die zweite Frage und mit 150 % Schrift. Keine Fehler in der Konsole.
- `npm run check` grün: 2323 Unit-Tests, davon 4 neu, 71 Audio-Tests, Build. Alle 366 E2E-Tests grün (358 bestanden, 8 am Rechner übersprungen), Tiefenprüfung aller Seiten: 16 von 16 grün.

### D-162 · 27.12.2026 · Melodiediktat am Handy: Klaviatur in einer Reihe, nichts rutscht nach

**Anlass:** Seit D-161 rollt jede Klaviatur-Frage am Handy beim Start so weit, dass die Antwort über „Prüfen“ steht. Beim Melodiediktat klappte das nicht. Die Klaviatur lag in jeder Lektion 144 bis 324 px unter der Leiste, bei den ersten Lektionen fast ganz. Das hatte zwei Ursachen:

- Die Notenbilder (vorgegebener Rhythmus und eigene Eingabe) erscheinen erst, wenn VexFlow geladen ist, also nach dem ersten Bild. Bis dahin waren sie 0 px hoch. Die Frage rollte für dieses kurze Bild, dann schoben die Notenbilder alles darunter um 144 bis 212 px nach unten.
- Die Diktat-Klaviatur zeigte am Handy immer den ganzen Bereich des Schlüssels (im Violinschlüssel g bis c³, 18 weiße Tasten). Das waren zwei Reihen am großen iPhone und drei am kleinen.

Nachgemessen wie in D-161: Pixel der Klaviatur unter der Leiste beim Start der Frage (vorher → nachher). Wo zwei Werte stehen, entscheidet der Anfangston über eine oder zwei Reihen (siehe unten):

| Lektion | 430 × 839 | 430 × 740 | 390 × 763 | 390 × 664 |
|---|---|---|---|---|
| Drei Töne | 212 → 0 | 212 → 0 | 225 → 0 | 324 → 0 |
| Der Fünftonraum | 212 → 0 | 212 → 0 | 225 → 0 | 324 → 0 |
| Dreiklangssprünge | 212 → 0 | 212 → 0 | 225 → 0 | 324 → 56 |
| Die ganze Tonleiter | 212 → 0 | 212 → 0 | 225 → 0 | 324 → 56 |
| Tonhöhe und Rhythmus | 144 → 0 | 144 → 0–101 | 271 → 27 | 370 → 126–235 |
| Große Sprünge | 144 → 1–46 | 144 → 144 | 271 → 135 | 370 → 234–279 |
| Basslinien | 144 → 0 | 144 → 0 | 247 → 112–155 | 346 → 210–255 |
| Zweistimmig | 327 → 175 | 426 → 274 | 529 → 286–393 | 628 → 384 |

**Entscheidung:**

- **Notenbilder halten ihren Platz frei.** Zeilen und Höhe eines Notenbilds hängen nur von Takten, Breite und Schlüssel ab. Die Rechnung (`scoreFrame`) steht jetzt ohne VexFlow in `layout.ts`, Notenbild und Zeichner teilen sie. Das Notenbild misst seine Breite vor dem ersten Bild und hält genau die Höhe frei, die das fertige Bild bekommt. Das gilt in der ganzen App (Musiklehre, Rhythmusdiktat, Blattsingen, Notenwert-Knöpfe): Nach dem Laden rutscht nichts mehr nach.
- **Die Diktat-Klaviatur zeigt am Handy nur, wo die Melodie liegen kann.** Der Erzeuger legt eine Melodie in eine von wenigen Lagen, abhängig von Umfang der Stufe, Tonart und Schlüssel. Die Klaviatur zeigt alle Lagen, die den vorgegebenen Anfangston enthalten, mindestens eine Oktave. Sie hängt nur von dem ab, was die Frage ohnehin zeigt, und verrät nichts über die Melodie.
  - Bei drei und fünf Tönen ist das eine Oktave in einer Reihe.
  - Bei einer Oktave Umfang ist es eine Reihe, wenn der Anfangston nur in einer Lage liegt. Sonst sind es zwei Reihen mit größeren Tasten als vorher.
  - Erhöhte Töne (Wechselnoten, Leittöne) liegen immer darauf.
  - Die Unterstimme beim zweistimmigen Diktat behält die ganze Klaviatur.
- **Einrollen bis zum Notenblatt:** Beim Diktat darf der vorgegebene Rhythmus beim Start unter den Kopf rollen. Das Notenblatt, in das die Töne wandern, bleibt ganz im Bild (`data-reveal-keep`).
- **„Umdeuten“ nur, wo die Schreibweise offen sein kann:** mit chromatischen Wechselnoten, einer Modulation oder in Moll (Leitton, etwa Eis in fis-Moll). In C-Dur ohne Wechselnoten macht der Knopf aus einem richtigen C höchstens ein His. Dort fällt er weg, und am Handy damit eine ganze Zeile. Der Tastaturhinweis am Rechner nennt „U“ nur dort, wo es den Knopf gibt.

**Ergebnis:** In den vier Lektionen nur mit Tonhöhen (von „Drei Töne“ bis „Die ganze Tonleiter“) stehen Notenblatt und Klaviatur beim Start ganz über „Prüfen“. Ausnahme: Bei einer Oktave Umfang mit zwei Reihen liegen am kleinsten iPhone mit eingeblendeten Leisten 56 px darunter. Wo man auch den Rhythmus eingibt, stehen fünf Notenwert-Knöpfe und eine Werkzeugzeile zwischen Notenblatt und Klaviatur. Dort liegt am großen iPhone mit eingeklappten Leisten meist alles im Bild, sonst ein Teil der unteren Reihe unter der Leiste. Zweistimmig bleibt deutlich zu hoch.

**Bewusst nicht:**

- Keine schmaleren Tasten, nur damit eine Oktave und eine Quinte (12 weiße Tasten) in eine Reihe passen: Mit 31 px lägen sie unter der Mindestbreite aus D-157.
- Die Klaviatur zeigt nicht nur die Lage der gehörten Melodie. Das verriete, ob die Melodie über oder unter dem Anfangston bleibt.
- Die Notenwert-Knöpfe und die Werkzeugzeile bleiben, wie sie sind.
- Nebenbei gefunden, nicht behoben: Eine Basslinie mit sechs Vorzeichen bricht beim Setzen der Kadenz ab („Ungültiger Ton“). In keiner Lektion möglich, im Bass gibt es höchstens vier Vorzeichen.

**Prüfung:**

- 9 neue Unit-Tests:
  - `scoreFrame`: Höhe je Zeile, Umbruch, Verkleinerung.
  - Diktat-Klaviatur über alle Stufen mit je 60 Würfen: Jeder Ton der Oberstimme liegt im Kernbereich; die Unterstimme behält die ganze Klaviatur; drei und fünf Töne passen an beiden iPhones in eine Reihe (vorher zwei oder drei); gleiche Vorgaben ergeben gleiche Tasten.
  - Umdeuten: Es gibt den Knopf genau bei Wechselnoten, Modulation und Moll. Sonst schreibt die Klaviatur jeden richtigen Ton schon richtig (über 1000 Töne).
- Neuer Browser-Test: Jedes gezeichnete Notenbild ist genau so hoch wie freigehalten (vier Notenbilder, drei Breiten).
- Der Erzeuger liefert mit denselben Würfen dieselben Melodien wie vorher, verglichen über alle Melodie- und Diktatstufen (1649 Fragen).
- Neuer E2E-Test am Handy (390 × 664), „Drei Töne“:
  - Die Klaviatur steht in einer Reihe zwischen Kopf und Leiste, das Notenblatt unter dem Kopf. Es gibt kein „Umdeuten“, axe ohne Befund.
  - Nach dem Eingeben aller Töne bleiben die Tasten über der Leiste, „Prüfen“ zeigt „Richtig“.
  - Ohne freigehaltenen Platz schlägt der Test fehl (Tasten 203 px unter der Leiste).
- `npm run check` grün: 2332 Unit-Tests (9 neu), 72 Browser-Tests (1 neu), Build. Alle 368 E2E-Tests grün (359 bestanden, 9 am Rechner übersprungen). Nach der letzten kleinen Änderung (genaue statt aufgerundeter Höhe) noch einmal die betroffenen Gruppen (103 bestanden) und die Tiefenprüfung aller Seiten (16 von 16 grün).

### D-163 · 27.12.2026 · Weitermachen, wo du warst

**Anlass:** Am iPhone schließt iOS eine Web-App im Hintergrund oft nach wenigen Minuten, etwa für einen Anruf, die Kamera oder einfach nach einer Weile in der Tasche. Eine angefangene Lektion begann danach wieder bei Frage 1, das Tagestraining ebenso. Die Antworten bis dahin waren zwar gespeichert (Versuche und Lernkarten), aber die Sitzung blieb in der Datenbank offen. Dadurch fehlte ihre Übungszeit im Tageskalender und in der Statistik. Gerade beim Üben unterwegs ist das ärgerlich.

**Entscheidung:**

- **Lektionen und Tagestraining merken sich nach jeder Antwort ihren Stand.** Alle Fragen einer Sitzung stehen schon beim Start fest. Der ganze Stand (Fragen, Antworten, Wiederholungen, Position) ist reines JSON und kommt in den lokalen Speicher, je ein Platz für eine Lektion und einen für das Tagestraining. Springen-Tests zählen als Lektion.
- **Weitermachen nur, wo es sicher passt:**
  - Nur mit derselben App-Version. Nach einem Update sind die gespeicherten Fragen vielleicht anders gebaut. Der Build bekommt dafür eine eigene Kennung (`__BUILD_ID__`).
  - Höchstens 24 Stunden alt, das Tagestraining nur am selben Tag.
  - Der Eintrag muss zur Lektion passen. Jede Übung und jede Karte muss der App bekannt sein, und es muss schon eine Antwort geben.
  - Probeprüfungen (Prüfungsvorbereitung und Prüfungsmodus), Einstufung, eigene Übungen, Kontrast-Drill und Schwächen-Übungen setzen nicht fort. Eine Prüfung soll am Stück laufen, die anderen sind kurz.
- **Wo es weitergeht:**
  - Die Startseite zeigt „Weitermachen, wo du warst“ statt des Vorschlags, mit Einheit, Lektion, „3 von 8 Fragen beantwortet“ und einem schmalen Balken. Daneben „Verwerfen“. Beim Tagestraining steht „Unterbrochen bei Frage 3 von 12“, und der Knopf heißt „Weitermachen“.
  - Wer die Lektion über den Kurs öffnet, wird gefragt: „Bei Frage 4 weitermachen“ oder „Von vorn beginnen“ (beim Training „Neu zusammenstellen“). Von der Startseite aus geht es ohne Nachfrage weiter.
  - Es geht ohne Hörphase und ohne Regelhinweis weiter, an der nächsten offenen Frage. War schon alles beantwortet und fehlte nur „Weiter“, kommt gleich das Ergebnis („Ergebnis ansehen“).
  - Beim Beenden sagt der Dialog jetzt „Später kannst du bei Frage 3 weitermachen“ (beim Training „Heute kannst du noch …“). Der Stand bleibt nach dem Beenden erhalten, bis die Lektion fertig ist, verworfen oder durch eine andere ersetzt wird.
- **Statistik zählt jede Frage einmal:** Die unterbrochene Sitzung wird nachgetragen. Sie bekommt ihre Fragen, Treffer und Übungszeit bis zur letzten Antwort (höchstens eine Stunde). Die fortgesetzte Sitzung zählt nur die neuen Antworten. „Bestanden“ und das Ergebnis der Lektion kommen aus allen Antworten zusammen.
- **Aufräumen beim Start:** Drei Sekunden nach dem Start der App werden Einträge gelöscht, die nicht mehr weitergehen (andere Version, zu alt). Sitzungen, die seit 30 Minuten keine Antwort mehr hatten, werden nachgetragen. So fehlt auch die Übungszeit von Sitzungen, die man nie fortsetzt, nicht mehr im Kalender.

**Bewusst nicht:**

- Kein Speichern in der Datenbank: Der lokale Speicher schreibt sofort und ohne Warten. Das zählt, wenn iOS die App ohne Vorwarnung beendet.
- Keine Fortsetzung über ein Update hinweg. Kommt ein Update, während die App im Hintergrund liegt, beginnt die Lektion neu. Die Antworten bis dahin bleiben gezählt.
- Kein Weitermachen in einem zweiten Fenster derselben App: Wer in zwei Fenstern gleichzeitig übt, kann beim Start des zweiten eine Sitzung des ersten nachtragen lassen, wenn sie seit 30 Minuten ruht. Am iPhone gibt es nur ein Fenster.
- Wird die App genau zwischen Antwort und Speichern beendet, kann eine Frage doppelt oder gar nicht zählen. Das betrifft höchstens eine Frage.

**Prüfung:**

- 27 neue Unit-Tests:
  - Nachtragen: zählt nur erste Versuche, Ende bei der letzten Antwort, Übungszeit im Tageskalender, höchstens eine Stunde; abgeschlossene Sitzungen bleiben unverändert, ein zweites Nachtragen tut nichts.
  - Aufräumen: Nur Sitzungen ohne Antwort seit 30 Minuten werden nachgetragen.
  - Über alle Lektionen aller Kurse (außer den Probeprüfungen): Stand nach gut der Hälfte der Antworten (ein Drittel falsch, mit Wiederholungen) als JSON speichern und laden. Fragen, Lösungen, Klänge und Bewertungen kommen unverändert zurück.
  - Prüfen beim Laden: andere Version, 24 Stunden alt, Uhr zurückgestellt, Tagestraining vom Vortag, falsche Lektion, ohne Antwort, unbekannte Karte, kaputtes JSON.
  - Weitermachen nach der Rückmeldung, Ergebnis gleich zeigen, Speichern, Vergessen nur für die eigene Lektion, Verwerfen und Ersetzen tragen die alte Sitzung nach.
- Neuer E2E-Test (`e2e/resume.spec.ts`, Rechner und Handy):
  - Lektion nach drei Antworten neu laden. Die Lektion fragt nach, die Startseite zeigt „Weitermachen, wo du warst“. Es geht bei Frage 4 weiter, ohne Hörphase, bis „Bestanden“.
  - In der Datenbank stehen danach zwei abgeschlossene Sitzungen mit 3 und 5 Fragen, die zweite bestanden.
  - Hinweis im Dialog beim Beenden, „Von vorn beginnen“ mit Hörphase und „Verwerfen“ auf der Startseite. Danach ist keine Sitzung mehr offen.
  - Tagestraining nach zwei Antworten neu laden, von der Startseite bei Frage 3 weiter bis „Geschafft“.
  - axe ohne Befund auf der Nachfrage und der Startseite. Der Test fand einen Knopf, dessen Name nicht zum sichtbaren Text passte. Er heißt jetzt einfach „Verwerfen“.
- Bildschirmfotos am iPhone 14 Pro Max (dunkel, hell, 150 % Schrift): Nachfrage, Startseite, Dialog beim Beenden.
- `npm run check` grün: 2359 Unit-Tests (27 neu), 72 Browser-Tests, Build. Alle 374 E2E-Tests grün (365 bestanden, 9 am Rechner übersprungen).

### D-164 · 27.12.2026 · Prüfsonde über eine Million Fragen, Kadenz vor Basslinien im Klavierumfang

**Anlass:** In D-162 fiel nebenbei ein Abbruch auf: Eine Basslinie mit sechs Vorzeichen brach beim Setzen der Kadenz ab („Ungültiger Ton“). In keiner Lektion ist das möglich. Es war aber ein guter Anlass, alle Fragen systematisch zu prüfen. Springen-Tests und eigene Übungen mischen Karten und Einstellungen verschiedener Einheiten, dazu kommen Lagen und Klangfarben. So entstehen Kombinationen, die keine einzelne Lektion hat.

**Entscheidung:**

- **Eine Prüfsonde (nur zum Prüfen, nicht in der App) hat erzeugt:**
  - jede Lektion aller Kurse mit 30 Zufallswürfen und wechselnder Klangfarbe;
  - jeden Springen-Test über jede mögliche Strecke, von jeder Einheit zu jeder späteren;
  - beide Prüfungsprofile;
  - jede Einheit als eigene Übung, in allen drei Lagen und allen Klangfarben.

  Je Frage hat sie geprüft: Die Frage lässt sich erzeugen, die Lösung zählt als richtig, bei Auswahlfragen steht die Lösung unter den Antworten, und alles Hörbare liegt im Klavierumfang (A0 bis C8). Bei 925 476 Fragen aus Lektionen, Springen-Tests und Prüfungen und 378 000 aus eigenen Übungen gab es keinen Abbruch und keine falsch bewertete Lösung.
- **Befund 1, hörbar:** Die Sonde prüfte zuerst nur die Frage selbst. Als sie auch Kadenz und Bezugston prüfte, fand sie: Vor Basslinien im Melodiediktat lag der Bass der Kadenz bis hinunter zum E0. Betroffen waren „Basslinien“, „Basslinien lang“, die Auftakt-Lektionen mit Bass und Springen-Tests darüber. Das E0 liegt unter der tiefsten Klaviertaste und ist am Handy praktisch nicht zu hören, die Kadenz klang dünn. Jetzt liegen die Oberstimmen einer Kadenz nie tiefer als um das G3, der Bass also nicht unter dem C1. Das gilt für alles mit tiefem Grundton, auch für Singen mit tiefer Stimme. Kadenzen in mittlerer Lage bleiben genau wie bisher.
- **Befund 2, ohne Folgen in der App:** Die Suche nach den Lagen eines Tons begann in der tiefsten Oktave unter MIDI 0. Bei Ces (in Ges-Dur und es-Moll) ergab das „Ces-1“ und den Abbruch aus D-162. Lagen außerhalb von MIDI 0–127 fallen jetzt an allen vier Stellen weg: Lagen eines Tons, nächste Lage, Lage darüber und zufällige Töne mit Vorzeichen.
- **Dauerhafte Wache:** Der Vertragstest aller Übungen prüft jetzt auch Kadenz und Bezugston auf den Klavierumfang, nicht nur Frage, Lösung und Auflösung. Ohne die Korrektur schlägt er beim Melodiediktat in allen drei Lagen an („16 ist nicht mindestens 21“).

**Bewusst nicht:**

- Die Prüfsonde selbst wird kein Teil der Tests, denn sie braucht mehrere Minuten. Die Kurs-Tests erzeugen weiterhin 200 Fragen je Lektion, der Vertragstest 600 je Übung.
- Die Kadenz vor einer Basslinie liegt dadurch höher als die Basslinie selbst. Für den Bezug zur Tonart reicht das, und sie ist am Handy hörbar.

**Prüfung:**

- Nach der Korrektur, mit Klavierumfang auch für Kadenz, Bezugston, Lösung und Auflösung: 439 032 Fragen aus Lektionen, Springen-Tests und Prüfungen (12 Würfe je Lektion, 2 je Strecke) und 567 000 aus eigenen Übungen, alle ohne Befund.
- 3 neue Unit-Tests: Lagen außerhalb von MIDI 0–127 (auch Ces in der tiefsten Oktave), Kadenzen mit tiefer Mitte in Ges-Dur und es-Moll, Kadenz bei tiefem Grundton in allen Tonarten bis sechs Vorzeichen.
- `npm run check` grün: 2362 Unit-Tests (3 neu), 72 Browser-Tests, Build.
- E2E für Prüfungen, Kurse und Tagestraining, Singen und Klangprüfung grün (75 bestanden, 1 am Rechner übersprungen).

### D-165 · 27.12.2026 · Tiefe Sinustöne mit leisen Obertönen, damit man sie am Handy hört

**Anlass:** Handy- und Laptop-Lautsprecher geben unter etwa 200 Hz kaum noch etwas wieder. Das Klavier hört man dort trotzdem, weil seine Obertöne die Tonhöhe tragen. Ein reiner Sinus hat keine Obertöne, im Bass bleibt am Handy also fast nichts übrig. Eine Prüfsonde über alle Lektionen (3 Würfe je Lektion) fand 3134 Fragen mit Sinus. 1360 davon (43 %) haben Töne unter F3, 589 unter G2 und 138 unter C2. Am stärksten betroffen sind die Meisterrunden in Harmonik und Tonstufen, die Folgen und Modulationen der Harmonik und die Tontechnik-Lektionen mit Musik. Dort spielt der Bass bis zum C2, und am iPhone ohne Kopfhörer war er nur zu ahnen.

**Entscheidung:**

- Der Sinus bleibt ab F3 (MIDI 53, 175 Hz) rein. Darunter bekommt er leise den 2., 3. und 4. Teilton dazu (45 %, 25 % und 12 % der Amplitude des Grundtons). Die Stärke wächst gleichmäßig mit der Tiefe: eine Oktave unter F3 die Hälfte, ab F1 alles.
- Gerechnet mit einem typischen Handy-Lautsprecher (steiler Hochpass bei 250 Hz) kommt ein G2 so etwa 15 dB lauter an, ein C2 etwa 26 dB. Über Kopfhörer wird der Ton bis hinunter zum G2 um höchstens 0,2 dB lauter, ganz unten um etwa 1 dB. Die Tonhöhe bleibt dieselbe: Die Obertöne sind genaue Vielfache und verschmelzen mit dem Grundton. Am Handy ergänzt das Ohr den fehlenden Grundton aus ihnen.
- Die Hörschwelle spielt Grundtöne zwischen a und a¹, der zweite Ton liegt höchstens vier Halbtöne daneben. Ihr tiefster Ton ist also das F3, deshalb beginnt die Grenze genau dort: Die Messung bleibt rein und mit früheren Messungen vergleichbar. Ein Test prüft das an den gemeinsamen Grenzwerten. Bei tiefer gestimmtem a¹ (bis 415 Hz) bekommt höchstens ein zweiter Ton mehr als drei Halbtöne unter dem a einen Hauch Oberton, unter 2 % der Amplitude.
- Auch der liegende Ton der Klangprüfung nutzt dasselbe Instrument und bekommt mit Sinus also dieselben Obertöne.
- Zwei Sätze in den Lernheften passen dazu: „der Sinus hat fast keine Obertöne“ (Mehrstimmiges Hören) und „fehlen fast alle Obertöne“ (Akkorde).

**Bewusst nicht:**

- Kein Umschalter „reiner Sinus“: Über Kopfhörer ändert sich fast nichts, am Handy macht es den Bass erst hörbar.
- Kein Ausgleich der Lautstärke: Die Obertöne heben den Pegel kaum an, und bis zum Begrenzer am Ausgang bleibt reichlich Luft.
- Die anderen Klangfarben bleiben, wie sie sind. Klavier, E-Piano, Orgel und Pad haben ihre Obertöne schon.

**Prüfung:**

- 2 neue Unit-Tests: Stärke der Obertöne (0 ab F3, halbe Stärke eine Oktave tiefer, volle zwei Oktaven tiefer, stetig dazwischen) und die reine Hörschwelle.
- 3 neue Browser-Klangtests im echten Audio-Graph: ab F3 kein 2., 3. oder 4. Teilton (unter 0,1 % des Grundtons), darunter genau die vorgesehenen Pegel, und beim C2 bleiben Stimmung (unter 2 Cent) und Einsatz sauber.
- Die bestehenden Klangtests bleiben grün: Einsatz ohne Sprung, Lautheit aller Klangfarben innerhalb von 3 dB, Stimmung.
- `npm run check` grün: 2364 Unit-Tests (2 neu), 75 Browser-Tests (3 neu), Build.
- E2E für Klangprüfung, eigene Übungen, Üben mit Hörschwelle und Statistik grün (65 bestanden, 1 am Rechner übersprungen).

### D-166 · 27.12.2026 · Akkorde mit vollem Anschlag: so offen und so laut wie ein Einzelton

**Anlass:** Eine Lautheitssonde (nur zum Prüfen, nicht in der App) hat aus jeder Einheit bis zu vier Fragen im Browser abgespielt, mit Vorspann und Auflösung, zusammen 1721 Klangstücke. Gemessen wurde K-gewichtet: über die ganze Dauer, im lautesten Moment (0,4 s) und kurzzeitig (1,5 s).

- Über die ganze Dauer wirkten Akkord-Fragen gut 8 dB leiser als Tonleitern. Das liegt aber vor allem an den vielen Anschlägen einer Tonleiter. Im lautesten Moment sind es noch 3 dB, gegenüber Intervallen knapp 1 dB.
- Dieser Abstand hat eine echte Ursache: Damit ein Akkord nicht lauter als ein Ton ist, bekam jeder Akkordton nur den Anschlag 0,8/√n, bei vier Tönen also 0,4. Leiser Anschlag senkt den Pegel aber stärker als im selben Verhältnis, deshalb war ein Akkord rund 1 dB leiser als ein Ton.
- Beim Klavier, E-Piano und Bass steuert der Anschlag außerdem die Klangfarbe. Je mehr Töne ein Akkord hatte, desto weniger Glanz hatte er ganz oben. Einem Klavier-Vierklang fehlten um 8 kHz rund 10 dB. Das ist leise, aber ein Sechsklang klang dadurch etwas dumpfer als ein Zweiklang, beim Töne-Zählen ein ungewollter Hinweis.

**Entscheidung:**

- Jeder Akkordton behält seinen Anschlag und damit die Klangfarbe eines Einzeltons. Ein eigener Pegel von 1/√n je Ton, unabhängig vom Anschlag, macht den Akkord zusammen so laut wie einen Ton. Das gilt für alles, was zusammen angeschlagen wird: Akkorde (auch gebrochen), Zweiklänge, Kadenzen, Akkordfolgen und den liegenden Klang mit Quinte auf der Klangprüfungsseite.
- Lautstärke und Klangfarbe hängen damit nicht mehr von der Zahl der Töne ab.
- Einzeltöne, Melodien und Tonleitern klingen genau wie bisher.

**Bewusst nicht:**

- Kein Ausgleich zwischen den Übungsarten. Rhythmus-Fragen mit Bass, Melodie und Bassdrum liegen im lautesten Moment etwa 4 dB über der Mitte. Das ist gewollt, die Betonungen sollen deutlich sein. Dass eine Tonleiter über die ganze Dauer voller klingt als ein einzelner Akkord, liegt an der Musik selbst und bleibt.
- Metronom und Klopf-Begleitung bleiben auf ihrem eigenen Regler und wurden nicht mitgezählt.
- Akkorde, die man selbst spielt (Akkordknöpfe beim Begleiten, Klaviatur, MIDI), bleiben, wie sie sind. Dort darf ein Akkord lauter sein als ein Ton, wie am echten Klavier.
- Der Klangfilter des Klaviers bleibt, wie er ist. Web Audio liest die Güte Q beim Tiefpass in dB, 0,3 dB ergibt eine Kurve, die bis zur Grenzfrequenz flach bleibt. Leiser Anschlag nimmt deshalb nur ganz oben Glanz weg. Ein steilerer Filter würde das ganze Klavier dumpfer machen, auch jeden Einzelton.

**Prüfung:**

- Lautheitssonde vorher und nachher, dieselben 1721 Klangstücke: Akkord-, Harmonik- und Mehrstimmigkeits-Fragen sind genau 1 dB lauter und liegen im lautesten Moment jetzt gleichauf mit Intervallen. Tonleitern, Melodien und Einzeltöne bleiben gleich. Die Spanne der Übungsarten (10. bis 90. Perzentil) schrumpft von 3,8 auf 2,9 dB. Kein Klangstück kommt über −1,5 dBFS.
- Unit-Test: Akkordtöne behalten den Anschlag und bekommen den Pegel 1/√n, Einzeltöne und Folgen keinen.
- 3 neue Browser-Klangtests: Ein Klavier-Vierklang mit Anschlag 0,35 ist so laut wie ein Einzelton (unter 1,5 dB Unterschied). Er ist über 6 kHz um mehr als 6 dB offener als mit dem alten Anschlag und so offen wie der Einzelton. Zwei- bis Sechsklänge sind gleich laut (Orgel unter 1 dB, Klavier unter 1,5 dB). Ein liegender Zweiklang ist so laut wie ein liegender Ton.
- `npm run check` grün: 2364 Unit-Tests (1 geändert), 78 Browser-Tests (3 neu), Build.
- E2E für Klangprüfung, Klangbibliothek, Hören, Lernen, Training, Begleiten und Grundfunktionen grün (119 bestanden, 1 am Rechner übersprungen).

### D-167 · 27.12.2026 · Begleiten in Moll: Greensleeves und Drunken Sailor mit Akkorden

**Anlass:** Im Liederbuch ließen sich 19 von 22 Liedern begleiten. Ohne Akkorde blieben der Kanon „Bruder Jakob“ und zwei der drei Moll-Lieder, „Greensleeves“ und „Drunken Sailor“. D-140 hatte das bewusst so gelassen: Die beiden bräuchten Akkorde wie III und VII, und damit würden sich auch die Kurs-Übungen mit diesen Liedern ändern. Beim Nachsehen zeigte sich:

- Die Akkord-Werkzeuge kennen alle Stufen in Moll schon (zur Wahl stehen i, ii°, III, iv, v, V, VI und VII). Es fehlten nur die Akkorde der beiden Lieder.
- Die Kurs-Übungen mit den beiden Liedern („Moll-Melodien“) spielen nur den Liedanfang als Melodie, ohne Begleitung. Sie bleiben gleich.
- Gerade das Begleiten in Moll ist beim Klavierspielen nach Gehör ein eigener Schritt: Moll-Lieder brauchen die Dur-Akkorde auf III, VI und VII, und v und V klingen ähnlich.

**Entscheidung:**

- „Drunken Sailor“ bekommt die übliche Begleitung: drei Takte i, drei Takte VII, drei Takte i, dann VII und i (in a-Moll a-Moll und G-Dur).
- „Greensleeves“ bekommt die verbreitete Begleitung, der Auftakt bleibt ohne Akkord: i – III – VII – v | i – VI – V – V | i – III – VII – v | i – V – i. Unter dem g der Melodie steht v (e-Moll), unter dem gis V (E-Dur), wie in der alten Melodie, die zwischen natürlichem und harmonischem Moll wechselt.
- Damit lassen sich 21 Lieder begleiten: Akkorde heraushören, aus dem Kopf begleiten und im Takt begleiten. Bei Greensleeves stehen sieben Akkorde zur Wahl (Tasten 1–7). Auf der Liedseite gibt es beim Anhören jetzt den Schalter „Mit Begleitung“. Beim Heraushören klingt jeder Abschnitt danach mit Begleitung, und in den Lied-Werkzeugen klingen die Stellen mit Begleitung, wo das bei den übrigen Liedern auch so ist.
- **Neue Einheit 18 „Lieder in Moll begleiten“** im Kurs „Nach Gehör spielen“, in der Meisterschaft nach „Ganze Lieder begleiten“. Erst Drunken Sailor (i und VII), dann Für Elise (i und V), dann Greensleeves. Danach mehr Tonarten, Dur- und Moll-Lieder gemischt in allen Tonarten und ein Meilenstein in allen Tonarten. Das Lernheft erklärt III, VI und VII, den Weg des Basses abwärts (i, VII, VI, V) und den Unterschied zwischen v und V. Der Kurs hat damit 21 Einheiten.
- **Nebenbei berichtigt:** KURSE.md und PLAN.md nannten noch 264 Einheiten und rund 1.300 Lektionen, Zahlen aus der Zeit vor der Meisterschaft (D-128). Richtig sind jetzt 361 Einheiten und rund 1.700 Lektionen (1673 ohne die Meilensteine).

**Bewusst nicht:**

- Keine Begleitung für „Bruder Jakob“: Als Kanon steht das ganze Lied auf einem Akkord, heraushören ließe sich nichts.
- Drunken Sailor bleibt als a-Moll notiert, obwohl die Melodie mit ihrem fis eigentlich dorisch ist. Das fis ist ein Durchgang, und i und VII sind in Dorisch und Moll dieselben Akkorde.
- Die übrigen Kurs-Einheiten mit Begleitung bleiben, wie sie sind. Die Moll-Lieder kommen nur in der neuen Einheit dazu, dort gemischt mit Ode an die Freude, Stille Nacht und Row, Row, Row Your Boat.

**Prüfung:**

- Unit-Tests: Beide Lieder sind sauber notiert (Akkorde so lang wie die Melodie, Schluss auf i), und ihre betonten Melodietöne gehören meist zum Akkord (Schwelle 75 %). 21 Lieder lassen sich begleiten, nur der Kanon nicht. Kurs: 21 Einheiten in der Reihenfolge aus KURSE.md, die neue Einheit liefert 200 gültige Fragen, und jede Lösung zählt als richtig. Vier Tests, die noch mit den Moll-Liedern ohne Begleitung rechneten, und die Liste der Kurs-Einheiten sind angepasst.
- Im Browser am Handy und am Mac: Bei Greensleeves die Akkorde mit sieben Knöpfen bis zum Ende herausgehört, bei Drunken Sailor fünf Wechsel. „Im Takt begleiten“ zeigt das gehaltene E-Dur über zwei Takte. Kein seitliches Scrollen. Neue Einheit mit Lernheft (axe ohne Befund) und erster Lektion bestanden, keine Fehler in der Konsole.
- Tiefenprüfung: alle Lektionen von „Ganze Lieder begleiten“ und „Lieder in Moll begleiten“ richtig beantwortet (11 je Gerät), dazu alle Lektionen der vier Akkord-Einheiten (auch „Begleiten mit I, IV, V“ und „Pop-Folgen“) mit absichtlich falscher erster Antwort (21 je Gerät). Alle bestanden, keine Befunde. Dabei fiel ein Fehler in der Prüfung selbst auf: Die falsche Antwort griff am Handy Tasten außerhalb der sichtbaren Oktave. Sie nimmt jetzt wie die richtige die sichtbare Taste derselben Tonklasse.
- `npm run check` grün: 2365 Unit-Tests (1 neu, 5 angepasst), 78 Browser-Tests, Build.
- E2E für Liederbuch, alle Lied-Werkzeuge, Nach Gehör spielen, Lernen, Einstufungstest, eigene Übungen, Klangbibliothek, Suche, Barrierefreiheit und Grundfunktionen grün (178 bestanden).

### D-168 · 27.12.2026 · Liedbegleitung im Takt, und die Melodie bleibt auf jedem Ton gleich laut

**Anlass:**

- Die Lieder wurden je Takt mit einem liegenden Block begleitet: Grundton und Dreiklang zusammen auf der Eins, danach nichts bis zum nächsten Takt. So begleitet am Klavier niemand ein Volkslied. Vom Takt war in der Begleitung nichts zu hören, ein Walzer im 3/4 klang wie ein Lied im 4/4.
- Beim Nachmessen fiel ein zweiter Fehler auf. Der Ausgleich aus D-166, nach dem gleichzeitige Töne zusammen so laut wie einer klingen, zählte auch den Melodieton mit, der mit der Begleitung kam. Dieser Ton bekam den Pegel 1/√5 und war damit 7 dB leiser als die Töne dazwischen. Das traf 269 von 731 Melodietönen der 21 begleiteten Lieder (37 %), meist gerade die betonten auf der Eins. Vor D-166 war es genauso, nur über den Anschlag. Bei „Falscher Ton“ hing es dadurch auch vom Platz im Takt ab, wie deutlich ein falscher Ton zu hören war.

**Entscheidung:**

- Lieder werden im Takt begleitet, wie mit zwei Händen am Klavier. Im 4/4 kommt der Grundton auf 1 und 3, der Akkord auf 2 und 4. Im 3/4 klingt es als Walzer: Grundton auf 1, Akkord auf 2 und 3. Im 6/8 kommt der Grundton auf die erste und der Akkord auf die zweite punktierte Viertel.
- Wie mit Pedal klingt der Grundton bis zum nächsten Grundton und der Akkord bis zum nächsten Akkord, höchstens bis zum Wechsel. Ein Wechsel auf einem Akkordschlag oder zwischen den Schlägen beginnt mit Grundton und Akkord zusammen. Jeder Akkord klingt mindestens einmal ganz, auch ein kurzer.
- Lage und Töne bleiben wie bisher: der Grundton eine Duodezime unter dem Grundton der Melodie, darüber der Dreiklang in enger Lage.
- Der Griff aus Grundton und Akkord wird auf die Schläge verteilt, aber nicht lauter: Jeder Ton behält den Pegel, den er im ganzen Griff hätte (1/√4). Dafür kann ein Ton jetzt einen eigenen Pegel mitbringen, den der Ausgleich nicht verändert.
- Das gilt überall, wo ein Lied mit Begleitung klingt: auf der Liedseite, nach jedem Abschnitt beim Heraushören, beim Begleiten, in allen Lied-Werkzeugen mit Begleitung und im Kurs „Nach Gehör spielen“ (ganze Lieder, zwei Hände, Lead Sheet, Akkorde heraushören). Erfundene Melodien mit Akkorden folgen ihrem 4/4 oder 3/4.
- Die Melodie ist beim Ausgleich eine eigene Stimme: Ihre Töne zählen nicht zum Akkord der Begleitung, jeder Melodieton klingt gleich laut. Dafür heißt die Rolle der Melodie auch in den Kurs-Übungen `melody` wie im Liederbuch (bisher `mel`).
- Der Hinweis unter „Mit Begleitung“ auf der Liedseite lautet jetzt „Grundton und Akkord im Wechsel, im Takt des Liedes, wie beim Spielen mit zwei Händen.“

**Bewusst nicht:**

- Bezugsklänge und Akkordfolgen bleiben liegende Blöcke: der Tonika-Akkord vor „Akkorde heraushören“, die Akkordfolgen im Kurs und „Pop-Bass“. Dort soll der Akkord als Ganzes klingen, und bei „Pop-Bass“ soll der Bass ohne Unterbrechung durchklingen.
- Keine gebrochenen Akkorde und keine Begleitung in Achteln. Das wäre mehr Bewegung, als man zum Hören der Akkorde braucht, und bei schnellen Liedern unruhig.
- Kein eigenes Schema für langsame Lieder wie „Stille Nacht“ oder „Schlaf, Kindlein, schlaf“. Mit dem Pedal klingt der Wechsel von Grundton und Akkord auch dort ruhig.
- Melodiediktat und Blattsingen bleiben, wie sie sind. Dort klingt keine Begleitung zur Melodie, und gleichzeitige Töne mehrerer Stimmen werden weiter gemeinsam ausgeglichen.

**Prüfung:**

- Lautheitssonde (nur zum Prüfen, nicht in der App): alle 21 begleiteten Lieder im Browser, alte Begleitung gegen neue, jeweils die Mischung, nur die Melodie und nur die Begleitung, K-gewichtet wie in D-166.
  - Die Melodie ist über die ganze Dauer 1,3 dB lauter, weil kein Ton mehr gedämpft wird. Im lautesten Moment ändert sich fast nichts (+0,3 dB).
  - Die Begleitung ist im lautesten Moment so laut wie vorher (−0,4 dB) und über die ganze Dauer 2 dB voller, weil sie öfter anschlägt.
  - Der Abstand von Melodie zu Begleitung bleibt fast gleich: im Mittel 7,1 dB statt 7,7 dB (bei jedem Lied zwischen 5,6 und 9,7 dB). Die Mischung ist im Mittel 1,4 dB lauter, die lauteste Spitze liegt bei −2,1 dBFS.
  - Ein erster Versuch ohne eigenen Pegel machte die Begleitung 5,5 dB lauter und den Abstand zur Melodie nur noch 3,5 dB. Daher der Pegel aus dem ganzen Griff.
- Wiedergabe aller Kursfragen außer den Meilensteinen, je drei Würfe (65.004 Fragen, 435 davon mit Melodie und Begleitung): Alle Noten sind gültig, und kein Melodieton wird mehr gedämpft.
- Unit-Tests: Schema im 4/4, 3/4 und 6/8 mit den gehaltenen Längen, Wechsel auf einem Akkordschlag, zwischen den Schlägen und auf einem kurzen Akkord. Für alle 21 Lieder gilt: dieselben Töne wie je Takt, ein Grundton ohne Lücke von Wechsel zu Wechsel, nichts klingt über einen Wechsel hinaus. Dazu die Melodie als eigene Stimme beim Ausgleich, der eigene Pegel und die Begleitung im 6/8 bei „Row, Row, Row Your Boat“ im Kurs.
- `npm run check` grün: 2371 Unit-Tests (6 neu), 78 Browser-Tests, Build.
- E2E für Liederbuch, Begleiten, Im Takt begleiten, alle Lied-Werkzeuge, Heraushören, Nach Gehör spielen, Klangprüfung, Hören, Klangbibliothek, Lernen, Barrierefreiheit und Grundfunktionen grün (196 bestanden).

### D-169 · 27.12.2026 · Noten zum Mitlesen auf der Liedseite

**Anlass:**

- Im Liederbuch war jedes Lied nur zu hören, nie zu sehen. Wer ein Lied nach Gehör gefunden hat, konnte nicht nachlesen, ob die Töne und der Rhythmus stimmen, und nicht sehen, wie die Melodie zu den Akkorden steht. Gerade das hilft beim Begleiten und beim Lesen von Leadsheets, wie sie im Kurs „Nach Gehör spielen“ vorkommen.
- Der Zeilenumbruch des Notenbilds war für kurze Diktate gebaut. Er füllt jede Zeile, so weit es geht. Für ein ganzes Lied ergab das ungleiche Zeilen, die die Phrasen zerschneiden: „Zum Geburtstag“ am Handy mit 3, 2 und 4 Takten, „Für Elise“ mit einer Zeile aus einem einzelnen Takt, „Stille Nacht“ am Mac mit 8 Takten in einer Zeile.
- Die Mindestbreite eines Takts zählte jedes Kreuz und jedes b als Vorzeichen, auch wenn die Vorzeichnung es schon abdeckt. In A-Dur wurde so fast jeder Ton breiter geschätzt, als er gesetzt wird, und Zeilen brachen früher um als nötig.
- Eine kurze letzte Zeile stand in ihrer engsten Breite und wirkte gedrängter als die Zeilen darüber.

**Entscheidung:**

- Auf der Liedseite steht unter „Mit Begleitung“ der Schalter „Noten mitlesen“. Er zeigt die Melodie in der gewählten Tonart, mit Vorzeichnung, Auftakt und Bögen über Taktgrenzen, die Akkorde stehen darüber. Jeder Akkord steht über dem Ton, mit dem er beginnt, wie in einem Leadsheet nur beim Wechsel. Lieder mit nur einem Akkord, etwa „Bruder Jakob“, zeigen nur die Melodie.
- Der Schalter ist anfangs aus. Der Hinweis darunter sagt, dass es am meisten bringt, ein Lied zuerst nach Gehör zu finden und danach nachzulesen. Die Werkzeuge (Heraushören, Am Stück und die anderen) zeigen keine Noten, weil sie die Lösung verraten würden.
- „Stufen statt Akkordnamen“ zeigt I, IV, V⁷ statt C, F, G7. So sieht die Begleitung in jeder Tonart gleich aus. Beide Schalter gelten für alle Lieder und bleiben gespeichert.
- Beim Anhören leuchtet der Takt, der gerade klingt, leise in der Akzentfarbe, denn er zeigt den Fortschritt im Lied. Die Fläche reicht vom Akkord bis unter den tiefsten Ton und beginnt im ersten Takt einer Zeile erst hinter Schlüssel und Vorzeichnung. Der Takt folgt dem, was gerade zu hören ist: Taktmarken im Wiedergabeplan, gelesen mit der hörbaren Zeit der Audio-Engine, also samt Ausgabelatenz und Limiter. Die Abfrage läuft nur, solange ein Lied klingt und die Noten offen sind. Anhalten löscht die Markierung. Bei reduzierter Bewegung springt die Markierung ohne Übergang.
- Die Seite scrollt mit: Der klingende Takt und die ganze nächste Zeile bleiben im Bild, damit der Blick vorauslesen kann. Bei reduzierter Bewegung springt die Seite, statt zu gleiten. Scrollt man selbst (Wischen, Mausrad, Bild- und Pfeiltasten), bleibt die Seite stehen bis zum nächsten Anhören.
- Ganze Lieder werden in gleichmäßige Zeilen gesetzt: vier Takte je Zeile, wenn alle Zeilen passen, sonst zwei. Der Auftakt steht zusätzlich vorn in der ersten Zeile. Passt die erste Zeile mit Auftakt nicht, steht sie geteilt in zwei Zeilen, und die übrigen Zeilen bleiben im Raster der Phrasen. Nur wenn auch zwei Takte nicht passen, steht ein Takt je Zeile. Die letzte Zeile darf kürzer sein. Diktate und die anderen Notenbilder behalten den bisherigen Umbruch.
- Die Mindestbreite eines Takts zählt nur noch Vorzeichen, die die Vorzeichnung nicht abdeckt. Das gilt für alle Notenbilder: Mit Vorzeichnung passen jetzt öfter mehr Takte in eine Zeile.
- Eine kurze letzte Zeile hat in allen Notenbildern dieselbe Dichte wie die Zeile darüber, statt eng zusammenzurücken. Der Auftakt zählt beim Vergleich nicht mit.
- Akkordsymbole sind 20 px groß, etwa zwei Linienabstände, und wachsen mit der großen Schrift. Alle Texte einer Zeile stehen auf einer Höhe über dem höchsten Ton, zu eng gesetzte rücken nach rechts. VexFlow liest eine bloße Zahl als Punkt, deshalb geht die Größe ausdrücklich in Pixeln hinein.
- Für Screenreader ist das Notenbild ein Bild mit Beschreibung, etwa „Noten von „Zum Geburtstag viel Glück“ in C-Dur mit Akkorden, Auftakt und 8 Takte im 3/4-Takt.“ Der Auftakt zählt wie in Noten nicht als Takt.

**Bewusst nicht:**

- Kein Liedtext. Das Liederbuch bleibt bei den Melodien.
- Keine Markierung Ton für Ton. Ein wandernder Punkt zieht den Blick vom Hören ab. Der Takt reicht, um mitzulesen.
- Keine zweite Notenzeile für die Begleitung. Die Akkorde stehen als Symbole darüber, wie in einem Leadsheet, und den Griff zeigt „Begleiten“.
- Kein Wiederholen des Akkords am Zeilenanfang. Er steht nur dort, wo er wechselt.
- Kein Abspielen ab einem angetippten Takt. Die Liedseite spielt das ganze Lied, Ausschnitte üben die Werkzeuge.

**Prüfung:**

- Unit-Tests:
  - Für alle 22 Lieder in allen Tonarten bis drei Vorzeichen gilt: dieselben Töne und Längen wie das Lied, Schreibweise in der Tonart, Auftakt, Takte und Akkorde an ihrem Ton.
  - Umbruch:
    - Die Breite folgt der Vorzeichnung.
    - Fälle für den gleichmäßigen Umbruch: vier je Zeile, Auftakt, zwei je Zeile, geteilte erste Zeile, einzelne Takte.
    - Eigenschaftstest über alle Lieder und Tonarten bei 382, 398 und 688 px: gleiche Zeilen, die letzte nicht länger, der Auftakt in der ersten Zeile.
  - Dazu die beiden neuen Einstellungen samt alter Daten.
- Browser-Tests: fünf Lieder in fünf Tonarten bei 398 und 688 px. Geprüft wird:
  - Die Texte sind genau die Akkorde, und jeder Takt hat eine Fläche.
  - Die Bildhöhe stimmt mit dem berechneten Rahmen überein.
  - Flächen und Texte überlappen sich nicht, und jeder Text liegt im Bild und in seiner Taktfläche.
  - „Alle meine Entchen“ steht am Mac in 4, 4 und 2 Takten, die letzte Zeile mit derselben Dichte.
- Bildschirmrundgang (Prüfskript, nicht in der App): Handy dunkel und hell, Mac, große Schrift, beim Anhören.
  - Bei „Stille Nacht“ wandert der Takt etwa alle 1,5 Sekunden, es leuchtet immer genau einer, und Anhalten löscht ihn.
  - Die nächste Zeile bleibt im Bild, und von Hand gescrollt bleibt die Seite stehen.
  - Keine Konsolenfehler.
- E2E „Noten mitlesen“ (Mac und Handy):
  - Die Noten sind anfangs zu. „Bruder Jakob“ hat keine Akkorde und keinen Stufen-Schalter.
  - „Zum Geburtstag“ zeigt erst Namen, dann Stufen, die in G-Dur gleich bleiben, und danach die Namen in G-Dur.
  - Beim Anhören wandert der leuchtende Takt weiter, Anhalten löscht ihn.
  - axe ohne Befund.
- `npm run check` grün: 2692 Unit-Tests (321 neu), 80 Browser-Tests (2 neu), Build.
- Ganze E2E-Reihe auf Mac und Handy: 366 bestanden, 9 übersprungen.
  - Der eine Fehlschlag kam nur unter Last, in „Weitermachen“ (D-163), und lag am Test: Er lud die Seite neu, bevor die verworfene Sitzung im Hintergrund geschlossen war, und das Neuladen bricht einen laufenden Schreibvorgang ab.
  - Der Test wartet jetzt darauf und bestand danach dreimal hintereinander auf Mac und Handy.

### D-170 · 27.12.2026 · Lead Sheet nach dem Prüfen

**Anlass:**

- Bei den Fragen mit Akkorden spielst du rechts die Melodie und links die Grundtöne oder ein ganzes Lied zur Begleitung. Nach dem Prüfen stand die Lösung nur als Tonnamen da, etwa „Melodie: e¹ – c¹ – d¹ … Grundtöne: c – F – G (I – IV – V in C-Dur)“. Die Einheit heißt „Lead Sheet nach Gehör“, aber ein Lead Sheet war nie zu sehen. Es fehlte, wie das Gehörte aufgeschrieben aussieht: Rhythmus, Vorzeichnung und die Akkorde über den Tönen.
- Die neuen Stücke endeten offen. Ihr letzter Ton ist immer der Grundton, doch darunter klang weiter die Dominante, denn das Harmoniegerüst endet mit zwei Takten V. Die Begleitung hörte auf V auf, und links wurden nur drei Grundtöne erwartet. Im Lead Sheet fiel das sofort auf: Über dem Schlusston stand kein Akkord, das Stück endete in C-Dur auf G.

**Entscheidung:**

- Nach dem Prüfen steht unter der Antwort „Als Lead Sheet: die Melodie mit den Akkorden darüber“. Die Melodie steht in der Tonart der Frage, mit Vorzeichnung, Rhythmus und Bögen über Taktgrenzen. Die Akkorde stehen darüber, wo sie wechseln.
- Das gilt für alle Fragen mit Akkorden: neue Stücke, beide Hände (kurz und lang) und ganze Volkslieder. Sie kommen in „Melodie und Akkorde“, „Ganze Volkslieder“, „Lead Sheet nach Gehör“, „Beide Hände: lange Lieder“ und der Meisterrunde vor, im Kurs wie im Tagestraining. Im Prüfungsmodus gibt es keine Rückmeldung pro Frage, also auch kein Lead Sheet.
- Das Lead Sheet kommt erst nach dem Prüfen, bei richtiger wie bei falscher Antwort. Vorher würde es die Lösung verraten.
- Bei richtiger Antwort rückt die Seite am Handy das Lead Sheet direkt über die Rückmeldung. Bei falscher bleibt die Antwort mit den markierten Tönen im Bild, denn dann sind die Fehler wichtiger. Das Lead Sheet steht darunter und ist mit einem Wisch ganz zu sehen. Am Mac steht die Rückmeldung im Fluss, das Lead Sheet direkt darüber.
- Akkordnamen oder Stufen folgen dem Schalter „Stufen statt Akkordnamen“ aus dem Liederbuch (D-169).
- Lieder stehen genau so da wie im Liederbuch: dieselbe Schreibweise, derselbe Auftakt, dieselben Takte und Akkorde. Beide Notenbilder entstehen aus demselben Kern.
- Neue Stücke werden in der Tonleiter der Tonart geschrieben, in Moll samt erhöhter sechster und siebter Stufe. Töne außerhalb folgen der Vorzeichnung: in b-Tonarten mit b, sonst mit Kreuz.
- Für Screenreader ist das Lead Sheet ein Bild mit Beschreibung, etwa „Lead Sheet in C-Dur, 4 Takte im 4/4-Takt.“ oder „Lead Sheet von „Ode an die Freude“ in G-Dur, 8 Takte im 4/4-Takt.“
- Neue Stücke enden auf der Tonika: Ab dem Schlusston klingt I statt V. Füllt der Schlusston den letzten Takt, steht der ganze Takt auf I. So endet die Begleitung mit einer Kadenz, und links spielst du vier Grundtöne (I – IV – V – I). Die Zeit für die Antwort wächst wie bei jedem Grundton mit.
- Das Lernheft von „Lead Sheet nach Gehör“ sagt, dass nach dem Prüfen das Lead Sheet kommt. Der Tipp ergänzt, dass neue Stücke mit I enden, die acht Takte bekannter Lieder aber auch mal auf V.

**Bewusst nicht:**

- Kein Lead Sheet vor dem Prüfen und kein Schalter dafür. Das Heraushören ist die Übung.
- Keine Fehlermarkierung im Lead Sheet. Die markierten Töne der Antwort zeigen die Fehler schon, das Lead Sheet zeigt, wie es richtig aussieht.
- Kein Lead Sheet bei Fragen ohne Akkorde (Motive, Volkslied-Anfänge, Moll-Melodien, Transponieren). Ohne Akkorde ist es kein Lead Sheet, und Melodien aufschreiben übt das Melodiediktat.
- Kein mitleuchtender Takt beim Anhören in der Frage. Mitlesen beim Hören übt die Liedseite (D-169).
- Das Harmoniegerüst des Generators bleibt (I, IV, V, V). Die Melodien bleiben dieselben, nur unter dem Schlusston wechselt der Akkord.

**Prüfung:**

- Unit-Tests:
  - Neue Stücke, 200 Würfe in Tonarten bis vier Vorzeichen: dieselben Töne, Längen und Einsätze wie in der Frage, alle Töne in der Tonleiter, Taktart, vier volle Takte, die Akkorde an ihren Wechseln. Das Notenbild lässt sich setzen.
  - Lieder: Für jede Karte mit Akkorden (beide Hände kurz und lang, ganze Lieder) gleicht das Lead Sheet in bis zu sechs Tonarten den Noten im Liederbuch: dieselben Tonnamen, Einsätze, Auftakt, Takte und Akkorde.
  - Schreibweise in Fis-, Ges- und Cis-Dur und in a-Moll, dazu Töne außerhalb der Tonleiter in C- und F-Dur. Karten ohne Akkorde ergeben kein Lead Sheet.
  - Neue Stücke enden mit I unter dem Schlusston (200 Würfe): Die Akkorde schließen lückenlos aneinander, links stehen I – IV – V – I, und die Lösung zählt als richtig.
  - Die 160 Tests der Liederbuch-Noten bestehen nach dem Herauslösen des gemeinsamen Kerns unverändert.
- Bildschirmrundgang (Prüfskript, nicht in der App): Handy und Mac, richtige und falsche Antworten, bei neuen Stücken, beiden Händen kurz und lang und ganzen Volksliedern.
  - Bei richtiger Antwort steht das Lead Sheet über der Rückmeldung.
  - Bei falscher bleiben die markierten Töne im Bild, und das Lead Sheet ist darunter ganz erreichbar.
- E2E „Lead Sheet“ (Mac und Handy):
  - Vor dem Prüfen gibt es kein Lead Sheet.
  - Danach ist es sichtbar, mit Beschreibung und mindestens drei Akkorden, und der letzte Akkord ist der erste.
  - axe ohne Befund. Nach „Weiter“ ist das Lead Sheet weg, dann folgt die ganze Lektion.
- `npm run check` grün: 2759 Unit-Tests (67 neu), 80 Browser-Tests, Build.
- E2E-Reihen MIDI, große Schrift, Start, Training, Sicherheit, Tastatur und Smoke: 97 bestanden, 9 übersprungen.
- Tiefenprüfung „Nach Gehör“ auf Mac und Handy: mit richtigen Antworten 42 Lektionen und 290 Fragen, erst falsch 40 Lektionen und 307 Fragen, beide ohne Befund.

### D-171 · 27.12.2026 · Neue Stücke mit wechselnder Harmonik

**Anlass:**

- Das Lead Sheet (D-170) machte sichtbar, dass jedes neue Stück in „Lead Sheet nach Gehör“ und in der Meisterrunde dieselbe Harmonik hatte: I – IV – V – V. Der Generator kennt für vier Takte nur diesen einen Plan.
- Die linke Hand musste deshalb nicht hinhören. Wer die Folge einmal herausgehört hatte, konnte sie in jeder Frage wiederholen, nur in einer anderen Tonart. Das Lernheft versprach Harmonien aus I, IV, V und vi, aber vi kam nie vor.
- Im 3/4 füllte der Schlusston oft den ganzen letzten Takt. Bei jeder anderen Folge wäre dort die Dominante weggefallen, und das Stück hätte ohne Kadenz geendet.

**Entscheidung:**

- Neue Stücke wählen eine von fünf Harmoniefolgen, eine Funktion je Takt: I – IV – V – V, I – IV – I – V, I – IV – vi – V, I – vi – IV – V und I – V – I – V. Unter dem Schlusston klingt I (D-170). Jede Folge kommt etwa gleich oft vor, vi steckt in zwei von fünf.
- Der Melodie-Generator nimmt dafür eine eigene Folge als Option und setzt die Melodie wie bisher darauf. Auf betonten Zeiten stehen meist Akkordtöne, bei allen Folgen etwa gleich oft.
- Neue Stücke enden immer mit V – I. Im letzten Takt steht vor dem Schlusston mindestens ein Ton, im 3/4 also Viertel und Halbe statt einer punktierten Halben. Auch dafür hat der Generator eine Option.
- Links spielst du je nach Folge vier oder fünf Grundtöne. Die Zeit für die Antwort wächst wie bei jedem Grundton mit.
- Das Lernheft sagt jetzt, wie neue Stücke gebaut sind: Sie beginnen mit I und enden mit V – I, dazwischen ist jedes anders. Der Hinweis aus D-170 zum Schluss steht damit in der Einführung statt im Tipp.

**Bewusst nicht:**

- Keine Folgen, die nicht mit V – I enden, etwa I – V – vi – IV. Das Stück soll hörbar ankommen, und der Schluss gibt dem Ohr Halt.
- Kein ii, kein iii und keine Zwischendominanten. Das Lernheft verspricht I, IV, V und vi, mehr üben die Harmonik-Kurse.
- Kein Akkordwechsel mitten im Takt außer am Schluss. Ein Grundton je Takt bleibt gut zu hören und aufzuschreiben.
- Die anderen Übungen mit diesem Generator (Melodiediktat, Singen und weitere) behalten ihre Pläne und Rhythmen. Die beiden Optionen wirken nur, wenn sie gesetzt sind.

**Prüfung:**

- Unit-Tests:
  - Generator mit eigener Folge (I – vi – IV – V im 4/4 und 3/4): Die Harmonie folgt der Folge, alle Melodieregeln gelten weiter, und mehr als drei Viertel der betonten Töne sind Akkordtöne. Passt die Länge nicht, gilt der Standardplan.
  - Schlusstakt mit Dominante in allen vier Taktarten: Der Schlusston füllt den letzten Takt nie.
  - Neue Stücke (200 Würfe): Die Akkorde folgen einer der fünf Folgen, ein Akkord je Takt, im letzten Takt erst V und ab dem Schlusston I. Links stehen die Grundtöne der Wechsel, die Lösung zählt als richtig, und alle fünf Folgen kommen vor.
- Probe über 1500 Würfe (Prüfskript, nicht in der App): Jede Folge kommt 294- bis 315-mal vor. Betonte Töne passen bei allen Folgen zu 84 bis 87 % zum Akkord. Jede Lösung zählt als richtig, und jedes Stück hat ein Lead Sheet.
- Bildschirmrundgang (Prüfskript): vier neue Stücke auf Handy und Mac, im 4/4 und 3/4, darunter I – vi – IV – V – I, I – IV – vi – V – I und I – V – I – V – I. Die Akkorde stehen an ihren Stellen, und im letzten Takt klingt V vor dem Schlusston.
- `npm run check` grün: 2761 Unit-Tests (2 neu, einer umgeschrieben), 80 Browser-Tests, Build.
- E2E „Nach Gehör“ (Mac und Handy): 10 bestanden, darunter das Lead Sheet mit einer ganzen Lektion neuer Stücke.
- Tiefenprüfung „Nach Gehör“ auf Mac und Handy: 42 Lektionen und 290 Fragen ohne Befund.

### D-172 · 27.12.2026 · Neue Stücke in Moll

**Anlass:**

- Lieder in Moll lassen sich seit D-167 begleiten, und neue Stücke haben seit D-171 wechselnde Harmonik. Neue Stücke gab es aber nur in Dur. Wer ein Moll-Stück heraushören will, fand in „Lead Sheet nach Gehör“ nichts dazu.
- Moll hat etwas, das Dur fehlt: Die Dominante ist ein Dur-Akkord und bringt den Leitton mit, einen Halbton unter dem Grundton. Man hört ihn, und man muss ihn auch so aufschreiben.
- Beim Bildschirmrundgang fiel außerdem auf, dass die Lösungstexte von „Nach Gehör spielen“ Töne ohne Blick auf die Tonart nannten: „as¹“ statt „gis¹“ in a-Moll, „es“ statt „dis“ in E-Dur und „cis“ statt „des“ in As-Dur. Das Lead Sheet direkt darüber schrieb es richtig.

**Entscheidung:**

- Neue Karte „Neues Stück in Moll“: vier Takte in harmonisch Moll, rechts die Melodie, links die Grundtöne. Sie hat dieselben fünf Folgen wie in Dur, mit i, iv, V und VI statt I, IV, V und vi, und endet immer mit V – i.
- Die Melodie benutzt wie die Dominante den Leitton und nie die kleine Septime. Im Lead Sheet steht er mit Kreuz oder Auflösungszeichen, also gis in a-Moll und e in f-Moll.
- „Lead Sheet nach Gehör“ bekommt vor dem Meilenstein eine fünfte Lektion „Neue Stücke in Moll“, und der Meilenstein mischt Dur und Moll. Die bisherigen Lektionsnummern bleiben, so geht kein Fortschritt verloren. Auch die Meisterrunde übt neue Stücke in Dur und Moll.
- Das Lernheft erklärt die Moll-Akkorde: Tonika und Subdominante sind Moll, V und VI sind Dur, und der Leitton führt zurück zum Grundton. Dazu kommt ein zweites Beispiel, vier Takte in a-Moll.
- Lösungstexte und die eigene Antwort nennen die Töne jetzt in der Schreibweise der Tonart, wie das Lead Sheet. Lieder stehen wie im Liederbuch, alles andere mit den Tönen der Tonleiter, in Moll auch mit erhöhter sechster und siebter Stufe. Das gilt für alle Übungen in „Nach Gehör spielen“: Melodien, beide Hände, Bass und Akkorde.
- Nebenbei behoben: Die Tiefenprüfung las die Lektionen jeder Einheit nach einem Sprung zurück zum Lernpfad. Ein Sprung nur im Hash kehrt aber sofort zurück, während die alte Seite noch kurz dasteht. So fehlte manchmal die erste Einheit, ohne dass es auffiel (40 statt 42 Lektionen). Jetzt liest sie alle Lektionen einmal, solange der Lernpfad sicher zu sehen ist, wartet auf das richtige Lernheft und meldet eine Einheit ohne Lektion als Befund.

**Bewusst nicht:**

- Kein natürliches Moll mit v und VII. Die Kadenz V – i mit Leitton macht ein Moll-Stück erkennbar, natürliches Moll üben die Kurse Tonleitern und Harmonik.
- Keine eigenen Folgen für Moll, etwa i – VII – VI – V. Mit denselben fünf Folgen hört man den Unterschied zwischen Dur und Moll am deutlichsten.
- Keine eigene Einheit: Neu ist nur das Tongeschlecht, dafür reicht eine Lektion.
- Die Schreibweise in anderen Bereichen, etwa bei „Akkord spielen“ oder bei Tonleitern, gehört nicht zu dieser Änderung. Sie bekommt eine eigene Prüfung.

**Prüfung:**

- Unit-Tests:
  - Neue Stücke in Moll (200 Würfe): immer Moll, die Akkorde folgen einer der fünf Folgen mit i, iv, V und VI, und am Schluss steht V – i, i ab dem Schlusston bis zum Taktende. Links stehen die Grundtöne der Wechsel. Nie kommt die kleine Septime vor, der Schlusston ist der Grundton, und die Lösung zählt als richtig. Alle fünf Folgen kommen vor. Die Karte gibt es nur mit vier Takten, und Dur und Moll gelten als verwandte Karten.
  - Lead Sheet in Moll (200 Würfe): Töne aus harmonisch Moll, die Vorzeichnung der Tonart und die Akkorde an ihren Stellen. Das Notenbild lässt sich setzen, und der Leitton kommt über 100-mal vor.
  - Beschriftungen: Karten- und Aufgabentexte in Dur und Moll. Lösung und eigene Antwort schreiben gis in a-Moll, his in cis-Moll, dis in E-Dur und des in As-Dur.
- Probe über 1500 Würfe (Prüfskript, nicht in der App): Jede Folge kommt 294- bis 315-mal vor. Betonte Töne passen zu 85 bis 88 % zum Akkord. Der Leitton steht 2241-mal da, die kleine Septime nie. Alle Moll-Tonarten bis vier Vorzeichen kommen vor, von a-Moll bis cis- und f-Moll. Jede Lösung zählt als richtig, und jedes Stück hat ein Lead Sheet.
- Bildschirmrundgang (Prüfskript): Lektion 5 auf Handy und Mac, richtig und erst falsch beantwortet. Zu sehen waren unter anderem Am – Dm – Am – E – Am im 3/4, Em – C – Am – H – Em, Am – F – Dm – E – Am und Dm – Gm – A – Dm mit B-Vorzeichen. Der Leitton steht mit Kreuz da. Dabei fiel „as¹“ im Lösungstext auf, siehe oben.
- `npm run check` grün: 2765 Unit-Tests (4 neu), 80 Browser-Tests, Build.
- E2E „Nach Gehör“ (Mac und Handy): 10 bestanden.
- Tiefenprüfung „Nach Gehör“ auf Mac und Handy: 42 Lektionen und 290 Fragen ohne Befund. Vor der Korrektur des Prüfskripts waren es 40 Lektionen, weil die erste Einheit fehlte.

### D-173 · 27.12.2026 · Tonnamen passend zu Tonart, Akkord und Intervall

**Anlass:**

- D-172 hat die Schreibweise nur in „Nach Gehör spielen“ korrigiert und den Rest ausdrücklich einer eigenen Prüfung überlassen. Das ist diese Prüfung.
- Überall sonst hießen Töne nach einer festen Liste (c, cis, d, es, e, f, fis, g, as, a, b, h), egal in welchem Zusammenhang. Dabei kam musikalisch Falsches heraus:
  - „Akkord nachspielen“: E-Dur als „e¹ as¹ h¹“, Des-Dur als „Cis: cis¹ f¹ as¹“ und H-Dur als „h¹ es² fis²“.
  - „Absolutes Gehör“: „Gis (as¹)“, also zwei Namen für einen Ton, und „Gis-Dur-Akkord“, eine Tonart mit acht Kreuzen.
  - „Falscher Ton“ in der Tonleiter: In E-Dur hieß der richtige Ton „as“ statt „gis“.
  - Klaviatur-Stufen: Die siebte Stufe von A-Dur hieß „as“.
  - „Intervall nachspielen“: Der Hinweis nannte den Startton anders als die Lösung, etwa „as¹“ und dann „gis¹“.
  - Singen, die gewählten Tasten unter der Klaviatur, die Auswertung von Echo und die Meldungen im Liederbuch-Trainer, obwohl die Noten darüber (D-169) richtig geschrieben waren.

**Entscheidung:**

- Eine Stelle entscheidet, wie ein Ton in einer Frage heißt (`questionSpeller` in `src/ui/session/spelling.ts`). Lösung, eigene Antwort, der Hinweis über der Klaviatur und die gewählten Tasten benutzen sie gemeinsam. Echo und der Liederbuch-Trainer benennen nach Tonart und Lied genauso.
- Mit Tonart (Nach Gehör, Tonleiter und Dreiklang singen, Klaviatur-Stufen, Echo, Liederbuch): die Töne der Tonleiter, in Moll auch die erhöhte sechste und siebte Stufe. Vorrang haben die Akkordtöne der Folge, etwa fis in G-Dur beim D-Dur als V/V, und die Töne des Lieds, wie sie im Notenbild stehen.
- Ohne Tonart (Akkord nachspielen, Akkordtöne singen): Der Grundton heißt so, dass der Akkord mit möglichst wenigen Vorzeichen auskommt, also Des-Dur statt Cis-Dur, aber cis-Moll statt des-Moll. Bei Gleichstand gilt die übliche Schreibweise, Fis-Dur und Es-Dur.
- „Falscher Ton“ in der Tonleiter: Der falsche Ton behält den Buchstaben des Tons, den er ersetzt (dis statt d). Nur wo daraus eis, his, ces, fes oder ein doppeltes Vorzeichen würde, heißt er einfach, also f statt eis und a statt gisis.
- Intervalle stehen so, wie die Frage sie schreibt: Die große Terz über h ist dis.
- Absolutes Gehör: Der Ton heißt wie bisher (Gis), die Oktave dahinter passt dazu (gis¹). Akkord und Tonart heißen so, wie man sie schreibt: As-Dur, aber gis-Moll.
- Ein Ton, der nicht dazugehört, etwa eine falsch gespielte Taste, heißt in der Richtung der übrigen Töne: gis neben cis – e – g, ges neben des – f – as. Mit einer Tonart gelten deren Vorzeichen, ohne Vorzeichen die übliche Liste.

**Bewusst nicht:**

- Die Beschriftung der Tasten bleibt fest. Eine Taste soll nicht von Frage zu Frage anders heißen. Die Schreibweise der Frage steht in den Texten und bei den gewählten Tasten.
- Seltene Namen werden nicht vereinfacht: his in cis-Moll, eis in Fis-Dur und fisis im übermäßigen H-Dur-Akkord sind richtig. Wie man sie auf der Klaviatur findet, ist eine eigene Frage.
- Melodiediktat, Notenbild-Übungen und „Finde den Ton“ bleiben, wie sie sind: Dort steht die Schreibweise schon in der Frage oder im Notenbild.
- Keine Einstellung „immer mit Kreuz“: Die Schreibweise folgt der Musik.

**Prüfung:**

- Unit-Tests, Theorie (5 neu):
  - Ein MIDI-Ton nach einer Tonmenge: gis oder as, his ist c, ces ist h, die Oktave folgt dem Buchstaben.
  - Tonarten: a-Moll, E-Dur, As-Dur, cis-Moll (his) und f-Moll (e), Zusatztöne gehen vor. Jede Tonart von sieben Bs bis sieben Kreuzen, Dur und Moll, behält für MIDI 36 bis 96 die Tonhöhe.
  - Akkorde ohne Tonart wie oben, und fremde Töne in der Richtung der Tonmenge.
- Unit-Tests, Fragen (9 neu):
  - Akkord nachspielen mit E, Des, Cism und H: Lösung, eigene Antwort und Hinweis, dazu ein fremder Ton (dis neben E, ges neben Des).
  - Falscher Ton in 400 Würfen: Der richtige Ton stammt aus der Tonleiter, der falsche behält in über 300 Fällen den Buchstaben.
  - Absolutes Gehör: „Gis (gis…)“, „Gis (As-Dur-Akkord)“ und „Gis (gis-Moll-Akkord)“, nie „Gis-Dur“.
  - Klaviatur: Die siebte Stufe von A-Dur ist gis.
  - Singen: Die Terz von H-Dur ist dis. Eine große Terz liegt in 300 Würfen immer zwei Buchstaben höher.
  - Intervall nachspielen: Der Startton im Hinweis heißt wie in der Frage, das Ziel wie in der Lösung.
  - Akkorde und Bass nach Gehör (300 und 200 Würfe): Jeder Ton heißt wie im Akkord seiner Stufe.
  - Liederbuch: Jedes Lied in C-, E-, As- und Fis-Dur bzw. -Moll, jede Meldung heißt wie das Notenbild.
- Bildschirmrundgang (Prüfskript): „Dreiklänge nachspielen“ auf Handy und Mac, jeweils erst falsch beantwortet. Zu sehen waren unter anderem „Ais°: ais cis¹ e¹“, „Bm: b¹ des² f²“, „Des: des¹ f¹ as¹“, „G+: g h dis¹“ und „H+: h¹ dis² fisis²“, darüber „Grundton: ais.“
- `npm run check` grün: 2779 Unit-Tests (14 neu), 80 Browser-Tests, Build.
- E2E auf Mac und Handy (Nach Gehör, Echo, Singen, Training, Klaviatur, Liederbuch, MIDI): 111 bestanden, einer übersprungen wie bisher.

### D-174 · 27.12.2026 · Seltene Tonnamen mit ihrer Taste

**Anlass:**

- Seit D-173 heißen Töne so, wie man sie in der Musik schreibt. Dazu gehören manchmal seltene Namen, die richtig sind, aber auf der Klaviatur nicht sofort zu finden: his in cis-Moll, eis in fis-Moll, eis im übermäßigen A-Dur-Akkord, fisis im übermäßigen H-Dur-Akkord und Ziele wie his über gis bei „Intervalle spielen“.
- Das Lernheft „Schwarze Tasten“ erklärt, dass eine schwarze Taste zwei Namen hat. Dass auch eine weiße Taste anders heißen kann (eis ist f), stand nirgends, und der Tipp „Kreuz: die schwarze Taste rechts daneben“ stimmte bei e und h nicht.

**Entscheidung:**

- Steht in der Lösung oder der eigenen Antwort ein seltener Name, sagt eine leise Zeile darunter, welche Taste das ist: „Eis ist die Taste F.“, bei zweien „His ist die Taste C, Fisis die Taste G.“
- Selten heißen eis, his, ces, fes und alle doppelten Vorzeichen. Die Taste heißt so wie sonst in der App, eisis also Fis und feses Es.
- Die Zeile liest die Texte, die tatsächlich dastehen, und kennt alle Benennungen der Einstellungen: deutsch (His), international (B♯) und Solmisation (Si♯), mit Oktaven als hoch- oder tiefgestellte Ziffern oder wissenschaftlich (His4). So erklärt sie genau die Namen, die man gerade sieht, in jeder Übung mit Tonnamen.
- Tonartnamen wie „Ces-Dur“ lösen sie nicht aus. Dort ist der Name gemeint, nicht die Taste.
- Das Lernheft „Schwarze Tasten“ bekommt einen dritten Absatz: Zwischen E und F und zwischen H und C liegt keine schwarze Taste, dort führen Kreuz und b auf die weiße Nachbartaste (Eis ist F, His ist C, Fes ist E, Ces ist H). Der Tipp heißt jetzt „Kreuz: die Taste rechts daneben. b: die Taste links daneben. Meist ist das eine schwarze Taste, bei E, F, H und C die weiße.“

**Bewusst nicht:**

- Keine Vereinfachung der seltenen Namen. Sie bleiben richtig, die Zeile hilft beim Finden.
- Kein Hinweis schon bei den gewählten Tasten über der Klaviatur. Dort ist am Handy jede Zeile kostbar (D-157 bis D-162), und gleich nach dem Prüfen steht die Erklärung da.
- Keiner im Liederbuch-Trainer: Dort kommt ein seltener Name nur in fis-Moll vor, als Leitton eis. Eine Zeile, die erst mitten im Lied auftaucht, würde am Handy die Klaviatur nach unten schieben (D-161).
- Keine eigene Einheit dafür: Ein Absatz im Lernheft und die Zeile in der Rückmeldung genau dann, wenn so ein Name dasteht, reichen.

**Prüfung:**

- Unit-Tests (6 neu):
  - Fundstellen: fisis im Akkord, his mehrfach in einer Melodie (einmal genannt), Reihenfolge und tiefe Oktaven (Ces₁), eisis und feses auf schwarzen Tasten.
  - Jede seltene Schreibweise in jeder Benennung (deutsch, international, Solmisation), mit beiden Oktav-Schreibweisen und in fünf Oktaven.
  - Keine Fundstelle bei üblichen Namen, Tonarten („Ces-Dur“, „eis-Moll“) und Wörtern wie „Kreis“ oder „dieses“.
  - Der Satz mit einem und mit zwei Namen.
  - Rückmeldung: ohne seltene Namen keine Zeile. Nach einem Treffer bezieht sie sich auf die Lösung, nach einem Fehler auch auf die eigene Antwort.
- Bildschirmrundgang (Prüfskript): „Dreiklänge nachspielen“ auf Handy und Mac, falsch beantwortet. Bei „A+: a cis¹ eis¹“ steht darunter „Eis ist die Taste F.“, am Handy mit der ganzen Klaviatur noch im Bild. Das Lernheft „Schwarze Tasten“ am Handy: drei gleichmäßige Absätze, der neue liest sich ohne Bruch.
- `npm run check` grün: 2785 Unit-Tests (6 neu), 80 Browser-Tests, Build.
- E2E auf Mac und Handy (Lernen, Barrierefreiheit, Klaviatur, Start, Rauchtest): 56 bestanden.

### D-175 · 27.12.2026 · Lernhefte fachlich geprüft

**Anlass:**

- Die Lernhefte aller 15 Kurse wurden Satz für Satz gegen die Musiktheorie und gegen das geprüft, was die Übungen wirklich tun: Einstellungen der Lektionen, Generatoren, Bewertung, Antwortknöpfe. Danach dieselbe Prüfung für die übrigen Lehrtexte: Hörtipps, Hörmerkmale, Eselsbrücken und Alltags-Ohr.
- Die meisten Texte stimmten. Rund 40 Stellen waren falsch, ungenau oder versprachen etwas anderes, als die Übung abfragt.
- Ein echter Fehler steckte in der Einheit „Tempo ganz genau“: Ihr Lernheft versprach „zwei BPM Unterschied“, die Einheit nutzte aber dieselbe Stufe wie das Ende von „Tempo schätzen“ (zwei Metronomstufen, etwa ±5 %). Sie war also nicht genauer als die Einheit davor.

**Entscheidung:**

- Fachlich falsch, jetzt richtig:
  - Ein reines Intervall wird einen Halbton tiefer vermindert, nicht klein.
  - Die große Septime liegt einen Halbton unter der Oktave des Grundtons, nicht unter dem Grundton (Akkorde, Nach Gehör).
  - Terz und Septime heißen im Jazz Guide Tones. „Leittöne“ war mit dem Leitton der Tonart verwechselbar.
  - Die Sechzehnteltriole teilt eine Achtel in drei Teile, nicht eine Zählzeit in sechs.
  - Harter Swing (3:1) ist genau punktiert, nicht „fast“.
  - Melodien in Moll nutzen harmonisches Moll: Terz und Sexte liegen tiefer, die Septime bleibt als Leitton erhöht.
  - Im 6/8-Takt tickt das Metronom die zwei großen Schläge, nicht die Viertel.
  - Die modulierenden Melodien enden in der Tonart der Dominante. Das ist eine Modulation, keine Ausweichung (Melodiediktat, Singen).
  - Die übermäßige Sekunde f–gis heißt so und ist so groß wie eine kleine Terz.
  - Die Wechselnote kehrt zu dem Ton zurück, von dem sie kam.
  - Lauter wirkt ein hoher Ton eher höher, ein tiefer eher tiefer, nicht jeder Ton höher.
  - Am Schluss einer Basslinie steht der Sprung von 5 zu 1, der Bass eines Ganzschlusses.
- Passend zur Übung:
  - „Akkorde auf allen Tasten“ (Absolutes Gehör): Die Knöpfe heißen Cis, Es, Fis, Gis und B. Das Lernheft sagt jetzt, dass man für Des-Dur Cis tippt und für As-Dur Gis. Die Verwechslungen nennen dieselben Namen.
  - „Stufen und Funktionen in Moll“ nennt alle sieben Stufen, auch ii° (h vermindert), und sagt, dass die Einheit sie nicht abfragt.
  - Die Antworten zu Zwischendominanten nennen das Ziel immer, z. B. (D⁷)[Sp]. In der Funktionstheorie stehen eckige Klammern aber nur, wenn das Ziel ausbleibt. Das Lernheft sagt jetzt beides, statt die Schreibweise der App als allgemeine Regel auszugeben.
  - „Dreimal hören“ im Akkorddiktat-Meilenstein heißt jetzt „dreimal wiederholen“, wie es die Wiederholungsgrenze zählt.
  - Die Tonstufen-Einheit „Alle chromatischen Stufen“ nennt die Silben, die wirklich vorkommen: ra, me, fi, le und te.
- Genauer formuliert: Blue Notes (die ♭3 ist eine davon), iii als einer der seltensten Akkorde, add9 gegen 9, Mixolydisch ♭6, die Merkhilfe für F-Dur bei den b-Tonarten, Silben „A-na-nas“, Tonnamen groß (C°, C-Dur-Pentatonik), „äolisch“.
- „Tempo ganz genau“ bekommt eine eigene, dritte Stufe `exact`: Die fünf Antworten sind benachbarte Metronomzahlen, etwa 4 % auseinander (bei 120 BPM z. B. 112, 116, 120, 126, 132). Das entspricht etwa ±2 %. Lernheft, Kurzbeschreibung und KURSE.md sagen das jetzt so. Unbekannte Werte für `precision` fallen wie bisher auf grob zurück.
- Hörmerkmale, Hörtipps und Alltags-Ohr:
  - Der Trugschluss in Moll landet auf der VI, einem Durakkord. Das Hörmerkmal sagte für beide Tongeschlechter „kommt ein Mollakkord“ und widersprach damit dem Lernheft „Schlüsse in Moll“. Es richtet sich jetzt nach der Karte: in Dur „ein Mollakkord, die vi“, in Moll „ein Durakkord, die VI“.
  - Harter Swing ist auch im Hörmerkmal „3 : 1 wie punktiert“. Der Dominantseptakkord „will sich auflösen“ statt „zieht zum Grundton“ (er zieht zur Tonika, nicht zu seinem eigenen Grundton).
  - Hörtipp Chromatik: „Sing den Grundton mit, wo er nicht passt, wird es chromatisch“ führte in die Irre, denn auch V, ii und iii enthalten den Grundton nicht. Jetzt: Ein ♯ zieht meist weiter zu einem Ziel (Zwischendominante), ein ♭ färbt dunkler wie Moll (iv, ♭VI, ♭VII).
  - Hörtipp Modulation: Nicht jede neue Tonart bringt einen neuen Leitton (zur Subdominante kommt ein ♭ dazu). Jetzt: Ein Ton, der nicht in die alte Tonart passt, kündigt die neue an, oft als ihr Leitton.
  - Hörtipp Vorzeichen: F-Dur mit einem B als Ausnahme von „das vorletzte B“.
  - Alltags-Ohr „Hänschen klein“: Die erste Zeile endet offen auf der 5, erst die zweite landet auf dem Grundton. Der Text behauptete, schon die erste lande auf der 1.
  - Alltags-Ohr „Alle meine Entchen“: zweimal Ganzton, dann ein Halbton (statt „steigt in großen Sekunden“).
  - Geprüft und richtig: alle Eselsbrücken (auch der Tritonus am Anfang der Simpsons-Titelmelodie), das Martinshorn als reine Quarte, Taktgruppen, Pegel-, EQ- und Hallbeschreibungen.
- Der Kommentar in `rhythm.tempo`, Teilpunkte zählten nur für die Statistik, war veraltet: Seit der Bewertungsregel „richtig ist voll richtig, knapp daneben gibt Teilpunkte“ zählen sie zum Ergebnis. Er sagt das jetzt.

**Bewusst nicht:**

- Die Texte, die den Lernenden als Schlagzeuger ansprechen, bleiben. Sie sind gewollt.
- „Tempo ganz genau“ bleibt bei der Meisterschafts-Grenze (85 % je Lektion, 90 % im Meilenstein). Eine Simulation mit gestreutem Schätzfehler zeigt, dass das schaffbar bleibt, weil eine Stufe daneben noch etwa 0,84 Punkte bringt: Bei ±3 % Schätzfehler besteht man den Meilenstein in etwa 86 % der Versuche (fein: 93 %), bei ±2 % fast immer. Laut Studien schätzen geübte Musiker Tempi auf wenige Prozent genau. Die Einheit liegt damit an der oberen Grenze, ist aber erreichbar.
- Der Charakter-Tipp zu Des-Dur im Absoluten Gehör bleibt: Er beschreibt den Klang, nicht den Knopf.
- Die Funktionsbezeichnungen (ZD) und die Antwortknöpfe bleiben unverändert. Nur die Lernhefte wurden angepasst.

**Prüfung:**

- Jede geänderte Aussage gegen Code und Daten geprüft: Wiederholungsgrenze (`milestoneReplays`), Antwortknöpfe (kanonische Tonnamen), Moll im Melodie-Generator (harmonisch), 6/8-Puls (Gruppenanfänge), Swing-Anteil 0,75, Silben der Solmisation, Teilpunkte der Tempo-Bewertung.
- Unit-Tests (3 neu, 2 erweitert): Alle drei Stufen liefern fünf Leiterwerte im richtigen Abstand, jede Metronomstufe ist 3–6 % schneller als die vorige, eine Stufe daneben bringt mehr Teilpunkte als zwei Stufen daneben, unbekannte Genauigkeit wird grob. Jede Schlussart hat in Dur und Moll ein Hörmerkmal, der Trugschluss nennt in Dur den Moll-, in Moll den Durakkord.
- `npm run check`: Typen, Lint, Format, 2787 Unit-Tests in 139 Dateien, 80 Audio-Tests im Browser und Build grün.

### D-176 · 27.12.2026 · Heraushören: Tonart und Akkord zu den gefundenen Tönen

**Anlass:**
Beim Heraushören eigener Aufnahmen fand man Töne auf der Klaviatur, musste aber selbst überlegen, in welcher Tonart sie liegen und wie der Akkord heißt. Gerade am Anfang ist das schwer. Eine zweite Meinung hilft dort am meisten: Sie bestätigt, was man gehört hat, oder zeigt, welcher Ton nicht passt.

**Entscheidung:**

- Neue Theorie-Funktionen in `src/theory/identify.ts`, ohne Oberfläche:
  - `identifyChord` erkennt alle 28 Akkordtypen aus ihren Tonklassen, egal in welcher Oktave die Töne liegen. Umkehrungen heißen „C/E“. Bei Septakkorden und Erweiterungen darf die Quinte fehlen, so greift man sie oft. Mehrdeutige Klänge entscheidet eine feste Reihenfolge: vollständig vor „ohne Quinte“, Grundton im Bass vor Umkehrung, Dreiklang vor Septakkord vor Erweiterung. Darum heißt a–c–e–g mit a im Bass Am7, mit c im Bass C6. Die Töne werden im Akkord geschrieben (Des-Dur: des–f–as).
  - `intervalBetween` benennt zwei Töne bis zur Oktave.
  - `keysForNotes` nennt ab drei verschiedenen Tonklassen alle Dur-Tonarten mit ihrer parallelen Molltonart, die alle Töne enthalten. Zuerst stehen die, deren Tonika-Dreiklang am häufigsten unter den Tönen vorkommt, dann die mit weniger Vorzeichen. Passt keine, folgen Molltonarten mit erhöhter 6. oder 7. Stufe, aber nur, wenn der Leitton wirklich gespielt wurde. Sonst passt Moll zu fast allem. Ab vier Tönen nennt Ohrwerk zuletzt Tonarten, die bis auf einen Ton passen.
  - Jede Auswahl aus drei Tönen passt zu mindestens einer Tonart (per Test belegt). Darum gibt es „fast“ erst ab vier Tönen.
- Auf der Heraushör-Seite unter „Töne suchen“:
  - Unter den gespielten Tönen steht „Tonart: C-Dur oder a-Moll“, höchstens drei Vorschläge, dann „und 2 weitere“. Dazu der Hinweis, den Grundton zu suchen, der in der Aufnahme nach Zuhause klingt. Welcher Ton das Zentrum ist, kann die Klaviatur nicht wissen. Das entscheidet das Ohr, und genau das übt der Hinweis.
  - Gleichzeitig gegriffene Töne (MIDI-Keyboard oder mehrere Finger) benennt sie: „Gegriffen: C/E · C-Dur, E im Bass“. Der Akkord bleibt nach dem Loslassen stehen.
  - Neuer Modus „Akkord bauen“: Jeder Tipp sammelt einen Ton, markiert wie Akkordtöne mit Farbe und Punkt. Ein zweiter Tipp nimmt ihn wieder heraus. Darunter stehen das Symbol, der Name in Worten und die Töne von unten nach oben. „Zusammen“ und „Nacheinander“ spielen den Akkord vor, „In die Notizen“ übernimmt „C/E (e¹ g¹ c²)“.
  - Ohne erkannten Akkord bleibt die Anzeige ehrlich: Zwei Töne nennen ihr Intervall, sonst steht „Kein bekannter Akkord“. Die Töne gehen trotzdem in die Notizen.
- Akkordnamen in Worten lesen sich jetzt wie in deutschen Harmonielehren: „C-Dur mit None“, „d-Moll-Septakkord“, „Dominantseptakkord auf G“, „verminderter Dreiklang auf H“, „G mit Quartvorhalt“. Vorher hieß es „C Dur mit None“, „D Moll-Septakkord“, „G Dominantseptakkord“.

**Bewusst nicht:**

- Keine Tonarterkennung aus der Aufnahme selbst. Sie wäre unsicher und nähme einem das Heraushören ab. Ohrwerk wertet nur aus, was man selbst gefunden hat.
- Kein „sicherer“ Grundton: Dieselben Töne passen zu Dur und zur parallelen Molltonart. Entscheiden kann nur das Ohr.
- Kirchentonarten stehen nicht eigens da. Dorisch auf A liegt in G-Dur, das reicht zum Weiterhören.
- Suchtöne zählen mit. Wer beim Suchen danebengreift, leert die Liste, und der Hinweis bei „keine Tonart“ sagt das. Einzelne Töne zu löschen hätte bis zu 16 kleine Knöpfe gebraucht.

**Prüfung:**

- Unit-Tests: 18 für die Erkennung, darunter alle 28 Akkordtypen in Grundstellung auf drei Grundtönen, jede Umkehrung mit genau den gespielten Tönen und dem richtigen Bass, Septakkorde ohne Quinte, Tonarten mit Rangfolge, Leitton, „fast“ und jede Auswahl aus drei Tönen. Dazu 10 für die angezeigten Texte und 9 neue Erwartungen an die Akkordnamen in Worten.
- Browser-Tests in Mac- und iPhone-Größe: Tonart nach fünf Tönen, Akkord bauen mit Herausnehmen, Vorspielen und Notizen, axe ohne Befund. Ein Akkord vom Test-MIDI-Keyboard erscheint als „Gegriffen: C/E“.
- Bildschirmfotos angesehen: iPhone (430 px, dunkel und hell) und Mac.
- `npm run check`: Typen, Lint, Format, 2815 Unit-Tests in 141 Dateien, 80 Audio-Tests im Browser und Build grün.

### D-177 · 27.12.2026 · Heraushören: Tonart der Aufnahme festlegen

**Anlass:**
D-176 nennt passende Tonarten, aber jede Stelle fing wieder bei null an. Wer die Tonart gefunden hatte, musste sie sich merken und jeden weiteren Ton im Kopf in eine Stufe übersetzen. Gerade die Stufen tragen aber beim Nachspielen nach Gehör (Kurse Tonstufen und Nach Gehör spielen).

**Entscheidung:**

- Ganz unten in der Karte „Töne suchen“ steht die Auswahl „Tonart der Aufnahme“. Sie beginnt mit „Noch offen“. Unter „Passt zu deinen Tönen“ folgen die Tonarten aus der Zeile darüber, danach alle 12 Dur- und 12 Molltonarten. Die Auswahl steht ganz unten, damit die Klaviatur am iPhone ohne Scrollen erreichbar bleibt (D-161).
- Die Tonart gehört zur Aufnahme: neues Feld `key` in `recordings`, ohne neue Datenbankversion. Beim Lesen zählt nur eine der 24 Tonarten der Auswahl, alles andere gilt als „noch offen“. Die Liste der Aufnahmen zeigt die Tonart neben Länge und Größe.
- Mit festgelegter Tonart:
  - Die Klaviatur tönt die Tasten der Tonleiter, den Grundton kräftiger, wie beim Improvisieren. In Moll ist das die natürliche Molltonleiter. Leitton und erhöhte 6 zeigen sich in den Stufen, sonst wären 9 von 12 Tasten getönt. Screenreader hören „in der Tonart“ und „Grundton“.
  - Unter „Gespielt“ stehen statt der Vorschläge die Stufen: „Stufen in C-Dur: 1 2 3 4 7“. Die Zahlen folgen dem Kurs Tonstufen: Chromatische Töne heißen ♭2, ♭3, ♯4, ♭6 und ♭7, auch in Moll, gemessen an Dur.
  - Töne und Akkorde heißen so, wie die Tonart sie schreibt. In cis-Moll ist gis–c–dis „Gis“ mit his, nicht „As“. Ergäbe die Stufe ein Doppel-B (♭6 in Des-Dur wäre heses), gilt die einfache Schreibweise „A“, wie über Noten üblich. Für Screenreader heißen auch die Tasten so. Sichtbar bleiben die C-Tasten zur Orientierung immer „c“. Dafür hat die Klaviatur jetzt `spokenLabelFor`.
  - Akkorde bekommen ihre Stufe: „Stufe V⁷ in G-Dur“, „Stufe ♭VII in C-Dur“, „Stufe I⁶ in C-Dur“ für die Umkehrung. Die Stufe richtet sich immer nach der Stufen-Schreibweise. A-Dur in Des-Dur ist also ♭VI, auch wenn der Akkord „A“ heißt.
  - In die Notizen gehen Töne mit ihren Stufen, „e¹ gis¹ h¹ (1 3 5)“, und Akkorde mit Stufe, „C/E · I⁶ (e¹ g¹ c²)“.

**Bewusst nicht:**

- Keine Kirchentonarten in der Auswahl. Dorisch auf D liegt in C-Dur, und die Stufen bleiben dort lesbar. Mit 24 Einträgen bleibt die Auswahl kurz.
- Keine Tonart je Abschnitt. Modulationen innerhalb einer Aufnahme sind selten. Dann stellt man die Auswahl um.
- Ohrwerk wählt die Tonart nie selbst, auch wenn nur ein Vorschlag passt. Den Grundton entscheidet das Ohr (D-176). Ohne festgelegte Tonart bleibt alles wie bisher.

**Prüfung:**

- Unit-Tests: 8 neue für Speichern und Prüfen der Tonart, die Auswahl (Vorschläge zuerst, dis-Moll wird es-Moll), Stufen, Schreibweise ohne Doppel-B und Akkordstufen (I⁶, V in cis-Moll, ♭VII, V⁷, ii°, ♭VI in Des-Dur).
- Browser-Test in Mac- und iPhone-Größe: Vorschläge in der Auswahl, Tonart wählen, Grundton, Tonleiter und Namen fremder Töne für Screenreader, Stufenzeile, Akkordstufe, axe ohne Befund. Nach dem Neuladen ist die Tonart noch gewählt und steht in der Liste. In a-Moll ist g getönt und gis nicht, „Noch offen“ nimmt die Tönung weg.
- Bildschirmfotos angesehen: iPhone (430 px, dunkel und hell) und Mac.
- `npm run check`: Typen, Lint, Format, 2823 Unit-Tests in 141 Dateien, 80 Audio-Tests im Browser und Build grün.

### D-178 · 27.12.2026 · Heraushören: Grundton halten und Kadenz zur Tonart

**Anlass:**
Ob eine Tonart wirklich stimmt, entscheidet das Ohr (D-176). Bisher half dabei nur der Hinweis, den Grundton selbst dazuzuspielen. Mit zwei Händen am Spieler oder am iPhone unterwegs ist das umständlich. Und nach einer Pause hat man die Tonart oft nicht mehr im Ohr.

**Entscheidung:**

- Ist eine Tonart festgelegt (D-177), stehen neben der Auswahl zwei Knöpfe:
  - „Grundton halten“ legt Grundton und Quinte als leise Fläche unter die Aufnahme. Der Grundton liegt tief zwischen G und Fis, damit er die Melodie nicht verdeckt. Die Quinte passt zu Dur und Moll. Der Knopf heißt dann „Grundton aus“. Der Halteton folgt einer neuen Tonart sofort. Er endet bei „Noch offen“, beim Verlassen der Seite und bei „Alles stoppen“.
  - „Kadenz“ spielt einmal I – IV – V – I, in Moll i – iv – V – i mit Leitton. Die Lage wechselt wie in den Kursen.
- Darunter steht, woran man es hört: Passt die Tonart, klingt der Grundton ruhig und nach Zuhause, sonst reibt er sich an der Musik. Der Hinweis bei den Tonart-Vorschlägen verweist jetzt auf diesen Weg.
- Beide Knöpfe zählen als Übung (ehrliche Übungszeit), der Halteton selbst nicht.

**Bewusst nicht:**

- Kein eigener Lautstärkeregler für den Halteton. Er ist bewusst leise. Die Aufnahme regelt man am Gerät, mehr Regler machen die Karte voller.
- Kein Halteton ohne festgelegte Tonart. Wer eine Tonart prüfen will, wählt sie kurz aus und stellt sie notfalls wieder zurück.
- Die Kadenz hält die Aufnahme nicht an. Wer sie in Ruhe hören will, pausiert selbst. So bleibt die Kadenz auch bei laufender Schleife nutzbar.

**Prüfung:**

- Unit-Tests: Lage des Haltetons für alle 24 Tonarten und die Kadenz in allen 24 Tonarten (Bass auf 1, 4, 5, 1, Dominante mit Leitton, Tonika-Terz nach Geschlecht). In e-Moll bleibt die Kadenz bei 20 Würfen bis auf den Leitton in der Tonleiter.
- Browser-Test in Mac- und iPhone-Größe: Kadenz, Halteton an und aus, „Noch offen“ beendet ihn, danach startet er nicht von selbst wieder.
- Bildschirmfotos angesehen: iPhone (430 px) und Mac.
- `npm run check`: Typen, Lint, Format, 2826 Unit-Tests in 142 Dateien, 80 Audio-Tests im Browser und Build grün.

### D-179 · 27.12.2026 · Heraushören: Tempo der Aufnahme mittippen

**Anlass:**
Zum Nachspielen und Üben mit Metronom braucht man das Tempo eines Stücks. Schätzen übt der Rhythmus-Kurs. Bei einer eigenen Aufnahme will man das Tempo aber genau wissen, und Mittippen fällt mit Rhythmusgefühl am leichtesten.

**Entscheidung:**

- Im Tempo-Bereich der Aufnahme steht „Im Takt tippen“, am Mac auch die Taste T. Ab vier Tipps steht dort „Tempo der Aufnahme: etwa 96 BPM“.
- Gerechnet wird mit dem Median der Abstände, so stört ein einzelner Ausrutscher kaum. Es zählen die letzten acht Tipps, so folgt das Tempo, wenn man nachbessert. Nach zwei Sekunden Pause beginnt das Zählen von vorn; ein Anlauf mit weniger als vier Tipps verfällt dann, und die Anzeige zeigt wieder das gemessene Tempo. Weichen Abstände mehr als 12 % ab, sagt ein Hinweis, dass weiteres Tippen hilft. Gültig sind 30 bis 300 Schläge pro Minute.
- Getippt bei langsamerem Abspielen zählt das Original: Bei 75 % getippte 72 BPM sind 96 BPM. Läuft die Aufnahme langsamer, steht das hörbare Tempo dabei („bei 75 % etwa 72“).
- Der Anschlag zählt, nicht das Loslassen: Der Knopf reagiert auf das Herunterdrücken. Tastatur und Screenreader lösen ihn wie gewohnt aus. Doppeltippen zoomt am iPhone nicht.
- Das Tempo gehört zur Aufnahme (Feld `bpm`, ohne neue Datenbankversion, beim Lesen geprüft) und steht in der Liste neben Tonart, Länge und Größe. Mittippen zählt als Übung.

**Bewusst nicht:**

- Keine automatische Tempoerkennung aus der Datei: unsicher bei freiem Spiel, und Mittippen übt das Hören.
- Kein Metronom zur Aufnahme. Live gespielte Musik schwankt, ein starrer Klick liefe nach wenigen Takten auseinander.
- Keine Taktart. Ob man Viertel oder Halbe tippt, entscheidet man selbst, BPM gilt für das Getippte.

**Prüfung:**

- Unit-Tests: Tempo ab vier Tipps, Ausrutscher und ungleichmäßiges Tippen, Neubeginn nach Pause und bei rückwärts laufender Uhr, Fenster der letzten acht Tipps, unmögliche Tempi, Rückrechnung aufs Original, Prüfen gespeicherter Werte.
- Browser-Test in Mac- und iPhone-Größe: Zähler bis zum Tempo, Tempo im plausiblen Bereich, bei 50 % das hörbare Tempo, Taste T mit Neubeginn nach Pause, verfallener Anlauf zeigt wieder das Tempo, gemerkt nach dem Neuladen und in der Liste.
- Bildschirmfotos angesehen: iPhone (430 px, dunkel und hell) und Mac.

### D-180 · 01.01.2027 · Apple-Stil mit Sand: weg vom KI-Look

**Anlass:**
Das Design gefiel, wirkte aber „nach KI“, und zwar durch alles zusammen: die eigene Schrift, Rahmen um fast jeden Knopf, das Lampenlicht, viele gleich gebaute Kästen. Ein erster Versuch mit eckigeren Knöpfen wirkte schlimmer und wurde zurückgenommen. Danach gab es Entwürfe zum Auswählen. Ein Entwurf nach Apples Gestaltungsregeln (Human Interface Guidelines) gefiel besser, der Sand der Klangfiguren sollte aber bleiben. Gewählt wurde „Apple-Stil mit Sand“ in Grün, mit „Start“ als Titel der Startseite.

**Entscheidung:**

- **Schrift:** die Systemschrift. iPhone, iPad und Mac zeigen SF Pro über `-apple-system`; sie wird nicht mitgeliefert. Andere Geräte bekommen Inter (OFL) mit optischer Größe, die SF am nächsten kommt. Vorab speichert der Service Worker die Teile von Inter, deren Zeichen die App zeigt: Latein, die Extra-Zeichen (Hoch- und Tiefzahlen wie in V⁷ oder I⁶₄, Pfeile), Griechisch (Δ für maj7) und Vietnamesisch (Đ für die Doppeldominante), zusammen rund 280 KB. So läuft die App nach dem ersten Besuch auf jedem Gerät offline; auch Apple-Geräte laden diese Teile dafür einmal mit. Kyrillisch, Griechisch erweitert und Latein erweitert zeigt keine Seite; sie kämen erst beim ersten Abruf in den Speicher (`CacheFirst`, Speicher `ohrwerk-schrift`). Die Liste steht an einer Stelle (`src/ui/theme/fallback-font.ts`), und ein Unit-Test prüft jedes Zeichen im Quelltext dagegen. Schibsted Grotesk ist entfernt.
- **Textgrößen** nach Apples Textstilen mit Apples Laufweite, in Tailwinds Maßstab hinterlegt: Footnote 13, Subhead 15, Body 17, Title 3 20, Title 2 22, Title 1 28, Large Title 34 px. Die Wortbreiten, mit denen Titel eingepasst werden (`text-fit.ts`), sind für Inter Bold neu gemessen.
- **Aufbau wie eine iPhone-App:** großer fetter Seitentitel, auf Unterseiten darüber ein Zurück-Link in Messing. Gruppierte Listen auf Karten: Zeilen mit 22-px-Zeichen, Trennlinie (0,5 px) erst ab dem Zeichen, Pfeil in der dritten Textstufe. Schalter in iOS-Größe. Zweite Knöpfe, Chips, Segmente, Antworttasten und gedrückte Zeilen liegen als weiche, durchscheinende Füllung auf der Fläche statt mit Rahmen. Knöpfe bleiben rund.
- **Tab-Leiste:** eine schwebende Glaskapsel mit gefüllten Zeichen (fünf Pfade aus Phosphor Icons, MIT). Der gewählte Tab ist Messing auf einer weichen Linse, die beim Wechsel gleitet. Das Glas deckt zu 84 bis 86 %, so bleibt es auch ohne Unschärfe-Effekt lesbar.
- **Sand bleibt:** Dasselbe feine Korn wie im Grund liegt in gleicher Stärke auf allen Karten (`sand`, `--grain-soft`). Das Lampenlicht oben und der dunklere Boden sind weg.
- **Farben:** Die grüne Platte bleibt, dunkel wie hell. Karten sind eine Spur heller, die Schrift ist eine Spur klarer. Neue Tokens: `--fill`, `--fill-hover`, `--separator`, `--tertiary`, `--glass`, `--glass-edge`, `--glass-shadow`, `--lens`, `--grain-soft`. Messing ist die Tönung wie bei iOS: Handlung, Ort (gewählter Tab) und Fortschritt.
- **Flach:** Der Messingknopf hat keinen Schatten mehr, Antworttasten im Dunkeln auch nicht (im Hellen ein leichter Tastenschatten). Schatten gibt es nur noch für die Platte, das Glas, das Rückmeldeblatt und Dialoge. Eingabefelder und Auswahllisten behalten ihren Rand, weil er 3:1 Kontrast braucht.
- **Seitenrand:** am Handy fest 20 px wie die Ränder bei iOS, auch in den Zeilen der Klangbibliothek (12 px). Beides wächst mit großer Schrift nicht mit, damit lange Wörter Platz haben. Kopf der Lektion und Sprungleiste der Einstellungen reichen mit demselben Maß bis an den Bildschirmrand.
- **Startseite:** Sie heißt „Start“ wie ihr Tab. Die Überschrift „Willkommen bei Ohrwerk“ und der Einleitungssatz darunter entfallen. Neue Nutzer bekommen weiter „So lernst du hier“ aufgeklappt, und die Suche findet den Einleitungssatz weiterhin.

**Bewusst nicht:**

- Keine eckigen Knöpfe: Das wirkte schlimmer.
- SF Pro und SF Symbols werden nicht mitgeliefert. Apples Lizenz erlaubt das nicht; die Systemschrift kommt vom Gerät.
- Keine neue Bildwelt: Platte, Messing, Chladni-Figuren, Rückmeldung und Bewegungen bleiben. Neu sind nur Aufbau, Schrift und Oberflächen.
- Kein Nachbau von Apples Liquid Glass mit Lichtbrechung: Das kostet beim Scrollen Rechenzeit und ist auf dem dunklen Grund kaum zu sehen.

**Prüfung:**

- Bildschirmfotos aller 28 Seiten und einer ganzen Lektion (Frage, richtig, falsch mit Hilfen, Ende) auf dem iPhone (430 px) dunkel und hell sowie am Mac. Die Bilder hat der Nutzer vor dem Hochladen bekommen.
- Kontrasttest um die neuen Flächen erweitert (Messing und Schrift auf der Füllung über den Rückmeldeblättern), 102 Paare grün.
- Große Schrift (150 %) auf 320 und 390 px: Die Prüfung fand Wörter, die im neuen Stil ohne Trennstrich brachen, etwa „Einstellungen“ neben der Lupe, „Meilenstein“ im Kurspfad und Namen in der Klangbibliothek. Ursachen: Der Seitenrand wuchs mit der Schrift, der Suchknopf ist ohne negativen Rand breiter als eingerechnet, und Klangbibliothek und Schalter rechneten noch mit den alten Textgrößen. Alles behoben, die Prüfung ist wieder ohne Befund.
- Offline: Die Prüfung zeigte, dass die Ersatzschrift nach dem ersten Besuch noch nicht im Speicher lag, wenn sie vor dem Service Worker geladen wurde. Zuerst lag darum nur ihr lateinischer Teil vorab im Speicher. Die Prüfung auf GitHub fiel trotzdem durch, und die Veröffentlichung wurde übersprungen: Auf dem Prüfrechner hier ist Inter fest installiert, auf GitHub nicht. Dort holte die Startseite für den Pfeil im Installationshinweis den Extra-Teil, der ohne Netz fehlte. Jetzt liegen alle Teile vorab, deren Zeichen die App zeigt, und der Offline-Test läuft hier auch ohne installierte Inter.
- Nach dem Hochladen, auf dem iPhone gefunden: Der Karte „Weitermachen, wo du warst“ fehlte die Fläche. Sie erscheint nur nach einer unterbrochenen Lektion und war darum auf keinem Prüfbild. Jetzt ist sie eine Karte wie „Weiter lernen“. „Heute fürs Ohr“ und „Fortschritt sichern“ hatten noch die alte Titelgröße und lagen in einer Hülle; beide sind jetzt selbst Karten mit dem Titel der anderen. Ein Browser-Test vergleicht Fläche und Rundung dieser drei Blöcke mit dem Tagesziel.
- Danach alles grün: 2859 Unit-Tests, 80 Audio-Tests und der Build; 375 Browser-Tests in Mac- und iPhone-Größe (9 übersprungen wie bisher), zuletzt auch ohne installierte Inter wie auf GitHub; die Tiefenprüfung aller Seiten (hell und dunkel, hoch und quer, leer und mit Daten) mit normaler und mit 150 % Schrift.

### D-181 · 02.01.2027 · Bedienung wie eine iPhone-App

**Anlass:**
Nach dem Apple-Stil (D-180) sollte sich auch die Benutzung anfühlen, als hätte Apple die App gebaut, ohne viel am Aussehen zu ändern. Die Bestandsaufnahme fand vor allem Dinge, die man mit dem Finger merkt: Seiten blendeten über, statt sich zu schieben. Zurück stand eine Seite nicht verlässlich an der alten Stelle. Ein Tab vergaß, wo man in ihm war. Dialoge ließen sich nicht herunterziehen. Schnelles Doppeltippen konnte zoomen, langes Drücken markierte Text. Der erste Tipp auf eine Seite wartete aufs Nachladen. Die Leiste oben hatte noch die Farbe des alten Designs. Das Zurück des Browsers (Taste, Knopf, Maus) kam ganz ohne Übergang, weil React bei diesem Ereignis keinen startet.

**Entscheidung:**

- **Seitenwechsel wie in iOS** (`navigation.ts`, `index.css`): Am Handy schiebt sich eine tiefere Seite von rechts über die alte, die ein Stück nach links weicht und dunkler wird. Zurück ist es genau umgekehrt, 500 ms mit der Kurve von iOS: schnell los, lange weich aus. Lektionen und Übungen kommen als Blatt von unten über alles, auch über die Tab-Leiste, und gehen nach unten wieder weg. Ein anderer Tab steht sofort da. Jede Seite nimmt beim Schieben ihren Grund mit, das Sandkorn an der Stelle, an der es auf dem Schirm lag. Am Mac bleibt es beim kurzen Überblenden, und Titel und Abzeichen eines Kurses fliegen weiter in die Kursseite. Am Handy fliegen sie nicht mehr, weil dort die ganze Seite schiebt.
- **Zurück mit dem Browser:** Auch Zurück und Vor des Browsers bekommen ihren Übergang. Hat der Browser den Wechsel schon selbst gezeigt (Wischen vom linken Rand), folgt kein zweiter. Eine eingetippte Adresse oder ein Lesezeichen steht sofort da.
- **An dieselbe Stelle zurück:** Jeder Schritt im Verlauf merkt sich, wie weit die Seite gescrollt war. Zurück steht sie wieder dort, auch wenn ihr Inhalt erst nachlädt: Sie zieht höchstens 1,5 s lang nach und nie gegen den Finger. Neue Seiten beginnen oben. „‹ Alle Kurse“ und die anderen Zurück-Links gehen im Verlauf zurück, wenn die Seite davor genau ihr Ziel ist; ebenso das Beenden einer Lektion. So liegt der Kurs danach an seiner Stelle, und der Verlauf wächst nicht mit jedem Hin und Her. Kommt man mit einer neuen Auswahl auf dieselbe Seite zurück (andere Tonart im Liederbuch), bekommt der Schritt zurück sie mit.
- **Tabs wie in iOS:** Jeder Tab merkt sich seine letzte Seite und Stelle. Noch einmal auf den gewählten Tab tippen führt zu seiner ersten Seite, dort noch einmal nach oben.
- **Kleiner Titel beim Scrollen** (Handy und Tablet): Sobald der große Titel oben verschwunden ist, blendet eine matte Leiste mit dem Titel klein in der Mitte ein. Auf Unterseiten steht links der Zurück-Winkel mit dem Namen der Seite davor; fehlt der Platz, wird der Name gekürzt oder weggelassen. Antippen scrollt nach oben. Screenreader und Tab-Taste nutzen weiter den echten Titel und Zurück-Link. Sprungziele wie die Sprungleiste der Einstellungen landen nicht unter der Leiste.
- **Blätter zum Herunterziehen:** Am Handy hat jeder Dialog oben einen Griff. Vom Griff und vom Titel aus folgt das Blatt dem Finger, aus dem Inhalt heraus, wenn der ganz oben steht. Die Abdunklung hellt dabei auf. Kurz gezogen federt es zurück. Über 45 % seiner Höhe gezogen oder nach unten geschnippt schließt es und gleitet von dort weiter. Nach oben gibt es nur mit Widerstand nach, und beim Zurückfedern lässt es sich wieder greifen. Regler, Felder und alles mit eigener Geste behalten ihren Finger. Auch ohne Ziehen gleitet ein Blatt beim Schließen nach unten weg; am Mac blendet ein Dialog kurz aus.
- **Berührung:** Doppeltippen zoomt nicht mehr (zweimal „Nochmal hören“), Zoomen mit zwei Fingern geht weiter. Langes Drücken auf Knöpfe, Links, Tasten und Bilder markiert nichts und öffnet kein Menü. Am Rand federt die Seite nach, lädt aber nicht neu. Safari zeigt den Druckzustand von Knöpfen sofort.
- **Bedienelemente:** Der Knopf eines Schalters dehnt sich beim Drücken zur Mitte, beim Umschalten tickt es leicht (iPhone ab iOS 18, Android mit kurzer Vibration, abschaltbar wie alle Vibrationen). Die Auswahl eines Segments gleitet zur neuen Wahl.
- **Vorladen:** Sobald die App steht, laden die Seiten vor, die man mit einem Tipp erreicht: Tabs, Kurs, Lektion, Tagestraining, Lernheft, Suche und Liederbuch. Der erste Tipp beginnt dann sofort.
- **Leistenfarbe:** Die Leiste von Safari und die Statusleiste haben genau die Farbe des Grunds, hell wie dunkel (`THEME_COLORS` gleich `--canvas`, ein Test hält beides gleich).

**Bewusst nicht:**

- Keine eigene Wischgeste zum Zurückgehen. Safari hat seine eigene, und iOS bietet sie seit Version 12.2 auch in der installierten App an; zwei Gesten würden sich streiten. Die App sorgt nur dafür, dass danach kein zweiter Übergang folgt.
- Kein Neuladen durch Herunterziehen: Die App lädt sich nie selbst neu, Neues kommt über den Hinweis „Eine neue Version …“.
- Kein fester Navigationskopf wie in iOS: Der große Titel bleibt Teil der Seite (D-180), die kleine Leiste erscheint nur beim Scrollen.
- Keine Vibration bei jedem Tipp. Sie kommt beim Umschalten und bei den Rückmeldungen, wie in iOS.
- Bei reduzierter Bewegung schiebt und gleitet nichts: Seiten stehen sofort da, ein gezogenes Blatt springt an seinen Platz oder schließt sofort.

**Prüfung:**

- Unit-Tests: Art jedes Wechsels (vor, zurück, Tab, Blatt hoch und runter, Weiterleitung, eingetippte Adresse, Geste des Browsers), Tab-Gedächtnis und erneutes Tippen, Scrollstellen, Zurück-Links im Verlauf, neue Auswahl auf derselben Seite, Vorladen, Ziehen, Schnippen und Gummiband der Blätter, reduzierte Bewegung, Leistenfarbe gegen die Tokens.
- Browser-Tests in Mac- und iPhone-Größe (`e2e/feel.spec.ts`): vor und zurück mit Stelle im Verlauf und Scrollstelle, Lektion als Blatt hoch und runter, Tab-Gedächtnis, erneutes Tippen, kleiner Titel mit axe und Zurück-Winkel, ein Blatt mit echten Berührungen kurz gezogen, im Zurückfedern gegriffen und weit gezogen, der gleitende Segment-Knopf.
- Beim Prüfen gefunden und behoben: Nach einem Tonartwechsel in einem Lied-Werkzeug zeigte „Zurück zum Lied“ die Liedseite in der alten Tonart, weil der Schritt zurück die alte Adresse nahm; jetzt bekommt er die neue mit. Eine direkt geöffnete Adresse zeigte kurz noch die alte Seite; jetzt steht sie sofort da. Chrome setzte den Fokus im Blatt auf den scrollenden Inhalt und zeigte eine Messinglinie über die ganze Breite; jetzt liegt er auf dem ersten Bedienelement. Der Zurück-Name im kleinen Titel war zu früh gekürzt („Alle Kur…“); jetzt misst die Leiste den freien Platz. Ein kurz gezogenes Blatt federte bei reduzierter Bewegung noch animiert zurück.
- Danach alles grün: 2885 Unit-Tests, 80 Audio-Tests und der Build; 384 Browser-Tests in Mac- und iPhone-Größe ohne installierte Inter wie auf GitHub (12 übersprungen: die neun wie bisher und drei, die es nur am Handy gibt); die Tiefenprüfung aller Seiten (hell und dunkel, hoch und quer, leer und mit Daten) mit normaler und mit 150 % Schrift.

### D-182 · 02.01.2027 · Bedienung wie eine iPhone-App, Teil 2

**Anlass:**
Weiter mit dem Wunsch, dass sich die Benutzung anfühlt, als hätte Apple die App gebaut. Vier Dinge fehlten noch. Die installierte App fing nach einem Neustart immer auf der Startseite an, auch mitten in einem Kurs; iOS beendet Apps im Hintergrund oft schon nach kurzer Zeit. Seit iOS 26.5 tickt das iPhone nicht mehr, wenn eine Seite ihren Schalter per Skript umlegt: Die Vibration aus D-181 blieb dort stumm, und der Hinweis in den Einstellungen versprach zu viel. „Kontrast erhöhen“ aus den Bedienungshilfen von iPhone und Mac änderte nichts an der App. Und die große Überschrift blieb beim Herunterziehen am oberen Rand starr, während sie in den Apps von Apple ein wenig mitwächst.

**Entscheidung:**

- **Weiter, wo man war** (`relaunch.ts`, `navigation.ts`): Die installierte App merkt sich beim Verlassen die offene Seite, die Scrollstelle und das Gedächtnis der Tabs. Öffnet man sie innerhalb von 30 Minuten wieder vom Home-Bildschirm, steht sie dort, und die Seite zieht die Stelle nach, während sie lädt (höchstens 5 s). Lektionen und Übungen zählen nicht: Dort bietet die Startseite wie bisher „Weitermachen, wo du warst“ an (D-163). Im Browser-Tab und mit einer Adresse, die schon eine Seite nennt, bleibt alles wie bisher. Die gespeicherte Stelle wird streng geprüft (nur Seiten der App, keine fremden Adressen, kein Datum aus der Zukunft) und bei Fehlern still verworfen.
- **Ticks am iPhone** (`haptics.ts`, `TapTick.tsx`, `Switch.tsx`): Die Schalter der App sind jetzt echte Kontrollkästchen, die Safari als Schalter von iOS behandelt; sie ticken beim Umschalten von selbst. Über jeder Antwort und über „Prüfen“ liegt am iPhone eine unsichtbare Tick-Fläche. Der Finger trifft sie; ist die Antwort richtig, zeigt sie in diesem Moment auf einen versteckten Schalter, und der Browser legt ihn für den Finger um. So tickt es auch ab iOS 26.5. Falsch tickt dort nicht, das sagen Farbe, Symbol, Text und Klang. Ältere iPhones (iOS 18 bis 26.4) behalten ihr Muster aus D-181: Die übrigen Ticks gehen wie bisher per Skript, falsch tickt also zweimal und eine Serie dreimal; ab 26.5 bleiben diese Skript-Ticks einfach still. Mit „Vibration“ aus sind die Schalter stille Kästchen, und die Flächen tun nichts. Android vibriert wie bisher.
- **Kontrast erhöhen** (`tokens.css`): Mit „Kontrast erhöhen“ (iPhone und Mac) werden Nebentexte, Trennlinien, Pfeile, Ränder und Füllungen kräftiger. Messing, Grün und Zinnober werden im Hellen dunkler und im Dunkeln heller, die Leisten deckend statt Glas, das Korn leiser. Texte erreichen dann 7:1. „Transparenz reduzieren“ macht die Leisten deckend, wo der Browser es meldet (Chrome und Edge; Safari meldet es bisher nicht).
- **Die Überschrift wächst beim Herunterziehen** (`compact-title.ts`): Zieht man eine Seite oben weiter, wächst die große Überschrift vom linken Rand aus mit, erst deutlich, dann immer zögerlicher, höchstens auf 110 %. Nur am Handy und Tablet und nicht bei reduzierter Bewegung.
- **Hinweis zur Vibration richtiggestellt:** „Am iPhone (ab iOS 18) tickt es beim Umschalten und bei richtigen Antworten.“ statt „Auf dem iPhone ab iOS 18.“, weil seit iOS 26.5 nicht mehr jede Rückmeldung tickt.

**Bewusst nicht:**

- Keine Stelle mitten in einer Lektion wiederherstellen: Eine halbe Frage nach einer Stunde verwirrt eher. Dafür gibt es „Weitermachen“.
- Kein Tick vom Finger bei falsch: Ein einzelner Tick fühlt sich an wie „eingerastet“, und mehrere Ticks hintereinander erlaubt iOS ab 26.5 nicht mehr.
- Keine Tick-Fläche auf den Klaviertasten: Sie reagieren schon beim Aufsetzen des Fingers, nicht erst beim Loslassen, und jede richtige Taste zu ticken wäre zu viel.
- Keine eigene Farbwelt für „Kontrast erhöhen“: Es bleibt die Welt aus D-180, nur deutlicher.

**Prüfung:**

- Unit-Tests: gespeicherte Stelle (gültig, zu alt, verstellte Uhr, fremde Adressen, kaputte Daten, einzelne Tabs), Start nur in der installierten App und ohne eigene Adresse, Speichern beim Verlassen, nicht in Lektionen. Tick-Fläche: Der Finger tickt nur bei richtig und bei einer Serie, nur mit „Vibration“ an und ohne zweiten Tick per Skript; die übrigen Ticks eines Musters kommen wie bisher per Skript; danach zeigt die Fläche wieder ins Leere, und sie bleibt in der Seite, wenn der Knopf verschwindet. Schalter als echtes Kontrollkästchen mit und ohne `switch`. Alle Kontrastpaare auch mit „Kontrast erhöhen“, dort strenger (7:1 für Text, 3:1 für Trennlinien und Pfeile), kräftiger als ohne, Leisten deckend. Das Wachsen der Überschrift.
- Browser-Tests (`e2e/feel.spec.ts`): Am iPhone (Safari ohne Vibration API) legt bei einer richtigen Antwort der Finger den Schalter um, bei einer falschen nicht, ebenso mit „Prüfen“ in „Grundton im Lied“. Schalter ticken nur mit „Vibration“ an. Die installierte App startet nach dem Neustart im Kurs an derselben Scrollstelle, im Browser-Tab vorne. Die Überschrift wächst beim Herunterziehen und bleibt bei reduzierter Bewegung ruhig. Die übrigen Tests lesen Schalter jetzt über ihren echten Zustand.
- Beim Prüfen gefunden und behoben: Nach einer richtigen Antwort baute React die Antwortknöpfe noch im selben Klick um, bevor der Browser das Antippen an den Schalter weiterreichte. Die entfernte Tick-Fläche fand ihren Schalter nicht mehr, und es tickte nicht; jetzt bleibt sie bis zum Ende des Klicks in der Seite. Ein gesperrter Schalter hätte beim Drücken seinen Knopf verschoben.
- Danach alles grün: 3039 Unit-Tests, 80 Audio-Tests und der Build; 392 Browser-Tests in Mac- und iPhone-Größe ohne installierte Inter wie auf GitHub (16 übersprungen: die neun wie bisher und sieben, die es nur am Handy gibt); die Tiefenprüfung aller Seiten (hell und dunkel, hoch und quer, leer und mit Daten) mit normaler und mit 150 % Schrift.

### D-183 · 02.01.2027 · Textgröße wie am iPhone

**Anlass:**
Die Apps von Apple folgen der Textgröße, die man am iPhone einstellt (Anzeige & Helligkeit → Textgröße, in den Bedienungshilfen „Größerer Text“). Ohrwerk kannte nur seine eigene Einstellung „Textgröße“: Wer am iPhone größere Schrift gewählt hat, bekam in Ohrwerk trotzdem die Standardgröße.

**Entscheidung:**

- Am iPhone und iPad misst Ohrwerk die Textgröße des Systems an der Systemschrift von Safari (`-apple-system-body`, 17 px bei der Standardgröße) und nimmt sie mit: eigene Einstellung mal Textgröße des iPhones, zusammen höchstens 150 %, dem geprüften Bereich (D-151). Eine kleinere Systemschrift macht die App nie kleiner als bisher (`system-text.ts`).
- Gemessen wird an einer unsichtbaren Sonde, schon vor dem ersten Zeichnen im Kopf von `index.html` (kein Sprung beim Start) und wieder, wenn die App sichtbar wird oder die Sonde ihre Größe ändert.
- Der Regler „Textgröße“ bleibt, wie er ist, und wirkt zusätzlich. Vergrößert das iPhone mit, steht darunter: „Vergrößert alle Texte und Bedienelemente, zusätzlich zur Textgröße deines iPhones. Zusammen gerade 124 %.“ Bei normaler iPhone-Schrift bleibt der bisherige Hinweis.
- Akkordsymbole im Notenbild wachsen mit der wirksamen Größe.
- Am Mac und in anderen Browsern bleibt alles, wie es war: Dort fehlt die Systemschrift, oder sie meint etwas anderes (am Mac 13 px).

**Bewusst nicht:**

- Kein eigener Schalter „Wie am iPhone“: Bei normaler iPhone-Schrift ändert sich nichts, und wer größere Schrift eingestellt hat, will sie überall.
- Nicht kleiner als 100 %: Dafür ist die App weder gebaut noch geprüft.
- Nicht über 150 %, auch bei den ganz großen Stufen der Bedienungshilfen: Bis dahin ist jede Seite geprüft.

**Prüfung:**

- Unit-Tests: Faktor aus der gemessenen Größe, Zusammenrechnen mit beiden Grenzen, Messung nur auf iPhone und iPad mit Systemschrift (nicht am Mac, nicht in anderen Browsern), eine einzige Sonde, neue Messung beim Zurückkehren in die App und keine mehr nach dem Abmelden.
- Browser-Test (`e2e/feel.spec.ts`) mit nachgestelltem Safari: 21 px Systemschrift geben 124 % schon vor dem ersten Bild, der Hinweis erscheint, der Regler wirkt zusätzlich bis 150 %, die Standardgröße und eine kleinere Schrift lassen alles wie bisher.
- Danach alles grün: 3044 Unit-Tests, 80 Audio-Tests und der Build; 393 Browser-Tests in Mac- und iPhone-Größe ohne installierte Inter wie auf GitHub (17 übersprungen: die neun wie bisher und acht, die es nur am Handy gibt); die Tiefenprüfung über alle Seiten mit normaler und mit 150 % Schrift.

### D-184 · 02.01.2027 · Bildschirm bleibt an, solange geübt wird

**Anlass:**
Sperrt das iPhone den Bildschirm, verstummt eine Web-App: Begleitung, liegender Ton, Metronom und Mikrofon brechen ab, wo eine App aus dem App Store weiterspielen dürfte. Bisher hielten nur Lektionen (die ganze Zeit), „Nebenbei hören“ und der Spieler im Heraushören den Bildschirm an. Beim Singen im Liederbuch, beim Improvisieren, beim Echo, in den Lied-Werkzeugen, im Sound-Check und beim Stimmumfang ging er nach der Automatischen Sperre aus, mitten im Klang. Umgekehrt blieb er in einer Lektion auch dann an, wenn das iPhone längst unbeachtet dalag.

**Entscheidung:**

- Eine Stelle für die ganze App (`keep-awake.ts`, im Layout). Der Bildschirm bleibt an:
  - solange etwas klingt oder gesungen wird, auf jeder Seite. Abspielpläne, liegende Töne, Metronom und A/B-Vergleiche meldet die Audio-Engine selbst (`isSounding`, `activity.ts`). Hört das Mikrofon einen Ton, zählt das noch 20 Sekunden lang. „Nebenbei hören“ und der Aufnahmespieler halten fest, solange sie laufen.
  - in Übungen, also auf allen Seiten im Fokus-Layout (Lektion, Tagestraining, Prüfung, Lied-Werkzeuge, Improvisieren, Echo, Heraushören), bis drei Minuten nach der letzten Berührung, Taste oder dem letzten Klang.
- Danach gibt die App den Bildschirm frei, und das iPhone sperrt nach seiner eigenen Einstellung. Apple rät, die Sperre nur so lange zu verhindern, wie es nötig ist.
- Zurück in der App oder nach einer abgelehnten Anfrage (etwa im Stromsparmodus) fragt die App noch einmal, spätestens bei der nächsten Berührung.
- Am Mac gilt dasselbe für den Ruhezustand des Displays.

**Bewusst nicht:**

- Kein Schalter in den Einstellungen: Die Automatische Sperre des iPhones bleibt die eine Stelle dafür. Die App überbrückt nur, was sonst abbräche.
- Ein offenes Mikrofon allein hält den Bildschirm nicht an: Auf Gesangsseiten ist es für die Live-Anzeige immer offen. Erst ein gehörter Ton zählt.
- Gehaltene Tasten zählen nicht als Dauerklang: Sie kommen mit einer Berührung, und eine hängende Taste soll den Bildschirm nicht für immer anhalten.
- Kein Anhalten außerhalb von Übungen, solange nichts klingt: Wer im Lernheft liest oder die Statistik ansieht, bekommt die gewohnte Sperre.

**Prüfung:**

- Unit-Tests mit Zeitraffer: außerhalb von Übungen in Stille nichts; in Übungen bis genau drei Minuten nach der letzten Berührung; eine Übung zu verlassen, gibt sofort frei; Klang hält auf jeder Seite, in Übungen zählen die drei Minuten ab seinem Ende; Hintergrund und zurück; abgelehnte Anfrage; eine Antwort, die zu spät kommt; ohne Wake Lock; nach dem Abbauen. Ein gehörter Ton gilt 20 Sekunden und meldet sich höchstens einmal pro Sekunde.
- Audio-Tests im echten Chromium: Die Engine meldet jeden Klangbeginn und weiß, ob noch etwas von selbst klingt. Beim Rendern meldet sie nichts.
- Browser-Test mit nachgestelltem Wake Lock und Zeitraffer: im Improvisieren an, nach drei stillen Minuten aus, mit einer Taste wieder an, zurück in „Üben“ aus; im Sound-Check nur, solange das Metronom läuft.
- Danach alles grün: 3054 Unit-Tests, 82 Audio-Tests und der Build; 397 Browser-Tests in Mac- und iPhone-Größe ohne installierte Inter wie auf GitHub (17 übersprungen wie bisher).

### D-185 · 02.01.2027 · Startbild wie eine App

**Anlass:**
Vom Home-Bildschirm geöffnet, zeigt iOS ohne eigenes Startbild zuerst eine weiße Fläche, bis die Seite steht. Im dunklen Grund von Ohrwerk blitzte es so bei jedem Start hell auf, gerade abends. iOS macht für Web-Apps kein Startbild aus dem Manifest, wie es Android tut. Es nimmt nur eigene Bilder (`apple-touch-startup-image`), und nur, wenn sie aufs Pixel zum Bildschirm passen.

**Entscheidung:**

- Für jede Bildschirmgröße ein Startbild, hochkant und quer: 13 iPhone-Größen vom ersten SE bis zum 17 Pro Max und 9 iPad-Größen. Quer auch am iPhone, denn die App dreht sich mit, und für die Klaviatur hält man es gern quer.
- Es zeigt nur den leeren Grund in seiner Farbe (`THEME_COLORS`, gleich `--canvas`). So verlangt Apple es für Startbilder: Sie sollen aussehen wie die App, bevor ihr Inhalt steht.
- Die Bilder entstehen beim Bauen aus einer Liste (`launch-screens.ts`). Ein Bild hat eine Farbe und ein Bit je Pixel und wiegt 0,2 bis 0,8 KB, alle 88 zusammen 45 KB. Keines liegt als Datei im Projekt, und der Offline-Speicher bleibt ohne sie: iOS holt sie selbst, wenn man die App zum Home-Bildschirm hinzufügt.
- Dunkel ist die Voreinstellung. Bei heller Darstellung nimmt das Skript im Kopf von index.html vor dem ersten Zeichnen die hellen Bilder, beim Umschalten in den Einstellungen `applyAppearance`.
- Das Sandkorn legt sich beim Öffnen in knapp einer halben Sekunde auf den Grund, bei reduzierter Bewegung sofort. So springt nichts, wenn das glatte Startbild der Seite weicht.
- Die Farben des Grunds stehen jetzt an einer Stelle ohne Abhängigkeiten (`theme-colors.ts`), die auch der Build liest. Die Kopie in vite.config.ts fällt weg.

**Bewusst nicht:**

- Kein Sandkorn im Startbild: Es müsste aufs Pixel so liegen wie auf der Seite und wöge je Bild rund 300 KB als JPEG, 1,5 MB als PNG, statt unter einem Kilobyte.
- Keine Tab-Leiste im Startbild: Läge sie nur ein wenig anders als die echte, spränge sie beim Start.
- Kein Logo und kein Text: Apple rät davon ab, das Startbild sei keine Werbefläche.
- Kein eigenes Startbild je Darstellung des iPhones (`prefers-color-scheme`): Ohrwerk ist dunkel, auch wenn das iPhone hell ist. Das Startbild folgt der Darstellung der App.

**Zu beachten:**
iOS übernimmt die Startbilder beim Hinzufügen zum Home-Bildschirm. Eine schon installierte App startet weiter weiß, bis man sie neu hinzufügt. Das Entfernen vom Home-Bildschirm kann ihren Lernstand und die Aufnahmen aus „Heraushören“ löschen: Die installierte App hat ihren eigenen Speicher. Deshalb vorher „Backup speichern“ und danach „Backup laden“; die Aufnahmen sind nicht im Backup.

**Prüfung:**

- Unit-Tests: Die Geräteliste enthält auch das iPhone 14 Pro Max, hochkant und quer. Jede Abfrage passt aufs Pixel zu ihrem Bild und trifft nur eines. Dateinamen und Tausch stimmen. Das echte Skript aus index.html nimmt bei „Hell“ und „System“ (hell) die hellen Bilder, bei „Dunkel“ und ohne Einstellung die dunklen, dazu die passende Leistenfarbe. `applyAppearance` tauscht beim Umschalten.
- Tests des Builds: Jedes Bild ist ein gültiges PNG (Prüfsummen, Größe, eine Farbe), auch das größte unter einem Kilobyte. Der Build setzt die Links an den Platzhalter, bricht ab, wenn er fehlt, und legt je Größe ein dunkles und ein helles Bild ab.
- Browser-Test gegen den Build: Alle Links sind da, alle Bilder abrufbar und nicht im Offline-Speicher. Bei heller Darstellung kommen die hellen, nach „Dunkel“ in den Einstellungen sofort wieder die dunklen. Das Korn blendet ein und steht danach bei 0,24.
- Danach alles grün: 3069 Unit-Tests, 82 Audio-Tests und der Build; 401 Browser-Tests in Mac- und iPhone-Größe ohne installierte Inter wie auf GitHub (17 übersprungen wie bisher).


### D-186 · 02.01.2027 · Tastatur wie am iPhone

**Anlass:**
Am iPhone öffnete die Lupe die Suche ohne Tastatur. Das Suchfeld bekam den Fokus erst nach dem Seitenwechsel, und iOS zeigt die Tastatur nur für ein Feld, das noch im Antippen selbst den Fokus bekommt: Man musste ein zweites Mal ins Feld tippen. Ein Vorschlag wie „Metronom“ öffnete die Tastatur dagegen und verdeckte die Treffer, und beim Wischen durch die Treffer blieb sie stehen. In den Textfeldern tat die Return-Taste außerhalb eines Formulars nichts.

**Entscheidung:**

- Die Lupe öffnet die Suche mit offener Tastatur, am iPhone und am iPad (`keyboard-handoff.ts`). Im Antippen nimmt ein unsichtbares Feld den Fokus. Die Tastatur fährt mit dem Seitenwechsel hoch, und das Suchfeld übernimmt sie, sobald es steht, samt dem, was bis dahin getippt ist. Kommt nach 1,5 Sekunden kein Suchfeld, geht die Tastatur wieder zu.
- Solange ein Feld die Tastatur hält, legt der Seitenwechsel den Fokus nicht auf die Überschrift: Dort ginge sie zu.
- Ein Vorschlag, mit dem Finger gewählt, sucht und schließt die Tastatur, die Treffer liegen frei. Mit Maus oder Tastatur bleibt man im Feld und kann weitertippen.
- Wischt der Finger mehr als 10 Pixel über die Seite, geht die Tastatur zu, wie in den Suchen von iOS. Beginnt er im Feld selbst, etwa um den Cursor zu setzen, bleibt sie.
- Die Return-Taste der Textfelder sagt, was sie tut, und tut es: „Fertig“ schließt die Tastatur, in einem Formular schickt sie es ab. „Weiter“ springt ins nächste Feld, bei den Eselsbrücken vom Liedtitel zur Notiz. Namen und Titel bitten nicht mehr ums automatische Ausfüllen.
- Am Mac und unter Android bleibt die Suche, wie sie war: Android öffnet die Tastatur auch kurz nach dem Antippen noch von selbst. Am Mac bleibt ein Feld nach Return im Fokus, dort gibt es keine Tastatur, die zugehen müsste.

**Bewusst nicht:**

- Kein „Abbrechen“ neben dem Suchfeld wie in iOS: Das wäre ein neues Bedienelement, und zurück geht es wie überall.
- Keine offene Tastatur, wenn die Suche über einen Link, die Taste „/“ oder den Neustart aufgeht: Das erlaubt iOS nur im Antippen, und am Mac schreibt man ohnehin gleich los.

**Prüfung:**

- Unit-Tests: Am iPhone und iPad nimmt ein unsichtbares Feld (ohne Zoom, für Vorlesen und Tabulator verborgen) den Fokus sofort und gibt ihn samt Getipptem ans Suchfeld ab; ohne Suchfeld geht es nach 1,5 Sekunden; zweimal getippt bleibt es eines. Am Mac und unter Android kein Umweg. Textfelder: „Fertig“ schließt die Tastatur (mit dem Finger bedient, am Mac bleibt der Fokus), „Weiter“ springt, das letzte Feld schickt ab, eigene Angaben gehen vor.
- Browser-Test mit nachgestelltem iPhone und absichtlich langsam geladener Suchseite: Der Fokus geht vom Antippen über das Hilfsfeld direkt ins Suchfeld, nie über die Überschrift, und schon Getipptes steht danach im Feld und in der Adresse. Ein Vorschlag per Finger und ein Wischen über die Treffer schließen die Tastatur, ein Zucken und ein Wischen im Feld nicht. Mit der Maus bleibt das Feld nach einem Vorschlag im Fokus.
- Danach alles grün: 3080 Unit-Tests, 82 Audio-Tests und der Build; 403 Browser-Tests in Mac- und iPhone-Größe ohne installierte Inter wie auf GitHub (19 übersprungen: die 17 bisherigen und die beiden Lupen-Tests in Mac-Größe, wo es die Lupe nicht gibt).

### D-187 · 02.01.2027 · Updates kommen leise

**Anlass:**
Kam eine neue Version, zeigte die installierte App unten den Hinweis „Eine neue Version ist verfügbar.“ mit „Neu laden“. Das kennt man von Webseiten, nicht von Apps: Eine App auf dem iPhone aktualisiert sich, ohne zu fragen, während man sie nicht benutzt. Tippte man nicht auf „Neu laden“, lief die alte Version weiter, bis iOS die App irgendwann ganz schloss.

**Entscheidung:**

- In der installierten App gibt es den Hinweis nicht mehr. Liegt eine neue Version bereit, übernimmt die App sie, sobald man sie verlässt (Home-Bildschirm, Sperren, andere App), und lädt dabei neu. Beim nächsten Öffnen steht man wie nach jedem Neustart (D-182) auf derselben Seite an derselben Stelle, mit denselben Tabs, nur eben in der neuen Version. Dafür fällt vor dem Neuladen die Seitenadresse weg, und die App springt an die Stelle, die sie sich beim Verlassen gemerkt hat.
- Das geschieht nur auf Übersichtsseiten: Start, Lernen mit Kurs- und Einheitenseiten, Üben, Liederbuch mit Liedseiten, Klangbibliothek, Eselsbrücken, Suche, Statistik, Einstellungen, Über und Gestaltung. Sie tragen im Router das Merkmal `quiet`. Eine neue Seite ohne das Merkmal bekommt nie ein leises Update statt eines zur falschen Zeit.
- Auch dort wartet es, solange ein Blatt offen ist, in einem Feld Getipptes steht oder etwas klingt: ein Ton, Gesang, „Nebenbei hören“ oder eine Aufnahme (dieselben Zeichen wie beim Bildschirm-an, D-184). Ebenso, solange eine unterbrochene Lektion oder ein Tagestraining auf „Weitermachen“ wartet: Die neue Version könnte sie nicht fortsetzen (D-163), und die Karte auf der Startseite wäre nach dem Update weg.
- In Lektionen, im Tagestraining, in Prüfung und Einstufung, in den Lied-Werkzeugen, beim Improvisieren, bei Echo und Heraushören, beim Sound-Check, in Hörschwelle und Stimmumfang, beim Intervalle-Üben und beim Bearbeiten eigener Übungen wartet die neue Version aufs nächste Verlassen an einer ruhigen Stelle. Spätestens der nächste Start der App bringt sie, wie bisher.
- Im Browser-Tab bleibt der Hinweis mit „Neu laden“. Dort ist Neuladen gewohnt, und ein Tab im Hintergrund soll nicht von selbst neu laden.

**Bewusst nicht:**

- Kein Neuladen, solange man die App sieht, auch nicht auf Übersichtsseiten: Die Seite flackerte, und ein Tippen ginge ins Leere.
- Kein Hinweis „Neu in dieser Version“: Für kleine Updates zeigen Apps auf dem iPhone auch keinen. Welche Version läuft, steht unter „Über“.
- Nicht öfter nach Versionen fragen: Die App fragt weiter beim Zurückkommen aus dem Hintergrund, höchstens einmal in der Stunde.

**Zu beachten:**
Ob iOS beim Verlassen noch neu lädt oder erst beim Zurückkommen, lässt sich nur am iPhone sehen. Im zweiten Fall lädt die App beim Zurückkommen einmal kurz neu, auf derselben Seite an derselben Stelle. Diese Version selbst kommt noch mit dem alten Hinweis, denn die laufende alte Version weiß von alledem nichts. Leise kommen erst die Versionen danach.

**Prüfung:**

- Unit-Tests: Nur Seiten mit `quiet` zählen, und nur die Seite selbst, nie eine Seite im Fokus. Ein offenes Blatt, Getipptes in Feld oder Textbereich (ein Häkchen nicht), ein Ton und Gesang bis 20 Sekunden danach halten das Update zurück. Es kommt beim Verlassen, gleich, wenn die App schon im Hintergrund ist, und nach dem Abmelden nicht mehr. Die echte Prüfung auf unterbrochene Lektionen lädt und übergeht den Stand einer alten Version. In der installierten App fällt vor dem Neuladen die Seitenadresse weg, im Browser bleibt sie. Installiert kein Hinweis und das Update beim Verlassen, im Browser der Hinweis und kein Update beim Verlassen; in der Lektion, auf anderen Seiten, mit offenem Blatt und mit einer unterbrochenen Lektion oder einem Tagestraining erst, wenn es ruhig ist; war die App schon weg, bevor die Prüfung geladen war, gleich danach; ohne neue Version nichts.
- In Chromium mit echtem Service Worker und zwei Builds nacheinander unter derselben Adresse (nicht in der CI, dort sind Service Worker aus): Die installierte App zeigt keinen Hinweis und lädt beim Verlassen in einer Lektion nicht neu. Auf „Lernen“ verlassen, kommt sie in der neuen Version zurück, auf derselben Seite an derselben Scrollstelle. Mit einer unterbrochenen Lektion lädt die Startseite beim Verlassen nicht neu; ist sie verworfen, kommt beim nächsten Verlassen die neue Version, wieder auf der Startseite. Im Browser-Tab erscheint der Hinweis, beim Verlassen lädt nichts neu, und „Neu laden“ bringt die neue Version unter derselben Adresse.
- Danach alles grün: 3099 Unit-Tests, 82 Audio-Tests und der Build; 403 Browser-Tests in Mac- und iPhone-Größe ohne installierte Inter wie auf GitHub (19 übersprungen wie bisher).

### D-188 · 02.01.2027 · Statistik mit dem Finger ablesen

**Anlass:**
Die Säulendiagramme der Statistik beschriften nur die aktuelle und die beste Säule. Die übrigen Werte zeigte eine Anzeige, solange die Maus darüber stand. Am iPhone gibt es keine Maus: Wer wissen wollte, wie lange man am Dienstag geübt hatte, musste „Werte als Tabelle“ aufklappen. In Health und Bildschirmzeit tippt man einfach auf die Säule oder fährt mit dem Finger am Diagramm entlang.

**Entscheidung:**

- Eine angetippte Säule zeigt ihren Wert über dem Diagramm, in derselben Anzeige wie bisher mit der Maus: „Di 29.12.: 12 min“. Die übrigen Säulen werden blasser, damit klar ist, zu welcher Säule der Wert gehört. Noch einmal antippen oder woanders hin tippen, und die Anzeige ist wieder weg.
- Bleibt der Finger liegen, steht der Wert nach einem Augenblick da, schon vor dem Loslassen. Fährt er seitlich am Diagramm entlang, wandert die Anzeige von Säule zu Säule mit, und die Seite bleibt dabei stehen (`chart-scrub.ts`). Nach dem Loslassen bleibt die zuletzt gezeigte Säule gewählt.
- Senkrecht über ein Diagramm gewischt, scrollt die Seite wie immer, und nichts wird gewählt.
- Die Anzeige steht mittig über ihrer Säule und rückt an den Rändern so weit ein, dass sie ganz im Diagramm bleibt. Bei großer Schrift bricht sie um, statt breiter zu werden, und dreht man das Gerät, rückt sie mit ihrer Säule mit. Bisher ragte sie mit der Maus an der ersten und der letzten Säule über das Diagramm hinaus.
- Das gilt für alle Säulendiagramme der Statistik. Mit der Maus erscheint die Anzeige wie bisher beim Darüberfahren, auch dann treten die anderen Säulen zurück. Ein Klick wählt nichts.

**Bewusst nicht:**

- Kein Tick beim Wandern von Säule zu Säule: Safari lässt ab iOS 26.5 nur noch ticken, wenn ein Finger einen Schalter umschaltet (D-182), beim Entlangfahren also nie.
- In Ruhe ändert sich nichts: keine Hinweise, keine Linien, keine anderen Farben.
- Für Screenreader bleibt die Tabelle unter jedem Diagramm der Weg zu allen Werten. Das Diagramm selbst bleibt für sie verborgen, wie bisher.

**Zu beachten:**
Wie sich das Entlangfahren neben dem Scrollen auf einem echten iPhone anfühlt, zeigt erst das iPhone selbst. Safari und Chromium folgen dabei denselben Regeln: Seitlich gehört der Finger dem Diagramm (`touch-action: pan-y`), und solange er Säulen wählt, hält ein eigener Zuhörer die Seite an.

**Prüfung:**

- Unit-Tests: die Säule unter dem Finger, auch neben dem Diagramm; die Lage der Anzeige mittig, an beiden Rändern und breiter als das Diagramm. Antippen wählt und wählt wieder ab, ein Zittern bleibt Antippen, Halten zeigt den Wert vor dem Loslassen, Entlangfahren wandert und bleibt stehen. Senkrecht gewischt und mit übernommenem Finger wird nichts gewählt, andere Finger zählen nicht. Im Diagramm: Anzeige und „–“ ohne Daten, die anderen Säulen treten zurück, Tippen woanders, die Seite scrollt beim Entlangfahren nicht, aber beim senkrechten Wischen, breiter geworden rückt die Anzeige mit, die Maus wie bisher, neue Daten ohne alte Wahl.
- In Chromium mit echten Touch-Ereignissen in iPhone-Größe: Antippen, noch einmal Antippen, eine andere Säule. Entlangfahren über alle sieben Säulen, ohne dass die Seite scrollt; die Anzeige am rechten Rand ganz im Diagramm. Tippen woanders, Halten, senkrechtes Wischen scrollt ohne Anzeige. Bei 320 px mit 150 % Schrift bricht die Anzeige an der letzten Säule um und bleibt im Diagramm, ohne seitlichen Überlauf. Quer gedreht steht sie weiter genau über ihrer Säule. Am Mac mit der Maus wie bisher.
- Danach alles grün: 3126 Unit-Tests, 82 Audio-Tests und der Build; 405 Browser-Tests in Mac- und iPhone-Größe ohne installierte Inter wie auf GitHub (21 übersprungen: die 19 bisherigen und von den beiden neuen Statistik-Tests je der, der in dieser Größe nicht gilt).

### D-189 · 02.01.2027 · Seiten kommen fertig

**Anlass:**
Öffnete man die App oder wechselte den Tab, stand die neue Seite zuerst halb leer da und füllte sich dann Stück für Stück: erst die Überschrift, dann das Tagesziel, dann die Karten darunter. Schob sich eine Seite herein, kamen ihre Daten teils erst nach dem Übergang an. Eine App auf dem iPhone zeigt eine Seite gleich fertig. Mit viel Übungsgeschichte (10 000 Antworten) war die Startseite beim Öffnen erst nach 0,67 bis 0,88 s vollständig, ein Tab nach 0,51 bis 0,75 s.

**Entscheidung:**

- Vor dem Wechsel holt der Router, was die neue Seite zuerst zeigt, und wartet darauf höchstens 0,15 s (`primed.ts`, `route-data.ts`). So bleibt die alte Seite einen Augenblick länger stehen, und die neue kommt fertig herein. Die Seite nimmt das Ergebnis als ersten Stand und bleibt danach live wie bisher. Das gilt für Start, Tagestraining, Üben, Statistik, Hörschwelle, Kontrast-Üben und die eigenen Übungen.
- Beim Öffnen der App steht „Lädt …“ wie bisher, bis die Seite da ist, nun samt ihren Daten.
- Die schweren Abfragen über die Antworten der letzten 120 Tage starten erst, wenn die leichten fertig sind, damit sie die nicht aufhalten. Sie laufen nur einmal: Start, Tagestraining und Üben nehmen dasselbe Ergebnis mit, statt es selbst noch einmal zu lesen.
- Was beim Wechsel nicht rechtzeitig fertig wird, gilt als langsam: Auf diese Art Abfrage wartet kein Wechsel mehr, sie füllt sich wie früher nach. Ist sie wieder schnell (unter 75 ms), wartet der Wechsel wieder auf sie. Die App merkt sich das über das Schließen hinaus (`ohrwerk.slowQueries`), sonst wartete jedes Öffnen einmal vergeblich.
- Die Linse der Tab-Leiste gleitet schon beim Antippen zum neuen Tab, wie in iOS. Für Screenreader (`aria-current`) gilt der neue Tab erst, wenn seine Seite steht.
- Wischen zurück in Safari wartet auf nichts, denn der Browser zeigt die Seite dabei schon selbst.
- Jede Änderung in der Datenbank, auch aus einem anderen Fenster, verwirft alles Vorgeladene. Nach einer Minute gilt es als alt, weil manches von der Uhrzeit abhängt (etwa wie viele Karten fällig sind).

**Bewusst nicht:**

- Keine Platzhalter-Gerüste: Sie blitzen genauso auf und zeigen nichts.
- Nicht länger warten: Ein Antippen soll sofort etwas bewirken. Was länger als 0,15 s braucht, füllt sich nach.
- Nicht alles schon beim Öffnen der App laden: Das hielte die erste Seite auf.
- In der Statistik füllen sich „Stärken“ und „Lernkarten“ weiter nach, denn sie lesen alle Antworten.

**Zu beachten:**
Beim ersten Öffnen mit viel Übungsgeschichte wartet die App einmal vergeblich, bis sie sich die langsame Abfrage gemerkt hat. Wie schnell die Datenbank auf einem echten iPhone antwortet, zeigt erst das iPhone.

**Prüfung:**

- Gemessen in Chromium in iPhone-Größe mit 10 000 Antworten: Beim Öffnen steht die Startseite nach 0,21 s fast fertig da und ist nach 0,47 bis 0,50 s vollständig (beim allerersten Öffnen nach 0,38 und 0,46 s). Die Tabs Üben und Start sind in einem Schritt nach 0,12 bis 0,17 s fertig. Die Statistik steht nach 0,17 s und ist nach 0,56 statt 0,67 s vollständig. Die Linse ist nach 0,09 bis 0,11 s am neuen Tab. Mit wenig Daten steht die Startseite nach 0,17 bis 0,21 s in einem Schritt fertig (bisher halb nach 0,11 bis 0,15 s, vollständig nach 0,24 bis 0,35 s).
- Unit-Tests: Vorgeladenes wird gemerkt und im ersten Bild gezeichnet, ohne es noch einmal zu lesen. Eine Änderung der Datenbank verwirft es, auch während einer laufenden Abfrage. Nach einer Minute ist es alt, dieselbe Abfrage läuft nie doppelt. Gewartet wird höchstens kurz, die Abfrage läuft weiter, Fehler bleiben still. Langsame Arten werden nicht mehr abgewartet, schnelle wieder, auch über einen Neustart hinweg, und ein kaputter Eintrag im Speicher schadet nicht. Schwere Abfragen starten nach den leichten, langsame schwere sofort, ohne dass jemand wartet. Der Router lädt mit Adresse, Suche und Pfadteilen und nach dem Wischen zurück nichts. Tagestraining mit denselben Einstellungen wie die Seite, „Im Alltag“ nur eingeschaltet, eigene Übungen aus der Adresse, Kontrast mit und ohne Paar, in der Statistik nur der Überblick.
- In Chromium mit einer Messreihe je Bild (`requestAnimationFrame`) beim Öffnen und bei fünf Tab-Wechseln, vorher und nachher, mit wenig und mit 10 000 Antworten.
- Danach alles grün: 3162 Unit-Tests, 82 Audio-Tests und der Build; 405 Browser-Tests in Mac- und iPhone-Größe ohne installierte Inter wie auf GitHub (21 übersprungen wie bisher).

### D-190 · 02.01.2027 · Das matte Glas bleibt bei Tag mint

**Anlass:**
Beim Fotografieren der Formentwürfe fiel auf: Im hellen Erscheinungsbild war der Kopf der Lektion rosa statt mint, ebenso der kleine Titel, der beim Rollen oben erscheint, und der Grund beim Schieben zwischen zwei Seiten. Alle drei sind mattes Glas in der Farbe des Grunds (`--veil`, `--paper-veil`), gemischt aus dem Grund und Durchsichtig in OKLCH. Der Build schreibt die Farben als `lab()`. Beim Umrechnen nach OKLCH verwirft Chrome den Farbton des sehr blassen Mints (Buntheit 0,012) und setzt ihn auf „none“, gezeichnet wird das als Farbton 0, also Rot. Bei Nacht ist der Grund kräftiger (0,03), dort blieb der Farbton erhalten.

**Entscheidung:**

- Alle Farbmischungen laufen in OKLab, das keinen Farbton hat und ihn deshalb nicht verlieren kann: das matte Glas, der Grund beim Seitenwechsel, die Textauswahl, der Messingknopf, die Skala um die Tagesplatte und der mitleuchtende Takt im Notenbild.
- Sonst ändert sich nichts am Aussehen: Mit Durchsichtig, Weiß oder Schwarz gemischt ergibt OKLab genau die Farbe, die OKLCH ergeben hätte.
- Ein Unit-Test (`color-mix.test.ts`) liest alle Stylesheets und Komponenten und schlägt an, sobald irgendwo in einem Raum mit Farbton gemischt wird (OKLCH, LCH, HSL, HWB), auch in Tailwind-Klassen. DESIGN.md hält das als Regel fest.

**Bewusst nicht:**

- Den Build nicht dazu bringen, die Farben weiter als `oklch()` zu schreiben: Dann hinge die Farbe am Werkzeug und an der Rechengenauigkeit des Browsers. OKLab ist in jedem Browser sicher.

**Zu beachten:**
Ob Safari auf dem iPhone den Farbton ebenso verwarf, ließ sich hier nicht prüfen. Mit OKLab kann es dort nicht mehr passieren.

**Prüfung:**

- In Chromium in iPhone-Größe, hell und dunkel, alter und neuer Build nebeneinander: Der Kopf der Lektion und der kleine Titel der Lernen-Seite haben nun die Farbe des Grunds (bei Tag `oklab(0.966 −0.012 −0.002 / 0.9)` statt `oklch(0.966 0.012 none / 0.9)`), bei Nacht dieselbe Farbe wie vorher.
- Danach alles grün: Typen, Lint, Format, 3164 Unit-Tests und der Build, dazu die Browser-Tests zu Barrierefreiheit (hell und dunkel) und Bedienung in Mac- und iPhone-Größe.
