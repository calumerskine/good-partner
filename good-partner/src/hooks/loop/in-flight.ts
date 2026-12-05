// The loop actions' in-flight guard (06 §4.10), pure so its rule is checked (in-flight.check.mjs).

/** Call guards for one set of actions. Module-level in `useLoopActions`, so every caller shares them. */
export function createGuard() {
  const running = new Map<string, Promise<unknown>>();
  const tails = new Map<string, Promise<unknown>>();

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
   *  another, each with its own arguments, so the last value asked for is the last written. A call with the same
   *  arguments as the one running shares it. */
  function inOrder<T>(lane: string, args: string, run: () => Promise<T>): Promise<T> {
    return once(`${lane}:${args}`, () => {
      const before = tails.get(lane) ?? Promise.resolve();
      const p = before.catch(() => undefined).then(run);
      tails.set(lane, p);
      p.catch(() => undefined).finally(() => {
        if (tails.get(lane) === p) tails.delete(lane);
      });
      return p;
    });
  }

  return { once, inOrder };
}
