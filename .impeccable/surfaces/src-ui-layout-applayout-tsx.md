---
version: 1
slug: "src-ui-layout-applayout-tsx"
primary_target: "src/ui/layout/AppLayout.tsx"
related_targets: ["src/pages/StartPage.tsx","src/ui/session/QuestionView.tsx","src/pages/learn/CoursePage.tsx"]
---

Scope: the whole app shell and its working screens (Operate mode). Audience: one German-speaking learner playing piano by ear, mostly evening on iPhone with headphones, also on the go and at a Mac. Job: listen, answer, keep going in small steps. Constraints: dark default, calm motivation, WCAG AA, colour-blind-safe right/wrong with icon and text, no confetti, no emoji UI.

## Direction contract

THESIS: Sound made visible. Ohrwerk's world is Chladni's sound figures, sand on a vibrating plate gathering on its nodal lines. Every question plays on a plate and the sand settles into the figure of the answer. It refuses the category default: a neutral near-black app with one neon accent, stacks of identical boxed cards, a cartoon path.

OWN-WORLD: deep verdigris-slate ground carrying the whole surface (a patinated bronze plate at night), sand-white ink, brass for action and progress, Okabe-Ito bluish green / vermilion for right/wrong with icon and text. Light theme: pale patina ground, verdigris ink, bronze action. Since D-180 laid out like a native iPhone app: the system font (SF Pro; Inter elsewhere) in Apple's text styles with tabular figures, inset grouped lists on cards that carry the same sand grain as the ground, soft fills instead of outlines, round pill buttons, a floating glass tab bar with filled symbols. Shadows only for the plate and floating layers. Nodal-line figures are the only ornament: course path nodes, answer glyphs, lesson end.

STORY: the learner opens the app at night, sees today's plate half-formed, taps once, listens, answers, watches the sand settle; the course path shows figures growing richer unit by unit.

FIRST VIEWPORT: Start on iPhone 430: wordmark and streak line; the daily plate (about 240 px round) with today's figure formed to the goal progress, next to it "Tagestraining · n Fragen · etwa m min" and the brass "Los geht's" button; below, "Weiter lernen" as one row with the next lesson. Question screen: the plate holds the play button at its centre; answers below as rows, each with its own small figure glyph.

FORM: Klangfiguren (Chladni plates), position 4 of 7 on the ordered list, seed key 02c08d67 (degraded roll, no challengers). Signature interaction: while the sound plays the sand shivers loose; on answer it settles into the answer's figure (about 900 ms, ease-out; static with reduced motion). Motion grammar: one settle per event, nothing loops while idle.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
