import type { DimensionId, LivingSituation, RelationshipState, Scores } from "@/types/domain";

export type AnalysisInput = {
  scores: Scores;
  state: RelationshipState;
  living: LivingSituation;
  freeText: string | null;
  answers: { question: string; answer: string; dimension: DimensionId | null }[];
  blindSpot: DimensionId | null;
  togetherMonths: number;
  primary: DimensionId;
  top: DimensionId;
  fallback: string;
  programNames: string[];
  timeoutMs: number;
};

/** S3b's analysis on Results. Stub until S3b: the fallback line at once. */
export function useAnalysis(
  input: AnalysisInput | null,
  cached?: string | null,
): { status: "loading" | "ready" | "fallback"; text: string } {
  void cached;
  return { status: "fallback", text: input?.fallback ?? "" };
}
