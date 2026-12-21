# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

One learner first: a German-speaking drummer with about seven years of drumming who is starting piano and wants to play by ear. They practise mostly in the evening on an iPhone 14 Pro Max (Safari, often dimmed light, headphones), in short rounds on the go (bright light outdoors), and sometimes at a Mac M4 Pro beside a keyboard (optionally a USB MIDI keyboard). The app is written for anyone on the same path, from complete beginner to conservatory entrance-exam level.

## Product Purpose

Ohrwerk is a complete ear-training course in German: 15 courses with 360 units, from telling two tones apart to melodic and harmonic dictation at exam level. It teaches in small lessons ("langsam, aber sicher"), keeps what was learned through a daily training, and lets the learner practise freely, take mock exams and measure their hearing. Success means the learner really hears what is played and can play it back, not that they collect points.

## Positioning

A full course path built like a language app, but for the ear and in musical depth: every exercise is generated and played live in the browser (piano samples and synthesised timbres), answered by tapping, on an on-screen keyboard, by MIDI, by tapping rhythms or by singing into the microphone. Spaced repetition (FSRS) and a confusion matrix decide what comes back. Everything runs offline on the device.

## Operating Context

- Short daily sessions: a lesson (about 8–12 questions) or the daily training (10, 15 or 20 minutes).
- Listening is the core act: a question plays sound first, then the learner answers. Nothing on screen may distract from listening.
- Answers happen by tap, on a piano keyboard, by tapping a rhythm, by entering notes on a staff, or by singing.
- Booklets ("Lernhefte") with explanations and audio examples accompany every unit; mnemonics ("Eselsbrücken") with songs.

## Capabilities and Constraints

- PWA with hash routing, installable on the iPhone home screen, works offline.
- No backend, no accounts, no tracking, no API keys; all data stays on the device (IndexedDB) with backup export.
- Only freely licensed assets (listed in ASSETS.md and on the About page). No copyrighted songs as audio or notation; folk songs must be public domain.
- Dark and light theme plus "System"; font size 100–150 %; reduced motion as setting and system preference.
- Notation is rendered with VexFlow; the piano keyboard is a custom component.
- German only, via `t()` strings.

## Brand Commitments

- Name: Ohrwerk. Ear logo.
- Dark theme is the default (confirmed again by the user on 21.12.2026); light stays selectable.
- Quiet motivation: streak, daily goal, gold units, weekly review, milestones, all quiet. No pop-ups, no XP, no hearts, no leaderboards, no confetti storm (one short calm animation at lesson end, none with reduced motion).
- Right/wrong uses a colour-blind-safe pair plus icon plus text.
- No emojis as UI elements.
- Must not feel childish or comic (no mascot), must not feel sterile like an office tool, must not be loud or colourful in a way that distracts from listening, and must not get harder to read.

## Evidence on Hand

- Real content: 15 courses, 360 units, booklets, mnemonics, exam profiles (see docs/KURSE.md, src/content/).
- No testimonials, user numbers or reviews exist; none may be invented.

## Product Principles

1. Listening first: sound leads every question; the screen supports the ear, it never competes with it.
2. Slow but sure: small steps, clear next step, mastery before progress.
3. Quiet motivation: progress is shown, never shouted.
4. Everything findable: every function is reachable in a few taps on the phone.
5. Honest feedback: right and wrong are unmistakable and explained.

## Accessibility & Inclusion

WCAG AA contrast in both themes (unit-tested for the token pairs), full keyboard operation, screen-reader labels, focus on the page heading after navigation, reduced motion, large text up to 150 %, colour-blind-safe right/wrong with icon and text.
