# Ohrwerk

Gehörbildungs-App für den Browser: vom ersten „Höher oder tiefer?“ bis zum Niveau einer Aufnahmeprüfung an der Musikhochschule. Läuft als installierbare Web-App (PWA) auf Mac und iPhone, komplett lokal und nach dem ersten Laden auch offline. Kein Server, kein Konto, kein Tracking.

> **Live:** https://drummerjannis.github.io/ohrwerk/
>
> **Stand:** Phase 12 von 13 abgeschlossen: Kurse „Intervalle“, „Tonhöhe“, „Musiklehre“, „Rhythmus“, „Melodiediktat“ (mit Noteneingabe), „Singen“ (mit Mikrofon, Stimmumfang-Assistent und Vom-Blatt-Singen), „Akkorde“, „Tonleitern und Modi“, „Tonstufen“, „Harmonik“, „Nach Gehör spielen“ (14 Einheiten: Melodien, Volkslieder, Bass, Begleitung, Pop-Folgen, Transponieren, zwei Hände, Jazz-Griffe und Lead Sheet; mit MIDI-Keyboard oder Bildschirmklaviatur) und die Zusatzkurse „Absolutes Gehör“, „Mehrstimmiges Hören“ (Töne zählen, Stimmen verfolgen, Mittelstimme) und „Tontechnisches Hören“ (Pegel, Panorama, EQ, Hall, Kompression und Verzerrung im A/B-Vergleich), dazu der Kurs „Prüfungsvorbereitung“ mit Prüfungsmodus (Klassik oder Jazz/Pop, mit Zeitlimit und Note), ein Einstufungstest über alle Kurse, eigene Übungen, Tagestraining mit verteilter Wiederholung, Kontrast-Drills, Hörschwellen-Messung, freies Üben, Eselsbrücken, ein Statistik-Dashboard (Wochenrückblick, Stärken und Schwächen, Verwechslungs-Heatmap, Reaktionszeiten, Kartenliste) und Backup zum Ersetzen oder Zusammenführen samt CSV-Export. Was als Nächstes kommt, steht in [`docs/PLAN.md`](docs/PLAN.md), alle geplanten Kurse und Lektionen in [`docs/KURSE.md`](docs/KURSE.md), begründete Entscheidungen in [`docs/DECISIONS.md`](docs/DECISIONS.md).

## Was schon geht

- **Lernen wie in einer Sprach-App:** Kurs „Intervalle“ mit 27 Einheiten in 5 Abschnitten, von Oktave und Quinte bis zu Doppeloktaven, Intervallketten und Nachspielen auf der Klaviatur. Jede Einheit hat ein Lernheft (Erklärung, Hörbeispiele, Merkhilfen, Eselsbrücken) und kurze Lektionen: Kennenlernen, Üben, Variieren, Mischen, Tempo und einen Meilenstein, der die nächste Einheit freischaltet. Wer schon etwas kann, springt per Test weiter.
- **Weitere Kurse:** „Tonhöhe“ (höher/tiefer, Ganz- und Halbton, gleich oder anders bis 20 Cent, Melodiebogen, Töne auf der Klaviatur finden, Intonation gegen Referenzton und Drone), „Musiklehre“ (Tasten, Halb- und Ganztöne, Notenwerte und Pausen, Taktarten, Schlüssel und Oktaven, Durtonleiter, Intervalle im Notenbild, Quintenzirkel und Parallelen, Dreiklänge, Septakkorde, Umkehrungen und Generalbass, Stufen und Funktionen, Kadenzen, Modi und Skalen, Jazz-Symbole, erweiterte Funktionstheorie) und der Zusatzkurs „Absolutes Gehör“ (alle zwölf Töne einzeln, mit Störtönen zwischen den Fragen)
- **Akkorde:** Dur und Moll bis zu alterierten Dominanten (28 Akkordarten), Umkehrungen von Drei- und Vierklängen, Bass und Oberstimme, Jazz-Voicings (eng, weit, Drop-2, Shell, Rootless) und Akkorde auf der Klaviatur greifen (Grundton vorgegeben, mehrere Tasten an- und abwählen)
- **Tonleitern und Modi:** Dur, die drei Mollarten, Pentatonik und Blues, alle sieben Kirchentonarten über einem Orgelpunkt, symmetrische und Jazz-Skalen bis zu den Modi von melodisch Moll, dazu „Falscher Ton“ und „Fehlender Ton“
- **Tonstufen:** Töne in einer Tonart hören: nach Kadenz oder Orgelpunkt die Stufe erkennen, mit Auflösung zum Grundton nach jeder Antwort; Dur, Moll, Dorisch, Mixolydisch, chromatische Stufen und Tonfolgen bis acht Töne, Anzeige als Zahlen, Solmisation oder Tonnamen
- **Harmonik:** Akkorde in der Tonart hören: Stufe oder Funktion nach einer Kadenz (mit Auflösung), Ganz-, Halb-, Plagal- und Trugschluss, Pop-, Moll-, Blues- und Jazz-Folgen, Basslinie, Oberstimme, Zwischendominanten, Moll-Farben, Tritonus-Substitution, verminderte Durchgänge, Neapolitaner und übermäßiger Sextakkord, Modulation und Akkorddiktat bis acht Akkorde; Anzeige als Stufen (I, ii, V⁷) oder Funktionstheorie (T, Sp, D⁷)
- **Rhythmus:** hören und aus Bausteinen nachbauen, vom Viertel bis zu Quintolen und Septolen, mit Pausen, Punktierungen, Synkopen, Überbindungen und Triolen in allen Ebenen, in 2/4, 3/4, 4/4 und 6/8; das Notenbild wächst beim Bauen mit, nach der Antwort stehen Lösung und Eingabe untereinander, falsche Stellen rot markiert; Rhythmen auch nachtappen (Leertaste oder große Tipp-Fläche) und Timing zum Klick oder Groove trainieren, mit Grafik zu jedem Einsatz (zu früh, zu spät, Mittel und Streuung); Taktarten hören (von 2/4 bis 11/8, auch ohne Betonung), Tempo schätzen und aus dem Gedächtnis nachtappen, Unterteilungen bis zur Septole, gerade oder Swing (wie stark?) und Polyrhythmen von 3:2 bis 7:4 erkennen und mit zwei Händen tappen
- **Nach Gehör spielen:** Melodien im Fünftonraum hören und auf der Bildschirmklaviatur nachspielen, Ton für Ton bewertet, mit „Zurück“ zum Ausprobieren
- **Tagestraining:** stellt jeden Tag 10, 15 oder 20 Minuten zusammen: fällige Karten (FSRS-Wiederholungsplanung), deine Schwächen, ein Kontrast-Block für das, was du am häufigsten verwechselst, gemischt in kurzen Blöcken. Einheiten werden golden, wenn alles auch nach Tagen sicher und zügig sitzt.
- **Kontrast-Drills und Hörschwelle:** Verwechslungen werden automatisch zu kurzen Drills mit nur zwei Antworten; die Hörschwelle für Tonhöhen misst eine adaptive Treppe (Ergebnis in Cent, mit Verlauf in der Statistik)
- **Lektionen:** zuerst eine Hörphase, dann Fragen mit Nochmal, Langsamer, Arpeggiert und Referenzton. Falsche Antworten kommen in derselben Lektion wieder. Nach jeder Antwort kannst du deine und die richtige Antwort nacheinander hören. Antworten auch per Tastatur (1–0, Q–P), Konzentrationsmodus ohne Navigation, Display bleibt an.
- **Freies Üben:** Übung, Intervalle, Richtungen, Stufen, Klangfarbe (auch gemischt), Lage und Fragenanzahl frei wählbar
- **Eselsbrücken:** vorinstallierte Liste mit Songtiteln und gemeinfreien Melodien zum Anhören, beliebig bearbeitbar und erweiterbar
- **Prüfungsvorbereitung:** Prüfungsmodus wie bei der Aufnahmeprüfung (Profil Klassik oder Jazz/Pop, begrenzte Wiederholungen, Zeitlimit, Punkte je Teil und Note), Kurs mit Probeläufen und zwei Generalproben
- **Einstufungstest und eigene Übungen:** ein kurzer Test über alle Kurse setzt in jedem Kurs den passenden Startpunkt; eigene Übungen aus beliebigen Kurs-Einheiten zusammenstellen, speichern und jederzeit starten
- **Startseite und Statistik:** „Weiter lernen“ mit Empfehlung über alle Kurse, Tagesziel, Streak und Übungszeit; die Statistik zeigt Wochenrückblick, Stärken und Schwächen, Erfolge, Fortschritt je Kurs, Verläufe über 12 Wochen, Verwechslungs-Heatmap, Reaktionszeiten, Hörschwelle, Timing-Präzision und jede Lernkarte mit Trefferquote und Fälligkeit
- **Backup:** alle Lernstände als Datei sichern und wieder einlesen, wahlweise ersetzen oder mit dem Stand auf dem Gerät zusammenführen (zum Beispiel iPhone und Mac); alle Versuche als CSV für Tabellenprogramme
- App-Gerüst mit Seitenleiste (Mac) und Tab-Leiste (iPhone), Safe Areas für Notch und Home-Indikator
- **Sound-Check:** Klavier (echte Flügel-Samples) und fünf weitere Klangfarben, Intervalle, Akkorde (zusammen, arpeggiert, gestrummt), Kadenzen mit Funktionsanalyse, Metronom (auch ungerade Takte, Swing), Drone, Rauschen, Pegel- und Latenzanzeige
- **Bildschirmklaviatur:** drei Oktaven, Multi-Touch und Glissando, per Tastatur spielbar; auf dem Handy hochkant in Reihen umgebrochen, damit jede Taste ohne Scrollen erreichbar ist
- **MIDI-Keyboard** (Chrome, Edge, Firefox am Desktop): Antworten, Akkorde (gemeinsam angeschlagen), Melodien mit zwei Händen und Rhythmus-Taps direkt am Keyboard, Geräteauswahl in den Einstellungen
- Einstellungen: Farbschema (dunkel, hell, System), Textgröße, Bewegung reduzieren, Notennamen (deutsch, international, Solmisation), Oktavschreibweise (c¹ oder C4), Intervallnamen, Kammerton (415–466 Hz), Lautstärken, Standard-Klangfarbe, Tipp-Latenz je Eingabeart (Latenz-Assistent)
- Audio auf dem iPhone: Start per Fingertipp, Wiedergabe als Medien-Audio (damit der Stummschalter nicht stummschaltet, wo Safari das unterstützt), erkennt Unterbrechungen durch Anrufe oder App-Wechsel
- Installierbar und offline nutzbar
- Bedienung komplett per Tastatur (`?` zeigt die Tastenkürzel), geprüft mit axe nach WCAG 2.2 AA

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

Wichtig: Nur als installierte App bleiben deine Übungsdaten in Safari dauerhaft erhalten. In einem normalen Safari-Tab löscht iOS Website-Daten nach einigen Tagen ohne Nutzung. Sichere zur Vorsicht ab und zu ein Backup (Einstellungen → Daten → Backup speichern).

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
  pages/       Seiten (Start, Lernen, Üben, Statistik, Einstellungen, Sound-Check, Über, Gestaltung)
e2e/           Playwright-Tests
docs/          Plan und Entscheidungen
public/        App-Symbole und Klavier-Samples
```

Die vollständige Zielstruktur (Audio-Engine, Theorie, Generatoren, Lernsystem, Datenbank) steht in [`docs/PLAN.md`](docs/PLAN.md#32-ordnerstruktur).

## Datenschutz

Alle Daten bleiben auf deinem Gerät: Einstellungen im localStorage, Lernstand und Statistik in der IndexedDB des Browsers. Unter Einstellungen → Daten kannst du alles als Datei sichern und wieder einlesen. Es gibt keine Server-Aufrufe, keine Analyse-Tools und keine Schriften oder Skripte von fremden Servern.

## Lizenzen

Verwendete Bibliotheken und Medien mit Quelle und Lizenz: siehe [`ASSETS.md`](ASSETS.md) und die Seite „Über“ in der App.
