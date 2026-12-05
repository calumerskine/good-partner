import { useEffect, useRef } from "react";
import { acceptsPress } from "@/components/onboarding/hud-guard";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { Motion } from "@/constants/motion";
import { QUIZ_ADVANCE, quizAdvances } from "@/utils/loop/onboarding-steps";
import { QuizCard } from "../quiz-card";
import type { StepProps } from "../wizard";

/** A monotonic clock for the arrival guard: only ever read in a handler or an effect. */
const nowMs = () => performance.now();

/**
 * Step 4, one of the 13 cards (§4.4; stills `question · …`). A pick answers,
 * and on a card, with no screen reader or Android service on, the step moves
 * on by itself `QUIZ_ADVANCE` (350) ms later: every pick sets its own timer
 * with the step and the moves read at the pick, and the flow's guard lets only
 * the first arrival move it, and none once Back or Continue got there first.
 * Hands-free, nothing moves by itself and Continue is the way on. A pick within
 * `delay.stepGuard` of the card's arrival is the second tap of a double tap,
 * and is ignored. Timers are cleared when the card goes.
 */
export function QuestionStep({ s, ctx, dispatch, questions13, handsFree }: StepProps) {
  const step = ctx.steps[s.i];
  const q = step?.kind === "question" ? questions13.find((x) => x.key === step.key) : undefined;
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const armedAt = useRef<number | null>(null);
  useEffect(() => {
    armedAt.current = nowMs();
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  if (!q || step?.kind !== "question") return <ScreenShell>{null}</ScreenShell>;

  const pick = (value: string) => {
    if (!acceptsPress(nowMs(), armedAt.current, Motion.delay.stepGuard)) return;
    dispatch({ type: "answer", key: q.key, value });
    if (quizAdvances({ step, screenReader: handsFree })) {
      const from = s.i;
      const moves = s.moves;
      timers.current.push(setTimeout(() => dispatch({ type: "advance", from, moves }), QUIZ_ADVANCE));
    }
  };

  return (
    <ScreenShell>
      <QuizCard
        title={q.title}
        options={q.options.map((o) => ({ value: o.value, label: o.label }))}
        picked={s.answers[q.key] ?? null}
        onPick={pick}
      />
    </ScreenShell>
  );
}
