// Pure: `today-kind.check.mjs` loads this in plain Node.

/**
 * Today's states (flows/today.md §2.1). S0, the splash, is outside Today; S9,
 * the kept-day sheet, is an overlay on `active`, `done` or `program-complete`,
 * not a state of its own.
 */
export type TodayKind =
  | "loading"
  | "first-run"
  | "active"
  | "done"
  | "program-complete"
  | "no-action"
  | "error"
  | "no-program";

export type TodayKindInput = {
  /** A fetch the screen needs has not answered yet (the first load only). */
  loading: boolean;
  /** A fetch the screen needs failed. A failed completions fetch is not one:
   *  it hides the streak and the history, never the day. */
  errored: boolean;
  /** An active program, or a completed one (`fetchLatestProgram`). */
  hasProgress: boolean;
  /** Every day of the program is kept. */
  complete: boolean;
  /** Today's action is kept. */
  keptToday: boolean;
  /** The open day's action resolved in the CMS. */
  hasAction: boolean;
  completedActions: number;
};

/** Which of the eight kinds Today is in. A failure outranks a load in flight. */
export function todayKind(s: TodayKindInput): TodayKind {
  if (s.errored) return "error";
  if (s.loading) return "loading";
  if (!s.hasProgress) return "no-program";
  if (s.complete) return "program-complete";
  if (s.keptToday) return "done";
  if (!s.hasAction) return "no-action";
  return s.completedActions === 0 ? "first-run" : "active";
}
