/**
 * Who keeps each carry slot hidden (`carry.tsx`). A slot is hidden while
 * anything owns its key: a hold (`useCarryHold`, placed before a flight is
 * measured so the filled slot never flashes) or a flight in the air.
 *
 * Every owner has an id from one rising counter, so "older" means "placed
 * earlier". A release drops only its own entry, never a later hold's or a
 * flight's; a flight that ends drops its own entry and every hold on its keys
 * older than it (the holds its caller placed for it), so a release after the
 * flight is a no-op.
 *
 * Import-free: `carry-owners.check.mjs` loads it in Node.
 */

export type Owner = { id: number; kind: "hold" | "flight" };

/** Slot key → the owners keeping it hidden. A key with none is absent. */
export type Owners = ReadonlyMap<string, readonly Owner[]>;

function edit(
  owners: Owners,
  keys: readonly string[],
  change: (list: readonly Owner[]) => readonly Owner[],
): Owners {
  const next = new Map(owners);
  for (const k of new Set(keys)) {
    const list = change(next.get(k) ?? []);
    if (list.length > 0) next.set(k, list);
    else next.delete(k);
  }
  return next;
}

/** `owner` takes `keys` (once each, however often it asks). */
export function own(owners: Owners, keys: readonly string[], owner: Owner): Owners {
  return edit(owners, keys, (list) =>
    list.some((o) => o.id === owner.id) ? list : [...list, owner],
  );
}

/** Owner `id` lets `keys` go; anyone else holding them still does. */
export function disown(owners: Owners, keys: readonly string[], id: number): Owners {
  return edit(owners, keys, (list) => list.filter((o) => o.id !== id));
}

/** Flight `id` has ended: it lets `keys` go, with every hold on them older than it. */
export function settle(owners: Owners, keys: readonly string[], id: number): Owners {
  return edit(owners, keys, (list) =>
    list.filter((o) => o.id !== id && !(o.kind === "hold" && o.id < id)),
  );
}

/** The keys something still keeps hidden. */
export function hiddenKeys(owners: Owners): ReadonlySet<string> {
  return new Set(owners.keys());
}
