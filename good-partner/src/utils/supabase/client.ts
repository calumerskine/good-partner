import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import Constants from "expo-constants";
import { AppState, Platform } from "react-native";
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

/** React Native's fetch never times out; a dropped connection hangs forever. */
function fetchWithTimeout(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  return fetch(input, {
    ...init,
    signal: init?.signal ?? controller.signal,
  }).finally(() => clearTimeout(timer));
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  global: { fetch: fetchWithTimeout },
  auth: {
    // On native there is no localStorage, so the session must be persisted
    // explicitly or it is lost on app restart. On web, supabase-js already
    // defaults to localStorage.
    ...(isWeb ? {} : { storage: AsyncStorage }),
    persistSession: true,
    autoRefreshToken: true,
    // Only web receives the OAuth callback in the URL fragment.
    detectSessionInUrl: isWeb,
  },
});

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
