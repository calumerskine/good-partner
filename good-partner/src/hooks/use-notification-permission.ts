import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Linking } from "react-native";
import { readPermission, requestPermission, type PermissionRead } from "@/utils/notifications/device";
import { useOverrides } from "./overrides";
import { useCopy } from "./use-copy";

/** The one permission entry (12 §4.7): read once, kept, and invalidated by the notification host on every return
 *  to the foreground. */
export const permissionQueryKey: readonly unknown[] = ["notifications", "permission"] as const;

const permissionQuery = { queryKey: permissionQueryKey, queryFn: readPermission, staleTime: Infinity } as const;

/** @internal The query itself, for the host's sync gate: it waits until the system has answered. */
export function usePermissionQuery() {
  return useQuery(permissionQuery);
}

/**
 * The system's notification permission, for the ask, Today and the Me tab. `denied` includes "not asked but
 * cannot be asked again"; while the read is in flight it is `undetermined`. `request()` raises the system prompt
 * when it still can and never throws (inside a gallery fixture it raises nothing). `openSettings()` opens the
 * app's page in the system's settings.
 */
export function useNotificationPermission(): {
  status: "granted" | "denied" | "undetermined";
  request(): Promise<boolean>;
  openSettings(): void;
} {
  const qc = useQueryClient();
  const sandbox = useOverrides() !== null;
  const q = usePermissionQuery();
  const channelName = useCopy().today.notifications.channelName;
  return {
    status: q.data?.status ?? "undetermined",
    async request() {
      if (sandbox) return false;
      try {
        const r: PermissionRead = await requestPermission(channelName);
        qc.setQueryData(permissionQueryKey, r);
        return r.status === "granted";
      } catch {
        return false;
      }
    },
    openSettings() {
      if (sandbox) return;
      Linking.openSettings().catch(() => undefined);
    },
  };
}
