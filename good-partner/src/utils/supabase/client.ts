import { createClient } from "@supabase/supabase-js";
import Constants from "expo-constants";
import { Platform } from "react-native";
import type { Database } from "./types/database";

const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

/** Local Supabase URL uses loopback; on native, that is the device, not the dev machine. */
function resolveSupabaseUrl(rawUrl: string): string {
  // 1. If it's already an ngrok or production URL, leave it alone
  if (rawUrl.includes("ngrok") || !__DEV__) {
    console.log("Using ngrok URL", rawUrl);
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

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);
