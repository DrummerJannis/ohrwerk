import {
  Accidental,
  Beam,
  BarlineType,
  Dot,
  Formatter,
  Renderer,
  Stave,
  StaveNote,
  StaveTie,
  Stem,
  Tuplet,
  Voice,
} from 'vexflow/bravura';
import type { Score, ScoreBar, ScoreNote } from '@/theory/notation';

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

function buildNote(note: ScoreNote, score: Score, colors: ScoreColors): StaveNote {
  const rhythm = score.clef === 'rhythm';
  const keys =
    rhythm || note.rest || note.pitches.length === 0
      ? [score.clef === 'bass' ? 'd/3' : 'b/4']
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
    note.pitches.forEach((p, i) => {
      if (vexKey(p).sharp) vf.addModifier(new Accidental('#'), i);
    });
  }
  if (note.dots > 0) Dot.buildAndAttach([vf], { all: true });
  const color =
    note.mark === 'right' ? colors.right : note.mark === 'wrong' ? colors.wrong : colors.fg;
  vf.setStyle({ fillStyle: color, strokeStyle: color });
  return vf;
}

/** Mindestbreite eines Takts in Pixeln (für Zeilenumbrüche). */
function barMinWidth(bar: ScoreBar): number {
  const weight = bar.notes.reduce(
    (sum, n) => sum + (n.value >= 16 ? 17 : n.value >= 8 ? 21 : 27) + (n.dots ? 6 : 0),
    0,
  );
  return Math.max(70, weight + 24);
}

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
): void {
  element.replaceChildren();
  const renderer = new Renderer(element as HTMLDivElement, Renderer.Backends.SVG);
  const context = renderer.getContext();
  const width = physicalWidth / scale;
  const rhythm = score.clef === 'rhythm';
  const lineHeight = rhythm ? 84 : 120;
  const firstExtra = (rhythm ? 0 : 40) + (score.time ? 34 : 0) + 12;
  const usable = Math.max(120, width - 2);

  // Takte auf Zeilen verteilen.
  const lines: ScoreBar[][] = [];
  let current: ScoreBar[] = [];
  let used = firstExtra;
  for (const bar of score.bars) {
    const need = barMinWidth(bar);
    if (current.length > 0 && used + need > usable) {
      lines.push(current);
      current = [];
      used = rhythm ? 0 : 40;
    }
    current.push(bar);
    used += need;
  }
  if (current.length > 0) lines.push(current);

  const top = rhythm ? 0 : 10;
  const height = top + lines.length * lineHeight + (rhythm ? 0 : 10);
  renderer.resize(physicalWidth, height * scale);
  if (scale !== 1) context.scale(scale, scale);
  context.setFillStyle(colors.fg);
  context.setStrokeStyle(colors.fg);

  const built: BuiltNote[] = [];
  const beams: Beam[] = [];
  const tuplets: Tuplet[] = [];
  let barIndex = 0;

  lines.forEach((lineBars, lineIndex) => {
    const extra = (lineIndex === 0 ? firstExtra : rhythm ? 0 : 40) + 10;
    const mins = lineBars.map(barMinWidth);
    const total = mins.reduce((a, b) => a + b, 0);
    const lastLine = lineIndex === lines.length - 1;
    // Letzte Zeile nicht künstlich strecken, wenn sie kurz ist.
    const target = lastLine && lines.length > 1 ? Math.min(usable, total + extra) : usable;
    const scale = (target - extra) / total;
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

      const notes = bar.notes.map((n) => buildNote(n, score, colors));
      bar.notes.forEach((n, k) => {
        const vf = notes[k];
        if (vf) built.push({ source: n, vf, line: lineIndex });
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
        if (n.beam !== null && vf) run.push(vf);
      });
      flush();

      // N-tolen-Klammern.
      const groups = new Map<number, { notes: StaveNote[]; num: number; space: number }>();
      bar.notes.forEach((n, k) => {
        if (n.tupletGroup === null || !n.tuplet) return;
        const g = groups.get(n.tupletGroup) ?? { notes: [], ...n.tuplet };
        const vf = notes[k];
        if (vf) g.notes.push(vf);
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

      const voice = new Voice({ numBeats: 4, beatValue: 4 }).setMode(Voice.Mode.SOFT);
      voice.addTickables(notes);
      const available = Math.max(20, stave.getNoteEndX() - stave.getNoteStartX() - 14);
      new Formatter().joinVoices([voice]).format([voice], available);
      voice.draw(context, stave);
      x += w;
      barIndex += 1;
    });
  });

  for (const beam of beams) beam.setContext(context).draw();
  for (const tuplet of tuplets) tuplet.setContext(context).draw();

  // Bindebögen (auch über Takt- und Zeilengrenzen).
  built.forEach((entry, i) => {
    if (!entry.source.tie || entry.source.rest) return;
    const next = built[i + 1];
    if (!next || next.source.rest) return;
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
}
