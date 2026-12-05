// Account facts: the email field, and what the Me tab shows of an account.
import type { AccountFacts } from "./types.ts";

/** Enough of an address to send a link to. The server is the real check. */
export function emailOk(s: string | null | undefined): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(s ?? "").trim());
}

/** Sign in with Apple can hide the address behind a relay nobody recognises. The Me tab then says how the user
 *  signed in, in place of an address that means nothing to them. */
export function hiddenEmail(account: AccountFacts | null | undefined): boolean {
  return !!account && account.via === "apple" && /@privaterelay\.appleid\.com$/i.test(String(account.email ?? ""));
}

/** The "Confirm your email" row: only an account made with an email whose link has not been opened. */
export function needsConfirm(account: AccountFacts | null | undefined): boolean {
  return !!account && account.via === "email" && !account.confirmed;
}
