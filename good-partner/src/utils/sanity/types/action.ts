export type Action = {
  _id: string;
  actionId: string;
  title: string;
  description: string;
  /** Absent on older action docs — the Today card hides the time tag then. */
  estimatedMinutes?: number;
  rationale: string;
  sources: string;
  primaryDimensionTag: string;
  /** Every living situation the action works for; `["all"]` when untargeted. */
  livingSituationTags: ("cohabitants" | "separated" | "ldr" | "all")[];
  /** Mirrors Supabase `profiles.relationship_state`; `["all"]` when untargeted. */
  relationshipStateTags: ("thriving" | "drifting" | "strained" | "all")[];
  momentTag: "solo" | "presence" | "conversation" | "all";
  intensityLevel: "easy" | "moderate" | "vulnerable";
};
