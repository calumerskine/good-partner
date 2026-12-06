import { incomingRoute } from "@/utils/supabase/api/auth-rules";

/**
 * Every URL the system opens the app with goes to its one route (D2): an auth callback (`goodpartner://#…`), a spent
 * or expired link, or anything else. `useAuthLink` still reads the URL and decides whether to honour it.
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  try {
    return incomingRoute(path);
  } catch {
    return "/";
  }
}
