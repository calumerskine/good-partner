import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { BackHandler, View } from "react-native";
import type { Session } from "@supabase/supabase-js";
import {
  StepHudProvider,
  useHostTray,
  useStepHudHost,
  type StepHudHost,
  type TrayStore,
} from "@/components/onboarding/step-hud";
import { Wizard } from "@/components/onboarding/wizard";
import { useCarrySnap } from "@/components/stage/carry";
import { Region } from "@/components/stage/region";
import type { StageController, StageHud } from "@/components/stage/stage";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Link } from "@/components/ui/link";
import { OnNavyProvider } from "@/components/ui/navy";
import { Tray } from "@/components/ui/tray";
import { acceptsPress } from "@/components/onboarding/hud-guard";
import { Copy } from "@/constants/copy";
import { Motion } from "@/constants/motion";
import { useChrome } from "@/hooks/use-app-config";
import { useOnboardingFlow } from "@/hooks/use-onboarding-steps";
import { fill } from "@/utils/fill";
import type { AppDimension } from "@/utils/sanity/types/app-config";

/**
 * The onboarding HUD: the active step's top row and footer, drawn outside the
 * camera so they stay still while the step under them changes, and the night
 * ground the step asks for. Shared by the scene and the capture gallery, so
 * both draw a step the same way. `dimensions` are the tray's sockets, in
 * config order.
 */
export function useOnboardingHud(
  controller: StageController,
  dimensions: AppDimension[],
): {
  host: StepHudHost;
  hud: Pick<StageHud, "top" | "footer">;
} {
  const chrome = useChrome();
  const quizCopy = useOnboardingFlow().data?.quizMessages;
  const host = useStepHudHost();
  const step = host.hud;
  const night = step?.night ?? false;
  const showBack = step?.showBack ?? false;

  // The ground follows the step: navy on welcome, paper everywhere else.
  // Leaving welcome turns the lights up over `duration.slow` (`night-exit`),
  // and going back to it turns them down (`night-return`); the first step
  // lands on its ground at once. Reduce Motion: Snap (`setNight`). The ref
  // keeps a fresh `controller` object per render from re-setting it.
  const groundRef = useRef<boolean | null>(null);
  // Nothing to decide until a step has published: the HUD's empty first frame
  // would otherwise count as a paper step and fade welcome in from paper.
  const decided = step !== null;
  useLayoutEffect(() => {
    if (!decided || groundRef.current === night) return;
    const first = groundRef.current === null;
    groundRef.current = night;
    controller.setNight(night, first ? 0 : Motion.duration.slow);
  }, [decided, night, controller]);

  // The HUD outlives the step under it, so each new step's HUD ignores
  // presses for `Motion.delay.stepGuard`: the second tap of a double tap would
  // otherwise land on the next step's footer and skip it — on the trial, it
  // would commit the bridge unseen. Keyed on the step instance, so a step
  // updating its own HUD (Continue going ready) does not re-arm it.
  const owner = step?.owner ?? null;
  const armedAt = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (owner !== null) armedAt.current = Date.now();
  }, [owner]);
  const live = () => acceptsPress(Date.now(), armedAt.current, Motion.delay.stepGuard);

  // Android's hardware back runs the same handler as the icon, and only when
  // the icon is showing (not during a commit, not on the first step) and the
  // camera is on the wizard: its region can stay mounted under Today for a
  // render. Otherwise it falls through to the home scene. A step that
  // publishes its own `onBack` (going back inside the step) is asked first.
  const back = step?.onBack ?? host.back;
  const onWizard = controller.region === "wizard";
  useEffect(() => {
    if (!showBack || !onWizard) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (acceptsPress(Date.now(), armedAt.current, Motion.delay.stepGuard)) back();
      return true;
    });
    return () => sub.remove();
  }, [showBack, onWizard, back]);

  // Every step on the paper table keeps the row's room, back icon or not: a
  // step that hides its icon while busy (the bridge committing, sign-up
  // pending) or never shows one (the scores) would otherwise shrink the HUD,
  // and every step's content would jump up under it. Welcome, the night, has
  // no row. 64 = the padding and the 44px icon.
  const top =
    step && !step.night ? (
      <SnapsCarries className="min-h-[64px] flex-row items-center gap-[14px] px-[20px] pb-[4px] pt-[16px]">
        {step.showBack ? (
          <IconButton
            name="back"
            onPress={() => {
              if (!live()) return;
              controller.snap();
              back();
            }}
            accessibilityLabel={chrome.backCta}
            onNavy={night}
          />
        ) : null}
        {step.showTray || step.trayLeaves ? (
          <HudTray
            store={host.tray}
            dimensions={dimensions}
            leaving={step.trayLeaves === true}
            a11yTemplate={quizCopy?.trayA11y ?? Copy.quiz.trayA11y}
          />
        ) : null}
      </SnapsCarries>
    ) : undefined;

  const footer = step?.footer ? (
    <OnNavyProvider value={night}>
      {/* The stage footer's own gap, kept inside the touch wrapper. */}
      <SnapsCarries className="gap-[8px]">
        <Button
          variant="filled"
          intent="primary"
          dimmed={step.footer.state === "dimmed"}
          loading={step.footer.state === "loading"}
          haptic={step.footer.haptic ?? "tap"}
          onPress={() => {
            if (!live()) return;
            controller.snap();
            step.footer?.onPress();
          }}
        >
          {step.footer.label}
        </Button>
        {step.footer.link ? (
          <Link
            onPress={() => {
              if (live()) step.footer?.link?.onPress();
            }}
            className="pt-[6px]"
          >
            {step.footer.link.label}
          </Link>
        ) : null}
      </SnapsCarries>
    </OnNavyProvider>
  ) : undefined;

  return { host, hud: { top, footer } };
}

/**
 * A row of the HUD that obeys the input rule (§6): a touch-down on it snaps
 * every carry in the air — a round's token lands in its socket at once —
 * before the press acts. Drawn by the stage, inside its carry provider.
 */
function SnapsCarries({ className, children }: { className: string; children: ReactNode }) {
  const snap = useCarrySnap();
  return (
    <View className={className} onTouchStart={snap}>
      {children}
    </View>
  );
}

/**
 * The tray, subscribed to what the wizard writes (`useHostTray`): a write
 * re-renders this and nothing else on the scene.
 */
function HudTray({
  store,
  dimensions,
  leaving,
  a11yTemplate,
}: {
  store: TrayStore;
  dimensions: AppDimension[];
  leaving: boolean;
  /** "{done} of 6 rounds done". */
  a11yTemplate: string;
}) {
  const tray = useHostTray(store);
  return (
    <Tray
      tray={tray}
      dimensions={dimensions}
      leaving={leaving}
      a11yLabel={fill(a11yTemplate, { done: tray.filled })}
    />
  );
}

type OnboardingSceneProps = {
  controller: StageController;
  dimensions: AppDimension[];
  session: Session | null;
  onComplete: () => void;
  /** Bumped by Today's "Finish the quiz": a fresh wizard on the first question. */
  restart?: number;
};

/**
 * The onboarding table: the wizard's region, one screen left of Today on the
 * app's one stage, so the bridge → Today hand-off is a camera move (spec §9).
 * The step under the camera reports its HUD (`useStepHud`); this scene draws
 * it in the stage's top row and footer.
 */
export function useOnboardingScene({
  controller,
  dimensions,
  session,
  onComplete,
  restart = 0,
}: OnboardingSceneProps): { hud: StageHud; regions: ReactNode } {
  const { host, hud } = useOnboardingHud(controller, dimensions);
  return {
    hud,
    regions: (
      <StepHudProvider host={host}>
        <Region id="wizard">
          <Wizard
            // A restart is a new wizard: its trail and answers start over.
            key={restart}
            dimensions={dimensions}
            session={session}
            onComplete={onComplete}
            startAtFirstQuestion={restart > 0}
          />
        </Region>
      </StepHudProvider>
    ),
  };
}
