// Scoring: the old utils/scoring/calculate-scores.ts with its own input type, not a new formula.
import type { DimensionId, Scores } from "@/types/domain";
import type { QuizAnswers, QuizQuestion, QuizScores } from "./types.ts";

/** Whether a question scores `dimension`: not the blind-spot or open-text question. */
function isScoredQuestion(question: QuizQuestion, dimension: DimensionId): boolean {
  return question.dimension === dimension && !question.isBlindSpot && !question.isOpenText;
}

/** One dimension's score: the rounded average of its scored answers, then the blind-spot penalty (15, floor 10).
 *  Null when no answer scored. */
export function scoreDimension({ questions, answers, dimension, blindspotDimension }: {
  questions: QuizQuestion[];
  answers: QuizAnswers;
  dimension: DimensionId;
  blindspotDimension: DimensionId | null;
}): number | null {
  const scores: number[] = [];
  for (const question of questions.filter((q) => isScoredQuestion(q, dimension))) {
    if (!question.options) continue;
    const answerValue = answers[question.key];
    if (answerValue == null) continue;
    const matched = question.options.find((opt) => opt.value === answerValue);
    if (!matched || matched.score == null) continue;
    scores.push(matched.score);
  }
  if (scores.length === 0) return null;
  const rounded = Math.round(scores.reduce((sum, x) => sum + x, 0) / scores.length);
  return dimension === blindspotDimension ? Math.max(10, rounded - 15) : rounded;
}

/** Every dimension with a scored question, in the order the quiz first names it; the blind spot the user picked; and
 *  the free text, null when empty. A dimension with no scored answer is left out, never scored as 0. */
export function quizScores({ questions, answers }: { questions: QuizQuestion[]; answers: QuizAnswers }): QuizScores {
  const blind = questions.find((q) => q.isBlindSpot === true);
  const picked = blind && answers[blind.key] != null && blind.options ? blind.options.find((opt) => opt.value === answers[blind.key]) : null;
  const blindspotDimension = picked?.mapsToDimension || null;
  const dimensionScores: Partial<Scores> = {};
  const dimensions = new Set<DimensionId>();
  for (const q of questions) if (!q.isBlindSpot && !q.isOpenText && q.dimension) dimensions.add(q.dimension);
  for (const dimension of dimensions) {
    const score = scoreDimension({ questions, answers, dimension, blindspotDimension });
    if (score != null) dimensionScores[dimension] = score;
  }
  const textQuestion = questions.find((q) => q.isOpenText === true);
  const text = textQuestion ? answers[textQuestion.key] : null;
  const openText = typeof text === "string" && text.length > 0 ? text : null;
  return { dimensionScores, blindspotDimension, openText };
}
