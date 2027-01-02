---
name: Ohrwerk
description: Ear training from the first interval to the entrance exam, drawn as sand settling on a sounding plate and laid out like a native Apple app.
colors:
  plate-night: "oklch(0.205 0.03 203)"
  rail-night: "oklch(0.178 0.028 206)"
  surface: "oklch(0.255 0.034 202)"
  surface-2: "oklch(0.295 0.037 201)"
  surface-3: "oklch(0.335 0.039 200)"
  hairline: "oklch(0.355 0.035 201)"
  hairline-strong: "oklch(0.6 0.04 196)"
  sand-ink: "oklch(0.965 0.016 88)"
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
  floor: "oklch(0.12 0.03 212 / 0.55)"
  fill: "oklch(0.62 0.045 196 / 0.22)"
  fill-hover: "oklch(0.62 0.045 196 / 0.3)"
  separator: "oklch(0.45 0.035 200 / 0.7)"
  tertiary: "oklch(0.8 0.032 100 / 0.45)"
  glass: "oklch(0.27 0.034 202 / 0.86)"
  glass-edge: "oklch(1 0 0 / 0.12)"
  lens: "oklch(1 0 0 / 0.1)"
  day-canvas: "oklch(0.966 0.012 190)"
  day-surface: "oklch(0.992 0.005 190)"
  day-ink: "oklch(0.255 0.035 212)"
  day-muted: "oklch(0.46 0.035 206)"
  day-bronze: "oklch(0.5 0.1 62)"
  day-sand: "oklch(0.36 0.05 205)"
  day-plate: "oklch(0.93 0.02 192)"
typography:
  display:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Text, SF Pro, Inter Variable, system-ui, sans-serif"
    fontSize: "2.125rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.018em"
  headline:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Text, SF Pro, Inter Variable, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 700
    lineHeight: 1.27
    letterSpacing: "-0.018em"
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Text, SF Pro, Inter Variable, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.018em"
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Text, SF Pro, Inter Variable, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.29
    letterSpacing: "-0.017em"
  reading:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Text, SF Pro, Inter Variable, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.625
  label:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Text, SF Pro, Inter Variable, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 600
    lineHeight: 1.33
  figure:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Text, SF Pro, Inter Variable, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 700
    lineHeight: 1.27
    fontFeature: "\"tnum\" 1"
rounded:
  control: "0.875rem"
  card: "1.5rem"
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
    backgroundColor: "{colors.fill}"
    textColor: "{colors.sand-ink}"
    rounded: "{rounded.full}"
    padding: "0 20px"
    height: "44px"
  button-secondary-hover:
    backgroundColor: "{colors.fill-hover}"
  button-ghost:
    textColor: "{colors.brass}"
    rounded: "{rounded.full}"
    padding: "0 20px"
    height: "44px"
  answer-button:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.sand-ink}"
    rounded: "{rounded.control}"
    height: "64px"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.card}"
    padding: "20px"
  chip:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.sand-ink}"
    rounded: "{rounded.full}"
    padding: "0 16px"
    height: "44px"
  chip-selected:
    backgroundColor: "{colors.brass-soft}"
    textColor: "{colors.brass}"
  list-row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.sand-ink}"
    padding: "12px 16px"
    height: "56px"
  segmented-checked:
    backgroundColor: "{colors.brass}"
    textColor: "{colors.brass-ink}"
    rounded: "{rounded.full}"
    height: "40px"
  nav-item-active:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.sand-ink}"
    rounded: "{rounded.full}"
    height: "48px"
  tab-bar:
    backgroundColor: "{colors.glass}"
    rounded: "{rounded.full}"
    height: "62px"
  tab-active:
    backgroundColor: "{colors.lens}"
    textColor: "{colors.brass}"
    rounded: "{rounded.full}"
---

# Design System: Ohrwerk

## Overview

**Creative North Star: "Klangfiguren"**

Ohrwerk makes sound visible the way Ernst Chladni did: sand scattered on a metal plate gathers on the plate's nodal lines when it sounds. The whole interface is that plate at night: a deep verdigris-slate ground with a fine grain of sand in it, and the same grain on every card, so each surface reads as a sanded piece of the plate. The text is sand-white, and brass is the tint: it marks what to do next and how far you are. Each question plays on a real-looking plate of turned metal with a brass medallion at its centre; every tone sends a wave through the sand at the moment it sounds, and when the learner answers the sand rushes into the figure of the answer while the same figure draws itself on the correct button. Nodal-line figures are the only ornament the system owns. They appear on the course path, in the answer buttons, on the daily plate, on the week's small plates and, large, in the header of each main area.

The structure is that of a native iPhone app (D-180), so nothing reads as a generated template: the system font (SF Pro on Apple devices) in Apple's text styles, one large bold title per page, inset grouped lists on sanded cards with hairline separators that start after the icon, soft translucent fills instead of outlined controls, round pill buttons throughout, a floating glass tab bar with filled symbols, and a back link in the tint above the title on sub pages. The density is that of a calm practice tool for short evening sessions on an iPhone. Motivation stays quiet: no confetti, no points, no pop-ups. The plate filling with sand is the reward.

The world rejects four things the learner named: childish or comic looks, office-like sobriety, restless colour, and anything harder to read.

**Key Characteristics:**
- Dark verdigris ground by default (light "day plate" theme selectable), never neutral black.
- A fine sand grain in the ground and on every card, at the same strength.
- One brass tint for action, place and progress; right/wrong use Okabe-Ito bluish green and vermilion, always with icon and text.
- The system font (SF Pro on Apple devices, Inter elsewhere) in Apple's text styles, one large bold title per page, tabular numerals where figures change or line up.
- Native iOS structure: inset grouped lists, soft fills instead of outlines, 0.5px separators, a floating glass tab bar.
- Round forms: pill buttons, round plates, round icons.
- Chladni figures computed from `cos(nπx)cos(mπy) ± cos(mπx)cos(nπy)` are the only decoration.

## Colors

A patinated bronze plate: cool blue-green grounds at hue ~200, warm sand ink at ~88, and brass at ~82 as the single voice of action.

### Primary
- **Brass** (`{colors.brass}`): the tint. The primary button, text buttons and back links, the checked segment, the switch, the current tab and sidebar icon, list-row icons, progress bars, the active week dots and the plate's medallion. Brass means "this is what you do", "you are here" or "this is how far you are".
- **Brass Ink** (`{colors.brass-ink}`): text and icons on brass.
- **Brass Haze** (`{colors.brass-soft}`): the selected state of chips and choice tiles, the hover of text buttons and the current unit's halo.

### Secondary
- **Bluish Green "Richtig"** (`{colors.right-bluish-green}`): a correct answer, a reached goal, a passed lesson. Always with a check icon and the word.
- **Vermilion "Falsch"** (`{colors.wrong-vermilion}`): a wrong answer or a destructive action. Always with an X icon and the word.
- **Straw** (`{colors.caution-straw}`): warnings such as "Typische Verwechslung" and a lesson that did not pass yet.

### Neutral
- **Verdigris Night** (`{colors.plate-night}`): the page ground.
- **Rail** (`{colors.rail-night}`): the sidebar on the Mac, one step deeper than the page.
- **Surface 1–3** (`{colors.surface}`, `{colors.surface-2}`, `{colors.surface-3}`): cards and grouped lists (surface) and the disabled primary button (surface-2).
- **Fill** (`{colors.fill}`) and **Fill Hover** (`{colors.fill-hover}`): the soft translucent ground of secondary buttons, chips, segmented tracks, answer keys, the round search button and pressed rows, like iOS's system fills. Translucent, so one value works on the canvas and on a card.
- **Separator** (`{colors.separator}`): 0.5px hairlines between the rows of a grouped list and above open sections.
- **Tertiary** (`{colors.tertiary}`): chevrons at the end of list rows and disclosures.
- **Glass** (`{colors.glass}`), **Glass Edge** (`{colors.glass-edge}`) and **Lens** (`{colors.lens}`): the floating tab bar, toasts and the transport bar, with their 0.5px edge; the lens is the soft pill under the current tab. Glass stays 84–86% opaque, so it is legible where `backdrop-filter` is missing.
- **Hairline** (`{colors.hairline}`) and **Strong Hairline** (`{colors.hairline-strong}`): the course path's spine and the 1px edge of text fields and selects, kept for its 3:1 contrast.
- **Sand Ink** (`{colors.sand-ink}`) and **Sand Muted** (`{colors.sand-muted}`): body text and secondary text.
- **Sand** (`{colors.sand}`), **Plate** (`{colors.plate}`) and **Plate Edge** (`{colors.plate-edge}`): the material of the signature plate. Sand is drawn as grains on a canvas, the plate is the round disc underneath, and the edge is its 1px rim.
- **Floor** (`{colors.floor}`): the deep shade in cast shadows under the feedback sheet and the path signpost.
- **Grain**: an SVG noise of sand-coloured specks at 24% over the ground (`--grain`, `body::after`) and the same noise, pre-multiplied to the same strength, on cards (`--grain-soft`, the `sand` utility), so the sand runs on unbroken from ground to card. The earlier lamp glow is gone (D-180).
- **Day plate** (`{colors.day-canvas}`, `{colors.day-surface}`, `{colors.day-ink}`, `{colors.day-muted}`, `{colors.day-bronze}`, `{colors.day-sand}`, `{colors.day-plate}`): the light theme. It is the same plate by day: pale patina ground, verdigris ink, bronze action and dark sand.

### Named Rules
**The One Brass Rule.** Brass is the tint, as on iOS: it marks what you can do (the primary button, text buttons, back links), where you are (the current tab) and how far you are (progress). It is never used for decoration or headings, and a row never holds two filled brass buttons.

**The Signal Pair Rule.** Right and wrong are never colour alone. Bluish green comes with a check icon and "Richtig", vermilion with an X and "Falsch".

**The Tested Contrast Rule.** Every text/ground pair is held to WCAG AA in `src/ui/theme/tokens.test.ts`: 4.5:1 for text, 3:1 for sand grains on the plate. A new token pair is added there before it ships.

**The Increased Contrast Rule.** With "Increase Contrast" on (iPhone and Mac, `prefers-contrast: more`) the same world speaks louder, as Apple's apps do (D-182): muted text, separators, chevrons, hairlines and fills get stronger, brass, green and vermilion get darker by day and brighter by night, bars turn opaque instead of glass, and the grain drops to 10%. The test holds these themes to stricter floors: 7:1 for text (also muted text on glass), 5.5:1 for brass, 3:1 for separators and chevrons. "Reduce Transparency" makes the bars opaque where the browser reports it (Chrome and Edge; Safari does not yet). The frosted ground of the compact title and the lesson header is one token, `--veil`.

**The OKLab Mix Rule.** Colours are mixed in OKLab, never in a space with a hue (OKLCH, LCH, HSL, HWB). The build writes the tokens as `lab()`, and converting a very pale one into a hue space can drop its hue, which Chrome then paints as red: the frosted header of a lesson turned pink by day (D-190). Mixed with transparent, white or black, OKLab gives exactly the colour OKLCH would have given. `src/ui/theme/color-mix.test.ts` holds every stylesheet and component to it.

## Typography

**Font:** the system font. iPhone, iPad and Mac show SF Pro through `-apple-system` (never bundled). Other devices get Inter Variable with its optical-size axis (OFL-1.1, self-hosted via @fontsource), the closest free match; the service worker caches it only when a device asks for it, so Apple devices never download it.
**Label/Mono Font:** the system monospace, only for keyboard hints and the lesson timer.

**Character:** Apple's own voice: neutral, exact and very legible at night and in sunlight; optical sizes keep small text open and large titles tight. The identity comes from the sand and the plate, not from a display face.

### Hierarchy
Apple's text styles at their default size are mapped onto Tailwind's scale in `@theme` (`text-xs` Footnote 13/18, `text-sm` Subhead 15/20, `text-base` Body 17/22, `text-lg` Title 3 20/25, `text-xl` Title 2 22/28, `text-2xl` Title 1 28/34, `text-3xl` Large Title 34/41), each with Apple's tracking.
- **Display / Large Title** (700, 34/41 on phones, up to 2.5rem from 640px, tracking -0.018em): the page title, once per page, shrunk to fit so its longest word never breaks (`PageHeader`, `text-fit.ts`).
- **Headline / Title 2** (700, 22/28): section headings on course pages.
- **Title / Title 3** (600, 20/25): headings above grouped lists, card titles and unit titles.
- **Body** (400, 17/22): everything else, buttons included. Row titles are semibold. Intros are capped at 60ch.
- **Reading** (400, 17px, 1.625): booklet ("Lernheft") paragraphs, capped at 65ch.
- **Label / Subhead** (600, 15/20, muted): the name above a value ("Tagesziel", "Streak"); descriptions in rows use the same size at 400.
- **Footnote** (13/18): small print; tab labels use 10px medium.
- **Figure** (700, 22px, tabular): numbers that matter, such as goal progress, streak and statistics.

### Named Rules
**The Heading Speaks Rule.** No kicker or eyebrow sits above a heading. Context ("Einheit 3 · offen", "Abschnitt 1 von 6") goes below the heading in muted text.

**The Tabular Rule.** Numbers that change while you watch (timers, live counts, live measurements) and table columns use tabular figures so they do not jitter. Prose, meta lines, dates, versions and stat values stay proportional: in some fonts tabular figures also widen the colon, comma and full stop to figure width, which reads as "Abschnitt 1 : …" or "0 . 1 . 0". Where tabular figures are needed and the text holds such punctuation (clocks like "4:05", decimals like "1,9 s", dates in table cells), wrap it in `Figures`: the digits stay tabular, the punctuation narrow.

**The System Text Size Rule.** The whole interface is set in rem, so one factor scales it: the in-app "Textgröße" (100–150%) times, on iPhone and iPad, the text size chosen in the system settings, as in Apple's apps (D-183, `system-text.ts`). Safari reveals that size through the system font `-apple-system-body` (17px at the standard size), measured on an invisible probe before the first paint (`index.html`) and again when the app becomes visible or the probe changes size. A smaller system size never shrinks the app, and together the factor stays within the tested 100–150%. The Mac and other browsers keep the in-app setting alone. Under the slider a line names the combined size whenever the system adds to it.

**The Separator Rule.** Meta lines join facts with `SEP` (a no-break space, "·", a space), so a wrapped line never starts with "·". A number that belongs to a name ("Üben 2", "Mischen 3") and a direction arrow after an interval ("große Terz ↑") are bound to it with a no-break space.

## Layout

The mobile layout is a single column with 20px side padding (24px from 640px) and a floating tab bar (Start, Lernen, Üben, Statistik, Einstellungen). Like iOS layout margins, the 20px stay fixed when the in-app text size grows, so long German words keep their room. The tab bar is a glass capsule 10px above the bottom edge (plus part of the safe area) and 12px in from the sides. Pages reserve 6rem plus the safe area below it, so the last row scrolls clear. From 1024px a 256px sidebar replaces the tab bar. Content columns stay narrow (48rem; 72rem only for wide data pages), so lines remain readable on a Mac. The spacing base is 4px. Every page opens with its large title (with a round search button beside it on phones); sub pages put a brass back link above the title. Rows of one group share a card, groups are separated by 28–40px, and there is more space above a heading than below it.

Lessons use their own full-height screen without the navigation: header with progress, the plate in the centre (11–13rem, 6rem on very low landscape screens), answers below in a one- or two-column grid. On phones "Prüfen" sits in a fixed bar in the thumb zone and the feedback sheet slides up in the same place; from 640px both sit in the flow right under the answers.

**The Grouped Page Rule.** A page is built like iOS Settings: related rows sit together on one sanded card with their heading outside, above it; running text and statistics may stand open under a separator. A card never sits inside a card, and no card wraps a single line just to be a box.

## Elevation & Depth

Depth is mostly tonal: rail below the canvas, cards one step above it, fills one translucent step above whatever they lie on. Controls carry no border or outline; the fill is their edge. Only text fields and selects keep a 1px strong hairline, so their edge meets 3:1. Real shadows always have an offset and a blur and appear only on things that float or belong to the plate: the plate, the medallion, the feedback sheet on phones, the path signpost, the switch thumb and floating layers (the tab bar, dialogs and toasts). The primary button is flat brass. Answer keys lie flat in the dark and keep a soft key shadow only by day. All light on the plate comes from one lamp above and to the left (−118° on screen), so sheens, bevels and cast shadows agree.

### Shadow Vocabulary
- **Plate rest** (`.plate-rest`: a tight contact shadow plus a long soft shadow cast down and to the right, away from the lamp; lighter in the day theme): the round plate lying on the page. Its rim, bevel and sheen are painted on the canvas (`plate-paint.ts`).
- **Medallion** (`.medallion`): the brass play knob. Layered gradients give an engraved ring, lathe lines and a conic sheen from the lamp side (−28°), with an inset top light and bottom shade.
- **Key lift** (`var(--key-lift)`): answer keys at rest by day (`0 1px 1px …/0.14, 0 7px 14px -9px …/0.32`); none in the dark theme, where the fill carries the key. Pressed, it collapses to `var(--key-press)` (`0 0 1px …`), a contact line, while the key travels down (see Buttons).
- **Sheet** (`inset 0 1px 0 oklch(1 0 0 / 0.07), 0 -12px 32px -14px var(--floor)`): the feedback sheet and the "Prüfen" bar on phones, cast upwards onto the page they slide over. From 640px they lie in the flow without it.
- **Signpost** (`0 6px 14px -6px var(--floor)`): the brass "Hier geht’s weiter" marker on the course path.
- **Glass** (`var(--glass-shadow)`: `0 10px 30px …/0.6`, lighter by day): the floating tab bar and the transport bar, with a 0.5px glass edge.
- **Floating** (`var(--shadow)`: `0 1px 2px …/0.45, 0 12px 32px -8px …/0.55`): dialogs, toasts and the audio gate.

### Named Rules
**The Flat Until Touched Rule.** Cards, lists and stats are flat. Shadows belong to things that float and to the plate.

## Shapes

Everything a finger presses is round or softly rounded. Buttons, chips, the segmented track, navigation items, the tab bar and its lens, and icon wells are pills or circles (9999px); a square button never appears. Answer buttons use the control radius (0.875rem); cards, grouped lists and notices use the card radius (1.5rem). The plate is always a perfect circle with a 1px edge. Nodal figures are thin lines (1.4px, non-scaling) in sand. On the course path they are drawn as dotted grains (stroke-dasharray `0 5`, round caps), so each unit node reads as a tiny sand figure.

## Components

### Buttons
- **Shape:** pill (9999px); heights 36px (sm), 44px (md) and 50px (lg, like iOS's large buttons); weight 600, 17px text from md.
- **Primary:** flat brass with brass ink, at most one per view; pressed it dims to 80%.
- **Secondary:** the soft fill, hover fill-hover, pressed 75%.
- **Ghost (text button):** brass text without a ground, hover brass haze; used for "Lernheft", "Alle anhören" and quiet actions.
- **Danger:** the fill with vermilion text, hover vermilion haze.
- **Focus / Press:** a 2px brass outline offset by 2px. **Key travel** (`key-travel`): pressing moves the control 2px down and to 97.5% in 60ms (an answer key's day shadow collapses to a contact line); on release it springs back over 280ms with a slight overshoot (`cubic-bezier(0.25, 1.55, 0.45, 1)`). Used on all buttons and answer keys. The feel comes from motion and a soft shadow, never from a hard zero-blur "lip".
- **Disabled:** secondary, ghost and danger drop to 45% opacity. A disabled primary becomes a quiet surface-2 pill with muted text instead of dimmed brass, so "Prüfen" lights up in brass only once the answer is complete.

### Chips
- **Style:** borderless pills 44px high on the fill, weight 500 (`chipClasses`). Selected they turn brass haze with brass text, and a toggle adds a check icon, so the state is never colour alone. Quick links, jump links (Settings, library), search suggestions and area links use the same pill, with a brass icon where they have one.

### Cards / Containers
- **Corner Style:** 1.5rem.
- **Background:** surface with the sand grain (`sand`).
- **Shadow Strategy:** none (see Elevation).
- **Border:** none. The "open" variant has no background, only a 0.5px separator above and a headline-size title.
- **Internal Padding:** 16px on phones and 20px from 640px.

### Inputs / Fields
- **Style:** text fields and selects: surface background, control radius and a 1px strong hairline (3:1).
- **Focus:** 2px brass outline with a 2px offset; the caret is brass.
- **Switch:** iOS size (51 × 31px), a 27px thumb with a small shadow; on it is brass with a brass-ink thumb (200ms). While pressed the thumb stretches to 33px towards the middle, as in iOS; a disabled switch keeps still. It is a real checkbox laid invisibly over the drawn switch (D-182): Safari treats it as an iOS switch (`switch` attribute), which ticks by itself when a finger flips it, also from iOS 26.5, which no longer lets scripts tick. With "Vibration" off it is a silent checkbox. Android ticks through the Vibration API (`haptic('select')`).
- **Segmented control:** a fill track with pill segments; the checked segment is brass, the others sand text with a fill on hover. The brass thumb is one measured element that glides to the new choice (`seg-thumb`, 340ms, `--ease-ios`) and sinks to 95% while the checked segment is pressed. When the labels do not fit on one line, the segments wrap two per row instead of leaving one alone (`seg-option`).

### Navigation
- **Sidebar (≥1024px):** rail background with a 0.5px separator on the right, the wordmark in bold, a search pill on the fill, and pill items 48px high in medium weight. The current item sits on the fill with a 22px brass icon.
- **Tab bar (<1024px):** a floating glass capsule (84–86% glass with a backdrop blur, 0.5px edge, glass shadow) with five items: filled symbols from Phosphor (26px, MIT) over 10px medium labels. The current item is brass on the lens; labels shrink together to fit the longest word (`fitFont`).
- **Back link:** sub pages put a brass chevron and the parent's name above the title, as in iOS (`BackLink`). When the parent is the page just before in the history, it goes back there (same scroll position, back slide) instead of opening it anew.
- **Tab memory:** each tab keeps its last page and scroll position; tapping the current tab again goes to its first page, and on its first page scrolls to the top, as in iOS (`use-navigation.ts`).
- **Large title stretch (<1024px):** pulled past the top edge (iOS bounces there), the large title grows from its leading edge, quickly at first and then ever more reluctantly, to at most 110%, as in Apple's apps (`titleStretch`, D-182). Not under reduced motion, and not on the Mac.
- **Relaunch:** the installed app remembers the open page, its scroll position and the tab memory when it is left. Opened again from the home screen within 30 minutes it stands there again, the page following its place while it loads (at most 5s). Lessons and exercises are left out; the start page's "Weitermachen, wo du warst" picks them up (`relaunch.ts`, D-182). In a browser tab, or with an address that names a page, nothing changes.
- **Compact title (<1024px):** once the large title has scrolled under the top edge, a frosted bar fades in (200ms) with the title small and centred (17px semibold), on sub pages with the brass chevron and the parent's name (shortened, or the chevron alone, when the title needs the room). Tapping it scrolls to the top; its chevron uses the real back link. It is hidden from screen readers and the Tab key, which reach the real title and back link (`CompactTitle.tsx`, `compact-title.ts`).
- **Glide:** the active marker is one element that glides from the old item to the new one (FLIP with the Web Animations API, 420ms, `cubic-bezier(0.16, 1, 0.3, 1)`, `use-glide.ts`). Both bars keep still during a page change.
- **Tabs:** underline tabs; the active tab has a 2px brass underline. When the row does not fit (320px phones, large text) it scrolls sideways and keeps the selected tab in view.

### List rows
- **Style:** inset grouped, like iOS Settings: the rows of a group share one sanded card (`LinkList`), each at least 56px with a 22px brass icon, a semibold title, a muted description and a tertiary chevron. The 0.5px separator between rows starts after the icon. Hovered and pressed rows take the fill.

### Sound Plate (signature)
A real object, drawn on a canvas (`SoundPlate`, `plate-sim.ts`, `plate-paint.ts`): turned metal with lathe rings, a faint patina, a sheen in two wedges from the lamp, a bevelled light edge, and 320–1500 sand grains in three tones, each with its own soft shadow, so grains that hop throw their shadow away from the lamp. The base layers are painted once per size and theme; each frame only draws grains and waves, and the loop stops as soon as nothing moves.

- **Waves in time with the music:** every note onset (`PlaybackHandle.notes`, grouped within 40 ms) sends one ring outward from the centre at the moment it is heard (`engine.heardTime`), and the grains it passes hop. The medallion is struck at the same instant (scale 0.93 → 1, 300 ms). **No wave may give the answer away** (`plate-waves.ts`): rhythm, melodic dictation and audio-engineering questions get no waves; chords, scale types, harmony and polyphony show only the first strike; everything else shows every onset.
- **Settle:** after the answer the sand rushes into the figure of the correct answer over 1150 ms (ease-out over 140 shaking steps, grains lift while they travel). The next question's plate takes over the lying sand (`carry`), so it visibly hops back from the figure into its loose scatter in 620 ms while the first tone already sounds.
- **Cost:** metal, medallion and grain sprites are painted once per size and theme and reused (`plateBase`, `plateSprites`); grains are stamped as ImageBitmaps.
- **Medallion:** the brass play knob in the centre (`.medallion`). On the start page a smaller brass boss sits on top of the sand instead.
- **Reduced motion:** no waves, no hops; the end state is drawn at once.

It appears in three places:
- **Question:** the play button is the medallion; after the answer the figure forms and draws itself on the correct button too.
- **Start:** today's figure, settled to the share of the daily goal reached, inside the Plate Dial.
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
React's `<ViewTransition>` wraps each page (`AppLayout`); `navigation.ts` sets the kind of change as `data-nav` on the root. On phones and tablets it moves like iOS (500ms, `--ease-ios` = `cubic-bezier(0.32, 0.72, 0, 1)`): going deeper the new page slides in from the right over the old one, which gives way by 30% and darkens; going back is the exact reverse. Lessons and exercises rise as a sheet from the bottom over everything, tab bar included, and sink away when left. Switching tabs swaps the page at once, as in iOS. Each sliding page carries the ground (colour and sand grain, aligned to where it sat on screen), so none shows through the other. On the Mac it stays calm: a short cross-fade with a slight nudge, and opening a course morphs its badge and title from the list row into the course page and back (520ms). The bars and the compact title keep still. Redirects, typed addresses, the browser's own back gesture (Safari's edge swipe) and reduced motion get no transition. Going back restores the scroll position of that page; new pages start at the top. The pages a tap away (tabs, course, lesson, daily training, lesson book, search, song book) are loaded ahead once the app is idle, so the first tap starts moving at once (`warm-routes.ts`).

### Sheets
On phones every dialog is a sheet from the bottom edge (440ms, `--ease-ios`) with a grabber on top. It follows the finger from the grabber and title, or from its content when that is scrolled to the top; the dimming lightens as it goes. Released short it springs back (420ms); pulled past 45% of its height or flicked down it closes, gliding on from where it was (320ms). Upwards it gives only with rubber-band resistance, and a sheet springing back can be caught again. Sliders, fields and anything with its own gesture keep the finger. From 640px dialogs stay centred and fade out (140ms). Reduced motion closes at once (`sheet-drag.ts`).

### Touch
On iPhones every answer and "Prüfen" carry an invisible tap surface (`TapTick`, D-182): the finger lands on it, and when the tap brings a right answer it points to a hidden iOS switch, so the browser flips it for the finger and it ticks, also from iOS 26.5. A wrong answer gets no finger tick (colour, icon, word and sound tell it); the rest of a pattern still goes by script, so iOS 18 to 26.4 keep the double tick for wrong and the triple for a streak, and from 26.5 those stay silent. Should the button give way to the feedback within the same click, the surface stays in the page until the click is over (`keepInPage`). A double tap (twice "Nochmal hören") never zooms, pinch zoom stays. A long press on a control selects no text and opens no preview. Pages bounce at their edges but never reload (`overscroll-behavior`). Safari shows pressed states because the page listens for touches. The browser bar and status bar take exactly the ground colour (`THEME_COLORS`, `--canvas`).

The screen stays on while someone practises (`keep-awake.ts`, D-184), because a web app falls silent the moment the device locks: on every page while something sounds or the microphone hears someone sing (metronome, drone, voice range, a recording), and on focus pages until three minutes after the last touch, key or sound. After that the device's own auto-lock takes over again, as Apple asks of apps that hold the screen.

### Launch screen
The installed app opens on its own ground (D-185). iOS shows a launch image only when it matches the screen to the pixel, so the build makes one per iPhone and iPad size, upright and sideways, dark by default and light when the light theme is on (`launch-screens.ts`). Each shows only the empty ground in `--canvas`, as Apple asks: the app as it looks before its content arrives. A drawn tab bar or a logo would jump when the real page takes over. The grain then settles onto the ground in 450 ms (instantly with reduced motion), so nothing jumps when the plain image gives way to the page.

### On-screen keyboard
On iPhone and iPad the magnifier opens search with the keyboard already rising (`keyboard-handoff.ts`, D-186). iOS shows the keyboard only for a field focused within the tap itself, so an invisible field takes the focus at once and hands it, with anything typed, to the search field as soon as the page stands. A finger dragging over the results closes the keyboard, and a suggestion tapped with a finger searches and closes it, as in the searches of iOS. Every text field's return key says what it does and does it (`enterKeyHint`): "Fertig" closes the keyboard or sends the form, "Weiter" moves to the next field, "Suchen" searches.

### Updates
The installed app never asks to reload (D-187). A waiting version takes over the next time the app is left on an overview page with no sheet open, nothing typed, nothing sounding and no interrupted lesson waiting to be resumed; the reload lands on the same page and scroll position, like any relaunch. Lessons, tools and tests wait for the next quiet moment. In a browser tab the quiet toast with "Neu laden" stays.

### Arriving pages
A page arrives complete (D-189). Before a tab or page changes, the router reads what the new page shows first (`primed.ts`) and waits for it at most 150ms, so the old page stands a moment longer and the new one comes in whole, with no skeleton and no filling in. The page takes that result as its first state and stays live as before. Light queries run first; the heavy ones over the last 120 days of answers start after them and run once, shared by Start, Training and Üben. A kind of query that missed the 150ms is marked slow and no longer awaited, so it fills in as before; after a run under 75ms it is awaited again. The marks outlive the app (`ohrwerk.slowQueries`). The tab bar's lens glides to the tapped tab at once, while `aria-current` waits for the page. Safari's swipe back waits for nothing. On Statistik, Strengths and Cards still fill in.

### Charts
Bar charts read like those in Health and Screen Time (`chart-scrub.ts`, D-188). A finger tapping a bar shows its value in a callout above the chart while the other bars step back to 40%; tapping it again or anywhere else takes it away. A resting finger shows the value before it lifts (280ms), and sliding sideways walks from bar to bar while the page holds still; a vertical swipe scrolls as always and selects nothing. The callout is centred over its bar and indented at the edges so it never leaves the chart; it wraps with large text and follows its bar when the device turns. A mouse shows it on hover. At rest every chart looks as before, and the table under it stays the way to every value for screen readers.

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
- **Heute fürs Ohr:** a sanded start-page card, like the training block. Up to three items in a two-column grid from 640px: each has a 48px plate disc (tone of the day as a brass note name, Lucide ear or moon otherwise), a semibold title, muted text and small secondary buttons. "Gemacht" is a toggle (`aria-pressed`) that turns ghost with a green check.
- **Sound library rows:** rows on one sanded card, divided by separators, with a 44px round play button at the start whose hit area stretches over the whole row (`after:absolute after:inset-0`; anything else pressable in the row sits above it at `z-10`). Secondary at rest; while its sound plays the row sits on the fill and the button turns brass with a Square to stop. Name, quiet detail (songs), muted trait and, for intervals, the mnemonic titles. Each group has a semibold heading with a ghost "Alle anhören" on the right (its label names the group); from four groups a row of pill jump links, as in Settings. Klangtechnik rows get an A/B pair (44px, brass when active) under the text on phones and to the right from 640px.
- **Compare disclosure:** a sanded card under the list, closed by default so the list starts in the first screen on phones (`details`): a summary row with a plate icon well, the title and a chevron that turns over 150ms (no turn under reduced motion). Inside: two native selects grouped with `optgroup`, a secondary button and a live line "Jetzt: …".
- **Counts after a title:** quiet (text-sm, muted, normal weight) so the name leads, e.g. "Intervalle 72 Klänge".
- **Area pills and start points:** the ten library areas appear on Üben as fill pills with a brass icon, like the quick links. On Lernen, placement test and library share one surface card as two start points divided by a hairline (stacked on phones, side by side from 768px), each with a plate icon well, title, text and a secondary link button.

### Transport bar and waveform
The recording player (Heraushören) keeps its controls in a fixed bar at the bottom edge, so they stay in reach while the hand works the keyboard further down: a 2px brass line on top that runs with the music, skip back and forward by 5 s (Lucide rotate arrows with a tiny "5"), the 64px brass play button, the time (current semibold over the muted total) and the loop toggle at the right (`aria-pressed`, brass ring when on). During the "Zum Nachspielen" pause the time becomes "Jetzt du" in brass with the seconds left, and the toggle becomes a "Weiter" button. Glass with a blur, a 0.5px glass edge on top and the glass shadow, safe-area padding. When the bar is narrower than 19.5rem (a container query, so it follows the text size), the time moves into its own line above the buttons. The page reserves 8rem plus the safe area at the bottom and sets scroll padding for the sticky header and the bar, so focused controls are never hidden (WCAG 2.4.11).
The waveform is a slider on surface-2 with an inset hairline: muted bars, the played part clipped in brass from the same `--p` variable as the bar (no re-render per frame), the loop as a faint band between two edges, a thin playhead. Nothing moves while paused. The on-screen keyboard isolates its stacking context (`isolate`), so its black keys never paint over sticky headers.

## Do's and Don'ts

### Do:
- **Do** keep the dark verdigris plate (`{colors.plate-night}`) as the default ground and offer the day plate as an option.
- **Do** use brass only for the next action and for progress.
- **Do** pair every right/wrong colour with its icon and its word.
- **Do** use Chladni figures from `src/ui/figures/chladni.ts` as the only ornament, and give a new figure its meaning (answer, unit, day).
- **Do** build pages from grouped, sanded cards (heading outside, rows inside, separators after the icon) and open sections for running text.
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
- **Don't** use emoji or Unicode symbols as icons; icons come from Lucide at one stroke weight, and only the tab bar uses filled Phosphor symbols, as iOS does.
- **Don't** outline buttons, chips or tracks; a soft fill is their edge. Only text fields and selects keep a hairline.
- **Don't** make a button square; every button is a pill.
- **Don't** bundle SF Pro or SF Symbols; the system font comes from the device, Inter stands in elsewhere.
- **Don't** add a coloured side stripe wider than 1px to cards, rows or notices.
- **Don't** let anything loop or animate while the learner is not interacting; nothing may compete with listening.
- **Don't** let the plate reveal an answer: waves follow the policy in `plate-waves.ts`.
- **Don't** make it childish, office-grey, restless and colourful, or harder to read.
