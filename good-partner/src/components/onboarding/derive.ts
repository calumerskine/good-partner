// What the answers come to (09 §5.2): the lab's `derive` on F2's rules, the program's one reason, the rows of the
// other-programs sheet, the result the account step enrols with, and the analysis's input and cache key. Pure:
// imports `@/` only as types, F2's and F4's modules by relative path. Checked by derive.check.mjs.
import type { AnalysisInput } from "@/hooks/use-analysis";
import type { OnboardingResult } from "@/hooks/onboarding-patch";
import type { DimensionId, RelationshipState, Scores } from "@/types/domain";
import type { ProgramShape, ReasonCopy } from "@/utils/loop/types";
import type { OnboardingQuestion } from "@/utils/sanity/types/onboarding";
import type { Program } from "@/utils/sanity/types/program";
import type { FlowState } from "./flow";
import { toShape } from "../../hooks/loop/adapt.ts";
import { analysisFallback } from "../../utils/loop/analysis.ts";
import { quizScores } from "../../utils/loop/quiz-scores.ts";
import { programReason, rankPrograms, startHere } from "../../utils/loop/rank-programs.ts";
import { strongest } from "../../utils/loop/scores.ts";
import { togetherMonths } from "../../utils/loop/setup.ts";

/** The analysis's seconds when the CMS leaves them unset. */
const TIMEOUT_S = 4;

export type Derived = {
  /** All six, or null until every dimension is scored. */
  scores: Scores | null;
  blindspot: DimensionId | null;
  /** All 13 answered and a state set: the ranking, Results and the program exist. */
  complete: boolean;
  ranked: ProgramShape[];
  recommended: ProgramShape | null;
  /** The one picked from the sheet, else the recommended. */
  program: ProgramShape | null;
  /** Results' one Start here: the recommended program's primary. */
  start: DimensionId | null;
  /** The strongest score that is not the recommended program's primary. */
  top: DimensionId | null;
};

type Cards = Pick<OnboardingQuestion, "key" | "title" | "dimension" | "isBlindSpot" | "isOpenText" | "options">[];

/** `order` is the config's dimension order (review B, 09 row 8): the ties of `strongest` follow it. */
export function derive(i: { questions13: Cards; programs: Program[]; order: DimensionId[]; s: FlowState }): Derived {
  const { questions13, programs, order, s } = i;
  const { dimensionScores, blindspotDimension } = quizScores({ questions: questions13, answers: s.answers });
  const six = order.length > 0 && order.every((d) => typeof dimensionScores[d] === "number");
  const scores = six ? (Object.fromEntries(order.map((d) => [d, dimensionScores[d]])) as Scores) : null;
  const answered = questions13.every((q) => s.answers[q.key] != null);
  const complete = scores !== null && s.state !== null && answered;
  const ranked = complete && scores && s.state ? rankPrograms({ programs: programs.map(toShape), state: s.state, scores }) : [];
  const recommended = ranked[0] ?? null;
  const program = ranked.find((p) => p.id === s.programId) ?? recommended;
  const top = recommended && scores ? strongest(scores, order, recommended.primary) : null;
  return { scores, blindspot: blindspotDimension, complete, ranked, recommended, program, start: startHere(ranked), top };
}

/** The program's one reason: F2's `programReason` over this ranking. */
export function reasonOf(i: {
  program: ProgramShape;
  d: Derived;
  state: RelationshipState;
  copy: ReasonCopy;
  nameOf(id: DimensionId): string;
}): string {
  if (!i.d.scores) return "";
  return programReason({ program: i.program, state: i.state, ranked: i.d.ranked, scores: i.d.scores, copy: i.copy, nameOf: i.nameOf });
}

/** The other-programs sheet: the ranking without the program on screen, each with its own reason. */
export function otherRows(i: {
  d: Derived;
  programs: Program[];
  state: RelationshipState;
  copy: ReasonCopy;
  nameOf(id: DimensionId): string;
}): { program: Program; reason: string }[] {
  const onScreen = i.d.program?.id ?? null;
  const rows: { program: Program; reason: string }[] = [];
  for (const shape of i.d.ranked) {
    if (shape.id === onScreen) continue;
    const program = i.programs.find((p) => p.programId === shape.id);
    if (program) rows.push({ program, reason: reasonOf({ program: shape, d: i.d, state: i.state, copy: i.copy, nameOf: i.nameOf }) });
  }
  return rows;
}

/** What the account step enrols with; null until the setup and the quiz are complete. */
export function buildResult(i: { d: Derived; s: FlowState }): OnboardingResult | null {
  const { d, s } = i;
  const months = togetherMonths({ years: s.years, months: s.months });
  if (!d.complete || !d.scores || !d.program || !s.living || !s.state || months < 1) return null;
  const text = s.text.trim();
  return {
    scores: d.scores,
    blindspot: d.blindspot,
    living: s.living,
    state: s.state,
    togetherMonths: months,
    freeText: text ? text : null,
    programId: d.program.id,
  };
}

/** What the analysis is written from (M §3.9); null until the quiz is complete. */
export function analysisInput(i: {
  questions13: Cards;
  programs: Program[];
  s: FlowState;
  d: Derived;
  copy: { analysisFallback: string; analysisFallbackInDifficulty: string; analysisTimeout: number };
  nameOf(id: DimensionId): string;
}): AnalysisInput | null {
  const { s, d } = i;
  if (!d.complete || !d.scores || !d.recommended || !d.top || !s.living || !s.state) return null;
  const text = s.text.trim();
  return {
    scores: d.scores,
    state: s.state,
    living: s.living,
    freeText: text ? text : null,
    answers: i.questions13.map((q) => ({
      question: q.title,
      answer: q.options.find((o) => o.value === s.answers[q.key])?.label ?? "",
      dimension: q.dimension,
    })),
    blindSpot: d.blindspot,
    togetherMonths: togetherMonths({ years: s.years, months: s.months }),
    primary: d.recommended.primary,
    top: d.top,
    fallback: analysisFallback({ state: s.state, copy: i.copy, top: i.nameOf(d.top), dimension: i.nameOf(d.recommended.primary) }),
    programNames: i.programs.map((p) => p.name),
    timeoutMs: (i.copy.analysisTimeout > 0 ? i.copy.analysisTimeout : TIMEOUT_S) * 1000,
  };
}

/** A stable string of everything the analysis is written from: not the fallback, the names or the timeout. */
export function analysisKey(input: AnalysisInput | null): string {
  if (!input) return "";
  const dims = Object.keys(input.scores).sort() as DimensionId[];
  return JSON.stringify([
    dims.map((k) => [k, input.scores[k]]),
    input.state,
    input.living,
    input.freeText,
    input.answers.map((a) => [a.question, a.answer, a.dimension]),
    input.blindSpot,
    input.togetherMonths,
    input.primary,
    input.top,
  ]);
}
