// What the function accepts (M §3.9, 10 §4.9) and who may call it (review B, 10 row 1). Pure, no imports.

export const DIMENSIONS = ["presence", "expression", "initiative", "resilience", "curiosity", "reliability"] as const;
export type Dimension = (typeof DIMENSIONS)[number];
export type State = "thriving" | "drifting" | "strained";
export type Living = "cohabitants" | "ldr" | "separated";

export type Input = {
  scores: Record<Dimension, number>;
  state: State;
  living: Living;
  freeText: string | null;
  answers: { question: string; answer: string; dimension: Dimension | null }[];
  blindSpot: Dimension | null;
  togetherMonths: number;
  primary: Dimension;
  top: Dimension;
  fallback: string;
  programNames: string[];
};

/** The server's bound on months together (amendments §1): 0 to 1200. */
export const MAX_MONTHS = 1200;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isDim = (v: unknown): v is Dimension => typeof v === "string" && (DIMENSIONS as readonly string[]).includes(v);
const str = (v: unknown, max: number, min = 0): v is string => typeof v === "string" && v.length >= min && v.length <= max;

/** The body, or null when anything is missing or out of bounds. Unknown keys are ignored. */
export function parseInput(json: unknown): Input | null {
  if (!isObj(json)) return null;
  const j = json;
  if (!isObj(j.scores)) return null;
  const scores = {} as Record<Dimension, number>;
  for (const d of DIMENSIONS) {
    const v = j.scores[d];
    if (typeof v !== "number" || !Number.isFinite(v) || v < 0 || v > 100) return null;
    scores[d] = v;
  }
  if (j.state !== "thriving" && j.state !== "drifting" && j.state !== "strained") return null;
  if (j.living !== "cohabitants" && j.living !== "ldr" && j.living !== "separated") return null;
  if (!(j.freeText === null || str(j.freeText, 1000))) return null;
  if (!Array.isArray(j.answers) || j.answers.length > 13) return null;
  const answers: Input["answers"] = [];
  for (const a of j.answers) {
    if (!isObj(a) || !str(a.question, 300) || !str(a.answer, 120)) return null;
    if (!(a.dimension === null || isDim(a.dimension))) return null;
    answers.push({ question: a.question, answer: a.answer, dimension: a.dimension });
  }
  if (!(j.blindSpot === null || isDim(j.blindSpot))) return null;
  const months = j.togetherMonths;
  if (typeof months !== "number" || !Number.isInteger(months) || months < 0 || months > MAX_MONTHS) return null;
  if (!isDim(j.primary) || !isDim(j.top)) return null;
  if (!str(j.fallback, 400, 1)) return null;
  if (!Array.isArray(j.programNames) || j.programNames.length > 20 || !j.programNames.every((n) => str(n, 80))) return null;
  return {
    scores,
    state: j.state,
    living: j.living,
    freeText: j.freeText,
    answers,
    blindSpot: j.blindSpot,
    togetherMonths: months,
    primary: j.primary,
    top: j.top,
    fallback: j.fallback,
    programNames: j.programNames as string[],
  };
}

/**
 * A signed-in caller (a guest counts), read from the token's payload: its token and subject, or null. The anon key
 * is a signed token too and ships in the app, so the role must be `authenticated` and the subject non-empty. This
 * reads, it does not verify: `index.ts` then asks the auth server whose token it is (`verifiedOf`), so the function
 * does not rest on the gateway's `verify_jwt` alone (code review 10, finding 8).
 */
export function callerOf(header: string | null): { token: string; sub: string } | null {
  if (!header) return null;
  const m = header.match(/^Bearer\s+(([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]*))$/);
  if (!m) return null;
  try {
    const b64 = m[3].replace(/-/g, "+").replace(/_/g, "/");
    const payload: unknown = JSON.parse(atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4)));
    if (!isObj(payload) || payload.role !== "authenticated" || typeof payload.sub !== "string" || payload.sub.length === 0) return null;
    return { token: m[1], sub: payload.sub };
  } catch {
    return null;
  }
}

/** The pure role and subject rule (review B, 10 row 1): `callerOf` finds a caller. */
export function callerOk(header: string | null): boolean {
  return callerOf(header) !== null;
}
