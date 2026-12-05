// §4.5 Profile key (data model M §4.5).
import type { LivingSituation, ProfileKey, RelationshipState } from "@/types/domain";

const BASE = { cohabitants: "canonical", ldr: "ldr", separated: "separated" } as const;

/** The sequence profile a run is dealt from: the living situation, with drifting on top where the program has it. */
export function profileKey(living: LivingSituation, state: RelationshipState, hasSequence: (k: ProfileKey) => boolean): ProfileKey {
  const base = BASE[living];
  if (state !== "drifting") return base;
  const drifting = base === "canonical" ? "drifting" : (`${base}-drifting` as const);
  return hasSequence(drifting) ? drifting : base; // program 8 has no drifting profiles
}
