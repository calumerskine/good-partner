import { createContext, use, useState, type ReactNode } from "react";
import type { RegionId, StageController } from "@/components/stage/stage";
import { Motion } from "@/constants/motion";
import type { DayKey } from "@/types/domain";
import type { NotificationType, PaywallTrigger, PaywallVariant } from "@/utils/loop/types";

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
  void home;
  const [full, setFull] = useState<FullScreen | null>(null);
  const [doneAction, setDoneAction] = useState<{ runId: string; slot: number } | null>(null);
  const [clockSetting, setClockSetting] = useState<"morning" | "evening" | null>(null);
  const [intent, setIntent] = useState<NavIntent | null>(null);

  const pan = (to: RegionId) => {
    controller.snap();
    controller.go(to, { kind: "pan", ...Motion.camera.tabPan });
  };
  const here = () => controller.destination.get();

  const nav: AppNav = {
    region: controller.region,
    full,
    goToday() {
      if (full) return;
      setDoneAction(null);
      setClockSetting(null);
      if (here() !== "today") pan("today");
    },
    goMe() {
      if (full) return;
      setDoneAction(null);
      setClockSetting(null);
      if (here() !== "profile") pan("profile");
    },
    openProgram() {
      if (full || here() !== "today") return;
      pan("board");
    },
    closeProgram() {
      if (here() !== "board") return;
      pan("today");
    },
    openPaywall(trigger) {
      setFull({ screen: "paywall", variant: "standard", presentation: "full", trigger });
    },
    closePaywall() {
      if (full?.screen !== "paywall") return;
      setFull(null);
    },
    purchased() {
      if (full?.screen !== "paywall") return;
      setFull({ screen: "letterWrite" });
    },
    closeLetter() {
      if (full?.screen !== "letterWrite") return;
      setFull(null);
    },
    openEnding() {},
    openDoneAction(target) {
      if (full) return;
      setDoneAction(target);
    },
    openClockSetting(which) {
      if (full) return;
      setClockSetting(which);
    },
    handleNotification() {},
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
    paywallFacts: null,
    momentSeen() {},
    letterOpened() {},
    force: setFull,
    goNext() {
      if (full || here() === "next") return;
      pan("next");
    },
  };

  return <NavCtx value={{ nav, internal }}>{children}</NavCtx>;
}

/** Plays a program moment left unplayed at launch (06 §4.3). Mounted once inside the provider. */
export function MilestoneReplay() {
  return null;
}
