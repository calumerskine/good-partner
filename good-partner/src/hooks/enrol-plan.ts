// Whether and how a program starts (06 §5.6). Pure: imports `@/` only as types and F2 by relative path.
import type { LivingSituation, ProfileKey, RelationshipState } from "@/types/domain";
import type { Entitlements } from "@/utils/loop/types";
import type { Program, ProgramSequence } from "@/utils/sanity/types/program";
import type { RunRow } from "@/utils/supabase/api/rows";
import { canStart } from "../utils/loop/access.ts";
import { profileKey } from "../utils/loop/profile-key.ts";

export type EnrolReason =
  | "no-profile"
  | "active-run"
  | "already-done"
  | "locked"
  | "store-pending"
  | "no-program"
  /** Thrown by the hook on a ContentError (06 §4.11). */
  | "no-sequence"
  | "bad-sequence";

export class EnrolError extends Error {
  readonly reason: EnrolReason;
  constructor(reason: EnrolReason) {
    super(`enrol: ${reason}`);
    this.name = "EnrolError";
    this.reason = reason;
  }
}

export type EnrolPlan =
  | { kind: "existing" }
  | { kind: "insert"; profile: ProfileKey; sequence: string[]; programName: string };

export function planEnrolment(i: {
  programId: number;
  living: LivingSituation | null;
  state: RelationshipState | null;
  runs: RunRow[];
  programs: Program[];
  sequences: ProgramSequence[];
  actionIds: string[];
  entitlements: Entitlements;
}): EnrolPlan {
  if (!i.living || !i.state) throw new EnrolError("no-profile");
  const active = i.runs.find((r) => r.status === "active");
  if (active) {
    if (active.programId === i.programId) return { kind: "existing" };
    throw new EnrolError("active-run");
  }
  if (i.runs.some((r) => r.status === "completed" && r.programId === i.programId)) {
    throw new EnrolError("already-done");
  }
  const priorRuns = i.runs.filter((r) => r.status === "completed").length;
  const access = canStart({ programId: i.programId, priorRuns, entitlements: i.entitlements });
  if (access === "locked") throw new EnrolError("locked");
  if (access === "pending") throw new EnrolError("store-pending");
  const program = i.programs.find((p) => p.programId === i.programId);
  if (!program) throw new EnrolError("no-program");
  const key = profileKey(i.living, i.state, (k) => i.sequences.some((s) => s.profile === k));
  const doc = i.sequences.find((s) => s.profile === key);
  const sequence = doc ? doc.slots.map((s) => s.action) : [];
  const known = new Set(i.actionIds);
  if (sequence.length !== 20 || new Set(sequence).size !== 20 || !sequence.every((id) => known.has(id))) {
    throw new EnrolError("bad-sequence");
  }
  return { kind: "insert", profile: key, sequence, programName: program.name };
}
