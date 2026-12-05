// What the deep link did (10 §4.6): a tiny external store the account step and sign-in listen to. Nobody listening
// is fine: the session change alone moves the app on.
import { useEffect, useRef } from "react";
import type { AuthFailureReason } from "@/utils/supabase/api/auth-rules";

/** `signedIn`: a link whose identity was checked (`linkFits`) set the session. `notOurs`: a link that does not belong
 *  to this device was refused, and nothing it carried was kept. */
export type LinkEvent = { kind: "signedIn" } | { kind: "notOurs" } | { kind: "failed"; reason: AuthFailureReason };

const listeners = new Set<(e: LinkEvent) => void>();

export function subscribe(fn: (e: LinkEvent) => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function emit(e: LinkEvent): void {
  for (const fn of [...listeners]) fn(e);
}

/** Calls `handler` with every link event while mounted; the latest handler is the one called. */
export function useLinkEvent(handler: (e: LinkEvent) => void): void {
  const ref = useRef(handler);
  useEffect(() => {
    ref.current = handler;
  });
  useEffect(() => subscribe((e) => ref.current(e)), []);
}
