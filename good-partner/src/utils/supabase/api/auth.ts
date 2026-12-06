import AsyncStorage from "@react-native-async-storage/async-storage";
import * as AppleAuthentication from "expo-apple-authentication";
import { GoogleSignin, isErrorWithCode, isSuccessResponse, statusCodes } from "@react-native-google-signin/google-signin";
import { Platform } from "react-native";
import { track } from "@/utils/analytics";
import { AUTH_STORAGE_KEY, createSideClient, supabase } from "@/utils/supabase/client";
import {
  AUTH_REDIRECT,
  AuthFailure,
  authFailureOf,
  claimConfirmedFits,
  type HeldUser,
  keptClaimStep,
  isClaimUnarmed,
  isSessionGone,
  isTaken,
  linkStep,
  mayClaim,
  normalizeEmail,
  pendingClaimOf,
  signOutLeftSession,
} from "./auth-rules";
import { clearPendingAuth, setPendingAuth } from "./pending-auth";

// Every call here (10 §4.4) throws `AuthFailure`, never a raw Supabase error. A cancelled native prompt is not a
// failure: it resolves `{ kind: 'cancelled' }`. Claiming an email is Branch A of the spike (As built): the auth
// server answers a taken address with `email_exists` at submit and sends nothing (so `email_in_use` was dropped).
// A claim is confirmed only by its six-digit code, typed on the device that claimed (ledger ruling 30): the claim
// mail carries no link, and `confirmClaim` is the one way in.

export { AuthFailure } from "./auth-rules";

export type AuthOutcome = { kind: "linked" | "signedInExisting" | "needsCode" | "cancelled" };

type During = Parameters<typeof authFailureOf>[1];

/** Runs `fn`, turning anything it throws into an `AuthFailure` for `during`. */
async function guarded<T>(during: During, fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    throw authFailureOf(e, during);
  }
}

// ── The native prompts: an ID token, or null when the user backed out ──

async function appleToken(): Promise<string | null> {
  let credential: AppleAuthentication.AppleAuthenticationCredential;
  try {
    credential = await AppleAuthentication.signInAsync({
      requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL],
    });
  } catch (e) {
    if (isErrorWithCode(e) && e.code === "ERR_REQUEST_CANCELED") return null;
    throw e;
  }
  if (!credential.identityToken) throw new AuthFailure("unknown", "no_identity_token");
  return credential.identityToken;
}

async function googleToken(): Promise<string | null> {
  await GoogleSignin.hasPlayServices();
  let response;
  try {
    response = await GoogleSignin.signIn();
  } catch (e) {
    if (isErrorWithCode(e) && e.code === statusCodes.SIGN_IN_CANCELLED) return null;
    throw e;
  }
  // v13+ resolves `{ type: 'cancelled' }` instead of throwing on a back-tap.
  if (!isSuccessResponse(response)) return null;
  if (!response.data.idToken) throw new AuthFailure("unknown", "no_id_token");
  return response.data.idToken;
}

type Provider = "apple" | "google";
const PROMPT: Record<Provider, () => Promise<string | null>> = { apple: appleToken, google: googleToken };

async function signInWithToken(provider: Provider, token: string): Promise<void> {
  const { error } = await supabase.auth.signInWithIdToken({ provider, token });
  if (error) throw error;
}

/** Sign in (no link): the session held, a guest included, is replaced. */
async function signInWith(provider: Provider): Promise<AuthOutcome> {
  return guarded("link", async () => {
    const token = await PROMPT[provider]();
    if (token === null) return { kind: "cancelled" };
    await signInWithToken(provider, token);
    return { kind: "signedInExisting" };
  });
}

async function heldUser(): Promise<HeldUser> {
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  return user ? { id: user.id, isAnonymous: user.is_anonymous === true } : null;
}

/**
 * Links the provider onto the guest. If the identity already has an account, signs in to it with the same token
 * (the guest is discarded); if the server refuses the reused token, the prompt runs once more (Risks 5). With no
 * guest, it is a plain sign-in. The guest is pinned before the prompt: if another user (or none) holds the session
 * when the prompt returns, nothing is linked and the flow reads as cancelled; the same user, now settled, reads as
 * signed in (`linkStep`).
 */
async function linkWith(provider: Provider): Promise<AuthOutcome> {
  return guarded("link", async () => {
    const started = await heldUser();
    const token = await PROMPT[provider]();
    if (token === null) return { kind: "cancelled" };
    const step = linkStep(started, await heldUser());
    if (step === "cancelled") return { kind: "cancelled" };
    // The guest's own claim was confirmed while the prompt was open: that account is theirs; nothing is replaced.
    if (step === "settled") return { kind: "signedInExisting" };
    if (step === "signIn") {
      await signInWithToken(provider, token);
      return { kind: "signedInExisting" };
    }
    const linked = await supabase.auth.linkIdentity({ provider, token });
    if (!linked.error) return { kind: "linked" };
    if (!isTaken(linked.error)) throw linked.error;
    const reused = await supabase.auth.signInWithIdToken({ provider, token });
    if (!reused.error) return { kind: "signedInExisting" };
    // Only a refusal of the token itself earns a second prompt; a lost connection or a limit is shown.
    if (authFailureOf(reused.error, "link").reason !== "unknown") throw reused.error;
    const again = await PROMPT[provider]();
    if (again === null) return { kind: "cancelled" };
    await signInWithToken(provider, again);
    return { kind: "signedInExisting" };
  });
}

export function linkApple(): Promise<AuthOutcome> {
  return linkWith("apple");
}
export function linkGoogle(): Promise<AuthOutcome> {
  return linkWith("google");
}
/** "Already have an account?": `signedInExisting` or `cancelled`. */
export function signInWithApple(): Promise<AuthOutcome> {
  return signInWith("apple");
}
export function signInWithGoogle(): Promise<AuthOutcome> {
  return signInWith("google");
}

// ── The guest ──

let guestInFlight: Promise<string> | null = null;

/** The session onboarding runs under: any session held, else a new anonymous one. Resolves the user id. Concurrent
 *  calls share one request. */
export function ensureGuestSession(): Promise<string> {
  if (guestInFlight) return guestInFlight;
  const p = guarded("claim", async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) return data.session.user.id;
    const anon = await supabase.auth.signInAnonymously();
    if (anon.error) throw anon.error;
    if (!anon.data.user) throw new AuthFailure("unknown", "no_user");
    return anon.data.user.id;
  }).finally(() => {
    if (guestInFlight === p) guestInFlight = null;
  });
  guestInFlight = p;
  return p;
}

// ── Email ──

/**
 * Puts `address` on the guest held as its claim. The guest this claim began under, and only it (code review 10,
 * finding 5): a link that settled the device in the meantime changes the session's user, and the claim is refused
 * rather than made on that account. A guest whose only address is still unconfirmed may claim again with another
 * (`mayClaim`, ruling 30): the server voids the first code. Answers whether the address is taken.
 */
async function claimOn(address: string, guestId: string): Promise<boolean> {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  if (data.user?.id !== guestId || !mayClaim(data.user)) throw new AuthFailure("unknown", "not_a_guest");
  const { data: held } = await supabase.auth.getSession();
  if (held.session?.user.id !== guestId) throw new AuthFailure("unknown", "not_a_guest");
  const claimed = await supabase.auth.updateUser({ email: address }, { emailRedirectTo: AUTH_REDIRECT });
  if (!claimed.error) {
    if (claimed.data.user?.id !== guestId) throw new AuthFailure("unknown", "not_a_guest");
    return false;
  }
  if (isTaken(claimed.error)) return true;
  throw claimed.error;
}

/**
 * Claims the address on the guest: `linked`, and the user goes on at once; the mail's code, typed later in Me,
 * confirms it (`confirmClaim`). An address that has an account gets the sign-in code instead: `needsCode`. Refuses
 * (`unknown`) when the session held is not a guest without a confirmed address, so a real account's address is never
 * changed from here (review B, 10 row 3).
 */
export async function claimEmail(email: string): Promise<AuthOutcome> {
  const address = normalizeEmail(email);
  // A taken address turns into a sign-in mail, whose link is honoured for the address recorded here.
  await setPendingAuth(address);
  const guestId = await ensureGuestSession();
  const taken = await guarded("claim", () => claimOn(address, guestId));
  if (!taken) return { kind: "linked" };
  await sendSignInEmail(address);
  return { kind: "needsCode" };
}

/**
 * Me's "Use a different address": the guest held, with an unconfirmed claim, claims `email` instead, and a new code
 * goes to it. An address that already has an account is `taken` here: signing in to it would leave this account.
 */
export function claimDifferentAddress(email: string): Promise<void> {
  return guarded("claim", async () => {
    const { data } = await supabase.auth.getSession();
    const guestId = data.session?.user.id;
    if (!guestId) throw new AuthFailure("unknown", "not_a_guest");
    const address = normalizeEmail(email);
    if (await claimOn(address, guestId)) throw new AuthFailure("taken", "email_exists");
    // The address a sign-in must offer if this claim is confirmed and its answer lost (review 18 M3).
    await setPendingAuth(address);
  });
}

/**
 * The six-digit code from the claim mail, typed in Me on the device that claimed (ruling 30). The code is verified
 * on a side client that keeps nothing, so the user it confirms is judged before this device holds its session: only
 * the guest held is adopted (rulings 21 and 25). Two guests can hold the same unconfirmed address: the server
 * confirms only a claim its own session armed (ruling 34, migration `20261206000002`), so the other guest's code is
 * refused there, and the returned-user checks below stay as a second lock. The server then ends every other session
 * of the user (migration `20261206000001`), and the session adopted here is the one it keeps.
 */
export function confirmClaim(code: string): Promise<void> {
  claimsInFlight++;
  return guarded("code", async () => {
    // A confirmation whose session was not adopted (its answer lost): adopt that, and the code is not asked again.
    if (await adoptConfirmedClaim(true)) return;
    const { data, error } = await supabase.auth.getUser();
    if (error) throw error;
    const held = data.user;
    const address = pendingClaimOf(held);
    if (!held || !address) throw new AuthFailure("unknown", "no_pending_claim");
    // Ruling 34 (review 18-C1): the held guest's own session arms its claim, and the server refuses to confirm an
    // email change on a user that is not armed. A code that is another guest's is refused there, before anything is
    // confirmed or any session ended, and reads as a wrong code (`isClaimUnarmed`).
    const armed = await supabase.rpc("arm_claim");
    if (armed.error) throw armed.error;
    const side = createSideClient();
    const verified = await side.auth.verifyOtp({ email: address, token: code.trim(), type: "email_change" });
    if (verified.error && authFailureOf(verified.error, "code").reason === "network" && (await sessionGone())) {
      // The server confirmed and ended the guest's session, and only the answer was lost (review 19 M2). The pending
      // sign-in already names the address (`claimEmail`, `claimDifferentAddress`): the user is told, and signs in by code.
      throw new AuthFailure("confirmedSignIn", "session_not_found");
    }
    if (verified.error) {
      // The auth server answers every failure inside the confirmation with this bare 500, not only the arm's refusal, so
      // a real server fault reads as a wrong code too (review 19 M4). Counted, so a spike of them is visible.
      if (isClaimUnarmed(verified.error)) track("claim_confirm_refused");
      throw verified.error;
    }
    const session = verified.data.session;
    if (!session || !claimConfirmedFits(held.id, verified.data.user?.id ?? null)) {
      await side.auth.signOut({ scope: "local" }).catch(() => undefined);
      throw new AuthFailure("unknown", "not_ours");
    }
    // The server has confirmed, and the guest's own session is gone: from here this session is the only way back in.
    unadopted = { heldId: held.id, accessToken: session.access_token, refreshToken: session.refresh_token };
    await adoptUnadopted(unadopted);
  }).finally(() => {
    claimsInFlight--;
    if (claimsInFlight === 0) for (const listener of [...settledListeners]) listener();
  });
}

// A claim being confirmed (review 19 I1): from before the arm to the adoption. The server ends the guest's old session
// the moment it confirms, so a read made with that session in this window comes back empty although the user is
// signed in as ever. The shell's dead-session effect stands down while one is in flight and is told when it settles.
let claimsInFlight = 0;
const settledListeners = new Set<() => void>();

/** A claim is being confirmed on this device. */
export function claimInFlight(): boolean {
  return claimsInFlight > 0;
}

/** Calls `listener` each time the last claim in flight settles, wherever it ended; returns the unsubscribe. */
export function onClaimSettled(listener: () => void): () => void {
  settledListeners.add(listener);
  return () => void settledListeners.delete(listener);
}

/** After a verify whose answer was lost: the server no longer knows the session this device holds (it was ended).
 *  Any other answer, a lost connection included, is not that. */
async function sessionGone(): Promise<boolean> {
  const { error } = await supabase.auth.getUser();
  return isSessionGone(error);
}

/**
 * A claim the server confirmed whose session this device has not yet adopted (review 18 M3): `setSession` failed, on
 * the network, after the verify. Kept in memory and adopted on the next try, the next sheet open or the next
 * foreground, so the user sees the address confirmed instead of being asked for a code already spent. Lost with the
 * process; then the guest's ended session reads nothing and the device lands signed out (`app-shell`'s dead
 * session), and the address signs in by code.
 */
let unadopted: { heldId: string; accessToken: string; refreshToken: string } | null = null;

async function adoptUnadopted(held: { heldId: string; accessToken: string; refreshToken: string }): Promise<void> {
  const adopted = await supabase.auth.setSession({ access_token: held.accessToken, refresh_token: held.refreshToken });
  if (adopted.error) throw adopted.error;
  unadopted = null;
  if (!claimConfirmedFits(held.heldId, adopted.data.user?.id ?? null)) {
    await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
    throw new AuthFailure("unknown", "not_ours");
  }
  await clearPendingAuth();
}

/** Adopts a confirmed claim's session left over from a lost answer; true when it did. Never throws. */
export async function adoptConfirmedClaim(fromClaim = false): Promise<boolean> {
  const held = unadopted;
  if (!held) return false;
  // Only for the user the tokens belong to (review 19 M1): a device signed out or signed in as someone else since does
  // not take them.
  const step = keptClaimStep(held.heldId, (await heldUser())?.id ?? null, fromClaim);
  if (step === "drop") unadopted = null;
  if (step !== "adopt") return false;
  try {
    await adoptUnadopted(held);
    return true;
  } catch (e) {
    // Kept only while the failure is the connection's: anything else is a session that will not be adopted.
    if (authFailureOf(e, "code").reason !== "network") unadopted = null;
    return false;
  }
}

/** The sign-in mail (link and six-digit code) to an address that has an account; `noAccount` otherwise. */
export function sendSignInEmail(email: string): Promise<void> {
  return guarded("send", async () => {
    // Before the mail goes: its link, opened on this phone, is honoured only for the address asked for here.
    await setPendingAuth(email);
    const { error } = await supabase.auth.signInWithOtp({
      email: normalizeEmail(email),
      options: { shouldCreateUser: false, emailRedirectTo: AUTH_REDIRECT },
    });
    if (error) throw error;
  });
}

/** The six-digit code from the sign-in mail. */
export function verifyEmailCode(email: string, code: string): Promise<AuthOutcome> {
  return guarded("code", async () => {
    const { error } = await supabase.auth.verifyOtp({ email: normalizeEmail(email), token: code, type: "email" });
    if (error) throw error;
    await clearPendingAuth();
    return { kind: "signedInExisting" };
  });
}

/**
 * The claim code again (Me's code sheet). A guest's claim is re-sent by claiming again under the session, through
 * `claimOn` and its pins (review 18 M2): the spike showed `resend({ type: 'email_change' })` sends nothing for an
 * anonymous user (review B, 10 row 6), and the phase A spike that the new mail's code voids the one before. An address
 * confirmed by another account since is `taken`. Only a guest's pending claim is re-sent: no other mail here.
 */
export function resendConfirmation(): Promise<void> {
  return guarded("send", async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error) throw error;
    const user = data.user;
    const address = pendingClaimOf(user);
    if (!user || !address) throw new AuthFailure("unknown", "no_pending_address");
    if (await claimOn(address, user.id)) throw new AuthFailure("taken", "email_exists");
  });
}

async function storedSession(): Promise<string | null> {
  if (Platform.OS === "web") return globalThis.localStorage?.getItem(AUTH_STORAGE_KEY) ?? null;
  return AsyncStorage.getItem(AUTH_STORAGE_KEY).catch(() => null);
}

async function dropStoredSession(): Promise<void> {
  if (Platform.OS === "web") return globalThis.localStorage?.removeItem(AUTH_STORAGE_KEY);
  await AsyncStorage.removeItem(AUTH_STORAGE_KEY).catch(() => undefined);
}

/**
 * Ends the session on this device only (`scope: 'local'`, Rulings row 74): other devices stay signed in. With an
 * expired token and no network, auth-js cannot load the session and returns without removing it (final review I2):
 * whatever is still stored afterwards is removed here, and the caller's reload drops the copy in memory. The Google
 * sign-out clears the SDK's cached account, so the next Google sign-in offers the account picker.
 */
export async function signOut(): Promise<void> {
  unadopted = null;
  await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
  if (signOutLeftSession(await storedSession())) await dropStoredSession();
  await clearPendingAuth();
  await GoogleSignin.signOut().catch(() => {});
}

/**
 * Ends every other session of the user held (`scope: 'others'`, ruling 30); this one stays. The database answers an
 * ended session's still-valid access token with no rows and refuses its writes at once (migration `20261206000003`,
 * review 18-I1), and the other phone lands signed out at its next profile read (`app-shell`'s dead session).
 */
export function signOutOthers(): Promise<void> {
  return guarded("signOut", async () => {
    const { error } = await supabase.auth.signOut({ scope: "others" });
    if (error) throw error;
  });
}
