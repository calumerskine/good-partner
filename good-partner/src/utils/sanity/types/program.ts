export type ProgramWeek = {
  weekNumber: number;
  theme: string;
  primaryFocus: string;
  supportingFocus?: string;
  intensityTarget?: "easy" | "moderate" | "vulnerable";
  actions?: string[];
};

export type RelationshipState = "thriving" | "drifting" | "strained";

export type Program = {
  _id: string;
  programId: number;
  name: string;
  primaryDimension: string;
  supportingDimension: string;
  eligibilityCriteria?: RelationshipState[];
  unlockCondition?: string;
  weeks: ProgramWeek[];
};
