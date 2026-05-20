export type Action = {
  _id: string;
  actionId: string;
  text: string;
  rationale: string;
  primaryDimensionTag: string;
  livingSituationTag: "cohabitants" | "separated" | "ldr" | "all";
  relationshipStateTag: "healthy" | "tension" | "crisis" | "all";
  momentTag: "solo" | "presence" | "conversation" | "all";
  intensityLevel: "easy" | "moderate" | "vulnerable";
};
