/** Postgres `unique_violation`: the (user, program, day) row already exists. */
const DUPLICATE_KEY = "23505";

/**
 * What to do after an attempt at the day's write.
 *
 * `serverHasRow` is the answer to "is the day kept?" asked of the server after
 * the error: a request can fail on the way back having landed on the way there.
 * A kept day is a success whatever the error said, and however long it took to
 * find out. Otherwise errors retry inside the budget and fail once it is spent.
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
  return r.elapsedMs < r.budgetMs ? "retry" : "failed";
}
