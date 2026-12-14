# Entscheidungen

Kurze Begründungen für Entscheidungen, die die Spezifikation offenlässt oder bewusst anders umsetzt.
Format: Nummer, Datum, Entscheidung, Begründung. Neue Einträge kommen unten dazu.

---

### D-001 · 14.12.2026 · Eigenes Repository, Entwicklung auf `main`

**Entscheidung:** Ohrwerk ist ein eigenständiges Projekt im Repository `ohrwerk` (nicht im Vereins-Repo `mvmarbeck`). Entwickelt wird direkt auf `main`; jeder Push wird geprüft und automatisch auf GitHub Pages unter `/ohrwerk/` veröffentlicht.
**Begründung:** Deine Vorgabe („eigenes Projekt, mach alles selber“). Ein Pull Request pro Phase wäre bei einem Ein-Personen-Projekt ohne Reviewer nur ein zusätzlicher Klick. Die CI auf `main` verhindert trotzdem, dass ein kaputter Stand live geht (Deploy nur nach grünem Prüf-Job).
**Hinweis:** Das Repository konnte ich nicht selbst anlegen (GitHub verweigert das der Claude-Integration). Du legst es einmal leer an und gibst der Claude GitHub App Zugriff, danach übernehme ich Push und Deploy.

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

**Entscheidung:** Im Tipp-Handler wird synchron ein nativer `AudioContext` erzeugt und fortgesetzt, Tone.js wird danach daran gebunden. Tone.js wird nach dem ersten Rendern im Leerlauf vorgeladen.
**Begründung:** iOS erlaubt Audio nur, wenn `resume()` direkt in der Nutzergeste passiert. Ein asynchroner Import im Handler würde das brechen. Vorladen hält gleichzeitig den Start klein.

### D-015 · 14.12.2026 · Notfall-Backup schon in Phase 3

**Entscheidung:** Ein einfacher JSON-Export und -Import kommt schon in Phase 3. Phase 12 ergänzt Zusammenführen, Validierung und CSV.
**Begründung:** Safari löscht Daten von Websites nach 7 Tagen ohne Nutzung. Sobald die erste Version Übungsdaten speichert, soll es eine Sicherung geben.

### D-016 · 14.12.2026 · Lernpfad wächst lektionsweise mit

**Entscheidung:** Der Lernpfad ist als Daten definiert: Kapitel → Lektionen, jede Lektion ist eine Übung mit fester Config. Lektionen, deren Übung noch nicht gebaut ist, sind ausgeblendet. Ein Kapitel erscheint, sobald seine erste Lektion spielbar ist. Kommt später eine Lektion in ein schon gemeistertes Kapitel, bleibt es gemeistert und die Lektion wird als „neu“ markiert.
**Begründung:** Der Phasenplan baut manche Module später, als sie didaktisch gebraucht werden (Tonstufen erst in Phase 6, Kapitel 2 braucht sie). Würde ein Kapitel erst mit allen Übungen erscheinen, gäbe es bis Phase 6 fast keinen Pfad. Ausgeblendete Lektionen sind keine Platzhalter: Sichtbar ist nur, was spielbar ist. Fortschritt hängt an Kapitel- und Lektions-IDs und bleibt beim Umsortieren erhalten.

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
