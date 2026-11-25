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

/** What Today's first load waits on (flows/today.md §3.7, "one skeleton, one
 *  arrival: the masthead waits for streak and history"). Each flag is a
 *  query's first load in flight; a query that failed is not loading, so a
 *  failed read falls through to its own fallback rather than holding the
 *  skeleton. */
export type TodayLoadingInput = {
  progress: boolean;
  programs: boolean;
  page: boolean;
  /** Today's action, counted only while the day is open and needs it. */
  action: boolean;
  needsAction: boolean;
  /** This program's completions, counted once there is a program. */
  completions: boolean;
  hasProgress: boolean;
  /** Titles and dimensions of the kept days, counted once there are any. */
  summaries: boolean;
  keptDays: number;
  /** Tomorrow's action, for the done state's face-down card: the caller
   *  counts it only on the first arrival with the day kept, so the card is
   *  there when the done state is, never popping in under it. */
  tomorrow?: boolean;
};

export function todayLoading(s: TodayLoadingInput): boolean {
  return (
    s.progress ||
    s.programs ||
    s.page ||
    (s.needsAction && s.action) ||
    (s.hasProgress && s.completions) ||
    (s.keptDays > 0 && s.summaries) ||
    s.tomorrow === true
  );
}
