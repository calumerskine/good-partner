import * as Linking from "expo-linking";
import { useEffect } from "react";
import { emit } from "@/components/onboarding/account/link-events";
import { authFailureOf, parseAuthLink, type AuthLink } from "@/utils/supabase/api/auth-rules";
import { supabase } from "@/utils/supabase/client";

/** URLs already handled in this run: a URL is spent once (a cold-start URL is reported again on remount). */
const handled = new Set<string>();

async function open(link: AuthLink): Promise<void> {
  if (link.kind === "error") throw { code: link.code ?? undefined, message: link.description ?? "auth link error" };
  if (link.kind === "session") {
    const { error } = await supabase.auth.setSession({ access_token: link.accessToken, refresh_token: link.refreshToken });
    if (error) throw error;
    return;
  }
  if (link.kind === "tokenHash") {
    const { error } = await supabase.auth.verifyOtp({ token_hash: link.tokenHash, type: link.type });
    if (error) throw error;
    return;
  }
  const { error } = await supabase.auth.exchangeCodeForSession(link.code);
  if (error) throw error;
}

/**
 * The app's one deep-link handler for `goodpartner://` (10 §4.6), mounted once by the shell. An auth link (the
 * claim or sign-in mail opened on the phone) sets the session it carries and tells the account screens; any other
 * URL is left to expo-router.
 */
export function useAuthLink(): void {
  const url = Linking.useURL();
  useEffect(() => {
    if (!url || handled.has(url)) return;
    handled.add(url);
    const link = parseAuthLink(url);
    if (!link) return;
    open(link).then(
      () => emit({ kind: "signedIn" }),
      (e: unknown) => emit({ kind: "failed", reason: authFailureOf(e, "deepLink").reason }),
    );
  }, [url]);
}
