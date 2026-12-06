// The loop actions' in-flight guard (06 §4.10), pure so its rule is checked (in-flight.check.mjs).

/** Call guards for one set of actions. Module-level in `useLoopActions`, so every caller shares them. */
export function createGuard() {
  const running = new Map<string, Promise<unknown>>();
  /** Per lane, the newest call: its arguments and its promise (which settles after every call before it). */
  const tails = new Map<string, { args: string; promise: Promise<unknown> }>();

  /** One call per key at a time: a call while the same key runs gets the running promise (a double tap on Did it
   *  makes one insert). */
  function once<T>(key: string, run: () => Promise<T>): Promise<T> {
    const current = running.get(key);
    if (current) return current as Promise<T>;
    const p = run().finally(() => running.delete(key));
    running.set(key, p);
    return p;
  }

  /** For an action whose arguments matter (a feedback, a note, a reminder time): calls of one lane run one after
   *  another, each with its own arguments, so the last value asked for is the last written. A call shares the
   *  lane's newest call only when it has the same arguments; a repeat of an older value (A, B, A) is queued behind
   *  the others and written last. */
  function inOrder<T>(lane: string, args: string, run: () => Promise<T>): Promise<T> {
    const newest = tails.get(lane);
    if (newest && newest.args === args) return newest.promise as Promise<T>;
    const before = newest?.promise ?? Promise.resolve();
    const promise = before.catch(() => undefined).then(run);
    const entry = { args, promise };
    tails.set(lane, entry);
    promise
      .catch(() => undefined)
      .finally(() => {
        if (tails.get(lane) === entry) tails.delete(lane);
      });
    return promise;
  }

  return { once, inOrder };
}
