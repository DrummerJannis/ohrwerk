---
name: Ohrwerk
description: Ear training from the first interval to the entrance exam, drawn as sand settling on a sounding plate.
colors:
  plate-night: "oklch(0.205 0.03 203)"
  rail-night: "oklch(0.178 0.028 206)"
  surface: "oklch(0.245 0.034 202)"
  surface-2: "oklch(0.285 0.037 201)"
  surface-3: "oklch(0.325 0.039 200)"
  hairline: "oklch(0.355 0.035 201)"
  hairline-strong: "oklch(0.6 0.04 196)"
  sand-ink: "oklch(0.955 0.02 88)"
  sand-muted: "oklch(0.8 0.032 100)"
  brass: "oklch(0.83 0.12 82)"
  brass-hover: "oklch(0.88 0.11 86)"
  brass-ink: "oklch(0.24 0.045 72)"
  brass-soft: "oklch(0.83 0.12 82 / 0.15)"
  right-bluish-green: "oklch(0.8 0.13 166)"
  wrong-vermilion: "oklch(0.76 0.15 40)"
  caution-straw: "oklch(0.87 0.12 102)"
  sand: "oklch(0.93 0.035 88)"
  plate: "oklch(0.3 0.04 198)"
  plate-edge: "oklch(0.42 0.045 196)"
  lamp: "oklch(0.62 0.07 82 / 0.17)"
  floor: "oklch(0.12 0.03 212 / 0.55)"
  day-canvas: "oklch(0.966 0.012 190)"
  day-surface: "oklch(0.992 0.005 190)"
  day-ink: "oklch(0.255 0.035 212)"
  day-muted: "oklch(0.46 0.035 206)"
  day-bronze: "oklch(0.5 0.1 62)"
  day-sand: "oklch(0.36 0.05 205)"
  day-plate: "oklch(0.93 0.02 192)"
typography:
  display:
    fontFamily: "Schibsted Grotesk Variable, -apple-system, system-ui, sans-serif"
    fontSize: "clamp(2rem, 5vw, 2.5rem)"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Schibsted Grotesk Variable, -apple-system, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Schibsted Grotesk Variable, -apple-system, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.35
  body:
    fontFamily: "Schibsted Grotesk Variable, -apple-system, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  reading:
    fontFamily: "Schibsted Grotesk Variable, -apple-system, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.625
  label:
    fontFamily: "Schibsted Grotesk Variable, -apple-system, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.4
  figure:
    fontFamily: "Schibsted Grotesk Variable, -apple-system, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.2
    fontFeature: "\"tnum\" 1"
rounded:
  control: "0.875rem"
  card: "1.375rem"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  section: "28px"
components:
  button-primary:
    backgroundColor: "{colors.brass}"
    textColor: "{colors.brass-ink}"
    rounded: "{rounded.full}"
    padding: "0 20px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.brass-hover}"
  button-secondary:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.sand-ink}"
    rounded: "{rounded.full}"
    padding: "0 20px"
    height: "44px"
  button-secondary-hover:
    backgroundColor: "{colors.surface-3}"
  button-ghost:
    textColor: "{colors.sand-ink}"
    rounded: "{rounded.full}"
    padding: "0 20px"
    height: "44px"
  answer-button:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.sand-ink}"
    rounded: "{rounded.control}"
    height: "64px"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.card}"
    padding: "24px"
  list-row:
    textColor: "{colors.sand-ink}"
    rounded: "{rounded.control}"
    padding: "12px"
    height: "64px"
  segmented-checked:
    backgroundColor: "{colors.brass}"
    textColor: "{colors.brass-ink}"
    rounded: "{rounded.full}"
    height: "40px"
  nav-item-active:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.sand-ink}"
    rounded: "{rounded.full}"
    height: "48px"
---

# Design System: Ohrwerk

## Overview

**Creative North Star: "Klangfiguren"**

Ohrwerk makes sound visible the way Ernst Chladni did: sand scattered on a metal plate gathers on the plate's nodal lines when it sounds. The whole interface is that plate at night, played in a quiet concert hall: a warm lamp glows from above the page, a fine grain of sand lies in the ground, and the verdigris-slate deepens towards the bottom. The text is sand-white, and brass marks the one thing to do next. Each question plays on a real-looking plate of turned metal with a brass medallion at its centre; every tone sends a wave through the sand at the moment it sounds, and when the learner answers the sand rushes into the figure of the answer while the same figure draws itself on the correct button. Nodal-line figures are the only ornament the system owns. They appear on the course path, in the answer buttons, on the daily plate, on the week's small plates and, large, in the header of each main area.

The density is that of a calm practice tool for short evening sessions on an iPhone. Structure comes from open, hairline-ruled lists and sections, not from stacks of identical boxes. Raised surfaces are kept for things the hand touches (answer buttons, the plate, primary actions, grouped settings) and for the focused working card of a course unit. Motivation stays quiet: no confetti, no points, no pop-ups. The plate filling with sand is the reward.

The world rejects four things the learner named: childish or comic looks, office-like sobriety, restless colour, and anything harder to read.

**Key Characteristics:**
- Dark verdigris ground by default (light "day plate" theme selectable), never neutral black.
- One brass accent for action and progress; right/wrong use Okabe-Ito bluish green and vermilion, always with icon and text.
- Schibsted Grotesk everywhere, bold display, tabular numerals where figures change or line up.
- Round forms: pill buttons, round plates, round icon wells.
- Chladni figures computed from `cos(nπx)cos(mπy) ± cos(mπx)cos(nπy)` are the only decoration.

## Colors

A patinated bronze plate: cool blue-green grounds at hue ~200, warm sand ink at ~88, and brass at ~82 as the single voice of action.

### Primary
- **Brass** (`{colors.brass}`): the primary button, the checked segment, progress bars, the active week dots and the plate's medallion. Brass means "this is what you do next" or "this is how far you are".
- **Brass Ink** (`{colors.brass-ink}`): text and icons on brass.
- **Brass Haze** (`{colors.brass-soft}`): the selected state of chips, the active course row and the current unit's halo.

### Secondary
- **Bluish Green "Richtig"** (`{colors.right-bluish-green}`): a correct answer, a reached goal, a passed lesson. Always with a check icon and the word.
- **Vermilion "Falsch"** (`{colors.wrong-vermilion}`): a wrong answer or a destructive action. Always with an X icon and the word.
- **Straw** (`{colors.caution-straw}`): warnings such as "Typische Verwechslung" and a lesson that did not pass yet.

### Neutral
- **Verdigris Night** (`{colors.plate-night}`): the page ground.
- **Rail** (`{colors.rail-night}`): the sidebar and the bottom tab bar, one step deeper than the page.
- **Surface 1–3** (`{colors.surface}`, `{colors.surface-2}`, `{colors.surface-3}`): raised controls and their hover and pressed steps.
- **Hairline** (`{colors.hairline}`) and **Strong Hairline** (`{colors.hairline-strong}`): 1px rules between list rows and sections, and the course path's spine.
- **Sand Ink** (`{colors.sand-ink}`) and **Sand Muted** (`{colors.sand-muted}`): body text and secondary text.
- **Sand** (`{colors.sand}`), **Plate** (`{colors.plate}`) and **Plate Edge** (`{colors.plate-edge}`): the material of the signature plate. Sand is drawn as grains on a canvas, the plate is the round disc underneath, and the edge is its 1px rim.
- **Lamp** (`{colors.lamp}`) and **Floor** (`{colors.floor}`): two fixed radial glows behind every page (`body::before`), warm light from above and a deeper ground below. Over them lies the **Grain**, an SVG noise of sand-coloured specks at 24% (`--grain`, `body::after`). Text contrast is tested on both glows.
- **Day plate** (`{colors.day-canvas}`, `{colors.day-surface}`, `{colors.day-ink}`, `{colors.day-muted}`, `{colors.day-bronze}`, `{colors.day-sand}`, `{colors.day-plate}`): the light theme. It is the same plate by day: pale patina ground, verdigris ink, bronze action and dark sand.

### Named Rules
**The One Brass Rule.** Brass marks action and progress only. It is never used for decoration, for headings or for a second competing button on the same row.

**The Signal Pair Rule.** Right and wrong are never colour alone. Bluish green comes with a check icon and "Richtig", vermilion with an X and "Falsch".

**The Tested Contrast Rule.** Every text/ground pair is held to WCAG AA in `src/ui/theme/tokens.test.ts`: 4.5:1 for text, 3:1 for sand grains on the plate. A new token pair is added there before it ships.

## Typography

**Display Font:** Schibsted Grotesk Variable (self-hosted via @fontsource, OFL-1.1), falling back to the system sans.
**Body Font:** the same family.
**Label/Mono Font:** the system monospace, only for keyboard hints and the lesson timer.

**Character:** A sturdy newspaper grotesk with firm bold weights and a friendly, open lowercase. It reads easily at night and in sunlight without becoming cute or bureaucratic.

### Hierarchy
- **Display** (700, 2rem on phones and 2.5rem from 640px, line-height 1.1, tracking -0.025em): the page title, once per page.
- **Headline** (700, 1.25rem, -0.01em): section headings in open sections and course sections.
- **Title** (600, 1.125rem): card titles, unit titles and list-row titles.
- **Body** (400, 1rem, 1.5): everything else. Intros are capped at 60ch.
- **Reading** (400, 1.0625rem, 1.625): booklet ("Lernheft") paragraphs, capped at 65ch.
- **Label** (600, 0.875rem, muted): the name above a value ("Tagesziel", "Streak"), with a small brass icon.
- **Figure** (700, 1.25–1.5rem, tabular): numbers that matter, such as goal progress, streak and statistics.

### Named Rules
**The Heading Speaks Rule.** No kicker or eyebrow sits above a heading. Context ("Einheit 3 · offen", "Abschnitt 1 von 6") goes below the heading in muted text.

**The Tabular Rule.** Numbers that change while you watch (timers, live counts, live measurements) and table columns use tabular figures so they do not jitter. Prose, meta lines, dates, versions and stat values stay proportional: in Schibsted Grotesk tabular figures also widen the colon, comma and full stop to figure width, which reads as "Abschnitt 1 : …" or "0 . 1 . 0". Where tabular figures are needed and the text holds such punctuation (clocks like "4:05", decimals like "1,9 s", dates in table cells), wrap it in `Figures`: the digits stay tabular, the punctuation narrow.

**The Separator Rule.** Meta lines join facts with `SEP` (a no-break space, "·", a space), so a wrapped line never starts with "·". A number that belongs to a name ("Üben 2", "Mischen 3") and a direction arrow after an interval ("große Terz ↑") are bound to it with a no-break space.

## Layout

The mobile layout is a single column with 16px side padding and a fixed bottom tab bar (Start, Lernen, Üben, Statistik, Einstellungen) on the rail colour. From 1024px a 256px sidebar replaces the tab bar. Content columns stay narrow (48rem; 72rem only for wide data pages), so lines remain readable on a Mac. The spacing base is 4px. Rows inside a group sit 8–12px apart, sections are separated by 28–40px and a top hairline, and there is more space above a heading than below it.

Lessons use their own full-height screen without the navigation: header with progress, the plate in the centre (11–13rem, 6rem on very low landscape screens), answers below in a one- or two-column grid. On phones "Prüfen" sits in a fixed bar in the thumb zone and the feedback sheet slides up in the same place; from 640px both sit in the flow right under the answers.

**The Open Page Rule.** A page is built from open sections ruled by hairlines. A box is used only when the content is one thing the hand works with (a settings group, the unit card, the training plan), never as the default wrapper.

## Elevation & Depth

Depth is mostly tonal: rail below the canvas, surfaces one step above it. Raised controls carry a 1px inset hairline (`inset 0 0 0 1px var(--border)`) instead of a border, so the edges stay crisp in both themes. Real shadows always have an offset and a blur and appear only on things that are pressed or float: the brass primary button, answer keys, the plate, the medallion, the feedback sheet on phones, the path signpost, and floating layers (dialogs and toasts). All light comes from one lamp above and to the left (−118° on screen), so sheens, bevels and cast shadows agree.

### Shadow Vocabulary
- **Brass lift** (`inset 0 1px 0 oklch(1 0 0 / 0.35), 0 1px 2px oklch(0.15 0.03 210 / 0.35), 0 8px 20px -10px oklch(0.55 0.12 75 / 0.7)`): the primary button. A light top edge and a warm cast shadow.
- **Plate rest** (`.plate-rest`: a tight contact shadow plus a long soft shadow cast down and to the right, away from the lamp; lighter in the day theme): the round plate lying on the page. Its rim, bevel and sheen are painted on the canvas (`plate-paint.ts`).
- **Medallion** (`.medallion`): the brass play knob. Layered gradients give an engraved ring, lathe lines and a conic sheen from the lamp side (−28°), with an inset top light and bottom shade.
- **Key lift** (`var(--key-lift)`: `0 1px 1px …/0.4, 0 7px 14px -9px …/0.75`; lighter in the day theme): answer buttons at rest, with their inset hairline. Pressed, it collapses to `var(--key-press)` (`0 0 1px …`), a contact line, while the key travels down (see Buttons).
- **Sheet** (`inset 0 1px 0 oklch(1 0 0 / 0.07), 0 -12px 32px -14px var(--floor)`): the feedback sheet and the "Prüfen" bar on phones, cast upwards onto the page they slide over. From 640px they lie in the flow without it.
- **Signpost** (`0 6px 14px -6px var(--floor)`): the brass "Hier geht’s weiter" marker on the course path.
- **Floating** (`var(--shadow)`: `0 1px 2px …/0.45, 0 12px 32px -8px …/0.55`): dialogs, toasts and the audio gate.

### Named Rules
**The Flat Until Touched Rule.** Sections, lists and stats are flat. Shadows belong to things that are pressed or that float.

## Shapes

Everything a finger presses is round or softly rounded. Buttons, chips, the segmented track, navigation items and icon wells are pills or circles (9999px). Answer buttons and list rows use the control radius (0.875rem), and cards and notices use the card radius (1.375rem). The plate is always a perfect circle with a 1px edge. Nodal figures are thin lines (1.4px, non-scaling) in sand. On the course path they are drawn as dotted grains (stroke-dasharray `0 5`, round caps), so each unit node reads as a tiny sand figure.

## Components

### Buttons
- **Shape:** pill (9999px); heights 36px (sm), 44px (md) and 56px (lg); weight 600.
- **Primary:** brass with brass ink and the brass lift shadow, at most one per view.
- **Secondary:** surface-2 with an inset hairline, hover surface-3.
- **Ghost:** text only, hover surface-2; used for "Lernheft", "Darstellung anpassen" and quiet actions.
- **Danger:** secondary shape with vermilion text, hover vermilion haze.
- **Focus / Press:** a 2px brass outline offset by 2px. **Key travel** (`key-travel`): pressing moves the control 2px down and to 97.5% in 60ms while its soft shadow collapses to a contact line; on release it springs back over 280ms with a slight overshoot (`cubic-bezier(0.25, 1.55, 0.45, 1)`). Used on all buttons and answer keys. The feel comes from motion and a soft shadow, never from a hard zero-blur "lip".
- **Disabled:** secondary, ghost and danger drop to 45% opacity. A disabled primary becomes a quiet surface-2 pill with muted text and a hairline instead of dimmed brass, so "Prüfen" lights up in brass only once the answer is complete.

### Chips
- **Style:** pills 44px high with a 1px hairline; off state transparent, on state brass haze with brass text, a 60% brass hairline and a check icon. Quick links on the start page are pills with a brass icon.

### Cards / Containers
- **Corner Style:** 1.375rem.
- **Background:** surface with a faint inset top light (`inset 0 1px 0 oklch(1 0 0 / 0.04)`).
- **Shadow Strategy:** none at rest (see Elevation).
- **Border:** none. The "open" variant has no background, only a hairline above and a headline-size title.
- **Internal Padding:** 20px on phones and 24px from 640px.

### Inputs / Fields
- **Style:** surface background, control radius, inset hairline.
- **Focus:** 2px brass outline with a 2px offset; the caret is brass.
- **Segmented control:** a surface-2 track with pill segments; the checked segment is brass. When the labels do not fit on one line, the segments wrap two per row instead of leaving one alone (`seg-option`).

### Navigation
- **Sidebar (≥1024px):** rail background with a 1px inset right hairline, the wordmark in bold, a search pill on the canvas, and pill items 48px high. The active item sits on surface with a hairline and a brass icon.
- **Tab bar (<1024px):** rail at 95% with a backdrop blur and a top hairline. The active icon sits in a 56×28px brass-haze pill with a bold label.
- **Glide:** the active marker is one element that glides from the old item to the new one (FLIP with the Web Animations API, 420ms, `cubic-bezier(0.16, 1, 0.3, 1)`, `use-glide.ts`). Both bars keep still during a page change.
- **Tabs:** underline tabs; the active tab has a 2px brass underline. When the row does not fit (320px phones, large text) it scrolls sideways and keeps the selected tab in view.

### List rows
- **Style:** open rows divided by hairlines, 64px minimum height. A 44px round icon well in plate colour with a brass icon, title and muted description, and a chevron that nudges 2px right on hover. Hover fills the row with surface.

### Sound Plate (signature)
A real object, drawn on a canvas (`SoundPlate`, `plate-sim.ts`, `plate-paint.ts`): turned metal with lathe rings, a faint patina, a sheen in two wedges from the lamp, a bevelled light edge, and 320–1500 sand grains in three tones, each with its own soft shadow, so grains that hop throw their shadow away from the lamp. The base layers are painted once per size and theme; each frame only draws grains and waves, and the loop stops as soon as nothing moves.

- **Waves in time with the music:** every note onset (`PlaybackHandle.notes`, grouped within 40 ms) sends one ring outward from the centre at the moment it is heard (`engine.heardTime`), and the grains it passes hop. The medallion is struck at the same instant (scale 0.93 → 1, 300 ms). **No wave may give the answer away** (`plate-waves.ts`): rhythm, melodic dictation and audio-engineering questions get no waves; chords, scale types, harmony and polyphony show only the first strike; everything else shows every onset.
- **Settle:** after the answer the sand rushes into the figure of the correct answer over 1150 ms (ease-out over 140 shaking steps, grains lift while they travel). The next question's plate takes over the lying sand (`carry`), so it visibly hops back from the figure into its loose scatter in 620 ms while the first tone already sounds.
- **Cost:** metal, medallion and grain sprites are painted once per size and theme and reused (`plateBase`, `plateSprites`); grains are stamped as ImageBitmaps.
- **Medallion:** the brass play knob in the centre (`.medallion`). On the start page a smaller brass boss sits on top of the sand instead.
- **Reduced motion:** no waves, no hops; the end state is drawn at once.

It appears in three places:
- **Question:** the play button is the medallion; after the answer the figure forms and draws itself on the correct button too.
- **Start ("Heute"):** today's figure, settled to the share of the daily goal reached, inside the Plate Dial.
- **Lesson end:** the lesson's figure inside the Plate Dial, fully formed on a pass and half-formed otherwise.

### Plate Dial
An engraved scale around a plate (`PlateDial`), like the bezel of an instrument: 60 fine ticks in sand at 30%, every fifth slightly longer, long ticks for sections. What is done lights up in brass, tick by tick, fast at first and easing out over 1000 ms, in step with the settling sand. On the start page the long ticks divide the daily goal; at the lesson end the dial fills to the score, a long tick to the plate's rim marks the pass line (bluish green once reached), and the score beside it counts up with the dial (screen readers get the final value at once). Decorative only; the numbers always stand as text.

### Week plates
The streak's seven days are seven small plates (`WeekPlates`; 28px, 44px on the day moment; plate colour with its edge). A day with a lesson shows that day's own figure in sand, today wears a 2px brass ring, and a day held by a rest day ("Pausentag") shows a muted Lucide shield. On the day moment today's figure traces itself in (`figure-trace`) right after the counter rolls.

### Day moment
Once a day, after the first lesson, a screen of its own sits between the lesson summary and the next step (`DayMomentGate`, `DayMoment.tsx`): the first click on a summary action shows it, and its "Weiter" then performs exactly that action. A plate-coloured medallion with a brass Lucide flame kindles (scale 0.6 → 1.06 → 1, 560ms), the streak number rolls like an odometer from yesterday's count to today's (out 360ms, in 640ms with overshoot), the week plates follow, and a single line names the milestone (3, 7, 14, 30, 50, 100 … 365 days) or the next day. Rest-day news and "Tagesziel erreicht" sit below a hairline as icon lines. Reaching the daily goal later gives a smaller second moment (brass target, "Tagesziel erreicht"). On phones the content is centred and "Weiter" sits low in the thumb zone. One cue (`cueStreak`) and one haptic tick; under reduced motion the final number stands at once. The heading takes focus for screen readers.

### Path signpost
On the course path the next lesson carries a brass signpost "Hier geht’s weiter" above its waypoint, left-aligned with a small pointer (`path-marker`: drops in 12px with a slight bounce, 560ms, once per visit), and the page scrolls that lesson to the centre. Coming back from a passed lesson, its waypoint springs in first (`path-settle`, scale 0.4 → 1.18 → 1, 600ms), the signpost follows at 700ms; a unit just completed springs its check badge the same way.

### Lesson progress
The lesson header uses the large progress bar (10px, springy width over 500ms). From three right answers in a row it turns brighter brass with an inset top light, a single light streak runs through it once per step (`progress-shine`, none under reduced motion), and a small straw flame with the count sits beside it (`text-warning`, `ohrwerk-pop` when the count changes). Inside the feedback sheet the same count appears as a badge on an opaque surface pill.

### Page figure
Each main area has its own large figure in the header (`PageFigure`, `page-figures.ts`: Lernen a quatrefoil inside nested diamonds, Üben a flower of round cells, Statistik a grid of cells, Einstellungen nested wavy squares), drawn as dotted sand at 30%, cropped by the right edge and faded towards the text. It sprinkles in from the centre when the page opens (1300 ms clip, none under reduced motion).

### Page transitions
React's `<ViewTransition>` wraps each page (`AppLayout`). Going forward the old page recedes (180 ms: fade, scale 0.985, 2px blur) and the new one rises 16px (440 ms); going back or up a level the old page sinks and the new one surfaces. Opening a course morphs its badge and title from the list row into the course page and back (520 ms). Background and navigation stay still. Redirects, the browser's own back gesture and reduced motion get no transition.

### Nodal Figure glyph
A small SVG of a Chladni mode's nodal lines, traced by marching squares and clipped to the circle (`NodalFigure`). Answer buttons show one glyph per choice; choices of one question get distinct, easily told-apart figures, and the same figure reappears on the plate when that answer is correct. Course units show their figure as dotted grains, growing richer from unit to unit. After an answer, the correct button traces the same figure in thin bluish-green lines behind its label (`figure-trace`, 1150 ms, in step with the plate).

### Answer grid
Answer buttons and answer slots sit in `answer-grid`: rows are filled evenly (4 answers become 2 × 2, 7 become 4 + 3) and a shorter last row is centred, never a lone straggler at the left. The column limit per width comes from the labels: on phones the longest word decides, from 640px the whole label, so "große Sekunde" stays on one line on the Mac.

### Keyboard marks
Pressed and active keys are brass; right and wrong use the feedback colours; a hint is warm straw; the given note (start tone, root) is patina blue (white key `oklch(0.85 0.07 225)`, black key `oklch(0.4 0.08 228)`), taken from the plate's world and clearly apart from brass, green and vermilion.

### Feedback
A sheet with an icon disc (check or X on bluish green or vermilion), a headline, the solution and a large "Weiter" button. On phones it slides up from the bottom edge over the "Prüfen" bar (`feedback-rise`, 420ms with a slight overshoot), rounded on top, capped at 80dvh with its own scroll, and a spacer keeps the page above reachable; if the answer (the keyboard, say) lies under it, the page scrolls it into view once, never past the header. From 640px it sits in the flow under the answers, fully rounded, and fades up (220ms). The tint is `--sheet-right` or `--sheet-wrong` layered over the surface, both in the contrast test. The headline varies ("Richtig!", "Genau!", "Sauber!", "Gut gehört!" …, stronger words from three in a row, never the same word twice running); screen readers always hear "Richtig:" first. The right answer key pops once (`answer-pop`, 420ms), a wrong one shakes (`answer-shake`, 380ms). Sounds stay pitchless (rhythmic drum figures) and come with an optional haptic tick.

### Learning aids
- **Hearing tip and trait lines:** a ghost "Hörtipp" button (key H) opens one muted line under the prompt; after a wrong answer the feedback sheet lists the sound traits of the right answer and of the given one as a plain list (`li[data-trait]`), never a nested card.
- **Mistake review:** at the lesson end, open rows divided by hairlines (`MistakeReview`): what was asked, what was answered, and two small secondary buttons "Anhören" and "Vergleichen". No colour beyond the usual text inks. Unsure hits follow the mistakes: a muted "richtig, aber unsicher" with a small warning-coloured Undo2 instead of the given answer, and only "Anhören".
- **Decision note:** after "Prüfen" with changes of mind, one text-sm line under the solution in the feedback sheet, led by a Lucide Undo2 (muted when hesitant, warning when unsure or when the right answer was there before a wrong one). Sure answers get no line; never a badge, colour block or number chip.
- **Listening screen ("Nebenbei hören"):** a focus page with a sticky header (close X), the sound plate with its small brass boss instead of the play medallion (aria-hidden, one seed for the whole round so it never rebuilds), the name in large type after the silent guess, a muted remaining time, and one primary button (Los geht’s / Pause / Weiter). The plate only settles into the answer's figure after the name appears, so it never gives the answer away.
- **Heute fürs Ohr:** a start-page section with a hairline on top, like the training block. Up to three items in a two-column grid from 640px: each has a 48px plate disc (tone of the day as a brass note name, Lucide ear or moon otherwise), a semibold title, muted text and small secondary buttons. "Gemacht" is a toggle (`aria-pressed`) that turns ghost with a green check.
- **Sound library rows:** open rows divided by hairlines with a 44px round play button at the start whose hit area stretches over the whole row (`after:absolute after:inset-0`; anything else pressable in the row sits above it at `z-10`). Secondary at rest; while its sound plays the row sits on surface and the button turns brass with a Square to stop. Name, quiet detail (songs), muted trait and, for intervals, the mnemonic titles. Each group has a semibold heading with a ghost "Alle anhören" on the right (its label names the group); from four groups a row of pill jump links, as in Settings. Klangtechnik rows get an A/B pair (44px, brass when active) under the text on phones and to the right from 640px.
- **Compare disclosure:** the only surface card on a library page, closed by default so the list starts in the first screen on phones (`details`): a summary row with a plate icon well, the title and a chevron that turns over 150ms (no turn under reduced motion). Inside: two native selects grouped with `optgroup`, a secondary button and a live line "Jetzt: …".
- **Counts after a title:** quiet (text-sm, muted, normal weight) so the name leads, e.g. "Intervalle 72 Klänge".
- **Area pills and start points:** the ten library areas appear on Üben as pill links with a brass icon, like the quick links. On Lernen, placement test and library share one surface card as two start points divided by a hairline (stacked on phones, side by side from 768px), each with a plate icon well, title, text and a secondary link button.

### Transport bar and waveform
The recording player (Heraushören) keeps its controls in a fixed bar at the bottom edge, so they stay in reach while the hand works the keyboard further down: a 2px brass line on top that runs with the music, skip back and forward by 5 s (Lucide rotate arrows with a tiny "5"), the 64px brass play button, the time (current semibold over the muted total) and the loop toggle at the right (`aria-pressed`, brass ring when on). During the "Zum Nachspielen" pause the time becomes "Jetzt du" in brass with the seconds left, and the toggle becomes a "Weiter" button. Surface at 95 % with blur, a hairline on top and an upward shadow with offset and blur, safe-area padding. When the bar is narrower than 19.5rem (a container query, so it follows the text size), the time moves into its own line above the buttons. The page reserves 8rem plus the safe area at the bottom and sets scroll padding for the sticky header and the bar, so focused controls are never hidden (WCAG 2.4.11).
The waveform is a slider on surface-2 with an inset hairline: muted bars, the played part clipped in brass from the same `--p` variable as the bar (no re-render per frame), the loop as a faint band between two edges, a thin playhead. Nothing moves while paused. The on-screen keyboard isolates its stacking context (`isolate`), so its black keys never paint over sticky headers.

## Do's and Don'ts

### Do:
- **Do** keep the dark verdigris plate (`{colors.plate-night}`) as the default ground and offer the day plate as an option.
- **Do** use brass only for the next action and for progress.
- **Do** pair every right/wrong colour with its icon and its word.
- **Do** use Chladni figures from `src/ui/figures/chladni.ts` as the only ornament, and give a new figure its meaning (answer, unit, day).
- **Do** build pages from open, hairline-ruled sections and lists; keep raised surfaces for things the hand presses.
- **Do** keep every motion to one authored moment per event (the settle takes 1150ms, page changes at most 520ms, all ease-out) and draw the end state at once under reduced motion, delays included.
- **Do** light every material from the same lamp above left (−118°).
- **Do** add every new text/ground pair to the contrast test.
- **Do** keep "Prüfen" and "Weiter" in the same spot, in the thumb zone on phones, so the hand never hunts between questions.
- **Do** give each day one quiet moment: the streak number rolls on once, the day's figure traces in, and "Weiter" leads to where the learner was going.

### Don't:
- **Don't** add confetti, points, hearts, leaderboards or pop-up praise; the settling sand, the varied word in the feedback sheet and the day moment are the reward.
- **Don't** fake a key with a hard zero-blur offset shadow ("lip"); the travel is motion plus a collapsing soft shadow.
- **Don't** give feedback sounds a pitch; they are rhythmic, pitchless drum figures so the ear stays clean for the next question.
- **Don't** put a kicker or eyebrow label above a heading.
- **Don't** wrap a page in stacks of same-size boxed cards, and never nest a card in a card.
- **Don't** use emoji or Unicode symbols as icons; icons come from Lucide at one stroke weight.
- **Don't** add a coloured side stripe wider than 1px to cards, rows or notices.
- **Don't** let anything loop or animate while the learner is not interacting; nothing may compete with listening.
- **Don't** let the plate reveal an answer: waves follow the policy in `plate-waves.ts`.
- **Don't** make it childish, office-grey, restless and colourful, or harder to read.
