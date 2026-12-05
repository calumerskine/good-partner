// §4.7 Access (data model M §4.7).
import type { Access, Entitlements } from "./types.ts";

/** Whether a slot of a run is open. Stage 1 is always open; from action 6 it needs the subscription or that
 *  program's own entitlement. Unknown is its own answer. */
export function resolveAccess({ slot, programId, entitlements: e }: { slot: number; programId: number; entitlements: Entitlements }): Access {
  if (slot <= 5) return "open";
  if (e.loading) return "pending"; // never guess open: it would flash a paid action at a free user
  return e.premium || (e.programs ?? []).includes(programId) ? "open" : "locked";
}

/** Starting a program is its own rule: the first run is free to start, any later one needs the subscription or
 *  that program's own entitlement. Once a run exists its first five slots are open by the rule above. */
export function canStart({ programId, priorRuns, entitlements: e }: { programId: number; priorRuns: number; entitlements: Entitlements }): Access {
  if (!priorRuns) return "open";
  if (e.loading) return "pending";
  return e.premium || (e.programs ?? []).includes(programId) ? "open" : "locked";
}
