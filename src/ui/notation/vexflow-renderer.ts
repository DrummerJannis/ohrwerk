import {
  Accidental,
  Beam,
  BarlineType,
  Dot,
  Formatter,
  GhostNote,
  Renderer,
  Stave,
  StaveNote,
  StaveTie,
  Stem,
  Tuplet,
  Voice,
} from 'vexflow/bravura';
import type { Score, ScoreBar, ScoreNote } from '@/theory/notation';
import { parseNote } from '@/theory/pitch';
import { accidentalMarks, signatureKeyName, type AccidentalMark } from '@/theory/spelling';
import { barMinWidth, SCORE_TEXT_SIZE, scoreFrame } from './layout';

/** Wird lazy geladen: VexFlow mit eingebetteter Bravura-Schrift (SIL OFL) ist groß. */

export interface ScoreColors {
  fg: string;
  right: string;
  wrong: string;
}

const LETTERS = ['c', 'c', 'd', 'd', 'e', 'f', 'f', 'g', 'g', 'a', 'a', 'b'];
const SHARP = [false, true, false, true, false, false, true, false, true, false, true, false];

/** MIDI → VexFlow-Schlüssel (`c/4` = c¹), schwarze Tasten mit Kreuz. */
export function vexKey(midi: number): { key: string; sharp: boolean } {
  const pc = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  const letter = LETTERS[pc] ?? 'c';
  const sharp = SHARP[pc] ?? false;
  return { key: `${letter}${sharp ? '#' : ''}/${String(octave)}`, sharp };
}

const DURATION: Record<number, string> = { 1: 'w', 2: 'h', 4: 'q', 8: '8', 16: '16' };

/** Länge eines offenen Bindebogens ohne Folgenote. */
const OPEN_TIE_PX = 26;

let fontsReady: Promise<void> | null = null;

/** Wartet, bis die Notenschrift im Dokument bereitsteht (Maße stimmen erst dann). */
export function whenFontsReady(): Promise<void> {
  fontsReady ??=
    typeof document !== 'undefined' && 'fonts' in document
      ? Promise.all([
          document.fonts.load('30px Bravura'),
          document.fonts.load('12px Academico'),
        ]).then(() => undefined)
      : Promise.resolve();
  return fontsReady;
}

interface BuiltNote {
  source: ScoreNote;
  vf: StaveNote;
  line: number;
}

/** Texte über dem System (Akkordsymbole): Schrift und Größe in Pixeln. */
export interface ScoreText {
  font: string;
  size: number;
}

/** Fläche eines Takts im Bild (Einheiten vor der Verkleinerung, wie die viewBox des SVG). */
export interface BarBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface RenderedScore {
  /** Ein Rahmen je Takt, mit dem Text darüber (für das Mitleuchten beim Anhören). */
  bars: BarBox[];
}

/** Abstand der Textgrundlinie über der obersten Notenlinie; darunter enden hohe Hälse. */
const TEXT_LIFT = 18;
/** Mindestabstand zwischen Text und dem höchsten Notenkopf darunter. */
const TEXT_CLEARANCE = 7;
/** Halbe Höhe eines Notenkopfs. */
const HEAD_HALF = 5;

/** Gespellter Ton → VexFlow-Schlüssel, z. B. 'Eb4' → 'eb/4', 'F##3' → 'f##/3'. */
export function vexKeyOf(name: string): string {
  const note = parseNote(name);
  const accidental = note.alt > 0 ? '#'.repeat(note.alt) : 'b'.repeat(-note.alt);
  return `${note.letter.toLowerCase()}${accidental}/${String(note.oct)}`;
}

/** Versetzungszeichen je Note eines Takts (gespellte Noten nach Vorzeichnung, sonst Kreuze). */
function barMarks(bar: ScoreBar, signature: number): (AccidentalMark | null)[][] {
  const spelled = bar.notes.map((n) => (n.rest ? [] : (n.names ?? [])));
  const marks = accidentalMarks(spelled, signature);
  return bar.notes.map((n, i) =>
    n.names && !n.rest ? (marks[i] ?? []) : n.pitches.map((p) => (vexKey(p).sharp ? '#' : null)),
  );
}

function buildNote(
  note: ScoreNote,
  score: Score,
  colors: ScoreColors,
  marks: readonly (AccidentalMark | null)[],
): StaveNote {
  const rhythm = score.clef === 'rhythm';
  const keys =
    rhythm || note.rest || note.pitches.length === 0
      ? [score.clef === 'bass' ? 'd/3' : 'b/4']
      : note.names
        ? note.names.map(vexKeyOf)
        : note.pitches.map((p) => vexKey(p).key);
  const struct: ConstructorParameters<typeof StaveNote>[0] = {
    keys,
    duration: `${DURATION[note.value] ?? 'q'}${note.rest ? 'r' : ''}`,
    clef: score.clef === 'bass' ? 'bass' : 'treble',
  };
  if (note.dots > 0) struct.dots = note.dots;
  if (rhythm) struct.stemDirection = Stem.UP;
  else struct.autoStem = true;
  const vf = new StaveNote(struct);
  if (!rhythm && !note.rest) {
    marks.forEach((mark, i) => {
      if (mark) vf.addModifier(new Accidental(mark), i);
    });
  }
  if (note.dots > 0) Dot.buildAndAttach([vf], { all: true });
  const color =
    note.mark === 'right' ? colors.right : note.mark === 'wrong' ? colors.wrong : colors.fg;
  vf.setStyle({ fillStyle: color, strokeStyle: color });
  return vf;
}

/** Mindestbreite eines Takts in Pixeln (für Zeilenumbrüche). */
/**
 * Zeichnet ein Notenbild als SVG in `element` (Inhalt wird ersetzt).
 * Takte werden auf Zeilen verteilt, damit es auch auf schmalen Bildschirmen lesbar bleibt.
 */
export function renderScore(
  element: HTMLElement,
  score: Score,
  physicalWidth: number,
  colors: ScoreColors,
  scale = 1,
  text: ScoreText = { font: 'sans-serif', size: SCORE_TEXT_SIZE },
): RenderedScore {
  element.replaceChildren();
  const renderer = new Renderer(element as HTMLDivElement, Renderer.Backends.SVG);
  const context = renderer.getContext();
  const rhythm = score.clef === 'rhythm';
  const signature = score.signature ?? 0;
  // Dieselbe Aufteilung, mit der Notation.tsx den Platz freihält.
  const frame = scoreFrame(score, physicalWidth, scale, text.size);
  const { lineHeight, lineStart, firstExtra, usable, top } = frame;
  const lines: ScoreBar[][] = frame.lines.map((line) => line.flatMap((i) => score.bars[i] ?? []));
  renderer.resize(physicalWidth, frame.height);
  if (scale !== 1) context.scale(scale, scale);
  context.setFillStyle(colors.fg);
  context.setStrokeStyle(colors.fg);

  const built: BuiltNote[] = [];
  const beams: Beam[] = [];
  const tuplets: Tuplet[] = [];
  const boxes: BarBox[] = [];
  let barIndex = 0;
  // Takte je Zeile ohne den Auftakt vorn: Die letzte Zeile ist nur kurz, wenn sie weniger trägt.
  const counts = lines.map((line, i) => line.length - (i === 0 ? (score.lead ?? 0) : 0));
  const most = Math.max(0, ...counts.slice(0, -1));
  let lineScale = 1;

  lines.forEach((lineBars, lineIndex) => {
    const staves: Stave[] = [];
    const lineStartIndex = built.length;
    const extra = (lineIndex === 0 ? firstExtra : lineStart) + 10;
    const mins = lineBars.map((bar) => barMinWidth(bar, signature));
    const total = mins.reduce((a, b) => a + b, 0);
    const lastLine = lineIndex === lines.length - 1;
    // Eine kurze letzte Zeile nicht über die ganze Breite ziehen, sondern so dicht setzen wie die
    // Zeile davor.
    const short = lastLine && lines.length > 1 && (counts[lineIndex] ?? 0) < most;
    const target = short ? Math.min(usable, total * lineScale + extra) : usable;
    const scale = (target - extra) / total;
    lineScale = scale;
    let x = 0;
    lineBars.forEach((bar, i) => {
      const isFirst = i === 0;
      const w = (mins[i] ?? 0) * scale + (isFirst ? extra : 0);
      const stave = new Stave(x, top + lineIndex * lineHeight, w);
      if (rhythm) {
        stave.setConfigForLines([
          { visible: false },
          { visible: false },
          { visible: true },
          { visible: false },
          { visible: false },
        ]);
      }
      if (isFirst && !rhythm) stave.addClef(score.clef);
      if (isFirst && !rhythm && signature !== 0) stave.addKeySignature(signatureKeyName(signature));
      if (isFirst && lineIndex === 0 && score.time) stave.addTimeSignature(score.time);
      const isLast = barIndex === score.bars.length - 1;
      if (isLast) {
        const end = score.end ?? 'final';
        stave.setEndBarType(
          end === 'final'
            ? BarlineType.END
            : end === 'none'
              ? BarlineType.NONE
              : BarlineType.SINGLE,
        );
      }
      if (rhythm && isFirst) stave.setBegBarType(BarlineType.NONE);
      stave.setStyle({ fillStyle: colors.fg, strokeStyle: colors.fg });
      stave.setContext(context).draw();
      staves.push(stave);

      const marks = barMarks(bar, signature);
      // Platzhalter nehmen nur Platz ein (unfertige Takte bei der Eingabe).
      const notes = bar.notes.map((n, k) =>
        n.hidden
          ? new GhostNote({ duration: DURATION[n.value] ?? 'q', dots: n.dots })
          : buildNote(n, score, colors, marks[k] ?? []),
      );
      bar.notes.forEach((n, k) => {
        const vf = notes[k];
        if (vf instanceof StaveNote) built.push({ source: n, vf, line: lineIndex });
      });

      // Balken: aufeinanderfolgende Noten mit gleicher Kennung.
      let run: StaveNote[] = [];
      let runId: number | null = null;
      const flush = () => {
        if (run.length >= 2) beams.push(new Beam(run));
        run = [];
      };
      bar.notes.forEach((n, k) => {
        if (n.beam === null || n.beam !== runId) flush();
        runId = n.beam;
        const vf = notes[k];
        if (n.beam !== null && vf instanceof StaveNote) run.push(vf);
      });
      flush();

      // N-tolen-Klammern.
      const groups = new Map<number, { notes: StaveNote[]; num: number; space: number }>();
      bar.notes.forEach((n, k) => {
        if (n.tupletGroup === null || !n.tuplet) return;
        const g = groups.get(n.tupletGroup) ?? { notes: [], ...n.tuplet };
        const vf = notes[k];
        if (vf instanceof StaveNote) g.notes.push(vf);
        groups.set(n.tupletGroup, g);
      });
      for (const g of groups.values()) {
        tuplets.push(
          new Tuplet(g.notes, {
            numNotes: g.num,
            notesOccupied: g.space,
            ratioed: false,
            bracketed: true,
          }),
        );
      }

      // Leerer Takt (z. B. nur die Vorzeichnung): nichts zu setzen.
      if (notes.length > 0) {
        const voice = new Voice({ numBeats: 4, beatValue: 4 }).setMode(Voice.Mode.SOFT);
        voice.addTickables(notes);
        const available = Math.max(20, stave.getNoteEndX() - stave.getNoteStartX() - 14);
        new Formatter().joinVoices([voice]).format([voice], available);
        voice.draw(context, stave);
      }
      x += w;
      barIndex += 1;
    });

    const lineNotes = built.slice(lineStartIndex);
    const staffTop = staves[0]?.getYForLine(0) ?? 0;
    const staffBottom = staves[0]?.getYForLine(4) ?? 0;
    const labelled = lineNotes.filter((entry) => entry.source.text);
    // Alle Texte einer Zeile auf einer Höhe, über dem höchsten Notenkopf.
    const heads = lineNotes.filter((e) => !e.source.rest).flatMap((e) => e.vf.getYs());
    const highest = Math.min(staffTop, ...heads);
    const lowest = Math.max(staffBottom, ...heads);
    const baseline = Math.min(staffTop - TEXT_LIFT, highest - HEAD_HALF - TEXT_CLEARANCE);
    if (labelled.length > 0) {
      context.save();
      // Als Gruppe „vf-score-text“ (VexFlow setzt das „vf-“ davor).
      context.openGroup('score-text');
      // Als Pixel angeben: Eine bloße Zahl liest VexFlow als Punkt.
      context.setFont(text.font, `${String(text.size)}px`, 600);
      context.setFillStyle(colors.fg);
      let end = -Infinity;
      for (const entry of labelled) {
        const label = entry.source.text ?? '';
        // Linksbündig über dem Notenkopf; zu eng gesetzte Texte rücken nach rechts.
        const at = Math.max(entry.vf.getAbsoluteX() - 2, end + text.size * 0.4);
        context.fillText(label, at, baseline);
        end = at + context.measureText(label).width;
      }
      context.closeGroup();
      context.restore();
    }
    // Taktflächen: vom Akkord (oder höchsten Ton) bis unter den tiefsten Ton, im ersten Takt einer
    // Zeile erst hinter Schlüssel, Vorzeichen und Taktangabe.
    const boxTop = labelled.length > 0 ? baseline - text.size : highest - 12;
    const boxBottom = lowest + 14;
    staves.forEach((stave, i) => {
      const left = i === 0 ? stave.getNoteStartX() + 2 : stave.getX();
      boxes.push({
        x: left,
        y: boxTop,
        width: stave.getX() + stave.getWidth() - left,
        height: boxBottom - boxTop,
      });
    });
  });

  for (const beam of beams) beam.setContext(context).draw();
  for (const tuplet of tuplets) tuplet.setContext(context).draw();

  // Bindebögen (auch über Takt- und Zeilengrenzen).
  built.forEach((entry, i) => {
    if (!entry.source.tie || entry.source.rest) return;
    const next = built[i + 1];
    if (next?.source.rest) return;
    // Ohne Folgenote (Baustein auf dem Knopf, angefangenes Diktat): kurzer offener Bogen,
    // sonst sähe „Viertel übergebunden“ aus wie eine einfache Viertel.
    if (!next) {
      new StaveTie({ firstNote: entry.vf, laissezVibrer: OPEN_TIE_PX, firstIndexes: [0] })
        .setContext(context)
        .draw();
      return;
    }
    // Über einen Zeilenumbruch: zwei offene Bögen.
    const pairs: [StaveNote | null, StaveNote | null][] =
      entry.line === next.line
        ? [[entry.vf, next.vf]]
        : [
            [entry.vf, null],
            [null, next.vf],
          ];
    for (const [firstNote, lastNote] of pairs) {
      new StaveTie({ firstNote, lastNote, firstIndexes: [0], lastIndexes: [0] })
        .setContext(context)
        .draw();
    }
  });

  const svg = element.querySelector('svg');
  if (svg) {
    svg.setAttribute('role', 'img');
    svg.style.maxWidth = '100%';
  }
  return { bars: boxes };
}
