import { hashKey, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { createContext, use, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { RegionId, StageController } from "@/components/stage/stage";
import { Motion } from "@/constants/motion";
import { useAuth } from "@/contexts/auth-context";
import { keyOfStamp, stampForKey } from "@/hooks/loop/adapt";
import { customerInfoQueryKey } from "@/hooks/query-keys";
import { enrolProgram } from "@/hooks/use-enrol";
import { readEntitlements } from "@/hooks/use-entitlements";
import { readLoop, useLoop } from "@/hooks/use-loop";
import { useLoopActions } from "@/hooks/use-loop-actions";
import { eventsQuery } from "@/hooks/use-milestones";
import { readStoreOffer } from "@/hooks/use-store-offer";
import type { DayKey } from "@/types/domain";
import { track } from "@/utils/analytics";
import { nowDate } from "@/utils/local/clock";
import { sequenceAnchor } from "@/utils/loop/notification-plan";
import { afterPurchase } from "@/utils/loop/paywall";
import { programEndStep } from "@/utils/loop/program-end";
import type { NotificationType, PaywallTrigger, PaywallVariant } from "@/utils/loop/types";
import { acknowledgeEvents, eventsQueryKey, type MilestoneEvent } from "@/utils/supabase/api/event-queue";
import { profileQueryKey, updateProfile, type ProfileRow } from "@/utils/supabase/api/profile";
import { heldStamps, planNotification, planPaywall, planReplay, type NavFacts } from "./nav-rules";

/** The evening notification's Did it. */
export type NavIntent = { kind: "didIt" };

export type FullScreen =
  | { screen: "paywall"; variant: PaywallVariant; presentation: "full" | "over"; trigger: PaywallTrigger }
  | { screen: "letterWrite" }
  | { screen: "moment"; runId: string }
  | { screen: "letterReturn" };

export type AppNav = {
  region: RegionId;
  full: FullScreen | null;
  goToday(): void;
  goMe(): void;
  /** The pan to and from `board`. */
  openProgram(): void;
  closeProgram(): void;
  /** Picks the variant (paywallVariant), stamps soft_offer_seen_at or paywall_first_seen_at
   *  (a reminder's first sight stamps the day the lock began), and raises the screen. */
  openPaywall(trigger: PaywallTrigger): void;
  /** The close icon and "Not now". */
  closePaywall(): void;
  /** After a purchase or a restore that changed access: the letter once (afterPurchase), then on to
   *  Today or the ending. Never pulls the next card. */
  purchased(): void;
  /** After Seal it or Skip. */
  closeLetter(): void;
  /** What follows action 20, one step at a time (programEndStep). Skips what was seen. */
  openEnding(): void;
  openDoneAction(target: { runId: string; slot: number }): void;
  openClockSetting(which: "morning" | "evening"): void;
  handleNotification(type: NotificationType, action?: "didIt" | "notToday"): void;
  intent: NavIntent | null;
  consumeIntent(): void;
};

/** What only the shell reads: the two sheets' state, the paywall's kept facts, the session marks. */
export type NavInternal = {
  doneAction: { runId: string; slot: number } | null;
  clockSetting: "morning" | "evening" | null;
  closeDoneAction(): void;
  closeClockSetting(): void;
  /** The `firstSeenOn` and `key` the paywall opened with, for the host's variant re-read. */
  paywallFacts: { firstSeenOn: DayKey | null; key: DayKey } | null;
  /** `ProgramMoment`'s `onContinue` fired for this run this session. */
  momentSeen(runId: string): void;
  /** `LetterReturn`'s `onContinue` fired this session. */
  letterOpened(): void;
  /** Dev panel only: raise a screen with no plan and no stamp. */
  force(full: FullScreen | null): void;
  /** The pan up to `next` (the ending's `choose` step; the dev panel). */
  goNext(): void;
  /** The launch's one look at the milestone queue (06 §4.3); `MilestoneReplay` calls it. */
  replay(): void;
};

type NavValue = { nav: AppNav; internal: NavInternal };

const NavCtx = createContext<NavValue | null>(null);

const INERT: AppNav = {
  region: "today",
  full: null,
  goToday() {},
  goMe() {},
  openProgram() {},
  closeProgram() {},
  openPaywall() {},
  closePaywall() {},
  purchased() {},
  closeLetter() {},
  openEnding() {},
  openDoneAction() {},
  openClockSetting() {},
  handleNotification() {},
  intent: null,
  consumeIntent() {},
};

const INERT_INTERNAL: NavInternal = {
  doneAction: null,
  clockSetting: null,
  closeDoneAction() {},
  closeClockSetting() {},
  paywallFacts: null,
  momentSeen() {},
  letterOpened() {},
  force() {},
  goNext() {},
  replay() {},
};

/** The app's navigation. Off the shell (a gallery scenario with no nav) every method is a no-op. */
export function useAppNav(): AppNav {
  return use(NavCtx)?.nav ?? INERT;
}

/** @internal: the shell's own reads (the host, the home scene, the dev panel). */
export function useNavInternal(): NavInternal {
  return use(NavCtx)?.internal ?? INERT_INTERNAL;
}

/** A fixed nav for a sandbox: `region` as given, `full` null, every method a no-op unless overridden. */
export function InertNavProvider({
  region,
  nav,
  children,
}: {
  region: RegionId;
  nav?: Partial<AppNav>;
  children: ReactNode;
}) {
  const value: NavValue = { nav: { ...INERT, region, ...nav }, internal: INERT_INTERNAL };
  return <NavCtx value={value}>{children}</NavCtx>;
}


/**
 * A sealed letter waits for the next action 20 when it was written at this run's end (D §11.5): only a letter
 * sealed before the run completed comes back now. Set false to restore the lab's form (any sealed letter).
 */
const LETTER_WAITS_FOR_NEXT_END = true;
/** A held notification tap is dropped after this long. */
const HOLD_MS = 10_000;
/** A failed stamp is retried once, this long after. */
const STAMP_RETRY_MS = 5_000;

type Sheets = { runId: string; slot: number } | null;
type PaywallFacts = { firstSeenOn: DayKey | null; key: DayKey } | null;

/** What decisions after an `await` read: the latest, never a render's capture. */
type Latest = {
  full: FullScreen | null;
  doneAction: Sheets;
  clockSetting: "morning" | "evening" | null;
  momentSeen: Set<string>;
  letterOpened: boolean;
  purchasing: boolean;
  /** The ending's `start` step is enrolling. */
  starting: boolean;
  /** The milestone replay has decided, once per launch and user. */
  replaySpent: boolean;
  /** Whose the session marks are: a new user starts with none. */
  user: string | null;
  home: boolean;
  /** The held notification tap's release: stops its watch. */
  held: (() => void) | null;
};

/**
 * Stamps whose write has not landed yet, by user. `NavProvider` puts them back into every profile row the cache
 * takes until a write succeeds (`heldStamps`), so a refetch cannot raise the soft offer again (final review M6).
 */
const heldByUser = new Map<string, Partial<ProfileRow>>();

/** A written stamp is no longer held (only the values this write carried: a later stamp stays). */
function settle(userId: string, patch: Partial<ProfileRow>) {
  const held: Record<string, unknown> = { ...heldByUser.get(userId) };
  for (const [k, v] of Object.entries(patch)) if (held[k] === v) delete held[k];
  if (Object.keys(held).length === 0) heldByUser.delete(userId);
  else heldByUser.set(userId, held as Partial<ProfileRow>);
}

/**
 * A profile stamp: into the cache at once, then written in the background (retried once, never blocking). It is
 * held until a write succeeds, on this launch.
 */
function stamp(qc: QueryClient, userId: string, patch: Partial<ProfileRow>, field: string) {
  heldByUser.set(userId, { ...heldByUser.get(userId), ...patch });
  qc.setQueryData<ProfileRow | null>(profileQueryKey(userId), (p) => (p ? { ...p, ...patch } : p));
  const write = () => updateProfile(userId, patch);
  write()
    .catch(
      () =>
        new Promise<ProfileRow>((resolve, reject) => {
          setTimeout(() => write().then(resolve, reject), STAMP_RETRY_MS);
        }),
    )
    .then(
      () => settle(userId, patch),
      () => track("stamp_failed", { field }),
    );
}

/** Two instants in order, whatever their textual form. */
const before = (a: string, b: string) => Date.parse(a) < Date.parse(b);

export function NavProvider({
  controller,
  home,
  children,
}: {
  controller: StageController;
  /** The home scene is mounted (and on camera). */
  home: boolean;
  children: ReactNode;
}) {
  const qc = useQueryClient();
  const { userId } = useAuth();
  const actions = useLoopActions();
  const [full, setFullState] = useState<FullScreen | null>(null);
  const [doneAction, setDoneActionState] = useState<Sheets>(null);
  const [clockSetting, setClockSettingState] = useState<"morning" | "evening" | null>(null);
  const [paywallFacts, setPaywallFacts] = useState<PaywallFacts>(null);
  const [intent, setIntent] = useState<NavIntent | null>(null);

  const m = useRef<Latest>({
    full: null,
    doneAction: null,
    clockSetting: null,
    momentSeen: new Set(),
    letterOpened: false,
    purchasing: false,
    starting: false,
    replaySpent: false,
    user: userId,
    home,
    held: null,
  });

  const setFull = (next: FullScreen | null) => {
    m.current.full = next;
    setFullState(next);
  };
  const setDoneAction = (next: Sheets) => {
    m.current.doneAction = next;
    setDoneActionState(next);
  };
  const setClockSetting = (next: "morning" | "evening" | null) => {
    m.current.clockSetting = next;
    setClockSettingState(next);
  };
  const closeSheets = () => {
    setDoneAction(null);
    setClockSetting(null);
  };

  const pan = (to: RegionId) => {
    controller.snap();
    controller.go(to, { kind: "pan", ...Motion.camera.tabPan });
  };
  const here = () => controller.destination.get();
  const uid = userId ?? "";

  /** Every decision's facts (06 §4.3): from the query cache and the clock, now. */
  const readFacts = () => {
    const loop = readLoop(qc, userId);
    const profile = loop.profile;
    const events = qc.getQueryData<MilestoneEvent[]>(eventsQueryKey(uid));
    const status = loop.run?.status;
    const facts: NavFacts = {
      home: m.current.home,
      ready: loop.ready,
      eventsReady: events !== undefined,
      region: here(),
      full: m.current.full,
      sheetOpen: m.current.doneAction !== null || m.current.clockSetting !== null,
      view: loop.view,
      runStatus: status === "active" || status === "completed" ? status : null,
      entitlements: loop.entitlements,
      storeUnread: readEntitlements(qc).source === "unread",
      access: loop.access,
      key: loop.key,
      anchorKey: loop.run
        ? sequenceAnchor({
            view: loop.view,
            completions: loop.run.completions,
            everPurchased: loop.entitlements.everPurchased,
          })
        : null,
      softOfferSeen: !!profile?.softOfferSeenAt,
      firstSeenOn: keyOfStamp(profile?.paywallFirstSeenAt ?? null),
      launch: readStoreOffer(qc).launch,
      letterAsked: !!profile?.sealedLetterAskedAt,
    };
    return { ...facts, loop, events };
  };

  const openPaywall = (trigger: PaywallTrigger, internal = false) => {
    const f = readFacts();
    const plan = planPaywall(trigger, f, internal);
    if (!plan.open) return;
    if (userId && plan.stamp) {
      if ("soft" in plan.stamp) {
        stamp(qc, userId, { softOfferSeenAt: nowDate().toISOString() }, "soft_offer_seen_at");
      } else {
        stamp(qc, userId, { paywallFirstSeenAt: stampForKey(plan.stamp.firstSeenOn) }, "paywall_first_seen_at");
      }
    }
    // The facts the variant was picked on, before the stamp: the host re-reads the variant on them.
    setPaywallFacts({ firstSeenOn: f.firstSeenOn, key: f.key });
    setFull({ screen: "paywall", variant: plan.variant, presentation: plan.presentation, trigger });
    track("paywall_viewed", { trigger, variant: plan.variant });
  };

  /** What follows action 20, one step at a time. */
  const openEnding = () => {
    const f = readFacts();
    const run = f.loop.run;
    if (!f.home || !f.ready || !run || run.status !== "completed") return;
    // Unread events: never skip the moment on a guess. Today's button asks again.
    if (!f.events) {
      setFull(null);
      return;
    }
    const profile = f.loop.profile;
    const sealedAt = profile?.sealedLetterAt ?? null;
    const sealed =
      sealedAt !== null &&
      (!LETTER_WAITS_FOR_NEXT_END || (run.completedAt !== null && before(sealedAt, run.completedAt)));
    const step = programEndStep({
      momentSeen:
        m.current.momentSeen.has(run.id) ||
        !f.events.some((e) => e.type === "program_complete" && e.runId === run.id),
      letter: { sealed, opened: !!profile?.sealedLetterOpenedAt || m.current.letterOpened },
      entitlements: f.entitlements,
      completedIds: [...f.loop.history, run].filter((r) => r.status === "completed").map((r) => r.programId),
    });
    switch (step.step) {
      case "moment":
        setFull({ screen: "moment", runId: run.id });
        return;
      case "letter":
        setFull({ screen: "letterReturn" });
        return;
      case "pending":
        setFull(null);
        return;
      case "choose":
        setFull(null);
        if (here() !== "next") pan("next");
        return;
      case "upgrade":
        openPaywall("finished", true);
        return;
      case "start": {
        setFull(null);
        if (!userId || m.current.starting) return;
        m.current.starting = true;
        // A failed enrolment leaves the finished state; Today's button asks again.
        enrolProgram(qc, userId, { programId: step.programId })
          .then(() => {
            if (here() !== "today") pan("today");
          })
          .catch(() => track("program_start_failed", { programId: step.programId }))
          .finally(() => {
            m.current.starting = false;
          });
        return;
      }
    }
  };

  /** After the paywall or the letter: the ending when the run is complete, else Today. Never pulls a card. */
  const resume = () => {
    setFull(null);
    if (readFacts().loop.run?.status === "completed") openEnding();
    else if (here() !== "today") pan("today");
  };

  /** The latest `handleNotification`, for a held tap replayed from a cache event. */
  const handleRef = useRef<(type: NotificationType, action?: "didIt" | "notToday") => void>(() => undefined);

  const retryHeld = useRef<(() => void) | null>(null);

  /** Keeps one tap (the latest wins) until the facts allow it, or drops it after `HOLD_MS`. */
  const hold = (type: NotificationType, action?: "didIt" | "notToday") => {
    m.current.held?.();
    const retry = () => {
      if (planNotification(type, action, readFacts()) === "hold") return;
      release();
      handleRef.current(type, action);
    };
    const unsubscribe = qc.getQueryCache().subscribe(retry);
    const timer = setTimeout(() => release(), HOLD_MS);
    const release = () => {
      unsubscribe();
      clearTimeout(timer);
      if (m.current.held === release) m.current.held = null;
    };
    m.current.held = release;
    // The home scene arriving is not a cache event: the effect below asks again.
    retryHeld.current = retry;
  };

  const handleNotification = (type: NotificationType, action?: "didIt" | "notToday") => {
    const plan = planNotification(type, action, readFacts());
    if (plan === "drop") return;
    if (plan === "hold") {
      hold(type, action);
      return;
    }
    m.current.held?.();
    // The lab's tapNote closes every sheet first.
    closeSheets();
    if (plan.notToday) void actions.notToday("notification").catch(() => undefined);
    if (plan.go && here() !== "today") pan("today");
    if (plan.intent) setIntent({ kind: "didIt" });
    if (plan.paywall) openPaywall(plan.paywall);
    track("notification_opened", { type, action: action ?? "open" });
  };

  // Layout effects: a parent's run before any child's passive effect, so on the commit where home appears a
  // child's mount effect (S5's drain of a cold-start tap, the replay) already reads `home: true`. A caller must
  // not decide from its own layout effect, which runs before these.
  useLayoutEffect(() => {
    handleRef.current = handleNotification;
  });
  useLayoutEffect(() => {
    m.current.home = home;
    if (m.current.held) retryHeld.current?.();
  }, [home]);
  // The session marks and the replay belong to one user: a switch without a reload (a sign-in replacing a guest,
  // the dev door) starts the new user with none.
  useLayoutEffect(() => {
    if (m.current.user === userId) return;
    m.current.user = userId;
    m.current.momentSeen = new Set();
    m.current.letterOpened = false;
    m.current.replaySpent = false;
  }, [userId]);
  // A held tap's watch ends with the provider.
  useEffect(() => () => m.current.held?.(), []);

  // A refetched profile that does not have a held stamp yet gets it back (M6).
  useEffect(() => {
    if (!userId) return;
    const key = profileQueryKey(userId);
    const hash = hashKey(key);
    return qc.getQueryCache().subscribe((e) => {
      if (e.type !== "updated" || e.action.type !== "success" || e.query.queryHash !== hash) return;
      const row = e.query.state.data as ProfileRow | null | undefined;
      const next = heldStamps(row, heldByUser.get(userId));
      if (next !== row) qc.setQueryData(key, next);
    });
  }, [qc, userId]);

  /** The launch's one look at the milestone queue: the moment left unplayed, and older runs' events cleared. */
  const replay = () => {
    if (m.current.replaySpent) return;
    const f = readFacts();
    if (!f.home || !f.ready) return;
    const run = f.loop.run;
    const plan = planReplay({
      eventsReady: f.eventsReady,
      pending: f.events ?? [],
      full: f.full,
      run: run && (run.status === "active" || run.status === "completed") ? { id: run.id, status: run.status } : null,
    });
    if (plan === "wait") return;
    m.current.replaySpent = true;
    if (plan.acknowledge.length > 0) {
      acknowledgeEvents(plan.acknowledge)
        .then(() => qc.invalidateQueries({ queryKey: eventsQueryKey(uid) }))
        .catch(() => undefined);
    }
    if (plan.ending) openEnding();
  };

  // screen_viewed on each change of region and of full screen.
  const screen = full?.screen ?? controller.region;
  useEffect(() => {
    track("screen_viewed", { screen });
  }, [screen]);

  const nav: AppNav = {
    region: controller.region,
    full,
    goToday() {
      if (m.current.full) return;
      closeSheets();
      if (here() !== "today") pan("today");
    },
    goMe() {
      if (m.current.full) return;
      closeSheets();
      if (here() !== "profile") pan("profile");
    },
    openProgram() {
      if (m.current.full || here() !== "today") return;
      if (!readLoop(qc, userId).run) return;
      pan("board");
    },
    closeProgram() {
      if (here() !== "board") return;
      pan("today");
    },
    openPaywall: (trigger) => openPaywall(trigger),
    closePaywall() {
      const current = m.current.full;
      if (current?.screen !== "paywall") return;
      setFull(null);
      track("paywall_dismissed", { trigger: current.trigger, variant: current.variant });
    },
    purchased() {
      if (m.current.full?.screen !== "paywall" || m.current.purchasing) return;
      m.current.purchasing = true;
      // The listener delivers the new customer too: a failed refetch is not a failed purchase.
      void qc
        .refetchQueries({ queryKey: customerInfoQueryKey })
        .catch(() => undefined)
        .then(() => {
          if (afterPurchase({ letterAsked: readFacts().letterAsked }) === "letter") setFull({ screen: "letterWrite" });
          else resume();
        })
        .finally(() => {
          m.current.purchasing = false;
        });
    },
    closeLetter() {
      if (m.current.full?.screen !== "letterWrite") return;
      resume();
    },
    openEnding,
    openDoneAction(target) {
      if (m.current.full) return;
      setDoneAction(target);
    },
    openClockSetting(which) {
      if (m.current.full) return;
      setClockSetting(which);
    },
    handleNotification,
    intent,
    consumeIntent() {
      setIntent(null);
    },
  };

  const internal: NavInternal = {
    doneAction,
    clockSetting,
    closeDoneAction: () => setDoneAction(null),
    closeClockSetting: () => setClockSetting(null),
    paywallFacts,
    momentSeen(runId) {
      m.current.momentSeen.add(runId);
    },
    letterOpened() {
      m.current.letterOpened = true;
    },
    force(next) {
      if (next?.screen === "paywall") {
        const f = readFacts();
        setPaywallFacts({ firstSeenOn: f.firstSeenOn, key: f.key });
      }
      setFull(next);
    },
    goNext() {
      if (m.current.full || here() === "next") return;
      pan("next");
    },
    replay,
  };

  return <NavCtx value={{ nav, internal }}>{children}</NavCtx>;
}

/**
 * Mounted once inside the provider, always. It keeps the loop's queries and the
 * events query live for the nav's facts (the stub regions read none), and plays
 * a program moment left unplayed at launch (06 §4.3) once the home scene is
 * ready and the events query has succeeded. Keep it mounted after S1 lands:
 * `readLoop` is ready only while something observes the days and swaps
 * queries (they are collected five minutes after the last observer goes).
 */
export function MilestoneReplay({ home }: { home: boolean }) {
  const { userId } = useAuth();
  const internal = useNavInternal();
  const loop = useLoop();
  const events = useQuery({ ...eventsQuery(userId), enabled: !!userId && home });
  const ready = home && loop.status === "ready" && events.isSuccess;
  useEffect(() => {
    if (ready) internal.replay();
  });
  return null;
}
