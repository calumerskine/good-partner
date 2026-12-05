// The onboarding flow as data (09 §4.1, §5.1): the state, its events, where a resume lands, what the HUD shows,
// and what is saved. Pure: imports `@/` only as types and F2's modules by relative path. Checked by flow.check.mjs.
import type { DimensionId, LivingSituation, RelationshipState } from "@/types/domain";
import type { OnboardingStep } from "@/utils/loop/types";
import { leftCount } from "../../utils/loop/onboarding-steps.ts";
import { setupComplete, stepTogether } from "../../utils/loop/setup.ts";

export type Step = OnboardingStep;

/** What the reducer reads besides the state: the 20 steps, the 13 cards, and the years' bound from the CMS. */
export type Ctx = { steps: Step[]; questions13: { key: string }[]; maxYears: number };

export type FlowState = {
  /** Index into `steps`. */
  i: number;
  /** +1 on every step change: the one tap's guard. */
  moves: number;
  /** How the step on screen arrived. */
  dir: "forward" | "back" | "jump";
  living: LivingSituation | null;
  state: RelationshipState | null;
  /** Stored together as months later. */
  years: number;
  months: number;
  /** The Intro's selected token. */
  dim: DimensionId;
  /** Question key to option value. */
  answers: Record<string, string>;
  /** The free text as typed. */
  text: string;
  /** Picked from the sheet; null means the recommended one. */
  programId: number | null;
  sheet: "others" | null;
  side: { kind: "signIn"; from: number } | null;
  /** The analysis cache (§4.5): the text for the input whose key it was. */
  analysis: { key: string; text: string } | null;
};

export type SavedFlow = Omit<FlowState, "moves" | "dir" | "sheet" | "side"> & { v: 2 };

export type FlowEvent =
  | { type: "next" }
  | { type: "advance"; from: number; moves: number }
  | { type: "back" }
  | { type: "living"; value: LivingSituation }
  | { type: "relState"; value: RelationshipState }
  | { type: "together"; field: "years" | "months"; value: number }
  | { type: "answer"; key: string; value: string }
  | { type: "dim"; id: DimensionId }
  | { type: "text"; value: string }
  | { type: "skip" }
  | { type: "openOthers" }
  | { type: "closeOthers" }
  | { type: "pick"; programId: number }
  | { type: "signIn" }
  | { type: "signedIn" }
  | { type: "analysis"; key: string; text: string }
  | { type: "hydrate"; stepId: string; saved: SavedFlow };

export type CtaKey = "welcome" | "setup" | "intro" | "quiz" | "text" | "results";

export type Hud = {
  night: boolean;
  top: null | { back: boolean; left: number };
  footer: null | { cta: CtaKey; enabled: boolean; link: "signIn" | "skip" | null; lifts: boolean };
};

/**
 * The footer link's tone: Welcome's sign-in is the accent link under the button (`.link`), the free text's Skip the
 * quiet link of the lab's `.r1links`, as the other secondary ways on (See other programs, the account's sign-in).
 */
export function footLinkTone(link: "signIn" | "skip"): "accent" | "quiet" {
  return link === "skip" ? "quiet" : "accent";
}

const LIVING: readonly LivingSituation[] = ["cohabitants", "separated", "ldr"];
const STATES: readonly RelationshipState[] = ["thriving", "drifting", "strained"];
const DIMS: readonly DimensionId[] = ["presence", "expression", "initiative", "resilience", "curiosity", "reliability"];

/** `setup.maxYears` when the CMS leaves it unset. */
export const MAX_YEARS = 70;
/**
 * The most years the stepper allows, whatever the CMS says: 99 years and 11 months is 1199, inside enrolment's
 * `TOGETHER_MONTHS_MAX` (1200). Above it `useCompleteOnboarding` throws and the account step has no way past.
 */
export const MAX_YEARS_CAP = 99;

/** The years' bound from the CMS number: 70 when unset, never above `MAX_YEARS_CAP`. */
export function maxYearsOf(cms: number | null | undefined): number {
  return Math.min(MAX_YEARS_CAP, cms || MAX_YEARS);
}

export function fresh(): FlowState {
  return {
    i: 0,
    moves: 0,
    dir: "jump",
    living: null,
    state: null,
    years: 0,
    months: 0,
    dim: "presence",
    answers: {},
    text: "",
    programId: null,
    sheet: null,
    side: null,
    analysis: null,
  };
}

/** A step's saved id: its kind, or `q:<key>` for a question card. */
export function stepId(step: Step): string {
  return step.kind === "question" ? `q:${step.key}` : step.kind;
}

/** -1 when absent: an id from the old wizard, or a question the CMS no longer has. */
export function resolveStep(id: string, steps: Step[]): number {
  if (!id) return -1;
  return steps.findIndex((s) => stepId(s) === id);
}

const indexOf = (steps: Step[], kind: Step["kind"]) => steps.findIndex((s) => s.kind === kind);

/** The first step that still needs an answer: setup while it is incomplete, else the first unanswered question.
 *  With all of them in, nothing blocks: the last step. The text step never blocks. */
export function firstGap(
  ctx: Ctx,
  s: Pick<FlowState, "living" | "state" | "years" | "months" | "answers">,
): number {
  if (!setupComplete({ living: s.living, state: s.state, years: s.years, months: s.months })) {
    return indexOf(ctx.steps, "setup");
  }
  const gap = ctx.steps.findIndex((st) => st.kind === "question" && s.answers[st.key] == null);
  return gap >= 0 ? gap : ctx.steps.length - 1;
}

/** Where a saved flow resumes: the saved step, or the first gap before it. 0 when the id is unknown. */
export function resumeAt(ctx: Ctx, id: string, saved: SavedFlow): number {
  const at = resolveStep(id, ctx.steps);
  if (at < 0) return 0;
  return Math.min(at, firstGap(ctx, saved));
}

export function canContinue(ctx: Ctx, s: FlowState): boolean {
  const st = ctx.steps[s.i];
  if (!st) return false;
  if (st.kind === "setup") return setupComplete({ living: s.living, state: s.state, years: s.years, months: s.months });
  if (st.kind === "question") return s.answers[st.key] != null;
  if (st.kind === "text") return s.text.trim().length > 0;
  return true;
}

/** No back on Welcome (the first step) and on Results (the lab draws none there). */
export function canGoBack(ctx: Ctx, s: FlowState): boolean {
  const kind = ctx.steps[s.i]?.kind;
  return s.i > 0 && kind !== "welcome" && kind !== "results";
}

function moved(s: FlowState, i: number, dir: FlowState["dir"]): FlowState {
  return { ...s, i, dir, moves: s.moves + 1, sheet: null };
}

/** On, from the step on screen: the text step goes to the first gap if the quiz is not complete, else Results. */
function forward(ctx: Ctx, s: FlowState): FlowState {
  const st = ctx.steps[s.i];
  if (!st || st.kind === "account") return s;
  if (st.kind === "text") {
    const t = { ...s, text: s.text.trim() };
    return moved(t, Math.min(s.i + 1, firstGap(ctx, t)), "forward");
  }
  return moved(s, s.i + 1, "forward");
}

export function flowReducer(ctx: Ctx, s: FlowState, e: FlowEvent): FlowState {
  switch (e.type) {
    case "next":
      return canContinue(ctx, s) ? forward(ctx, s) : s;
    case "advance":
      return s.i === e.from && s.moves === e.moves && s.side === null && canContinue(ctx, s) ? forward(ctx, s) : s;
    case "back":
      if (s.sheet !== null) return { ...s, sheet: null };
      if (s.side !== null) return { ...moved(s, s.side.from, "back"), side: null };
      return canGoBack(ctx, s) ? moved(s, s.i - 1, "back") : s;
    case "living":
      return { ...s, living: e.value, programId: null };
    case "relState":
      return { ...s, state: e.value, programId: null };
    case "together": {
      const t = stepTogether({ years: s.years, months: s.months }, e.field, e.value - s[e.field], ctx.maxYears);
      return { ...s, years: t.years, months: t.months };
    }
    case "answer":
      return { ...s, answers: { ...s.answers, [e.key]: e.value }, programId: null };
    case "dim":
      return { ...s, dim: e.id };
    case "text":
      return { ...s, text: e.value };
    case "skip":
      return ctx.steps[s.i]?.kind === "text" ? forward(ctx, { ...s, text: "" }) : s;
    case "openOthers":
      return { ...s, sheet: "others" };
    case "closeOthers":
      return { ...s, sheet: null };
    case "pick":
      return { ...s, programId: e.programId, sheet: null, dir: "jump" };
    case "signIn":
      return s.side ? s : { ...s, side: { kind: "signIn", from: s.i }, dir: "forward", moves: s.moves + 1, sheet: null };
    case "signedIn": {
      // Never clears anything (Rulings §7): with every answer in, the account step enters or enrols with them;
      // otherwise on to Setup. An account that has a run is taken home by the shell.
      const complete = firstGap(ctx, s) === ctx.steps.length - 1;
      const to = complete ? indexOf(ctx.steps, "account") : indexOf(ctx.steps, "setup");
      return { ...moved(s, to, "forward"), side: null };
    }
    case "analysis":
      return { ...s, analysis: { key: e.key, text: e.text } };
    case "hydrate": {
      const { v: _v, ...saved } = e.saved;
      void _v;
      return { ...s, ...saved, i: resumeAt(ctx, e.stepId, e.saved), dir: "jump", moves: s.moves + 1, sheet: null, side: null };
    }
  }
}

const CTA: Partial<Record<Step["kind"], CtaKey>> = {
  welcome: "welcome",
  setup: "setup",
  intro: "intro",
  question: "quiz",
  text: "text",
  results: "results",
};

/** The top row and footer the step on screen gets (§4.2's table). */
export function hudFor(ctx: Ctx, s: FlowState): Hud {
  if (s.side) return { night: false, top: { back: true, left: 0 }, footer: null };
  const st = ctx.steps[s.i];
  if (!st) return { night: false, top: null, footer: null };
  const kind = st.kind;
  const left = leftCount(ctx.steps, s.i);
  const top = kind === "welcome" || kind === "results" ? null : { back: true, left };
  const cta = CTA[kind];
  const blank = s.text.trim().length === 0;
  const footer = cta
    ? {
        cta,
        enabled: canContinue(ctx, s),
        link: kind === "welcome" ? ("signIn" as const) : kind === "text" && blank ? ("skip" as const) : null,
        lifts: kind === "text",
      }
    : null;
  return { night: kind === "welcome", top, footer };
}

/** The part of the flow that survives a restart, as the plain object `upsertOnboardingState` stringifies. */
export function encodeSaved(s: FlowState): SavedFlow & Record<string, unknown> {
  return {
    v: 2,
    i: s.i,
    living: s.living,
    state: s.state,
    years: s.years,
    months: s.months,
    dim: s.dim,
    answers: { ...s.answers },
    text: s.text,
    programId: s.programId,
    analysis: s.analysis ? { key: s.analysis.key, text: s.analysis.text } : null,
  };
}

const isInt = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n);
const isObj = (o: unknown): o is Record<string, unknown> => typeof o === "object" && o !== null && !Array.isArray(o);

/** `row.answers` as `getOnboardingState` parsed it. Null for anything that is not a v2 save: the old wizard's
 *  shape, an empty object, null. */
export function decodeSaved(raw: unknown): SavedFlow | null {
  if (!isObj(raw) || raw.v !== 2) return null;
  const { i, living, state, years, months, dim, answers, text, programId, analysis } = raw;
  if (!isInt(i) || i < 0) return null;
  if (living !== null && !LIVING.includes(living as LivingSituation)) return null;
  if (state !== null && !STATES.includes(state as RelationshipState)) return null;
  if (!isInt(years) || years < 0 || !isInt(months) || months < 0 || months > 11) return null;
  if (!DIMS.includes(dim as DimensionId)) return null;
  if (!isObj(answers) || !Object.values(answers).every((a) => typeof a === "string")) return null;
  if (typeof text !== "string") return null;
  if (programId !== null && !isInt(programId)) return null;
  let cache: SavedFlow["analysis"] = null;
  if (analysis !== null) {
    if (!isObj(analysis) || typeof analysis.key !== "string" || typeof analysis.text !== "string") return null;
    cache = { key: analysis.key, text: analysis.text };
  }
  return {
    v: 2,
    i,
    living: living as LivingSituation | null,
    state: state as RelationshipState | null,
    years,
    months,
    dim: dim as DimensionId,
    answers: { ...(answers as Record<string, string>) },
    text,
    programId: programId as number | null,
    analysis: cache,
  };
}
