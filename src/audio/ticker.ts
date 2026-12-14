/** Ruft `onTick` etwa alle `interval` ms auf; nutzt einen Worker, wenn verfügbar. */
export class Ticker {
  private worker: Worker | null = null;
  private timer: ReturnType<typeof setInterval> | undefined;
  private running = false;

  private readonly onTick: () => void;
  private readonly interval: number;

  constructor(onTick: () => void, interval = 25) {
    this.onTick = onTick;
    this.interval = interval;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.onTick();
    if (typeof Worker !== 'undefined') {
      try {
        this.worker = new Worker(new URL('./ticker.worker.ts', import.meta.url), {
          type: 'module',
        });
        this.worker.onmessage = () => {
          if (this.running) this.onTick();
        };
        this.worker.postMessage({ type: 'start', interval: this.interval });
        return;
      } catch {
        this.worker = null;
      }
    }
    this.timer = setInterval(() => {
      this.onTick();
    }, this.interval);
  }

  stop(): void {
    this.running = false;
    if (this.worker) {
      this.worker.postMessage({ type: 'stop' });
      this.worker.terminate();
      this.worker = null;
    }
    if (this.timer !== undefined) clearInterval(this.timer);
    this.timer = undefined;
  }
}
