# Medien und Lizenzen

Alle Medien in Ohrwerk sind entweder selbst erstellt oder stehen unter einer freien Lizenz. Diese Datei wird mit jeder Phase ergänzt. Dieselben Angaben stehen in der App auf der Seite „Über“.

## Grafiken

| Datei | Inhalt | Quelle | Lizenz |
|---|---|---|---|
| `public/logo.svg`, `public/favicon.svg` | App-Symbol (Ohr mit Schallwellen) | eigene Gestaltung für Ohrwerk | wie das Projekt |
| `public/*.png`, `public/favicon.ico` | App-Symbole in verschiedenen Größen | aus `logo.svg` erzeugt mit `@vite-pwa/assets-generator` | wie das Projekt |
| Symbole in der Oberfläche | Lucide Icons (über `lucide-react`) | https://lucide.dev | ISC |

## Schriften

Keine. Ohrwerk nutzt die Systemschrift des Geräts (auf Mac und iPhone SF Pro).

## Klänge

| Datei | Inhalt | Quelle | Lizenz |
|---|---|---|---|
| `public/samples/piano/*.mp3` (30 Dateien, 2 MB) | Salamander Grand Piano (Yamaha C5), Auswahl jede 3. Taste von A0 bis C8 | Alexander Holm, bezogen aus dem Repository [Tonejs/audio](https://github.com/Tonejs/audio) (Ordner `salamander`) | [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/) |

Die Aufnahmen sind unverändert. Ohrwerk korrigiert beim Abspielen die Stimmung einzelner Samples (D-025). Die Namensnennung liegt zusätzlich als `public/samples/piano/LIZENZ.txt` bei den Dateien.

Alle anderen Klänge (Sinus, E-Piano, Orgel, Pad, Bass, Schlagzeug, Klick, Rauschen und das Ersatz-Klavier) erzeugt Ohrwerk zur Laufzeit selbst mit der Web Audio API. Es gibt keine weiteren Audiodateien.

## Bibliotheken im ausgelieferten Code

| Bibliothek | Lizenz |
|---|---|
| React, React DOM | MIT |
| React Router | MIT |
| Zustand | MIT |
| tonal | MIT |
| Lucide React | ISC |
| Tailwind CSS | MIT |
| Workbox (über vite-plugin-pwa) | MIT |

Entwicklungswerkzeuge (Vite, TypeScript, ESLint, Prettier, Vitest, Playwright, axe-core) werden nicht mit ausgeliefert.
