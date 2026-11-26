import { useMutation } from "@tanstack/react-query";
import { useSQLiteContext } from "expo-sqlite";
import { flushAnalytics, track } from "@/utils/analytics";
import { cancelReminders } from "@/utils/notifications/schedule";
import { nukeLocalDatabase } from "@/utils/sqlite/client";
import { signOut } from "@/utils/supabase/api/auth";

/**
 * Signs out and starts the app over from nothing.
 *
 * The reload is the point: the stage, the react-query cache, `AppShell`'s
 * session-scoped flags and the SQLite onboarding answers all belong to the
 * account that just left, and a fresh JS context is the one reset that cannot
 * miss any of them. The auth listener's RevenueCat log-out and analytics reset
 * run on the reloaded app's signed-out start.
 */
export function useSignOut() {
  const db = useSQLiteContext();
  return useMutation({
    mutationFn: async () => {
      track("signed_out");
      await flushAnalytics();
      await signOut();
      await cancelReminders();
      await nukeLocalDatabase(db);
    },
  });
}
