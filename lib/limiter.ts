// Small in-process queues so Signnlo stays inside each free source's rate limit.
// Hostinger runs one Node process, so in-memory is enough.

export class Spacer {
  private next = 0;
  constructor(private gapMs: number) {}
  /** Milliseconds a new request would wait right now. */
  waitTime() { return Math.max(0, this.next - Date.now()); }
  /** Reserve a slot and wait for it. Respects an abort signal. */
  async take(signal?: AbortSignal) {
    const now = Date.now();
    const at = Math.max(now, this.next);
    this.next = at + this.gapMs;
    const wait = at - now;
    if (wait > 0) await sleep(wait, signal);
    return wait;
  }
}

export function sleep(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(new Error("stopped"));
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => { clearTimeout(t); reject(new Error("stopped")); }, { once: true });
  });
}

/** Run tasks with at most `n` at once. */
export async function pool<T, R>(items: T[], n: number, fn: (item: T, i: number) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(n, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      out[idx] = await fn(items[idx], idx);
    }
  });
  await Promise.all(workers);
  return out;
}

const g = globalThis as unknown as { __signnloLimits?: Record<string, Spacer> };
g.__signnloLimits ??= {};
export function spacer(name: string, perMinute: number) {
  g.__signnloLimits![name] ??= new Spacer(Math.ceil(60000 / perMinute));
  return g.__signnloLimits![name];
}
