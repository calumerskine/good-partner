import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useSyncExternalStore } from "react";
import { AppState } from "react-native";
import { useAppNav } from "@/components/shell/nav";
import { useAuth } from "@/contexts/auth-context";
import { useOverrides } from "@/hooks/overrides";
import { useEntitlements } from "@/hooks/use-entitlements";
import { readLoop, useLoop } from "@/hooks/use-loop";
import { readNotToday, removeNotToday } from "@/utils/notifications/device-store";
import { readLastResponse, subscribeTaps, takeTaps, tapsVersion } from "@/utils/notifications/listener";
import { routeTap, tapExpired } from "@/utils/notifications/tap-rules";

/**
 * Hands each tap to the nav (12 §4.5), once the loop is ready and the entitlements known (the routing reads both),
 * oldest first (a tap that waited longer than the nav would hold it is dropped): on mount (after the cold-start read), on each new tap, and on each return to the foreground. Every
 * drain runs from a passive effect, never a layout one: the nav marks home and its newest handler in layout effects,
 * which a child's layout effect would run before (06 "Fix round 1" #2).
 *
 * A stored Not today record is sent once per drain while it stands, so a write cut short is redone; it is removed
 * once its day has passed, the day is closed, or the tap is ignored.
 */
export function useNotificationTaps(): void {
  const qc = useQueryClient();
  const nav = useAppNav();
  const { userId } = useAuth();
  const sandbox = useOverrides() !== null;
  const loop = useLoop();
  const entitlements = useEntitlements();
  const version = useSyncExternalStore(subscribeTaps, tapsVersion);
  const ready = !sandbox && loop.status === "ready" && !entitlements.loading;

  const drain = useEffectEvent(() => {
    if (!ready) return;
    // The cache and the clock at this moment, not the render: a return to the foreground the next morning must
    // not route a tap by yesterday's key.
    const at = readLoop(qc, userId);
    if (!at.ready || at.entitlements.loading) return;
    let closing = false;
    const epoch = Date.now();
    for (const { tap, arrivedAt } of takeTaps()) {
      if (tapExpired(tap, arrivedAt, epoch)) continue;
      const route = routeTap(tap, { key: at.key, view: at.view, userId });
      if (route.kind === "open") nav.handleNotification(route.type);
      else if (route.kind === "didIt") nav.handleNotification("evening", "didIt");
      else if (route.kind === "notToday") {
        if (!closing) nav.handleNotification("evening", "notToday");
        closing = true;
      } else void removeNotToday();
    }
    void readNotToday().then((record) => {
      if (!record) return;
      // Decided after an await: read the cache, not the render.
      const now = readLoop(qc, userId);
      if (!now.ready) return;
      const route = routeTap({ id: "stored", type: "evening", key: record.key, action: "notToday", uid: record.uid }, { ...now, userId });
      if (route.kind !== "notToday" || now.row.state === "closed") {
        void removeNotToday();
        return;
      }
      if (!closing) nav.handleNotification("evening", "notToday");
    });
  });

  useEffect(() => {
    if (!sandbox) readLastResponse();
  }, [sandbox]);

  useEffect(() => {
    if (ready) drain();
  }, [ready, version]);

  useEffect(() => {
    if (sandbox) return;
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") drain();
    });
    return () => sub.remove();
  }, [sandbox]);
}
