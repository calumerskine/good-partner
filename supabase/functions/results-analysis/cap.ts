// Who is really calling, and whether they may spend a model call (code review 10, findings 2 and 8; ruling 18).
// Pure, no imports: `index.ts` does the two requests and these read their answers.

/** Model calls one user may cause in a (UTC) day. */
export const PER_USER_PER_DAY = 5;
/** Model calls everyone together may cause in a (UTC) day. Past it, the later callers read the fallback. */
export const ALL_PER_DAY = 500;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * The auth server's answer to `GET /auth/v1/user` under the caller's token, against the token's own `sub`.
 * `ok`: the token is real and is that user's. `refused`: the auth server will not take it (unsigned, forged,
 * expired, a deleted user) or it names someone else. `unknown`: it could not be asked or answered oddly; no model
 * call is made then either, the caller reads the fallback.
 */
export function verifiedOf(status: number, body: unknown, sub: string): "ok" | "refused" | "unknown" {
  if (status === 401 || status === 403) return "refused";
  if (status !== 200 || !isObj(body) || typeof body.id !== "string") return "unknown";
  return body.id === sub ? "ok" : "refused";
}

/**
 * The answer of `take_analysis_call` (supabase/pending/account-analysis-calls.sql). Only a plain `true` grants the
 * call; `false` is a full count; anything else (no table yet, no key, the database down) is a count that could not
 * be read, and the caller reads the fallback (ruling 18).
 */
export function slotOf(status: number, body: unknown): "granted" | "capped" | "unread" {
  if (status !== 200) return "unread";
  if (body === true) return "granted";
  if (body === false) return "capped";
  return "unread";
}
