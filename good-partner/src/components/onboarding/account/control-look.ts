import type { Via } from "./machine";

/** The account form's controls: the three ways in, the email field and the sign-in link. */
export type AccountControl = Via | "field" | "signIn";

/**
 * How one control on the account form looks (spec 10 §4.3). `live` takes a press; `spinning` is the one whose request
 * is out; `off` is dimmed and announced as disabled. While a request is out every control but the spinning one is off;
 * after a failed save (inert with nothing pending: the user is already signed in) every one is.
 */
export function controlLook(
  control: AccountControl,
  s: { inert: boolean; pending: Via | null },
): "live" | "spinning" | "off" {
  if (!s.inert) return "live";
  return control === s.pending ? "spinning" : "off";
}
