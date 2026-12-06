import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { BackHandler } from "react-native";
import { acceptsPress } from "@/components/onboarding/hud-guard";
import { HudFooter, HudTop } from "@/components/onboarding/onboarding-hud";
import { useHandsFree } from "@/components/onboarding/use-hands-free";
import { useOnboardingFlow } from "@/components/onboarding/use-onboarding-flow";
import { Wizard, type OnboardingPreview, type StepProps } from "@/components/onboarding/wizard";
import { footLinkTone, hudFor, maxYearsOf, type Ctx, type CtaKey } from "@/components/onboarding/flow";
import { Region } from "@/components/stage/region";
import type { StageController, StageHud } from "@/components/stage/stage";
import { Motion } from "@/constants/motion";
import { useAppConfig } from "@/hooks/use-app-config";
import { useCopy } from "@/hooks/use-copy";
import { useOnboardingContent } from "@/hooks/use-onboarding-content";
import { usePrograms } from "@/hooks/use-programs";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { fill } from "@/utils/fill";
import { haptics } from "@/utils/haptics";
import { onboardingSteps } from "@/utils/loop/onboarding-steps";

export type { OnboardingPreview } from "@/components/onboarding/wizard";

/**
 * S3a's onboarding scene (09 §4.2): the HUD (top row and footer, derived from
 * the flow by `hudFor`, drawn outside the camera so it stays still while the
 * step under it changes), the night ground on Welcome, one Back for the icon
 * and Android, and the `wizard` region. `preview` is the gallery's: no SQLite,
 * no network, the analysis as given. F4's call site passes none.
 *
 * Called on both scenes (the stage holds both): the ground and Android's back
 * are touched only while the camera is on the wizard.
 */
export function useOnboardingScene(o: {
  controller: StageController;
  onComplete(): void;
  preview?: OnboardingPreview;
}): { hud: StageHud; regions: ReactNode } {
  const { controller, onComplete } = o;
  const preview = o.preview ?? null;
  const copy = useCopy();
  const config = useAppConfig();
  const content = useOnboardingContent();
  const programs = usePrograms();
  const handsFree = useHandsFree();
  const reduced = useReduceMotion();

  const questions = content.data?.questions ?? null;
  const questions13 = questions ? questions.filter((q) => !q.isOpenText) : [];
  const ctx: Ctx | null = questions
    ? {
        steps: onboardingSteps(questions),
        questions13,
        maxYears: maxYearsOf(copy.onboarding.setup.maxYears),
      }
    : null;
  const onWizard = controller.region === "wizard";
  const flow = useOnboardingFlow({ ctx, preview: preview?.flow ?? null, active: onWizard });
  const { s, dispatch } = flow;

  // The error screen only when there is nothing to show (v5's `isLoadingError`): a background refetch that fails
  // keeps its data and sets `isError`, and the sync refetches on every return to the front, so a user coming back
  // offline mid-onboarding keeps their step.
  const failed =
    (content.isError && !content.data) || (programs.isError && !programs.data) || (config.isError && !config.data);
  const status: "loading" | "error" | "ready" = failed
    ? "error"
    : flow.ready && programs.data && config.data
      ? "ready"
      : "loading";
  const hud = status === "ready" && ctx ? hudFor(ctx, s) : null;

  // The ground follows the step: navy on Welcome (and while loading), paper everywhere else. The first decision
  // on the wizard lands at once; leaving Welcome turns the lights up over `duration.slow` (`night-exit`), going
  // back turns them down (`night-return`). Reduce Motion: a fade.
  const night = status === "loading" ? true : (hud?.night ?? false);
  const ground = useRef<boolean | null>(null);
  useLayoutEffect(() => {
    if (!onWizard) {
      ground.current = null;
      return;
    }
    if (ground.current === night) return;
    const first = ground.current === null;
    ground.current = night;
    controller.setNight(night, first ? 0 : reduced ? Motion.reduce.fade : Motion.duration.slow);
  }, [onWizard, night, controller, reduced]);

  // The HUD outlives the step under it: each step's HUD ignores presses for `delay.stepGuard`, so the second tap
  // of a double tap does not land on the next step's footer.
  const armedAt = useRef<number | null>(null);
  useLayoutEffect(() => {
    armedAt.current = performance.now();
  }, [s.moves]);
  const live = () => acceptsPress(performance.now(), armedAt.current, Motion.delay.stepGuard);

  // The step on screen may go back inside itself first (the account step's code screen, sign-in's).
  const inner = useRef<(() => boolean) | null>(null);
  const [registerBack] = useState(() => (h: (() => boolean) | null) => {
    inner.current = h;
  });
  const goBack = () => {
    if (s.sheet === null && inner.current?.() === true) return;
    dispatch({ type: "back" });
  };

  const handlesBack = onWizard && status === "ready" && (s.sheet !== null || hud?.top?.back === true);
  const onHardwareBack = useEffectEvent(() => {
    if (live()) {
      controller.snap();
      goBack();
    }
  });
  useEffect(() => {
    if (!handlesBack) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      onHardwareBack();
      return true;
    });
    return () => sub.remove();
  }, [handlesBack]);

  const pressed = (act: () => void) => {
    if (!live()) return;
    controller.snap();
    act();
  };

  const finish = () => {
    void flow.finish().then(() => onComplete());
  };

  const O = copy.onboarding;
  const ctaLabel: Record<CtaKey, string> = {
    welcome: O.welcome.cta,
    setup: O.setup.ctaText,
    intro: O.intro.cta,
    quiz: O.quiz.cta,
    text: O.freeText.cta,
    results: O.results.cta,
  };

  const top = hud?.top ? (
    <HudTop
      back={hud.top.back}
      backLabel={copy.chrome.backCta}
      onBack={() => pressed(goBack)}
      count={hud.top.left > 0 ? fill(O.setup.remaining, { n: hud.top.left }) : null}
    />
  ) : undefined;

  const f = hud?.footer ?? null;
  const footer = f ? (
    <HudFooter
      label={ctaLabel[f.cta]}
      enabled={f.enabled}
      night={hud?.night ?? false}
      lifts={f.lifts}
      onPress={() =>
        pressed(() => {
          if (!f.enabled) {
            haptics.warn();
            return;
          }
          dispatch({ type: "next" });
        })
      }
      link={
        f.link === "signIn"
          ? {
              label: O.welcome.signInLink,
              onPress: () => pressed(() => dispatch({ type: "signIn" })),
              tone: footLinkTone("signIn"),
            }
          : f.link === "skip"
            ? {
                label: O.freeText.skip,
                onPress: () => pressed(() => dispatch({ type: "skip" })),
                tone: footLinkTone("skip"),
              }
            : null
      }
    />
  ) : undefined;

  const step: StepProps | null =
    status === "ready" && ctx && programs.data && config.data
      ? {
          s,
          ctx,
          dispatch,
          questions13,
          programs: programs.data,
          dimensions: config.data.dimensions,
          handsFree,
          preview,
          host: { finish, registerBack, press: pressed },
        }
      : null;

  const retry = () => {
    if (content.isError) void content.refetch();
    if (programs.isError) void programs.refetch();
    if (config.isError) void config.refetch();
  };

  return {
    hud: { top, footer },
    regions: (
      <Region id="wizard">
        <Wizard status={status} onRetry={retry} step={step} />
      </Region>
    ),
  };
}
