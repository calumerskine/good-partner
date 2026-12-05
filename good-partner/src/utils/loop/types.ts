// Every type the loop rules take or return, in one place: a consumer imports types from here.
// Architecture §6.3's block verbatim, then the rules spec's additions (03-rules §4.4). No values.
import type { Clock, DayKey, DayState, DimensionId, FeedbackType, Intensity, RelationshipState, Scores, WallMs } from "@/types/domain";

export type Settings = { morning: Clock; evening: Clock; morningChangedOn: DayKey | null };
export type Entitlements = { loading: boolean; premium: boolean; programs: number[]; everPurchased: boolean };
export type Access = "open" | "locked" | "pending";
export type LoopAction = { id: string; intensity: Intensity; feedbackType: FeedbackType; dimension: DimensionId };
export type LoopCompletion = { slot: number; dayKey: DayKey; dimension: DimensionId };
export type LoopRun = { programId: number; enrolledOn: DayKey; sequence: LoopAction[]; completions: LoopCompletion[] };
export type DayRow = { state: DayState; remindAt: WallMs | null; onItAt: WallMs | null; oneMore: boolean };
/** `done`: `opensPaywall` is true on every Done whose next slot resolves `locked`; `final` is true only for
 *  slot 20; `nextSlot` is null only when `final`. */
export type TodayView =
  | { kind: "no-program" }
  | { kind: "pending" }
  | { kind: "complete" }
  | { kind: "locked"; slot: number; doneSlot: number }
  | { kind: "card"; slot: number; state: DayState; remindAt: WallMs | null; carried: boolean; pulled: boolean }
  | { kind: "done"; slot: number; canOneMore: boolean; opensPaywall: boolean; nextSlot: number | null; final: boolean };
export type TileState = "done" | "current" | "later";
export type Position = { n: number; stage: 1 | 2 | 3 | 4; tiles: { n: number; state: TileState }[]; thisWeek: number; target: number };
export type ProgramShape = {
  id: number;
  primary: DimensionId;
  supporting: DimensionId;
  eligibility: RelationshipState[];
  minCompleted: number;
  reason: string | null;
};
export type NotificationType = "morning" | "reminder" | "evening" | "stillHere" | "day1" | "day3" | "day7" | "day30" | "launchEnding";
export type PlanItem = { type: NotificationType; at: WallMs; key: DayKey; date?: DayKey };
export type PaywallTrigger = "soft" | "gate" | "finished" | "reminder";
export type PaywallVariant = "soft" | "launch" | "standard" | "return" | "upgrade";
export type EndStep = { step: "moment" | "letter" | "pending" | "choose" | "upgrade" } | { step: "start"; programId: number };

// ── Added by the rules spec (§4.4) ──
export type Beat = "full" | "short";
export type LaterOptionId = "inTwoHours" | "thisEvening" | "tonight";
export type LaterOption = { id: LaterOptionId; at: WallMs };
export type PurchaseLock = { anchorKey: DayKey; offers: boolean; launch: boolean; launchEnds: DayKey | null; sent: NotificationType[] };
export type OnboardingStep =
  | { kind: "welcome" }
  | { kind: "setup" }
  | { kind: "intro" }
  | { kind: "question"; index: number; key: string }
  | { kind: "text" }
  | { kind: "results" }
  | { kind: "program" }
  | { kind: "account" };
export type Together = { years: number; months: number };
export type QuizOption = { value: string; score?: number | null; mapsToDimension?: DimensionId | null };
/** F3's OnboardingQuestion is assignable to it. */
export type QuizQuestion = {
  key: string;
  dimension?: DimensionId | null;
  isBlindSpot?: boolean;
  isOpenText?: boolean;
  options?: QuizOption[] | null;
};
export type QuizAnswers = Readonly<Record<string, unknown>>;
export type QuizScores = { dimensionScores: Partial<Scores>; blindspotDimension: DimensionId | null; openText: string | null };
/** Templates with {dimension}. */
export type ReasonCopy = { scoreReason: string; otherReason: string };
/** Templates with {top} and {dimension}. */
export type AnalysisCopy = { analysisFallback: string; analysisFallbackInDifficulty: string };
export type NextProgramsResult<P extends ProgramShape> = { ranked: P[]; locked: { program: P; toGo: number }[] };
export type PaywallBlocks = {
  pricing: "launch" | "standard" | "upgrade";
  mathsBox: boolean;
  baseline: boolean;
  dismiss: boolean;
  quotes: boolean;
  otherOptions: boolean;
};
export type Offering = { monthly?: boolean; upgrade?: boolean };
/** `unit` is a key; the copy names it. */
export type TogetherSpan = { n: number; unit: "month" | "months" | "year" | "years" };
export type BlindSpotFact = { kind: "match" | "differ"; picked: DimensionId; lowest: DimensionId };
export type Band = { min: number; max: number };
export type AccountFacts = { via: "apple" | "google" | "email" | "guest"; email?: string | null; confirmed?: boolean };
