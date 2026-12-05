// The one ask in flight (12 §4.6): Today opens it and awaits the answer, the host draws the sheet and settles it.
// The sheet closes before the answer when the system prompt follows "Remind me at"; until it is settled a second
// `openAsk()` returns the same promise.

export type AskResult = "granted" | "denied" | "notNow";

type Pending = { promise: Promise<AskResult>; resolve: (r: AskResult) => void };

let pending: Pending | null = null;
let open = false;
const listeners = new Set<() => void>();

function publish(): void {
  for (const l of listeners) l();
}

/** The ask in flight, if any. */
export function pendingAsk(): Promise<AskResult> | null {
  return pending?.promise ?? null;
}

/** Raises the sheet and returns the promise of its answer; the same promise while one is in flight. */
export function openAsk(): Promise<AskResult> {
  if (pending) return pending.promise;
  let resolve: (r: AskResult) => void = () => undefined;
  const promise = new Promise<AskResult>((r) => {
    resolve = r;
  });
  pending = { promise, resolve };
  open = true;
  publish();
  return promise;
}

/** Lowers the sheet; the answer may still be on its way. */
export function closeAsk(): void {
  if (!open) return;
  open = false;
  publish();
}

/** The answer: the sheet goes and the promise resolves. */
export function settleAsk(r: AskResult): void {
  const p = pending;
  pending = null;
  open = false;
  publish();
  p?.resolve(r);
}

/** Whether the sheet is up, for `useSyncExternalStore`. */
export function askSnapshot(): boolean {
  return open;
}

export function subscribeAsk(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
