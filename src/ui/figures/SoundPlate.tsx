import { useEffect, useRef } from 'react';
import { cx } from '@/ui/cx';
import { createRng } from '@/generators/rng';
import { PLATE_RADIUS, scatter, settle, type PlateMode } from './chladni';

export interface SoundPlateProps {
  /** Figur, in die sich der Sand legt; null = loser Sand. */
  figure: PlateMode | null;
  /** Anteil der Körner, die schon in der Figur liegen (0…1). */
  settled?: number;
  /** Der Sand tanzt (solange ein Klang spielt). */
  shiver?: boolean;
  /** Startverteilung des Sandes (gleicher Wert, gleiches Bild). */
  seed?: number;
  className?: string;
}

const SETTLE_MS = 950;

function reducedMotion(): boolean {
  return document.documentElement.dataset.motion === 'reduced';
}

/** Zielpositionen: die ersten `share` Körner (in fester Zufallsreihenfolge) in der Figur. */
function targetsFor(
  figure: PlateMode | null,
  share: number,
  from: Float32Array,
  home: Float32Array,
  order: Uint32Array,
  seed: number,
): Float32Array {
  if (!figure || share <= 0) return Float32Array.from(home);
  const formed = settle(figure, from, seed);
  if (share >= 1) return formed;
  const out = Float32Array.from(home);
  const count = Math.round(order.length * share);
  for (let k = 0; k < count; k++) {
    const i = order[k] ?? 0;
    out[i * 2] = formed[i * 2] ?? 0;
    out[i * 2 + 1] = formed[i * 2 + 1] ?? 0;
  }
  return out;
}

/**
 * Klangfiguren-Platte: Sandkörner auf einer runden Platte (Canvas). Tanzen, solange `shiver`
 * gesetzt ist, und legen sich danach einmal in die Figur. Ohne Bewegung (Einstellung oder
 * System) steht das Endbild sofort da. Rein dekorativ (aria-hidden).
 */
export function SoundPlate({
  figure,
  settled = 1,
  shiver = false,
  seed = 1,
  className,
}: SoundPlateProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const state = useRef<{
    count: number;
    home: Float32Array;
    pos: Float32Array;
    order: Uint32Array;
    colour: string;
    frame: number;
  } | null>(null);
  const drawRef = useRef<() => void>(() => undefined);

  // Einmal: Körner anlegen, Größe und Farbe verfolgen.
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const css = Math.max(80, canvas.clientWidth || 200);
    const count = Math.round(Math.min(1500, Math.max(320, (css * css) / 42)));
    const home = scatter(count, seed);
    const rng = createRng(seed ^ 0x5eed);
    const order = Uint32Array.from(rng.shuffle(Array.from({ length: count }, (_, i) => i)));
    const s = {
      count,
      home,
      pos: Float32Array.from(home),
      order,
      colour: getComputedStyle(canvas).color,
      frame: 0,
    };
    state.current = s;

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = s.colour;
      const r = (Math.min(w, h) / 2) * (1 / PLATE_RADIUS) * 0.985;
      const cx0 = w / 2;
      const cy0 = h / 2;
      const grain = Math.max(1.3, Math.min(w, h) / 150);
      for (let bucket = 0; bucket < 3; bucket++) {
        ctx.globalAlpha = 0.55 + bucket * 0.2;
        for (let i = bucket; i < s.count; i += 3) {
          const x = cx0 + (s.pos[i * 2] ?? 0) * r * PLATE_RADIUS;
          const y = cy0 + (s.pos[i * 2 + 1] ?? 0) * r * PLATE_RADIUS;
          ctx.fillRect(x - grain / 2, y - grain / 2, grain, grain);
        }
      }
      ctx.globalAlpha = 1;
    };
    drawRef.current = draw;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const width = Math.round(canvas.clientWidth * dpr);
      const height = Math.round(canvas.clientHeight * dpr);
      if (width > 0 && height > 0 && (canvas.width !== width || canvas.height !== height)) {
        canvas.width = width;
        canvas.height = height;
      }
      draw();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    // Theme-Wechsel: Sandfarbe neu lesen.
    const themeWatch = new MutationObserver(() => {
      s.colour = getComputedStyle(canvas).color;
      draw();
    });
    themeWatch.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => {
      cancelAnimationFrame(s.frame);
      observer.disconnect();
      themeWatch.disconnect();
      state.current = null;
    };
  }, [seed]);

  // Tanzen, solange ein Klang spielt; danach in die Figur (oder den Anteil) legen.
  useEffect(() => {
    const s = state.current;
    if (!s) return;
    cancelAnimationFrame(s.frame);
    const draw = drawRef.current;
    const still = reducedMotion();

    if (shiver && !still) {
      const rng = createRng(seed + 7);
      const tick = () => {
        for (let i = 0; i < s.count; i++) {
          let x = (s.pos[i * 2] ?? 0) + (rng.next() - 0.5) * 0.02;
          let y = (s.pos[i * 2 + 1] ?? 0) + (rng.next() - 0.5) * 0.02;
          const d = Math.hypot(x, y);
          if (d > PLATE_RADIUS) {
            x *= PLATE_RADIUS / d;
            y *= PLATE_RADIUS / d;
          }
          s.pos[i * 2] = x;
          s.pos[i * 2 + 1] = y;
        }
        draw();
        s.frame = requestAnimationFrame(tick);
      };
      s.frame = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(s.frame);
    }

    const target = targetsFor(figure, settled, s.pos, s.home, s.order, seed + 3);
    if (still) {
      s.pos = target;
      draw();
      return;
    }
    const from = Float32Array.from(s.pos);
    const rng = createRng(seed + 11);
    const delay = Float32Array.from({ length: s.count }, () => rng.next() * 0.28);
    const start = performance.now();
    const tick = (now: number) => {
      const t = (now - start) / SETTLE_MS;
      for (let i = 0; i < s.count; i++) {
        const local = Math.min(1, Math.max(0, (t - (delay[i] ?? 0)) / 0.72));
        const ease = 1 - Math.pow(1 - local, 4);
        const fx = from[i * 2] ?? 0;
        const fy = from[i * 2 + 1] ?? 0;
        s.pos[i * 2] = fx + ((target[i * 2] ?? 0) - fx) * ease;
        s.pos[i * 2 + 1] = fy + ((target[i * 2 + 1] ?? 0) - fy) * ease;
      }
      draw();
      if (t < 1) s.frame = requestAnimationFrame(tick);
      else s.pos = target;
    };
    s.frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(s.frame);
  }, [figure, settled, shiver, seed]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cx('pointer-events-none block text-sand', className)}
    />
  );
}
