import * as Linking from "expo-linking";
import { useEffect } from "react";
import { emit, type LinkEvent } from "@/components/onboarding/account/link-events";
import { authFailureOf, jwtClaims, linkFits, parseAuthLink, pendingFresh, type AuthLink } from "@/utils/supabase/api/auth-rules";
import { clearPendingAuth, readPendingAuth } from "@/utils/supabase/api/pending-auth";
import { supabase } from "@/utils/supabase/client";

/** URLs already handled in this run: a URL is spent once (a cold-start URL is reported again on remount). */
const handled = new Set<string>();

async function heldSub(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

/**
 * Opens a link only when it belongs to this device (code review 10, finding 1; `linkFits`). A session link is
 * judged on its token's payload before `setSession`. A `token_hash` link is spent only while a sign-in or claim is
 * pending, and the session it gives is kept only if its address is the pending one. Resolves the event to emit, or
 * null for a link ignored without a word.
 */
async function open(link: AuthLink): Promise<LinkEvent | null> {
  if (link.kind === "error") throw { code: link.code ?? undefined, message: link.description ?? "auth link error" };
  if (link.kind === "session") {
    const [held, pending] = await Promise.all([heldSub(), readPendingAuth()]);
    if (!linkFits({ claims: jwtClaims(link.accessToken), heldSub: held, pending, now: Date.now() })) return { kind: "notOurs" };
    const { error } = await supabase.auth.setSession({ access_token: link.accessToken, refresh_token: link.refreshToken });
    if (error) throw error;
    await clearPendingAuth();
    return { kind: "signedIn" };
  }
  if (link.kind === "tokenHash") {
    const pending = await readPendingAuth();
    if (!pendingFresh(pending, Date.now())) return null;
    const { data, error } = await supabase.auth.verifyOtp({ token_hash: link.tokenHash, type: link.type });
    if (error) throw error;
    const user = data.user ?? data.session?.user ?? null;
    const claims = user ? { sub: user.id, email: user.email ?? null } : null;
    // Only the address decides here: the session `verifyOtp` set has already replaced the one held.
    if (!linkFits({ claims, heldSub: null, pending, now: Date.now() })) {
      await supabase.auth.signOut({ scope: "local" }).catch(() => null);
      return { kind: "notOurs" };
    }
    await clearPendingAuth();
    return { kind: "signedIn" };
  }
  // PKCE: the exchange needs the verifier this device stored when it asked, so the link is ours by construction.
  const { error } = await supabase.auth.exchangeCodeForSession(link.code);
  if (error) throw error;
  await clearPendingAuth();
  return { kind: "signedIn" };
}

/**
 * The app's one deep-link handler for `goodpartner://` (10 §4.6), mounted once by the shell. An auth link that
 * belongs to this device (the claim or sign-in mail opened on the phone) sets the session it carries and tells the
 * account screens; one that does not is refused (`notOurs`); any other URL is left to expo-router.
 */
export function useAuthLink(): void {
  const url = Linking.useURL();
  useEffect(() => {
    if (!url || handled.has(url)) return;
    handled.add(url);
    const link = parseAuthLink(url);
    if (!link) return;
    open(link).then(
      (e) => {
        if (e) emit(e);
      },
      (e: unknown) => emit({ kind: "failed", reason: authFailureOf(e, "deepLink").reason }),
    );
  }, [url]);
}
