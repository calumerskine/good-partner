import { useMutation } from "@tanstack/react-query";
import { useSQLiteContext } from "expo-sqlite";
import { useAuth } from "@/contexts/auth-context";
import { flushAnalytics, track } from "@/utils/analytics";
import { setDevOffset } from "@/utils/local/clock";
import { clearLocal } from "@/utils/local/clear";
import { setDevClockOffset, setDevEntitlements } from "@/utils/local/dev-overrides";
import { clearDeviceNotifications } from "@/utils/notifications/device";
import { nukeLocalDatabase } from "@/utils/sqlite/client";
import { signOut, signOutOthers } from "@/utils/supabase/api/auth";
import { clearPendingAuth } from "@/utils/supabase/api/pending-auth";
import { useOverrides, refuseInSandbox } from "./overrides";

/** What leaves the device with a user: their scheduled notifications, their device flags, a pending sign-in or
 *  claim record (account deletion did not clear it: code review 10), the dev clock and entitlement override. */
export async function localTeardown(userId: string | null): Promise<void> {
  await clearDeviceNotifications().catch(() => undefined);
  await clearPendingAuth();
  if (userId) clearLocal(userId);
  setDevOffset(0);
  // Dev builds: the door's clock offset and entitlement override are kept on the device and would survive the
  // reload into the next user.
  if (__DEV__) {
    setDevClockOffset(0);
    setDevEntitlements("store");
  }
}

/**
 * Signs out and starts the app over from nothing. The reload (`nukeLocalDatabase`) is the point: the stage, the
 * query cache and the SQLite onboarding answers all belong to the account that left, and a fresh JS context is
 * the one reset that cannot miss any of them. `signOut()` ends the session on this device only (`scope: 'local'`,
 * Rulings row 74), and removes a stored session that auth-js left behind offline (final review I2).
 */
export function useSignOut() {
  const db = useSQLiteContext();
  const { userId } = useAuth();
  const o = useOverrides();
  return useMutation<void, Error, void>({
    mutationFn: async () => {
      refuseInSandbox(o);
      track("signed_out");
      await flushAnalytics();
      await localTeardown(userId);
      await signOut();
      await nukeLocalDatabase(db);
    },
  });
}

/**
 * Signs out every other device of this account (ruling 30): this one stays signed in, so nothing here is torn down.
 * Throws an `AuthFailure` the sheet shows.
 */
export function useSignOutOthers() {
  const o = useOverrides();
  return useMutation<void, Error, void>({
    mutationFn: async () => {
      refuseInSandbox(o);
      await signOutOthers();
    },
  });
}
