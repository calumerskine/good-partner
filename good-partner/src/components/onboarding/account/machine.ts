// Link first, enrol second (10 §4.2, §5.2; Rulings §8; review B, 10 row 3). One reducer drives the account step
// and the sign-in screens: the component runs only the effects it returns. Pure; checked by machine.check.mjs.
import type { AuthOutcome } from "@/utils/supabase/api/auth";
import type { AuthFailureReason, SessionKind } from "@/utils/supabase/api/auth-rules";

export type Via = "apple" | "google" | "email";
/** What the settled user already has. `anyRun`: `runs.some(r => r.status !== 'abandoned')`. */
export type Existing = { onboarded: boolean; anyRun: boolean };
export type NoticeReason = AuthFailureReason | "saveFailed";

export type State =
  | { at: "form"; notice: NoticeReason | null }
  /** `settled`: a checked link signed the device in while this request was out; its result then reads the user. */
  | { at: "linking"; via: Via; email: string | null; settled: boolean }
  /** `sending`: a resend is out (one at a time). */
  | { at: "code"; email: string; error: NoticeReason | null; resent: boolean; sending: boolean }
  | { at: "verifying"; email: string; sending: boolean }
  | { at: "reading"; from: "submit" | "arrival" }
  | { at: "enrolling"; from: "submit" | "arrival" }
  | { at: "enrolFailed" }
  | { at: "done" };

export type Event =
  | { type: "arrived"; session: SessionKind }
  | { type: "submit"; via: Via; email?: string }
  | { type: "outcome"; kind: AuthOutcome["kind"] }
  | { type: "failed"; reason: AuthFailureReason }
  | { type: "verify"; code: string }
  | { type: "resend" }
  | { type: "resent" }
  | { type: "resendFailed"; reason: AuthFailureReason }
  | { type: "edit" }
  /** A deep link set the session. `checked`: its identity fit this device (`linkFits`); an unchecked one is
   *  refused and moves nothing (code review 10, finding 1). */
  | { type: "signedInElsewhere"; checked: boolean }
  | { type: "linkFailed"; reason: AuthFailureReason }
  | { type: "read"; existing: Existing }
  | { type: "readFailed" }
  | { type: "enrolled" }
  | { type: "enrolFailed" }
  | { type: "retry" }
  | { type: "back" };

export type Effect =
  | { kind: "auth"; via: Via; email: string | null }
  | { kind: "verify"; email: string; code: string }
  | { kind: "resend"; email: string }
  | { kind: "readUser" }
  | { kind: "enrol" }
  | { kind: "enter" }
  | { kind: "leave" }
  /** The code screen was left: the pending sign-in is cancelled. */
  | { kind: "forget" };

export const INITIAL: State = { at: "form", notice: null };

/** The existing account and its program win only when it has both a run and the stamp; every other case enrols,
 *  and F4's `useCompleteOnboarding` writes only what is missing (Rulings §8). */
export function enrolPlan(existing: Existing): ("enrol" | "enter")[] {
  return existing.onboarded && existing.anyRun ? ["enter"] : ["enrol", "enter"];
}

/** A request is out: every control but the spinning one is inert. */
export function busy(s: State): boolean {
  return s.at === "linking" || s.at === "verifying" || s.at === "reading" || s.at === "enrolling";
}

const CODE = /^\d{6}$/;
type Step = { state: State; effects: Effect[] };
const stay = (state: State): Step => ({ state, effects: [] });
const toRead = (from: "submit" | "arrival"): Step => ({ state: { at: "reading", from }, effects: [{ kind: "readUser" }] });
const toCode = (email: string, error: NoticeReason | null = null, sending = false): State => ({ at: "code", email, error, resent: false, sending });

export function step(s: State, e: Event): Step {
  switch (s.at) {
    case "form":
      if (e.type === "arrived") return e.session === "settled" ? toRead("arrival") : stay(s);
      if (e.type === "submit") {
        const email = e.via === "email" ? (e.email ?? null) : null;
        if (e.via === "email" && !email) return stay(s);
        return { state: { at: "linking", via: e.via, email, settled: false }, effects: [{ kind: "auth", via: e.via, email }] };
      }
      // The sign-in link opened from the mail after Back from the code screen: that account wins.
      if (e.type === "signedInElsewhere") return e.checked ? toRead("submit") : stay(s);
      if (e.type === "back") return { state: s, effects: [{ kind: "leave" }] };
      // Typing a new address clears "no account for that email" under the field.
      if (e.type === "edit") return s.notice === "noAccount" ? stay({ at: "form", notice: null }) : stay(s);
      return stay(s);

    case "linking":
      // A checked link settled the device while the request was out (code review 10, finding 5): whatever the
      // request answers now (a claim refused as `not_a_guest`, most likely), the account the link set is read.
      if (e.type === "signedInElsewhere") return e.checked ? stay({ ...s, settled: true }) : stay(s);
      if (s.settled && (e.type === "outcome" || e.type === "failed")) return toRead("submit");
      if (e.type === "outcome") {
        if (e.kind === "cancelled") return stay({ at: "form", notice: null });
        if (e.kind === "needsCode") {
          return s.via === "email" && s.email ? stay(toCode(s.email)) : stay({ at: "form", notice: "unknown" });
        }
        return toRead("submit");
      }
      if (e.type === "failed") return stay({ at: "form", notice: e.reason });
      return stay(s);

    case "code":
      if (e.type === "verify") {
        return CODE.test(e.code)
          ? { state: { at: "verifying", email: s.email, sending: s.sending }, effects: [{ kind: "verify", email: s.email, code: e.code }] }
          : stay(s);
      }
      // One resend at a time (code review 10, finding 4); its answer is its own event, never the verify's.
      if (e.type === "resend") {
        return s.sending ? stay(s) : { state: { ...s, error: null, resent: false, sending: true }, effects: [{ kind: "resend", email: s.email }] };
      }
      if (e.type === "resent") return stay({ ...s, error: null, resent: true, sending: false });
      if (e.type === "resendFailed") return stay({ ...s, error: e.reason, resent: false, sending: false });
      // The next keystroke clears the error under the field.
      if (e.type === "edit") return s.error ? stay({ ...s, error: null }) : stay(s);
      if (e.type === "signedInElsewhere") return e.checked ? toRead("submit") : stay({ ...s, error: "unknown", resent: false });
      if (e.type === "linkFailed") return stay({ ...s, error: e.reason, resent: false });
      if (e.type === "back") return { state: { at: "form", notice: null }, effects: [{ kind: "forget" }] };
      return stay(s);

    case "verifying":
      // Only the verify's own answer, or a checked link, leaves (code review 10, finding 4). A resend's answer
      // only marks it done.
      if (e.type === "outcome" && e.kind === "signedInExisting") return toRead("submit");
      if (e.type === "failed") return stay(toCode(s.email, e.reason, s.sending));
      if (e.type === "signedInElsewhere" && e.checked) return toRead("submit");
      if (e.type === "resent" || e.type === "resendFailed") return s.sending ? stay({ ...s, sending: false }) : stay(s);
      return stay(s);

    case "reading":
      if (e.type === "read") {
        // An account that already has a run owes at most the stamp, which the shell heals by itself: enrolling it
        // would hold the hand-off and flick the shell from home back to onboarding (code review 10, finding 6 b).
        return enrolPlan(e.existing).includes("enrol") && !e.existing.anyRun
          ? { state: { at: "enrolling", from: s.from }, effects: [{ kind: "enrol" }] }
          : { state: { at: "done" }, effects: [{ kind: "enter" }] };
      }
      if (e.type === "readFailed") return stay({ at: "enrolFailed" });
      return stay(s);

    case "enrolling":
      if (e.type === "enrolled") return { state: { at: "done" }, effects: [{ kind: "enter" }] };
      if (e.type === "enrolFailed") return stay({ at: "enrolFailed" });
      return stay(s);

    case "enrolFailed":
      // Re-read first, so a run already written is never written twice.
      if (e.type === "retry") return toRead("submit");
      return stay(s);

    case "done":
      return stay(s);
  }
}
