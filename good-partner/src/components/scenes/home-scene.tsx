import { useEffect, useEffectEvent, type ReactNode } from "react";
import { BackHandler } from "react-native";
import { RegionSheetProbe } from "@/components/dev/region-sheet-probe";
import { NextProgramRegion } from "@/components/ending/next-program-region";
import { ClockSettingSheet } from "@/components/me/clock-setting-sheet";
import { MeRegion } from "@/components/me/me-region";
import { NotificationsHost } from "@/components/notifications/notifications-host";
import { SoftOfferHost } from "@/components/paywall/soft-offer-host";
import { DoneActionSheet } from "@/components/program/done-action-sheet";
import { ProgramRegion } from "@/components/program/program-region";
import { FullScreenHost } from "@/components/shell/full-screen-host";
import { useAppNav, useNavInternal } from "@/components/shell/nav";
import { planBack } from "@/components/shell/nav-rules";
import { Region } from "@/components/stage/region";
import type { StageController, StageHud } from "@/components/stage/stage";
import { TabBar } from "@/components/tab-bar";
import { TodayRegion } from "@/components/today/today-region";
import { useCopy } from "@/hooks/use-copy";

/**
 * The signed-in table: Today, the program screen below it, Me to its right,
 * the next program above. A scene, not a stage: it hands the one stage its HUD
 * (the tab bar) and overlay (the notification and soft-offer hosts, the two
 * shell sheets, the full-screen host) and its regions. Each region draws its
 * own top row and footer. The HUD's parts read the nav themselves: they render
 * inside `NavProvider`, which this hook is called above.
 */
export function useHomeScene(o: {
  controller: StageController;
  fresh: boolean;
  onArrived(): void;
}): { hud: StageHud; regions: ReactNode } {
  const { controller } = o;
  const onNext = controller.region === "next";
  // The bar drops away as the pan up starts, and goes once the camera has landed.
  const tabs = onNext && controller.leaving === null ? undefined : <HomeTabs />;

  const hud: StageHud = {
    tabs,
    tabsAway: onNext,
    overlay: (
      <>
        <HomeBack />
        <NotificationsHost />
        <SoftOfferHost />
        <ShellSheets />
        <FullScreenHost />
      </>
    ),
  };

  const regions = (
    <>
      <Region id="today">
        <TodayRegion fresh={o.fresh} onArrived={o.onArrived} />
        {__DEV__ ? <RegionSheetProbe id="today" /> : null}
      </Region>
      <Region id="board">
        <ProgramRegion />
        {__DEV__ ? <RegionSheetProbe id="board" /> : null}
      </Region>
      <Region id="profile">
        <MeRegion />
        {__DEV__ ? <RegionSheetProbe id="profile" /> : null}
      </Region>
      <Region id="next">
        <NextProgramRegion />
      </Region>
    </>
  );

  return { hud, regions };
}

/** The tab bar. On `board` the Today tab is the active one and pressing it pans back. */
function HomeTabs() {
  const nav = useAppNav();
  const chrome = useCopy().chrome;
  return (
    <TabBar
      active={nav.region === "profile" ? "profile" : "today"}
      onChange={(t) => (t === "today" ? nav.goToday() : nav.goMe())}
      labels={{ today: chrome.todayTabLabel, profile: chrome.profileTabLabel }}
    />
  );
}

/**
 * Android's back for the four home regions, one handler (Rulings §0.2): `board`
 * closes the program, `next` and `profile` go to Today, `today` lets the system
 * act. A full screen and an open sheet register later and win.
 */
function HomeBack() {
  const nav = useAppNav();
  const plan = planBack({ region: nav.region });
  const onBack = useEffectEvent(() => {
    if (plan === "closeProgram") nav.closeProgram();
    else nav.goToday();
  });
  const handles = plan !== "system";
  useEffect(() => {
    if (!handles) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [handles]);
  return null;
}

/** The two sheets Today, the program screen and Me share, mounted once in the overlay. */
function ShellSheets() {
  const internal = useNavInternal();
  return (
    <>
      <DoneActionSheet target={internal.doneAction} onClose={internal.closeDoneAction} />
      <ClockSettingSheet which={internal.clockSetting} onClose={internal.closeClockSetting} />
    </>
  );
}
