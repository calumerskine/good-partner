import type { ReactNode } from "react";
import {
  useCelebrationHost,
  type CelebrationCapture,
} from "@/components/celebrations/celebration-host";
import type { CaptureWrite } from "@/components/dev/capture-write";
import { PaywallScreen } from "@/components/paywall/paywall-screen";
import { BoardRegion } from "@/components/scenes/home/board-region";
import {
  NextProgramRegion,
  usePrefetchNextProgram,
  type NextProgramCapture,
} from "@/components/scenes/home/next-program-region";
import { ProfileRegion } from "@/components/scenes/home/profile-region";
import {
  useTodayController,
  type TodayController,
} from "@/components/scenes/home/today-controller";
import { TodayRegion } from "@/components/scenes/home/today-region";
import { Sheet } from "@/components/sheet";
import { Region } from "@/components/stage/region";
import type { StageController, StageHud } from "@/components/stage/stage";
import { TabBar } from "@/components/tab-bar";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { InlineNotice } from "@/components/ui/inline-notice";
import { KeptDaySheet } from "@/components/ui/kept-day-sheet";
import { Motion } from "@/constants/motion";
import { useChrome } from "@/hooks/use-app-config";
import { fill } from "@/utils/fill";

type HomeSceneProps = {
  controller: StageController;
  /** Past the free week without the entitlement: the paywall gate covers the table. */
  locked: boolean;
  /** Only from inside the gate, when the store has nothing to sell. */
  onBypassPaywall: () => void;
  /** Today's "Finish the quiz": back to the wizard's first question. */
  onFinishQuiz: () => void;
  /** The UI capture gallery only: Today with its sheet open or a failed write,
   *  or a celebration on the table. */
  capture?: {
    keptDay?: number;
    writeFailed?: boolean;
    write?: CaptureWrite;
    celebration?: CelebrationCapture;
    next?: NextProgramCapture;
  };
};

/**
 * Today's HUD footer: the notice of a failed write or retry above the one
 * button, the first run's line beneath it. A HUD press ends any camera move
 * first, as every HUD press does.
 */
function TodayFooter({
  today,
  footer,
  stage,
}: {
  today: TodayController;
  footer: NonNullable<TodayController["footer"]>;
  stage: StageController;
}) {
  return (
    <>
      {today.notice ? <InlineNotice message={today.notice} /> : null}
      <Button
        variant="filled"
        intent={today.footerIntent}
        loading={footer.state === "loading"}
        dimmed={footer.state === "dimmed"}
        haptic={footer.haptic ?? "tap"}
        onPress={() => {
          stage.snap();
          footer.onPress();
        }}
      >
        {footer.label}
      </Button>
      {today.caption ? (
        <ThemedText
          type="caption"
          className="text-center text-content-muted dark:text-content-muted-dark"
        >
          {today.caption}
        </ThemedText>
      ) : null}
    </>
  );
}

/**
 * The signed-in table: Today, the board below it, Profile to its right.
 *
 * A scene, not a stage: the app has one `Stage` for its whole life, and each
 * scene hands it two things — its HUD and overlay (here the tab bar, Today's
 * footer button and kept-day sheet, a celebration's Continue, or the paywall)
 * and its regions. The scene owns the state that decides the HUD — Today's
 * controller and the celebrations' director included — and the regions draw
 * only what the camera sees.
 */
export function useHomeScene({
  controller,
  locked,
  onBypassPaywall,
  onFinishQuiz,
  capture,
}: HomeSceneProps): { hud: StageHud; regions: ReactNode; today: TodayController } {
  const chrome = useChrome();
  const today = useTodayController({
    region: controller.region,
    stage: controller,
    onFinishQuiz,
    // "Choose your next program": up to the next-program screen, above Today.
    onChooseNext: () => controller.go("next", { kind: "pan", ...Motion.camera.tabPan }),
    capture,
  });
  // The director: celebrations as end states on the table, started from the
  // row Today's write returns (or, at launch, a queue left unfinished).
  const celebration = useCelebrationHost({
    controller,
    today,
    locked,
    // Only a gallery scenario's celebration: Today's own scenarios never
    // start one, nor read the seeded queue for a recovery.
    capture: capture ? (capture.celebration ?? {}) : undefined,
  });
  const tab = controller.region === "profile" ? "profile" : "today";
  // The finished program's footer leads up to the next-program screen: have
  // its data in before the camera gets there.
  usePrefetchNextProgram(today.kind === "program-complete");

  // The gate is the paywall as it always was: nothing beneath it, no tab bar.
  // It blocks every region at once rather than sitting on Today.
  if (locked) {
    return {
      hud: { overlay: <PaywallScreen source="gate" onDismiss={onBypassPaywall} /> },
      regions: null,
      today,
    };
  }

  const regions = (
    <>
      <Region id="today">
        <TodayRegion today={today} celebration={celebration.today} />
      </Region>
      <Region id="board">
        <BoardRegion today={today} celebration={celebration.board} />
      </Region>
      <Region id="profile">
        <ProfileRegion onFinishQuiz={onFinishQuiz} finale={celebration.finale} />
      </Region>
      <Region id="next">
        <NextProgramRegion
          // Back, the empty state, or a started program: down to Today.
          onDone={() => controller.go("today", { kind: "pan", ...Motion.camera.tabPan })}
          capture={capture?.next}
        />
      </Region>
    </>
  );

  // A celebration (or the week-one paywall after one) has the HUD: its own
  // Continue, no tab bar — it is modal, and nothing beneath it is live.
  if (celebration.hud) return { hud: celebration.hud, regions, today };

  // Today's footer stays for a move away from Today, stepping aside as it goes.
  const onToday = controller.region === "today" || controller.leaving === "today";
  const footer = onToday ? today.footer : null;
  // The next-program screen has no tab bar: its way out is its back icon. On
  // the pan up the bar drops away under Today's footer as it steps aside
  // (`tabsAway`), and is unmounted once the camera lands; on the way back down
  // it rises again (`Stage`).
  const tabsAway = controller.region === "next" && controller.leaving !== null;
  const tabsHidden = controller.region === "next" && controller.leaving === null;

  return {
    hud: {
      footer: footer ? <TodayFooter today={today} footer={footer} stage={controller} /> : undefined,
      footerRegion: "today",
      tabsAway,
      tabs: tabsHidden ? undefined : (
        <TabBar
          active={tab}
          // Today ↔ Profile is a 460 ms pan with a 4% pull-out (spec §9). A tab
          // pressed mid-pan ends that pan first, then starts its own.
          onChange={(t) => {
            controller.snap();
            controller.go(t, { kind: "pan", ...Motion.camera.tabPan });
          }}
          labels={{ today: chrome.todayTab, profile: chrome.profileTab }}
        />
      ),
      // Outside the camera: the sheet does not move with the table under it.
      overlay: (
        <Sheet
          open={today.keptSheet !== null}
          onClose={today.closeKept}
          accessibilityLabel={fill(today.copy.historyRowLabel, { day: today.keptDay ?? 0 })}
        >
          {today.keptSheet ? <KeptDaySheet {...today.keptSheet} /> : null}
        </Sheet>
      ),
    },
    regions,
    today,
  };
}
