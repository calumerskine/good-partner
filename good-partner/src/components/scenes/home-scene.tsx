import { useEffect, useEffectEvent, useState, type ReactNode } from "react";
import { BackHandler } from "react-native";
import {
  useCelebrationHost,
  type CelebrationCapture,
} from "@/components/celebrations/celebration-host";
import type { CaptureWrite } from "@/components/dev/capture-write";
import { PaywallScreen } from "@/components/paywall/paywall-screen";
import { CheckInCover, CheckInFooter, useCheckIn } from "@/components/scenes/check-in";
import { BoardBack } from "@/components/scenes/home/board-back";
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
import { Button } from "@/components/ui/button";
import { InlineNotice } from "@/components/ui/inline-notice";
import { ExtraWhy } from "@/components/ui/extra-card";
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
 * Today's HUD footer for the states without a card: the notice of a failed
 * retry above the one button. The day's write button is not here — it sits
 * under the card, in the region, so it travels with the table instead of
 * fading out and back in on every tab move. A HUD press ends any camera move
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
  // Whether a celebration has the table, for Today's `busy`. The host below is
  // built from Today's controller, so its answer comes back through state:
  // set during render, it re-renders at once, before anything is drawn.
  const [celebrating, setCelebrating] = useState(false);
  const today = useTodayController({
    region: controller.region,
    stage: controller,
    celebrating,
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
  const celebrationUp = celebration.hud !== null;
  if (celebrationUp !== celebrating) setCelebrating(celebrationUp);
  // The weekly check-in (spec §6.7): it plays in the region it was started
  // from, and has the HUD while it is up.
  const checkIn = useCheckIn({ today });
  // On the board the Today tab stays selected: the board is Today's, below it.
  const tab = controller.region === "profile" ? "profile" : "today";
  // The finished program's footer leads up to the next-program screen: have
  // its data in before the camera gets there.
  usePrefetchNextProgram(today.kind === "program-complete");

  // Back to Today from the board — the HUD's back icon, the Today tab, Android's
  // back — is the pan down played upward: `camera.tabPan`. A HUD press ends any
  // camera move first.
  const panUp = () => {
    controller.snap();
    controller.go("today", { kind: "pan", ...Motion.camera.tabPan });
  };
  // Android's back, only while a check-in is up or the board is the region,
  // and nothing is over it (a celebration is modal; an open sheet takes the
  // press first). A check-in's leaves it without saving, as its back icon does.
  const checkingIn = checkIn.active !== null;
  const backable =
    !locked && !celebrationUp && (checkingIn || controller.region === "board");
  const hardwareBack = useEffectEvent(() => {
    if (checkIn.active) {
      controller.snap();
      checkIn.back();
    } else {
      panUp();
    }
  });
  useEffect(() => {
    if (!backable) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      hardwareBack();
      return true;
    });
    return () => sub.remove();
  }, [backable]);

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
        <CheckInCover flow={checkIn} region="today">
          <TodayRegion
            today={today}
            celebration={celebration.today}
            onCheckIn={(offer) => checkIn.start("today", offer)}
          />
        </CheckInCover>
      </Region>
      <Region id="board">
        <CheckInCover flow={checkIn} region="board">
          <BoardRegion
            today={today}
            celebration={celebration.board}
            onCheckIn={(offer) => checkIn.start("board", offer)}
          />
        </CheckInCover>
      </Region>
      <Region id="profile">
        <CheckInCover flow={checkIn} region="profile">
          <ProfileRegion
            onFinishQuiz={onFinishQuiz}
            finale={celebration.finale}
            checkIn={
              today.checkIn.week4
                ? {
                    offer: today.checkIn.week4,
                    dimensionName: today.board.dimensionName(today.checkIn.week4.dimension),
                    copy: today.copy.checkIn,
                    disabled: today.busy,
                    onPress: (offer) => checkIn.start("profile", offer),
                  }
                : null
            }
          />
        </CheckInCover>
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

  // Outside the camera: the sheets do not move with the table under them.
  // The kept day's, and the extra card's why (spec §6.5).
  const overlay = (
    <>
      <Sheet
        open={today.keptSheet !== null}
        onClose={today.closeKept}
        accessibilityLabel={fill(today.copy.historyRowLabel, { day: today.keptDay ?? 0 })}
        field={today.lineEditing}
        locked={today.lineSaving}
      >
        {today.keptSheet ? <KeptDaySheet {...today.keptSheet} /> : null}
      </Sheet>
      <Sheet
        open={today.extraSheet !== null}
        onClose={today.closeExtra}
        accessibilityLabel={today.extraSheet?.title ?? ""}
      >
        {today.extraSheet ? <ExtraWhy {...today.extraSheet} /> : null}
      </Sheet>
    </>
  );

  // A check-in has the HUD while it is up: the back icon over its region,
  // which leaves it without saving, and its footer. No tab bar: the way out is
  // the back icon, as on the quiz.
  if (checkIn.active) {
    const at = checkIn.active.region;
    return {
      hud: {
        top: (
          <BoardBack
            stage={controller}
            region={at}
            accessibilityLabel={chrome.backCta}
            onPress={() => {
              controller.snap();
              checkIn.back();
            }}
          />
        ),
        topFloats: true,
        footer: <CheckInFooter flow={checkIn} continueLabel={chrome.continueCta} />,
        footerRegion: at,
        overlay,
      },
      regions,
      today,
    };
  }

  // Today's footer stays for a move away from Today, stepping aside as it goes.
  // The board has none.
  // The day's write button is the region's (under the card), never the HUD's.
  const onToday = controller.region === "today" || controller.leaving === "today";
  const writing = today.kind === "first-run" || today.kind === "active";
  const footer = onToday && !writing ? today.footer : null;
  // The next-program screen has no tab bar: its way out is its back icon. On
  // the pan up the bar drops away under Today's footer as it steps aside
  // (`tabsAway`), and is unmounted once the camera lands; on the way back down
  // it rises again (`Stage`).
  const tabsAway = controller.region === "next" && controller.leaving !== null;
  const tabsHidden = controller.region === "next" && controller.leaving === null;
  // The board's back icon: there for a move onto or off the board, fading in
  // as the move lands and out as the move back starts.
  const boardInView = controller.region === "board" || controller.leaving === "board";

  return {
    hud: {
      top: boardInView ? (
        <BoardBack stage={controller} accessibilityLabel={chrome.backCta} onPress={panUp} />
      ) : undefined,
      topFloats: true,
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
      overlay,
    },
    regions,
    today,
  };
}
