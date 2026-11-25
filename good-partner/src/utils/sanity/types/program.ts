export type RelationshipState = "thriving" | "drifting" | "strained";

export type Dimension =
  | "presence"
  | "expression"
  | "initiative"
  | "resilience"
  | "curiosity"
  | "reliability";

export type ProgramWeek = {
  weekNumber: number;
  /** Short module title, e.g. "Taking the lead". */
  theme: string;
  /** One user-facing sentence: what they actually do this week. */
  outcome?: string;
  /** Drives the week card icon; falls back to the program's primary dimension. */
  focusDimension?: Dimension;
  primaryFocus: string;
  supportingFocus?: string;
  intensityTarget?: "easy" | "moderate" | "vulnerable";
  actions?: string[];
};

export type Program = {
  _id: string;
  programId: number;
  name: string;
  primaryDimension: string;
  supportingDimension: string;
  eligibilityCriteria?: RelationshipState[];
  /** Completed programs needed before this one unlocks. Absent or null is read as 0. */
  minCompletedPrograms?: number | null;
  /** programIds of the owner's recommended next programs, in order. Absent or null is read as []. */
  nextPrograms?: number[] | null;
  weeks: ProgramWeek[];
};
