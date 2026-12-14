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

Noch keine. Ab Phase 2 kommen Klavier-Samples dazu:

| Datei | Inhalt | Quelle | Lizenz |
|---|---|---|---|
| `public/samples/piano/*.mp3` (geplant) | Salamander Grand Piano, Auswahl jede 3. Taste | Alexander Holm, über das Repository `Tonejs/audio` | CC-BY 3.0 |

## Bibliotheken im ausgelieferten Code

| Bibliothek | Lizenz |
|---|---|
| React, React DOM | MIT |
| React Router | MIT |
| Zustand | MIT |
| Lucide React | ISC |
| Tailwind CSS | MIT |
| Workbox (über vite-plugin-pwa) | MIT |

Entwicklungswerkzeuge (Vite, TypeScript, ESLint, Prettier, Vitest, Playwright, axe-core) werden nicht mit ausgeliefert.
