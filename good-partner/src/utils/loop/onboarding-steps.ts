// Onboarding (design §7): the flow as one flat list, the count, the one-tap advance.
import type { OnboardingStep } from "./types.ts";

/** The flow as one flat list, a step per screen: Welcome, Setup, Intro, the question cards, the free text, Results,
 *  the program, the account. Everything that counts or routes reads this list, so none of it can disagree with it.
 *  An item marked `isOpenText` is the free text, which is the `text` step: it is not dealt as a question card too
 *  (F3's question list carries the 13 cards, then the free text). */
export function onboardingSteps(questions: { key: string; isOpenText?: boolean }[]): OnboardingStep[] {
  const cards = questions.filter((q) => !q.isOpenText).map((q, index): OnboardingStep => ({ kind: "question", index, key: q.key }));
  return [{ kind: "welcome" }, { kind: "setup" }, { kind: "intro" }, ...cards, { kind: "text" }, { kind: "results" }, { kind: "program" }, { kind: "account" }];
}

/** "N left": the screens still to come, up to and including the free text. 15 on Setup, 1 on the last question,
 *  and 0 (the count is hidden) on the free text, after it, and on Welcome. */
export function leftCount(steps: OnboardingStep[], index: number): number {
  const first = steps.findIndex((s) => s.kind === "setup"), last = steps.findIndex((s) => s.kind === "text");
  return index < first || index >= last ? 0 : last - index;
}

/** One tap on a question (feedback round 3, §1): a pick goes on to the next step by itself after QUIZ_ADVANCE
 *  ms, as the 26 November build did. Only on the thirteen single-pick cards, and never with a screen reader or
 *  Switch Control on, where nothing moves by itself and Continue is the way on. */
export const QUIZ_ADVANCE = 350;
export function quizAdvances({ step, screenReader = false }: { step: OnboardingStep | null; screenReader?: boolean }): boolean {
  return !!step && step.kind === "question" && !screenReader;
}
