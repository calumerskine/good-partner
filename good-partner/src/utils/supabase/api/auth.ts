import * as AppleAuthentication from "expo-apple-authentication";
import { GoogleSignin, isErrorWithCode, isSuccessResponse, statusCodes } from "@react-native-google-signin/google-signin";
import { supabase } from "@/utils/supabase/client";
import { AUTH_REDIRECT, AuthFailure, authFailureOf, type HeldUser, isTaken, linkStep, normalizeEmail, sessionKind } from "./auth-rules";
import { clearPendingAuth, setPendingAuth } from "./pending-auth";

// Every call here (10 §4.4) throws `AuthFailure`, never a raw Supabase error. A cancelled native prompt is not a
// failure: it resolves `{ kind: 'cancelled' }`. Claiming an email is Branch A of the spike (As built): the auth
// server answers a taken address with `email_exists` at submit and sends nothing (so `email_in_use` was dropped).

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
 * Claims the address on the guest: `linked`, and the mail's code or link confirms it later. An address that has
 * an account gets the sign-in code instead: `needsCode`. Refuses (`unknown`) when the session held is not a bare
 * guest, so a real account's address is never changed from here (review B, 10 row 3).
 */
export async function claimEmail(email: string): Promise<AuthOutcome> {
  const address = normalizeEmail(email);
  // The claim's link is the guest's own, but a taken address turns into a sign-in mail: record it either way.
  await setPendingAuth(address);
  const guestId = await ensureGuestSession();
  const taken = await guarded("claim", async () => {
    // The guest this claim began under, and only it (code review 10, finding 5): a link that settled the device in
    // the meantime changes the session's user, and the claim is then refused rather than made on that account.
    const { data, error } = await supabase.auth.getUser();
    if (error) throw error;
    if (data.user?.id !== guestId || sessionKind(data.user) !== "guest") throw new AuthFailure("unknown", "not_a_guest");
    const { data: held } = await supabase.auth.getSession();
    if (held.session?.user.id !== guestId) throw new AuthFailure("unknown", "not_a_guest");
    const claimed = await supabase.auth.updateUser({ email: address }, { emailRedirectTo: AUTH_REDIRECT });
    if (!claimed.error) {
      if (claimed.data.user?.id !== guestId) throw new AuthFailure("unknown", "not_a_guest");
      return false;
    }
    if (isTaken(claimed.error)) return true;
    throw claimed.error;
  });
  if (!taken) return { kind: "linked" };
  await sendSignInEmail(address);
  return { kind: "needsCode" };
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
 * The Me tab's "Send the link again". A guest's claim is re-sent by claiming again under the session: the spike
 * showed `resend({ type: 'email_change' })` sends nothing for an anonymous user (review B, 10 row 6).
 */
export function resendConfirmation(): Promise<void> {
  return guarded("send", async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error) throw error;
    const user = data.user;
    if (user?.new_email) {
      const again = await supabase.auth.updateUser({ email: user.new_email }, { emailRedirectTo: AUTH_REDIRECT });
      if (again.error) throw again.error;
      return;
    }
    if (user?.email && !user.email_confirmed_at) {
      const sent = await supabase.auth.resend({ type: "signup", email: user.email, options: { emailRedirectTo: AUTH_REDIRECT } });
      if (sent.error) throw sent.error;
      return;
    }
    throw new AuthFailure("unknown", "no_pending_address");
  });
}

/**
 * Ends the session on this device only (`scope: 'local'`, Rulings row 74): other devices stay signed in. Supabase
 * drops the stored session even when the call fails (offline). The Google sign-out clears the SDK's cached account,
 * so the next Google sign-in offers the account picker.
 */
export async function signOut(): Promise<void> {
  await supabase.auth.signOut({ scope: "local" });
  await clearPendingAuth();
  await GoogleSignin.signOut().catch(() => {});
}
