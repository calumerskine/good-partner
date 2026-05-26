export type ProgramWeek = {
  weekNumber: number;
  theme: string;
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
  eligibilityCriteria?: string[];
  unlockCondition?: string;
  weeks: ProgramWeek[];
};
