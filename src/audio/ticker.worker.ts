/// <reference lib="webworker" />
// Taktgeber für den Lookahead-Scheduler. Worker-Timer werden im Hintergrund weniger gedrosselt.
let timer: ReturnType<typeof setInterval> | undefined;

self.onmessage = (event: MessageEvent<{ type: 'start'; interval: number } | { type: 'stop' }>) => {
  if (timer !== undefined) clearInterval(timer);
  timer = undefined;
  if (event.data.type === 'start') {
    timer = setInterval(() => {
      self.postMessage('tick');
    }, event.data.interval);
  }
};
