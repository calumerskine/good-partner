import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { BackHandler, View } from "react-native";
import type { Session } from "@supabase/supabase-js";
import {
  StepHudProvider,
  useStepHudHost,
  type StepHudHost,
} from "@/components/onboarding/step-hud";
import { Wizard } from "@/components/onboarding/wizard";
import { Region } from "@/components/stage/region";
import type { StageController, StageHud } from "@/components/stage/stage";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Link } from "@/components/ui/link";
import { OnNavyProvider } from "@/components/ui/navy";
import { QuizBar } from "@/components/ui/quiz-bar";
import { useChrome } from "@/hooks/use-app-config";
import type { AppDimension } from "@/utils/sanity/types/app-config";

/**
 * The onboarding HUD: the active step's top row and footer, drawn outside the
 * camera so they stay still while the step under them changes, and the night
 * ground the step asks for. Shared by the scene and the capture gallery, so
 * both draw a step the same way.
 */
export function useOnboardingHud(controller: StageController): {
  host: StepHudHost;
  hud: Pick<StageHud, "top" | "footer">;
} {
  const chrome = useChrome();
  const host = useStepHudHost();
  const step = host.hud;
  const night = step?.night ?? false;
  const showBack = step?.showBack ?? false;

  // The ground follows the step: navy on welcome, paper everywhere else. A
  // cut, like every move in this build (`night-exit` is a later task). The
  // ref keeps a fresh `controller` object per render from re-setting it.
  const groundRef = useRef<boolean | null>(null);
  useLayoutEffect(() => {
    if (groundRef.current === night) return;
    groundRef.current = night;
    controller.setNight(night);
  }, [night, controller]);

  // Android's hardware back runs the same handler as the icon, and only when
  // the icon is showing (not during a commit, not on the first step). With no
  // step up (the camera is on Today) it falls through to the home scene.
  const back = host.back;
  useEffect(() => {
    if (!showBack) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      back();
      return true;
    });
    return () => sub.remove();
  }, [showBack, back]);

  const top =
    step && (step.showBack || step.showBar) ? (
      <View className="min-h-[44px] flex-row items-center gap-[14px] px-[20px] pb-[4px] pt-[16px]">
        {step.showBack ? (
          <IconButton
            name="back"
            onPress={() => {
              controller.snap();
              back();
            }}
            accessibilityLabel={chrome.backCta}
            onNavy={night}
          />
        ) : null}
        {step.showBar ? <QuizBar progress={host.progress} /> : null}
      </View>
    ) : undefined;

  const footer = step?.footer ? (
    <OnNavyProvider value={night}>
      <Button
        variant="filled"
        intent="primary"
        dimmed={step.footer.state === "dimmed"}
        loading={step.footer.state === "loading"}
        haptic={step.footer.haptic ?? "tap"}
        onPress={() => {
          controller.snap();
          step.footer?.onPress();
        }}
      >
        {step.footer.label}
      </Button>
      {step.footer.link ? (
        <Link onPress={step.footer.link.onPress} className="pt-[6px]">
          {step.footer.link.label}
        </Link>
      ) : null}
    </OnNavyProvider>
  ) : undefined;

  return { host, hud: { top, footer } };
}

type OnboardingSceneProps = {
  controller: StageController;
  dimensions: AppDimension[];
  session: Session | null;
  onComplete: () => void;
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
}: OnboardingSceneProps): { hud: StageHud; regions: ReactNode } {
  const { host, hud } = useOnboardingHud(controller);
  return {
    hud,
    regions: (
      <StepHudProvider host={host}>
        <Region id="wizard">
          <Wizard dimensions={dimensions} session={session} onComplete={onComplete} />
        </Region>
      </StepHudProvider>
    ),
  };
}
