// The shell's routing as pure rules (06 §5.1). Imports `@/` only as types and its siblings by relative path.
import type { RegionId } from "@/components/stage/stage";
import type { DayKey } from "@/types/domain";
import type {
  Access,
  Entitlements,
  NotificationType,
  PaywallTrigger,
  PaywallVariant,
  TodayView,
} from "@/utils/loop/types";
import type { MilestoneEvent } from "@/utils/supabase/api/rows";
import type { FullScreen } from "./nav";
import { notificationOpens } from "../../utils/loop/notification-plan.ts";
import { paywallVariant, softOfferDue, softOfferWindow } from "../../utils/loop/paywall.ts";

export type NavFacts = {
  /** The home scene is mounted. */
  home: boolean;
  /** The loop is ready. */
  ready: boolean;
  /** The events query has data. */
  eventsReady: boolean;
  region: RegionId;
  full: FullScreen | null;
  sheetOpen: boolean;
  view: TodayView;
  runStatus: "active" | "completed" | null;
  entitlements: Entitlements;
  /** The store cannot be read (`source: 'unread'`): the paywall shows its store-trouble panel and sells nothing. */
  storeUnread?: boolean;
  access(slot: number): Access;
  key: DayKey;
  /** `sequenceAnchor`'s. */
  anchorKey: DayKey | null;
  softOfferSeen: boolean;
  firstSeenOn: DayKey | null;
  launch: boolean;
  letterAsked: boolean;
};

export type PaywallPlan =
  | { open: false }
  | {
      open: true;
      variant: PaywallVariant;
      presentation: "full" | "over";
      stamp: null | { soft: true } | { firstSeenOn: DayKey };
    };

const CLOSED: PaywallPlan = { open: false };

/** The first slot of stages 2 to 4 (6, 11, 16): five actions a stage, as F2's `resolveAccess` opens stage 1 to
 *  slot 5. F2 exports no stage constant. */
const STAGE_SIZE = 5;
const STAGE_OPENINGS = [1, 2, 3].map((n) => n * STAGE_SIZE + 1);

/** Whether a paywall opens, as what, and which stamp it writes. `internal`: the ending's `upgrade` step,
 *  which replaces the screen that is up. */
export function planPaywall(trigger: PaywallTrigger, f: NavFacts, internal = false): PaywallPlan {
  if (!f.home || !f.ready) return CLOSED;
  if (f.full && !internal) return CLOSED;
  const variant = () => paywallVariant({ trigger, launch: f.launch, firstSeenOn: f.firstSeenOn, key: f.key });
  const v = f.view;
  switch (trigger) {
    case "soft": {
      if (f.region !== "today" || f.sheetOpen || !softOfferWindow({ view: v }) || v.kind !== "done") return CLOSED;
      if (!softOfferDue({ slot: v.slot, shown: f.softOfferSeen, entitlements: f.entitlements })) return CLOSED;
      return { open: true, variant: "soft", presentation: "over", stamp: { soft: true } };
    }
    case "gate": {
      if (f.entitlements.loading) return CLOSED;
      // The view's own next slot when it is locked; else, from anywhere (the program screen's "Continue my
      // program" in stage 1), the first stage this user has locked ahead.
      const next = v.kind === "locked" ? v.slot : v.kind === "done" ? v.nextSlot : null;
      const locked =
        next !== null && f.access(next) === "locked" ? next : (STAGE_OPENINGS.find((s) => f.access(s) === "locked") ?? null);
      if (locked === null) return CLOSED;
      return {
        open: true,
        variant: variant(),
        presentation: "full",
        // Unread, nothing can be sold: no stamp, so the next real paywall is launch or standard, not return (M7).
        stamp: f.firstSeenOn === null && !f.storeUnread ? { firstSeenOn: f.key } : null,
      };
    }
    case "reminder": {
      if (f.anchorKey === null) return CLOSED;
      return {
        open: true,
        variant: variant(),
        presentation: "full",
        stamp: f.firstSeenOn === null && !f.storeUnread ? { firstSeenOn: f.anchorKey } : null,
      };
    }
    case "finished": {
      if (f.runStatus !== "completed" || f.entitlements.premium) return CLOSED;
      return { open: true, variant: variant(), presentation: "full", stamp: null };
    }
  }
}

export type NotificationPlan =
  | "drop"
  | "hold"
  | { notToday: boolean; go: boolean; intent: boolean; paywall: PaywallTrigger | null };

/** A tap on a notification (or one of the evening one's actions), as the lab's `tapNote` reads it. */
export function planNotification(
  type: NotificationType,
  action: "didIt" | "notToday" | undefined,
  f: NavFacts,
): NotificationPlan {
  if (!f.home) return "drop";
  const opens = notificationOpens(type);
  if (!f.ready || (opens !== "today" && f.entitlements.loading)) return "hold";
  const v = f.view;
  const notToday = action === "notToday" && v.kind === "card" && (v.state === "waiting" || v.state === "active");
  if (f.full) {
    return action === "notToday" ? { notToday, go: false, intent: false, paywall: null } : "drop";
  }
  // Not today closes the day where the user is: no change of region or screen.
  if (action === "notToday") return { notToday, go: false, intent: false, paywall: null };
  if (opens === "today") {
    return { notToday: false, go: true, intent: action === "didIt" && v.kind === "card", paywall: null };
  }
  return {
    notToday: false,
    go: true,
    intent: false,
    paywall: f.anchorKey === null ? null : opens === "return" ? "reminder" : "gate",
  };
}

/** The launch's one look at the milestone queue. */
export function planReplay(i: {
  eventsReady: boolean;
  pending: MilestoneEvent[];
  full: FullScreen | null;
  run: { id: string; status: "active" | "completed" } | null;
}): "wait" | { ending: boolean; acknowledge: string[] } {
  if (!i.eventsReady) return "wait";
  const runId = i.run?.id ?? null;
  const acknowledge = i.pending.filter((e) => e.runId !== runId).map((e) => e.id);
  const ending =
    i.run !== null &&
    i.run.status === "completed" &&
    i.full === null &&
    i.pending.some((e) => e.type === "program_complete" && e.runId === runId);
  return { ending, acknowledge };
}

/** Android's back on the home regions: the shell's one handler. */
export function planBack(f: Pick<NavFacts, "region">): "closeProgram" | "goToday" | "system" {
  if (f.region === "board") return "closeProgram";
  if (f.region === "next" || f.region === "profile") return "goToday";
  return "system";
}

/**
 * A profile row with the stamps still waiting for their write (final review M6): each held field the row has not
 * got yet is put back, so a refetch before the write lands does not raise the soft offer again. The server's own
 * value wins. The row itself, unchanged, when there is nothing to put back.
 */
export function heldStamps<R extends object>(row: R | null | undefined, held: Partial<R> | undefined): R | null | undefined {
  if (!row || !held) return row;
  let out: Record<string, unknown> | null = null;
  const current = row as Record<string, unknown>;
  for (const [k, v] of Object.entries(held)) {
    if (v != null && current[k] == null) (out ??= { ...current })[k] = v;
  }
  return out ? (out as R) : row;
}

/**
 * What the shell's dead-session effect does with its second profile read (review 19 I1). `read`: the read made again
 * ("row", "empty" for no row, or "failed"); `readWith` and `current`: the access token the session held before the read
 * and after it. A claim in flight waits: the server ends the guest's old session the moment it confirms, and the new one
 * is not adopted until the verify answer is in, so an empty read then is the claim's own, not an ended session.
 * Otherwise it signs out only when the empty read was made with the session still held; a session replaced since
 * (the claim's, a refresh) is read again.
 */
export function planDeadSession(f: {
  claimInFlight: boolean;
  read: "row" | "empty" | "failed";
  readWith: string | null;
  current: string | null;
}): "wait" | "keep" | "recheck" | "signOut" | "teardown" {
  if (f.claimInFlight) return "wait";
  if (f.read !== "empty") return "keep";
  // No session left: auth-js already removed it (a failed refresh, a getUser that found it ended). The device is signed
  // out but its local state is not wiped: that runs without signing out again (review 19 N5).
  if (f.current === null) return "teardown";
  return f.readWith === f.current ? "signOut" : "recheck";
}
