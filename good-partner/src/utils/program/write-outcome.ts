/** Postgres `unique_violation`: the (user, program, day) row already exists. */
const DUPLICATE_KEY = "23505";

/** The write never left the device: there was no session to write as. */
export const NO_SESSION = "no-session";

/** The whole attempt, every retry included (spec §8 #7, flows/today.md §4). */
export const WRITE_BUDGET_MS = 10_000;
/**
 * Held back from the budget for the "did it land anyway?" read, so the whole
 * attempt, check included, ends inside `WRITE_BUDGET_MS`. An insert is aborted
 * at `budget - reserve`.
 */
export const SERVER_CHECK_RESERVE_MS = 1_200;

/**
 * Errors no retry can fix: no session, and Postgres classes 22 (data), 23
 * (integrity: foreign key, check, not null; `23505` is handled before this), and
 * 42 (including `42501`, row-level security). Retrying them only spends the
 * budget before saying so.
 */
function isPermanent(code: string): boolean {
  return code === NO_SESSION || /^(22|23|42)/.test(code);
}

/**
 * What to do after an attempt at the day's write.
 *
 * `serverHasRow` is the answer to "is the day kept?" asked of the server after
 * the error: a request can fail on the way back having landed on the way there.
 * A kept day is a success whatever the error said, and however long it took to
 * find out. Otherwise a permanent error fails at once, and any other retries
 * inside the budget and fails once it is spent.
 */
export function writeOutcome(r: {
  errorCode: string | null;
  serverHasRow: boolean;
  elapsedMs: number;
  budgetMs: number;
}): "success" | "retry" | "failed" {
  if (r.errorCode === null) return "success";
  if (r.errorCode === DUPLICATE_KEY) return "success";
  if (r.serverHasRow) return "success";
  if (isPermanent(r.errorCode)) return "failed";
  return r.elapsedMs < r.budgetMs ? "retry" : "failed";
}
