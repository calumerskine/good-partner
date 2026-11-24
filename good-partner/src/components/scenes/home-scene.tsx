import type { ReactNode } from "react";
import { PaywallScreen } from "@/components/paywall/paywall-screen";
import { BoardRegion } from "@/components/scenes/home/board-region";
import { ProfileRegion } from "@/components/scenes/home/profile-region";
import { TodayRegion } from "@/components/scenes/home/today-region";
import { Region } from "@/components/stage/region";
import type { StageController, StageHud } from "@/components/stage/stage";
import { TabBar } from "@/components/tab-bar";
import { Motion } from "@/constants/motion";
import { useChrome } from "@/hooks/use-app-config";

type HomeSceneProps = {
  controller: StageController;
  /** Past the free week without the entitlement: the paywall gate covers the table. */
  locked: boolean;
  /** Only from inside the gate, when the store has nothing to sell. */
  onBypassPaywall: () => void;
};

/**
 * The signed-in table: Today, the board below it, Profile to its right.
 *
 * A scene, not a stage: the app has one `Stage` for its whole life, and each
 * scene hands it two things — its HUD and overlay (here the tab bar, or the
 * paywall gate) and its regions. The scene owns the state that decides the
 * HUD; the regions draw only what the camera sees.
 */
export function useHomeScene({
  controller,
  locked,
  onBypassPaywall,
}: HomeSceneProps): { hud: StageHud; regions: ReactNode } {
  const chrome = useChrome();
  const tab = controller.region === "profile" ? "profile" : "today";

  // The gate is the paywall as it always was: nothing beneath it, no tab bar.
  // It blocks every region at once rather than sitting on Today.
  if (locked) {
    return {
      hud: { overlay: <PaywallScreen source="gate" onDismiss={onBypassPaywall} /> },
      regions: null,
    };
  }

  return {
    hud: {
      tabs: (
        <TabBar
          active={tab}
          // Today ↔ Profile is a 460 ms pan with a 4% pull-out (spec §9); a cut
          // until the camera animates behind `go`.
          onChange={(t) => {
            controller.snap();
            controller.go(t, { kind: "pan", ...Motion.camera.tabPan });
          }}
          labels={{ today: chrome.todayTab, profile: chrome.profileTab }}
        />
      ),
    },
    regions: (
      <>
        <Region id="today">
          <TodayRegion />
        </Region>
        <Region id="board">
          <BoardRegion />
        </Region>
        <Region id="profile">
          <ProfileRegion />
        </Region>
      </>
    ),
  };
}
