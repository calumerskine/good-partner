import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Linking from "expo-linking";
import { useEffect } from "react";
import { emit, type LinkEvent } from "@/components/onboarding/account/link-events";
import {
  adoptedFits,
  authFailureOf,
  handledLinksAfter,
  handledLinksOf,
  linkCarriesCredential,
  linkMark,
  jwtClaims,
  mayAdopt,
  parseAuthLink,
  type AuthLink,
} from "@/utils/supabase/api/auth-rules";
import { clearPendingAuth, readPendingAuth } from "@/utils/supabase/api/pending-auth";
import { supabase } from "@/utils/supabase/client";

/** URLs already handled in this run: a URL is spent once (a cold-start URL is reported again on remount). */
const handled = new Set<string>();

/** Auth links handled before a reload: iOS hands the app's initial URL back after the sign-out reload (D2). */
const HANDLED_KEY = "gp.auth.handledLinks";

/**
 * Whether `url` was handled before, and records it if not. Only a link that carries a credential is remembered, and
 * only as a short hash (review 19 M6, M7): an error redirect reads the same every time and must say so each time, and
 * a session link's tokens are not kept in plain storage. A storage failure handles it (the rules still judge it).
 */
async function firstTime(url: string, link: AuthLink): Promise<boolean> {
  if (!linkCarriesCredential(link)) return true;
  const mark = linkMark(url);
  const list = handledLinksOf(await AsyncStorage.getItem(HANDLED_KEY).catch(() => null));
  if (list.includes(mark)) return false;
  await AsyncStorage.setItem(HANDLED_KEY, JSON.stringify(handledLinksAfter(list, mark))).catch(() => undefined);
  return true;
}

async function heldSub(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

/**
 * Opens a link only when it belongs to this device (code review 10, finding 1 and re-review N1, N2; rulings 17 and
 * 21). Before any server call, `mayAdopt`: a session link must carry a live token whose payload fits, a `token_hash`
 * link is never honoured. After `setSession`, `adoptedFits` judges the user the server returned; a mismatch is signed
 * out on this device and is not ours. Resolves the event to emit.
 */
async function open(link: AuthLink): Promise<LinkEvent> {
  if (link.kind === "error") throw { code: link.code ?? undefined, message: link.description ?? "auth link error" };
  const [held, pending] = await Promise.all([heldSub(), readPendingAuth()]);
  const claims = link.kind === "session" ? jwtClaims(link.accessToken) : null;
  if (!mayAdopt({ link, claims, heldSub: held, pending, now: Date.now() })) return { kind: "notOurs" };
  if (link.kind === "session") {
    const { data, error } = await supabase.auth.setSession({ access_token: link.accessToken, refresh_token: link.refreshToken });
    if (error) throw error;
    const user = data.user ?? data.session?.user ?? null;
    const adopted = user ? { sub: user.id, email: user.email ?? null } : null;
    if (!adoptedFits({ expected: claims, user: adopted, heldSub: held, pending, now: Date.now() })) {
      await supabase.auth.signOut({ scope: "local" }).catch(() => null);
      return { kind: "notOurs" };
    }
    await clearPendingAuth();
    return { kind: "signedIn" };
  }
  if (link.kind !== "code") return { kind: "notOurs" };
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
    void firstTime(url, link).then((fresh) => {
      if (!fresh) return;
      open(link).then(
        (e) => emit(e),
        (e: unknown) => emit({ kind: "failed", reason: authFailureOf(e, "deepLink").reason }),
      );
    });
  }, [url]);
}
