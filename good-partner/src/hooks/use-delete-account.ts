import { useMutation } from "@tanstack/react-query";
import { useSQLiteContext } from "expo-sqlite";
import { useAuth } from "@/contexts/auth-context";
import { flushAnalytics, track } from "@/utils/analytics";
import { nukeLocalDatabase } from "@/utils/sqlite/client";
import { deleteAccount } from "@/utils/supabase/api/account";
import { supabase } from "@/utils/supabase/client";
import { refuseInSandbox, useOverrides } from "./overrides";
import { localTeardown } from "./use-sign-out";

/** Deletes the account now. A failed delete rejects and clears nothing; then the same teardown as sign-out. */
export function useDeleteAccount() {
  const db = useSQLiteContext();
  const { userId } = useAuth();
  const o = useOverrides();
  return useMutation<void, Error, void>({
    mutationFn: async () => {
      refuseInSandbox(o);
      track("account_deleted");
      await flushAnalytics();
      await deleteAccount();
      await localTeardown(userId);
      await supabase.auth.signOut({ scope: "local" }).catch(() => null);
      await nukeLocalDatabase(db);
    },
  });
}
