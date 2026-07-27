export type Action = {
  _id: string;
  actionId: string;
  title: string;
  description: string;
  rationale: string;
  sources: string;
  primaryDimensionTag: string;
  livingSituationTag: "cohabitants" | "separated" | "ldr" | "all";
  /** Mirrors Supabase `profiles.relationship_state`, plus "all" for untargeted actions. */
  relationshipStateTag: "thriving" | "drifting" | "strained" | "all";
  momentTag: "solo" | "presence" | "conversation" | "all";
  intensityLevel: "easy" | "moderate" | "vulnerable";
};
