import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import Constants from "expo-constants";
import { AppState, Platform } from "react-native";
import { authStorageKeyOf } from "@/utils/supabase/api/auth-rules";
import type { Database } from "./types/database";

const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

/** Local Supabase URL uses loopback; on native, that is the device, not the dev machine. */
function resolveSupabaseUrl(rawUrl: string): string {
  // 1. If it's already an ngrok or production URL, leave it alone
  if (rawUrl.includes("ngrok") || !__DEV__) {
    return rawUrl;
  }

  const isLoopback =
    rawUrl.includes("127.0.0.1") || rawUrl.includes("localhost");

  if (Platform.OS === "web" || !isLoopback) {
    return rawUrl;
  }

  const debuggerHost = Constants.expoConfig?.hostUri?.split(":")[0];
  if (debuggerHost) {
    return rawUrl
      .replace("127.0.0.1", debuggerHost)
      .replace("localhost", debuggerHost);
  }

  if (Platform.OS === "android") {
    return rawUrl
      .replace("127.0.0.1", "10.0.2.2")
      .replace("localhost", "10.0.2.2");
  }

  return rawUrl;
}

const supabaseUrl = resolveSupabaseUrl(process.env.EXPO_PUBLIC_SUPABASE_URL!);

const isWeb = Platform.OS === "web";

const REQUEST_TIMEOUT_MS = 20_000;

/** React Native's fetch never times out; a dropped connection hangs forever. `AbortSignal.timeout` is not relied on
 *  (Hermes may lack it): an `AbortController` and a timer stand in, and a signal the caller passes aborts it too, so a
 *  caller's own signal can no longer switch the timeout off (review 19 N3). */
function fetchWithTimeout(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const theirs = init?.signal;
  if (theirs) {
    if (theirs.aborted) controller.abort();
    else theirs.addEventListener("abort", () => controller.abort(), { once: true });
  }
  return fetch(input, { ...init, signal: controller.signal }).finally(() => clearTimeout(timer));
}

/** Where the session is kept: supabase-js's own default for this URL, named so sign-out can remove it by hand
 *  when auth-js leaves it behind (final review I2). Passing the default changes nothing on a device. */
export const AUTH_STORAGE_KEY = authStorageKeyOf(supabaseUrl);

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  global: { fetch: fetchWithTimeout },
  auth: {
    // On native there is no localStorage, so the session must be persisted
    // explicitly or it is lost on app restart. On web, supabase-js already
    // defaults to localStorage.
    ...(isWeb ? {} : { storage: AsyncStorage }),
    storageKey: AUTH_STORAGE_KEY,
    persistSession: true,
    autoRefreshToken: true,
    // Only web receives the OAuth callback in the URL fragment.
    detectSessionInUrl: isWeb,
  },
});

/**
 * A client that keeps its session in memory only, for one call whose session must be judged before the app holds
 * it (a claim code: `confirmClaim` in `api/auth.ts`). Nothing it signs in is stored, refreshed or seen by the app.
 */
export function createSideClient() {
  return createClient<Database>(supabaseUrl, supabaseAnonKey, {
    global: { fetch: fetchWithTimeout },
    auth: { storageKey: "gp-side", persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

if (!isWeb) {
  // supabase-js cannot observe app backgrounding on its own; without this the
  // refresh timer keeps firing while suspended and the session can go stale.
  AppState.addEventListener("change", (state) => {
    if (state === "active") {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}
