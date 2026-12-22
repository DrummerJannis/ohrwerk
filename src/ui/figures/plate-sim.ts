/**
 * Bewegung des Sandes auf der Klangplatte, getrennt vom Zeichnen (testbar ohne Browser).
 *
 * Koordinaten im Plattenmaß: Mitte 0, Sand bis PLATE_RADIUS. `z` ist die Höhe eines springenden
 * Korns im selben Maß; gezeichnet wird das Korn um z angehoben, sein Schatten bleibt liegen.
 * Die Platte wird in der Mitte angeregt (dort sitzt das Medaillon): Jeder Toneinsatz schickt
 * eine Welle zum Rand, die die Körner beim Durchlaufen einmal hochwirft.
 */
import { createRng, type Rng } from '@/generators/rng';
import {
  PLATE_RADIUS,
  scatter,
  settle,
  SETTLE_ITERATIONS,
  settleStep,
  type PlateMode,
} from './chladni';

/** Laufzeit einer Welle von der Mitte bis zum Rand. */
export const WAVE_MS = 760;
/** Nachleuchten des Wellenrings am Rand, bevor er ganz verschwindet. */
export const WAVE_TAIL = 0.25;
/** So lange rüttelt sich der Sand sichtbar in die Figur. */
export const SETTLE_MS = 1150;
/** So lange springt der Sand zurück ins lose Streubild. */
export const LOOSEN_MS = 620;
/** Schwerkraft im Plattenmaß pro s². */
const GRAVITY = 9;
/** Höchstens so viele Wellen gleichzeitig (schnelle Tonfolgen). */
const MAX_WAVES = 8;

export interface WaveState {
  /** Startzeit in ms (`performance.now()`-Zeit). */
  start: number;
  /** Bis zu diesem Radius hat die Front die Körner schon angestoßen. */
  front: number;
}

/** Radius der Wellenfront nach dem Anteil u (0…1) der Laufzeit: schnell los, sanft zum Rand. */
export function waveFront(u: number): number {
  const t = Math.min(1, Math.max(0, u));
  return PLATE_RADIUS * (1 - Math.pow(1 - t, 2.2));
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

interface Settling {
  mode: PlateMode;
  indices: Uint32Array;
  rng: Rng;
  it: number;
  start: number;
  /** Positionen der rüttelnden Körner im letzten Bild (für die Sprunghöhe). */
  before: Float32Array;
}

interface Loosening {
  from: Float32Array;
  start: number;
  delay: Float32Array;
  height: Float32Array;
}

export class SandSim {
  readonly count: number;
  readonly home: Float32Array;
  pos: Float32Array;
  /** Sprunghöhe aus der Wurfbahn (Wellen, Summen). */
  readonly z: Float32Array;
  /** Zusätzliche Höhe nur fürs Bild (Rütteln in die Figur, Rückweg ins Streubild). */
  readonly lift: Float32Array;
  /** Feste Zufallsreihenfolge: Bei einem Anteil gehen diese Körner zuerst in die Figur. */
  readonly order: Uint32Array;
  readonly waves: WaveState[] = [];
  /** Die Platte klingt gerade: Einzelne Körner hüpfen. */
  shiver = false;
  private readonly vx: Float32Array;
  private readonly vy: Float32Array;
  private readonly vz: Float32Array;
  private readonly rng: Rng;
  private last = -1;
  private settling: Settling | null = null;
  private loosening: Loosening | null = null;

  constructor(count: number, seed: number) {
    this.count = count;
    this.home = scatter(count, seed);
    this.pos = Float32Array.from(this.home);
    this.z = new Float32Array(count);
    this.lift = new Float32Array(count);
    this.vx = new Float32Array(count);
    this.vy = new Float32Array(count);
    this.vz = new Float32Array(count);
    this.rng = createRng(seed ^ 0x5eed);
    this.order = Uint32Array.from(this.rng.shuffle(Array.from({ length: count }, (_, i) => i)));
  }

  /** Körner, die bei einem Anteil in der Figur liegen sollen. */
  private chosen(share: number): Uint32Array {
    return this.order.subarray(0, Math.round(this.count * clamp01(share)));
  }

  private land(): void {
    this.z.fill(0);
    this.lift.fill(0);
    this.vx.fill(0);
    this.vy.fill(0);
    this.vz.fill(0);
  }

  /** Eine Welle von der Mitte aus (ein Toneinsatz). */
  wave(now: number): void {
    this.waves.push({ start: now, front: 0 });
    if (this.waves.length > MAX_WAVES) this.waves.shift();
  }

  /** In die Figur rütteln, sichtbar über SETTLE_MS. */
  settleInto(mode: PlateMode, share: number, now: number, seed: number): void {
    this.loosening = null;
    this.lift.fill(0);
    const indices = this.chosen(share);
    this.settling = {
      mode,
      indices,
      rng: createRng(seed),
      it: 0,
      start: now,
      before: new Float32Array(indices.length * 2),
    };
  }

  /** Sofort das Endbild in der Figur (ohne Bewegung). */
  settleNow(mode: PlateMode, share: number, seed: number): void {
    this.settling = null;
    this.loosening = null;
    this.waves.length = 0;
    this.land();
    this.pos = settle(mode, this.pos, seed, SETTLE_ITERATIONS, this.chosen(share));
  }

  /** Zurück ins lose Streubild (neue Frage), sichtbar über LOOSEN_MS. */
  loosen(now: number): void {
    this.settling = null;
    const from = Float32Array.from(this.pos);
    const delay = new Float32Array(this.count);
    const height = new Float32Array(this.count);
    let far = false;
    for (let i = 0; i < this.count; i++) {
      const dist = Math.hypot(
        (this.home[i * 2] ?? 0) - (from[i * 2] ?? 0),
        (this.home[i * 2 + 1] ?? 0) - (from[i * 2 + 1] ?? 0),
      );
      if (dist > 0.004) far = true;
      delay[i] = this.rng.next() * 0.3;
      height[i] = Math.min(0.09, dist * 0.35);
    }
    this.loosening = far ? { from, start: now, delay, height } : null;
  }

  /** Sofort loses Streubild. */
  loosenNow(): void {
    this.settling = null;
    this.loosening = null;
    this.waves.length = 0;
    this.land();
    this.pos = Float32Array.from(this.home);
  }

  /** Ob gerade etwas in Bewegung ist (sonst muss nicht neu gezeichnet werden). */
  get busy(): boolean {
    return (
      this.shiver ||
      this.settling !== null ||
      this.loosening !== null ||
      this.waves.length > 0 ||
      this.z.some((h) => h > 0)
    );
  }

  private kick(i: number, strength: number): void {
    const x = this.pos[i * 2] ?? 0;
    const y = this.pos[i * 2 + 1] ?? 0;
    const d = Math.hypot(x, y) || 1;
    const push = 0.075 * strength * (0.5 + this.rng.next());
    this.vx[i] = (x / d) * push + (this.rng.next() - 0.5) * 0.05 * strength;
    this.vy[i] = (y / d) * push + (this.rng.next() - 0.5) * 0.05 * strength;
    this.vz[i] = 0.95 * strength * (0.65 + 0.7 * this.rng.next());
  }

  private gliding(i: number, now: number): boolean {
    const l = this.loosening;
    if (!l) return false;
    return (now - l.start) / LOOSEN_MS - (l.delay[i] ?? 0) < 0.7;
  }

  /** Ein Bild weiter (`now` in ms). */
  tick(now: number): void {
    const dt = this.last < 0 ? 1 / 60 : Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;

    // Rückweg ins Streubild: jedes Korn springt in einem Bogen nach Hause.
    const l = this.loosening;
    if (l) {
      const t = (now - l.start) / LOOSEN_MS;
      let moving = false;
      for (let i = 0; i < this.count; i++) {
        const local = clamp01((t - (l.delay[i] ?? 0)) / 0.7);
        if (local < 1) moving = true;
        const e = local < 0.5 ? 4 * local ** 3 : 1 - (-2 * local + 2) ** 3 / 2;
        const fx = l.from[i * 2] ?? 0;
        const fy = l.from[i * 2 + 1] ?? 0;
        this.pos[i * 2] = fx + ((this.home[i * 2] ?? 0) - fx) * e;
        this.pos[i * 2 + 1] = fy + ((this.home[i * 2 + 1] ?? 0) - fy) * e;
        this.lift[i] = Math.sin(Math.PI * local) * (l.height[i] ?? 0);
      }
      if (!moving) {
        this.loosening = null;
        this.lift.fill(0);
      }
    }

    // Rütteln in die Figur: am Anfang viele große Sprünge, am Ende feines Einrütteln.
    const s = this.settling;
    if (s) {
      const p = clamp01((now - s.start) / SETTLE_MS);
      const target = Math.round(SETTLE_ITERATIONS * (1 - (1 - p) ** 2));
      for (let n = 0; n < s.indices.length; n++) {
        const i = s.indices[n] ?? 0;
        s.before[n * 2] = this.pos[i * 2] ?? 0;
        s.before[n * 2 + 1] = this.pos[i * 2 + 1] ?? 0;
      }
      while (s.it < target) {
        settleStep(s.mode, this.pos, s.rng, s.it, SETTLE_ITERATIONS, s.indices);
        s.it++;
      }
      for (let n = 0; n < s.indices.length; n++) {
        const i = s.indices[n] ?? 0;
        const moved = Math.hypot(
          (this.pos[i * 2] ?? 0) - (s.before[n * 2] ?? 0),
          (this.pos[i * 2 + 1] ?? 0) - (s.before[n * 2 + 1] ?? 0),
        );
        this.lift[i] = p >= 1 ? 0 : Math.min(0.05, moved * 0.9);
      }
      if (p >= 1) this.settling = null;
    }

    // Wellen: Die Front läuft nach außen und wirft jedes Korn einmal hoch.
    for (let w = this.waves.length - 1; w >= 0; w--) {
      const wave = this.waves[w];
      if (!wave) continue;
      const u = (now - wave.start) / WAVE_MS;
      const front = waveFront(u);
      if (front > wave.front) {
        const strength = 1 - 0.55 * clamp01(u);
        for (let i = 0; i < this.count; i++) {
          if ((this.z[i] ?? 0) > 0 || (this.vz[i] ?? 0) > 0) continue;
          const d = Math.hypot(this.pos[i * 2] ?? 0, this.pos[i * 2 + 1] ?? 0);
          if (d <= wave.front || d > front) continue;
          if (this.gliding(i, now)) continue;
          this.kick(i, strength);
        }
        wave.front = front;
      }
      if (u >= 1 + WAVE_TAIL) this.waves.splice(w, 1);
    }

    // Summen, solange es klingt: einzelne Körner hüpfen kurz.
    if (this.shiver) {
      const hops = Math.max(1, Math.round(this.count * 0.012));
      for (let k = 0; k < hops; k++) {
        const i = Math.floor(this.rng.next() * this.count);
        if ((this.z[i] ?? 0) > 0 || (this.vz[i] ?? 0) > 0) continue;
        this.vz[i] = 0.45 + this.rng.next() * 0.25;
        this.vx[i] = (this.rng.next() - 0.5) * 0.03;
        this.vy[i] = (this.rng.next() - 0.5) * 0.03;
      }
    }

    // Wurfbahnen: fliegen, fallen, landen.
    for (let i = 0; i < this.count; i++) {
      const vz = this.vz[i] ?? 0;
      const z = this.z[i] ?? 0;
      if (z <= 0 && vz === 0) continue;
      let x = (this.pos[i * 2] ?? 0) + (this.vx[i] ?? 0) * dt;
      let y = (this.pos[i * 2 + 1] ?? 0) + (this.vy[i] ?? 0) * dt;
      const nvz = vz - GRAVITY * dt;
      const nz = z + nvz * dt;
      const d = Math.hypot(x, y);
      if (d > PLATE_RADIUS) {
        x *= PLATE_RADIUS / d;
        y *= PLATE_RADIUS / d;
      }
      this.pos[i * 2] = x;
      this.pos[i * 2 + 1] = y;
      if (nz <= 0) {
        this.z[i] = 0;
        this.vx[i] = 0;
        this.vy[i] = 0;
        this.vz[i] = 0;
      } else {
        this.z[i] = nz;
        this.vz[i] = nvz;
      }
    }
  }
}
