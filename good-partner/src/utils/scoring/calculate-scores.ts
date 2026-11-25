import type { OnboardingQuestion } from "@/utils/sanity/types/onboarding";

/**
 * Whether a question scores `dimension`: not the blind-spot or open-text
 * question. Onboarding and the weekly check-in both pick questions with this.
 */
export function isScoredQuestion(question: OnboardingQuestion, dimension: string): boolean {
  return question.dimension === dimension && !question.isBlindSpot && !question.isOpenText;
}

/**
 * One dimension's score: the rounded average of its scored answers, then the
 * blind-spot penalty (15, floor 10) when it is the player's blind-spot
 * dimension. `null` when no answer scored. Onboarding and the weekly check-in
 * both score through here, so day 1 and a check-in are like for like.
 */
export function scoreDimension(params: {
  questions: OnboardingQuestion[];
  answers: Record<string, unknown>;
  dimension: string;
  blindspotDimension: string | null;
}): number | null {
  const { questions, answers, dimension, blindspotDimension } = params;
  const scores: number[] = [];
  for (const question of questions.filter((q) => isScoredQuestion(q, dimension))) {
    if (!question.options) continue;

    const answerValue = answers[question.key];
    if (answerValue == null) continue;

    const matchedOption = question.options.find(
      (opt) => opt.value === answerValue
    );
    if (!matchedOption) continue;
    if (matchedOption.score == null) continue;

    scores.push(matchedOption.score);
  }
  if (scores.length === 0) return null;

  const rounded = Math.round(scores.reduce((sum, s) => sum + s, 0) / scores.length);
  return dimension === blindspotDimension ? Math.max(10, rounded - 15) : rounded;
}

/** The dimension the blind-spot question's answer maps to, or null. */
function blindspotOf(
  questions: OnboardingQuestion[],
  answers: Record<string, unknown>,
): string | null {
  const blindspotQuestion = questions.find((q) => q.isBlindSpot === true);
  if (!blindspotQuestion) return null;
  const blindspotAnswer = answers[blindspotQuestion.key];
  if (blindspotAnswer == null || !blindspotQuestion.options) return null;
  const selectedOption = blindspotQuestion.options.find(
    (opt) => opt.value === blindspotAnswer
  );
  return selectedOption?.mapsToDimension || null;
}

export function calculateScores(params: {
  questions: OnboardingQuestion[];
  answers: Record<string, unknown>;
}): {
  dimensionScores: Record<string, number>;
  blindspotDimension: string | null;
  openText: string | null;
} {
  const { questions, answers } = params;

  const blindspotDimension = blindspotOf(questions, answers);

  // Every dimension with a scored question, in the order the quiz first names it.
  const dimensionScores: Record<string, number> = {};
  const dimensions = new Set<string>();
  for (const question of questions) {
    if (question.isBlindSpot || question.isOpenText || !question.dimension) continue;
    dimensions.add(question.dimension);
  }
  for (const dimension of dimensions) {
    const score = scoreDimension({ questions, answers, dimension, blindspotDimension });
    if (score != null) dimensionScores[dimension] = score;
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
