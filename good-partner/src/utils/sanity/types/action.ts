export type Action = {
  _id: string;
  actionId: string;
  title: string;
  description: string;
  /** Absent on older action docs — the Today card hides the time tag then. */
  estimatedMinutes?: number;
  rationale: string;
  /** `;`-separated citations. Absent or empty means no sources line. */
  sources?: string;
  primaryDimensionTag: string;
  /** Every living situation the action works for; `["all"]` when untargeted. */
  livingSituationTags: ("cohabitants" | "separated" | "ldr" | "all")[];
  /** Mirrors Supabase `profiles.relationship_state`; `["all"]` when untargeted. */
  relationshipStateTags: ("thriving" | "drifting" | "strained" | "all")[];
  /** Optional in the CMS: absent is "any moment". */
  momentTag?: "solo" | "presence" | "conversation" | "all";
  /** Optional in the CMS: absent hides the effort bars. */
  intensityLevel?: "easy" | "moderate" | "vulnerable";
};
