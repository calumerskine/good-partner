import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useRef, useSyncExternalStore } from "react";
import { AppState } from "react-native";
import { useAuth } from "@/contexts/auth-context";
import { useCopy } from "@/hooks/use-copy";
import { useEntitlements } from "@/hooks/use-entitlements";
import { readLoop, useLoop, type Loop } from "@/hooks/use-loop";
import { permissionQueryKey, usePermissionQuery } from "@/hooks/use-notification-permission";
import { useOverrides } from "@/hooks/overrides";
import { readStoreOffer, useStoreOffer, type StoreOffer } from "@/hooks/use-store-offer";
import { nowDate } from "@/utils/local/clock";
import type { Entitlements } from "@/utils/loop/types";
import { sequenceAnchor } from "@/utils/loop/notification-plan";
import { fromWall } from "@/utils/loop/time";
import { REMINDERS_NEED_OFFERS, SYNC_DEBOUNCE_MS } from "@/utils/notifications/config";
import { apply, clearDeviceNotifications, deviceHalted, enqueue, pendingIds, type PermissionRead } from "@/utils/notifications/device";
import { pruneDeviceList, sessionLossClears } from "@/utils/notifications/device-list";
import { currentItems, deviceSnapshot, loadDeviceList, subscribeDevice, writeDeviceList } from "@/utils/notifications/device-store";
import { diffPlan, keptAfterApply, type DeviceItem } from "@/utils/notifications/diff-plan";
import { linesOf, longDate, signatureOf, toDeviceItems, wantedPlan, type NotificationLines } from "@/utils/notifications/plan-device";

/** The device's real instant for a wall time: a time-zone or daylight-saving change moves it, and so its id. */
const deviceTerms = { fireAt: (at: number) => fromWall(at).getTime(), longDate: (key: string) => longDate(key) };

/** What a plan reads of the loop: the hook's value and `readLoop`'s both fit. */
type LoopPart = Pick<Loop, "now" | "key" | "view" | "row" | "settings" | "run" | "profile">;

type Inputs = {
  loop: LoopPart;
  offers: boolean;
  allowed: boolean;
  entitlements: Entitlements;
  offer: StoreOffer;
  lines: NotificationLines;
  items: DeviceItem[];
  nowEpoch: number;
};

/** What the device should hold now, in its own terms. */
export function wantedItems(i: Inputs): DeviceItem[] {
  const { loop } = i;
  const plan = wantedPlan({
    now: loop.now,
    key: loop.key,
    view: loop.view,
    row: loop.row,
    settings: { ...loop.settings, offers: i.offers },
    run: loop.run ? { enrolledOn: loop.run.enrolledOn, completions: loop.run.completions } : null,
    allowed: i.allowed,
    everPurchased: i.entitlements.everPurchased,
    launch: i.offer.launch,
    launchEnds: i.offer.launchEnds,
    items: i.items,
    nowEpoch: i.nowEpoch,
    remindersNeedOffers: REMINDERS_NEED_OFFERS,
  });
  return toDeviceItems(plan, i.lines, deviceTerms);
}

/** The lesson of the old `use-reminder`: never plan on inputs that are not known, which would cancel a live plan
 *  with nothing to set it again. The store offer is waited for only when the purchase sequence needs it. */
function gateOpen(g: { ready: boolean; loop: LoopPart; entitlements: Entitlements; offer: StoreOffer; permissionKnown: boolean }): boolean {
  if (!g.ready || g.entitlements.loading || !g.permissionKnown) return false;
  const anchored =
    sequenceAnchor({ view: g.loop.view, completions: g.loop.run?.completions ?? [], everPurchased: g.entitlements.everPurchased }) !== null;
  return !(anchored && g.offer.status === "loading");
}

/**
 * The wanted list from the live hooks, at the loop's clock. `allowed` stands in for the permission (the gallery's
 * previews pass true); otherwise it is the system's answer.
 */
export function useWanted(o: { allowed?: boolean } = {}): {
  items: DeviceItem[];
  ready: boolean;
  inputs: Omit<Inputs, "items" | "nowEpoch">;
} {
  const { userId } = useAuth();
  const loop = useLoop();
  const entitlements = useEntitlements();
  const offer = useStoreOffer();
  const permission = usePermissionQuery();
  const copy = useCopy();
  const snapshot = useSyncExternalStore(subscribeDevice, deviceSnapshot);
  const stored = snapshot.userId === userId ? snapshot.items : [];
  const allowed = o.allowed ?? permission.data?.status === "granted";
  const inputs = {
    loop,
    offers: loop.profile?.offersOptIn ?? false,
    allowed,
    entitlements,
    offer,
    lines: linesOf(copy),
  };
  const ready =
    !!userId &&
    gateOpen({ ready: loop.status === "ready", loop, entitlements, offer, permissionKnown: o.allowed !== undefined || permission.isSuccess });
  const items = ready ? wantedItems({ ...inputs, items: stored, nowEpoch: fromWall(loop.now).getTime() }) : [];
  return { items, ready, inputs };
}

/**
 * Makes the device hold the plan (12 §4.1): on mount, whenever the wanted list's ids or words change, and on every
 * return to the foreground (which also re-reads the permission). Passes are debounced and run one at a time on the
 * device queue; each re-reads the stored list and the clock, so the last one asked is the one the device ends on.
 */
export function useNotificationSync(): void {
  const qc = useQueryClient();
  const { userId } = useAuth();
  const sandbox = useOverrides() !== null;
  const wanted = useWanted();
  const signature = signatureOf(wanted.items);
  const live = wanted.ready && !sandbox && !!userId;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pass = useEffectEvent(() => {
    if (!live || !userId) return;
    const lines = wanted.inputs.lines;
    void enqueue(async () => {
      if (deviceHalted()) return;
      const items = currentItems(userId) ?? (await loadDeviceList(userId));
      const pending = await pendingIds();
      // Decided after an await: the loop, the entitlements, the offer and the permission from the cache, and one
      // clock (the app's, with the dev offset) for the plan, the diff and the prune alike (Rulings §0.4).
      const loop = readLoop(qc, userId);
      const offer = readStoreOffer(qc);
      const permission = qc.getQueryData<PermissionRead>(permissionQueryKey);
      if (!gateOpen({ ready: loop.ready, loop, entitlements: loop.entitlements, offer, permissionKnown: !!permission })) return;
      const nowEpoch = nowDate().getTime();
      const want = wantedItems({
        loop,
        offers: loop.profile?.offersOptIn ?? false,
        allowed: permission?.status === "granted",
        entitlements: loop.entitlements,
        offer,
        lines,
        items,
        nowEpoch,
      });
      const diff = diffPlan({ items, pendingIds: pending }, want, nowEpoch);
      const failed = await apply(diff, userId);
      if (deviceHalted()) return;
      await writeDeviceList(userId, pruneDeviceList(keptAfterApply(diff.next, failed), nowEpoch, loop.key));
    });
  });

  const kick = useEffectEvent(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      pass();
    }, SYNC_DEBOUNCE_MS);
  });

  useEffect(() => {
    if (live) kick();
  }, [live, signature]);

  useEffect(() => {
    if (sandbox) return;
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active") return;
      void qc.invalidateQueries({ queryKey: permissionQueryKey });
      kick();
    });
    return () => {
      sub.remove();
      if (timer.current) clearTimeout(timer.current);
    };
  }, [qc, sandbox]);
}

/**
 * Clears the device's notifications when the session goes from a user to none outside a sign-out or a delete
 * (`sessionLossClears`, final review M3). Mounted above the scenes (`NotificationSessionWatch`), because the home
 * scene and its `NotificationsHost` are gone by the time a lost session is seen.
 */
export function useClearOnSessionLoss(): void {
  const { userId } = useAuth();
  const before = useRef<string | null>(null);
  useEffect(() => {
    const was = before.current;
    before.current = userId;
    if (sessionLossClears({ before: was, after: userId, halted: deviceHalted() })) {
      void clearDeviceNotifications().catch(() => undefined);
    }
  }, [userId]);
}
