import type { OnboardingQuestion } from "@/utils/sanity/types/onboarding";

export function calculateScores(params: {
  questions: OnboardingQuestion[];
  answers: Record<string, unknown>;
}): {
  dimensionScores: Record<string, number>;
  blindspotDimension: string | null;
  openText: string | null;
} {
  const { questions, answers } = params;

  // Step 1 & 2: Collect scores grouped by dimension, skipping blindspot and open text questions
  const dimensionScoreGroups: Record<string, number[]> = {};

  for (const question of questions) {
    if (question.isBlindSpot || question.isOpenText) continue;
    if (!question.dimension) continue;
    if (!question.options) continue;

    const answerValue = answers[question.key];
    if (answerValue == null) continue;

    const matchedOption = question.options.find(
      (opt) => opt.value === answerValue
    );
    if (!matchedOption) continue;
    if (matchedOption.score == null) continue;

    const dim = question.dimension;
    if (!dimensionScoreGroups[dim]) {
      dimensionScoreGroups[dim] = [];
    }
    dimensionScoreGroups[dim].push(matchedOption.score);
  }

  // Step 3: Average scores per dimension
  const dimensionScores: Record<string, number> = {};
  for (const [dim, scores] of Object.entries(dimensionScoreGroups)) {
    if (scores.length === 0) continue;
    const avg = scores.reduce((sum, s) => sum + s, 0) / scores.length;
    dimensionScores[dim] = Math.round(avg);
  }

  // Step 4: Blind spot penalty
  let blindspotDimension: string | null = null;

  const blindspotQuestion = questions.find((q) => q.isBlindSpot === true);
  if (blindspotQuestion) {
    const blindspotAnswer = answers[blindspotQuestion.key];
    if (blindspotAnswer != null && blindspotQuestion.options) {
      const selectedOption = blindspotQuestion.options.find(
        (opt) => opt.value === blindspotAnswer
      );
      if (selectedOption?.mapsToDimension) {
        const penalizedDim = selectedOption.mapsToDimension;
        blindspotDimension = penalizedDim;
        if (penalizedDim in dimensionScores) {
          dimensionScores[penalizedDim] = Math.max(
            10,
            dimensionScores[penalizedDim] - 15
          );
        }
      }
    }
  }

  // Step 5: Open text
  let openText: string | null = null;

  const openTextQuestion = questions.find((q) => q.isOpenText === true);
  if (openTextQuestion) {
    const openTextAnswer = answers[openTextQuestion.key];
    if (typeof openTextAnswer === "string" && openTextAnswer.length > 0) {
      openText = openTextAnswer;
    }
  }

  return { dimensionScores, blindspotDimension, openText };
}
