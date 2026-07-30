import type { VisualStyle } from "@/utils/theme/visual-style";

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
  livingSituationTag: "cohabitants" | "separated" | "ldr" | "all";
  /** Mirrors Supabase `profiles.relationship_state`, plus "all" for untargeted actions. */
  relationshipStateTag: "thriving" | "drifting" | "strained" | "all";
  momentTag: "solo" | "presence" | "conversation" | "all";
  intensityLevel: "easy" | "moderate" | "vulnerable";
  /** Per-action look overrides. Absent on every action until an editor sets one. */
  visualStyle?: VisualStyle;
};
