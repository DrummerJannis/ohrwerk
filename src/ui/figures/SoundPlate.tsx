import { useEffect, useRef, type RefObject } from 'react';
import { cx } from '@/ui/cx';
import type { PlateMode } from './chladni';
import {
  paintFrame,
  plateBase,
  plateBossLayer,
  plateSprites,
  readPalette,
  type GrainSprites,
  type PlatePalette,
} from './plate-paint';
import { SandSim } from './plate-sim';

export interface PlatePulses {
  /** Audio-Zeiten der Toneinsätze, aufsteigend. */
  onsets: readonly number[];
  /** Gerade hörbare Audio-Zeit (Ausgabelatenz eingerechnet). */
  heard: () => number;
}

export interface SoundPlateProps {
  /** Figur, in die sich der Sand legt; null = loser Sand. */
  figure: PlateMode | null;
  /** Anteil der Körner, die in der Figur liegen (0…1). */
  settled?: number;
  /** Die Platte klingt (einzelne Körner hüpfen). */
  shiver?: boolean;
  /** Toneinsätze: Jeder schickt im Moment des Erklingens eine Welle von der Mitte zum Rand. */
  pulses?: PlatePulses | null;
  /** Gibt bei jedem Toneinsatz kurz nach (das Medaillon in der Mitte). */
  striker?: RefObject<HTMLElement | null>;
  /** Messing-Medaillon in die Mitte malen (Platten ohne Abspielknopf). */
  boss?: boolean;
  /** Startverteilung des Sandes (gleicher Wert, gleiches Bild). */
  seed?: number;
  /**
   * Reihe aufeinanderfolgender Platten (die Fragen einer Lektion): Eine neue Platte übernimmt
   * den Sand der vorigen und lässt ihn sichtbar ins eigene Streubild zurückspringen.
   */
  carry?: string;
  className?: string;
}

/** Zu spät erkannte Einsätze (Tab im Hintergrund) werden ausgelassen statt nachgeholt. */
const LATE_MS = 400;

/** Sand, den eine Platte einer Reihe beim Abbauen hinterlässt. */
interface CarriedSand {
  channel: string;
  count: number;
  pos: Float32Array;
  at: number;
}
let carried: CarriedSand | null = null;
/** Nur ein direkter Nachfolger übernimmt den Sand (Abbau und Aufbau im selben Schritt). */
const CARRY_MS = 1000;

function reducedMotion(): boolean {
  return document.documentElement.dataset.motion === 'reduced';
}

interface PlateState {
  sim: SandSim;
  palette: PlatePalette;
  base: HTMLCanvasElement | null;
  /** Medaillon über dem Sand (nur mit `boss`). */
  top: HTMLCanvasElement | null;
  sprites: GrainSprites | null;
  raf: number;
  /** Figur und Anteil, in die zuletzt gerüttelt wurde (null = loser Sand). */
  settledKey: string | null;
  pulses: PlatePulses | null;
  next: number;
  paint: (now?: number) => void;
  start: () => void;
}

/**
 * Klangfiguren-Platte (Canvas): gedrehtes Metall mit Sand. Toneinsätze schicken Wellen durch
 * den Sand, danach rüttelt er sich in die Figur. Ohne Bewegung (Einstellung oder System) steht
 * das Endbild sofort da. Rein dekorativ (aria-hidden); füllt den nächsten positionierten
 * Vorfahren, der Aufrufer gibt Größe und Lage vor.
 */
export function SoundPlate({
  figure,
  settled = 1,
  shiver = false,
  pulses = null,
  striker,
  boss = false,
  seed = 1,
  carry,
  className,
}: SoundPlateProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const state = useRef<PlateState | null>(null);
  const pulsesRef = useRef(pulses);
  const strikerRef = useRef(striker);
  const bossRef = useRef(boss);
  const carryRef = useRef(carry);
  useEffect(() => {
    pulsesRef.current = pulses;
    strikerRef.current = striker;
    bossRef.current = boss;
    carryRef.current = carry;
  });

  // Einmal je Streubild: Körner anlegen, Größe und Farbschema verfolgen, Bildschleife.
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const css = Math.max(80, canvas.clientWidth || 200);
    const count = Math.round(Math.min(1500, Math.max(320, (css * css) / 42)));
    const sim = new SandSim(count, seed);
    // Die vorige Platte der Reihe hat gerade abgebaut: ihr Sand springt von dort ins neue Bild.
    const channel = carryRef.current;
    const prev = carried;
    if (
      channel !== undefined &&
      prev?.channel === channel &&
      prev.count === count &&
      performance.now() - prev.at < CARRY_MS &&
      !reducedMotion()
    ) {
      sim.pos = Float32Array.from(prev.pos);
      sim.loosen(performance.now());
      carried = null;
    }

    const strike = () => {
      const el = strikerRef.current?.current;
      if (typeof el?.animate !== 'function') return;
      el.animate([{ transform: 'scale(0.93)' }, { transform: 'scale(1)' }], {
        duration: 300,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
      });
    };

    const st: PlateState = {
      sim,
      palette: readPalette(),
      base: null,
      top: null,
      sprites: null,
      raf: 0,
      settledKey: null,
      pulses: null,
      next: 0,
      paint: (now = performance.now()) => {
        if (!st.sprites || canvas.width === 0) return;
        paintFrame(ctx, canvas.width, st.base, st.sprites, sim, st.palette, now, st.top);
      },
      start: () => {
        if (st.raf === 0) st.raf = requestAnimationFrame(frame);
      },
    };
    state.current = st;

    function frame(now: number) {
      st.raf = 0;
      const current = pulsesRef.current;
      if (current !== st.pulses) {
        st.pulses = current;
        st.next = 0;
      }
      if (current && sim.shiver) {
        const heard = current.heard();
        while (st.next < current.onsets.length) {
          const at = current.onsets[st.next] ?? 0;
          if (at > heard) break;
          const late = (heard - at) * 1000;
          if (late < LATE_MS) {
            sim.wave(now - late);
            strike();
          }
          st.next++;
        }
      }
      sim.tick(now);
      st.paint(now);
      if (sim.busy) st.raf = requestAnimationFrame(frame);
    }

    const rebuild = () => {
      st.palette = readPalette();
      st.base = plateBase(canvas.width, st.palette);
      st.top = bossRef.current ? plateBossLayer(canvas.width, st.palette) : null;
      st.sprites = plateSprites(st.palette, Math.max(1.6, canvas.width / 140));
    };
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const size = Math.round(canvas.clientWidth * dpr);
      // Ein neues Streubild auf derselben Leinwand braucht eigene Bildvorlagen, auch ohne Größenwechsel.
      if (size > 0 && (size !== canvas.width || !st.sprites)) {
        canvas.width = size;
        canvas.height = size;
        rebuild();
      }
      st.paint();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    const themeWatch = new MutationObserver(() => {
      rebuild();
      st.paint();
    });
    themeWatch.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => {
      cancelAnimationFrame(st.raf);
      observer.disconnect();
      themeWatch.disconnect();
      state.current = null;
      if (channel !== undefined) {
        carried = { channel, count, pos: Float32Array.from(sim.pos), at: performance.now() };
      }
    };
  }, [seed]);

  // Klingen, in die Figur rütteln, zurück ins Streubild.
  useEffect(() => {
    const st = state.current;
    if (!st) return;
    const { sim } = st;
    const key = figure
      ? `${String(figure.m)}:${String(figure.n)}:${String(figure.sign)}:${String(settled)}`
      : null;
    if (reducedMotion()) {
      sim.shiver = false;
      if (figure) sim.settleNow(figure, settled, seed + 3);
      else sim.loosenNow();
      st.settledKey = key;
      st.paint();
      return;
    }
    const wasShivering = sim.shiver;
    sim.shiver = shiver;
    if (!shiver) {
      const now = performance.now();
      // Nach erneutem Abspielen legt sich der Sand wieder ordentlich in die Figur.
      if (figure && (key !== st.settledKey || wasShivering)) {
        sim.settleInto(figure, settled, now, seed + 3);
      } else if (!figure && st.settledKey !== null) {
        sim.loosen(now);
      }
      st.settledKey = key;
    }
    st.start();
  }, [figure, settled, shiver, seed]);

  return (
    <span aria-hidden="true" className={cx('pointer-events-none absolute inset-0', className)}>
      {/* Schatten der liegenden Platte; die Fläche ist zugleich Platzhalter, bis gemalt ist. */}
      <span className="plate-rest absolute inset-0 rounded-full bg-plate" />
      <canvas ref={canvasRef} className="absolute inset-0 block size-full rounded-full" />
    </span>
  );
}
