import { useEffect, useEffectEvent, useState, type ReactNode } from "react";
import { AccessibilityInfo, View, type HostInstance } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { Image } from "expo-image";
import { StatusBar } from "expo-status-bar";
import { ArrivalScope, useSnapOnTouch } from "@/components/animation";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { StateView } from "@/components/state-view";
import { Motion } from "@/constants/motion";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useCopy } from "@/hooks/use-copy";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import type { Dimension } from "@/utils/sanity/types/app-config";
import type { OnboardingQuestion } from "@/utils/sanity/types/onboarding";
import type { Program } from "@/utils/sanity/types/program";
import { stepId, type Ctx, type FlowEvent, type FlowState } from "./flow";
import { entranceFor, ONB, type Entrance } from "./motion";
import { StepHeadingProvider } from "./step-heading";
import { AccountSlot, SignInSlot } from "./steps/account-slot";
import { FreeTextStep } from "./steps/free-text-step";
import { IntroStep } from "./steps/intro-step";
import { ProgramStep } from "./steps/program-step";
import { QuestionStep } from "./steps/question-step";
import { ResultsStep } from "./steps/results-step";
import { SetupStep } from "./steps/setup-step";
import { WelcomeStep } from "./steps/welcome-step";

const LOGO = require("@/assets/images/splash-icon.png");

/** The gallery's fixed state: no SQLite, no network, the analysis as given. */
export type OnboardingPreview = {
  flow: FlowState;
  analysis?: { status: "loading" | "ready" | "fallback"; text: string };
};

/** What every step is given. */
export type StepProps = {
  s: FlowState;
  ctx: Ctx;
  dispatch(e: FlowEvent): void;
  questions13: OnboardingQuestion[];
  programs: Program[];
  /** Config order. */
  dimensions: Dimension[];
  handsFree: boolean;
  preview: OnboardingPreview | null;
  /**
   * The account step's and sign-in's way out, and their inner Back. `press` runs a step's own button through the
   * HUD's step guard (and lands the camera), so a double tap cannot skip the step that just arrived.
   */
  host: { finish(): void; registerBack(h: (() => boolean) | null): void; press(act: () => void): void };
};

type WizardProps = { status: "loading" | "error" | "ready"; onRetry(): void; step: StepProps | null };

/**
 * The step on screen, and only it: keyed by its id, so the step that leaves is
 * gone on the move's first frame and only the incoming one moves (§4.3). The
 * HUD never moves. Loading is the logo at rest on the night ground; an error
 * is the generic state with a retry.
 */
export function Wizard({ status, onRetry, step }: WizardProps) {
  const reduced = useReduceMotion();
  const copy = useCopy();
  const scheme = useColorScheme();
  const [heading] = useState<{ current: HostInstance | null }>(() => ({ current: null }));
  const s = step?.s ?? null;
  const at = step && s ? step.ctx.steps[s.i] : undefined;
  const key = s?.side ? "side:signIn" : at ? stepId(at) : status;
  const kind = s?.side ? ("signIn" as const) : (at?.kind ?? null);
  // The step that was on screen before this one: what its entrance is chosen from.
  const [shown, setShown] = useState<{ key: string; kind: typeof kind; from: typeof kind }>({ key, kind, from: null });
  if (shown.key !== key) setShown({ key, kind, from: shown.kind });
  const from = shown.key === key ? shown.from : shown.kind;
  const entrance =
    kind === null || s === null ? null : entranceFor({ from, to: kind, dir: s.dir, reduced });

  const focusHeading = () => {
    const node = heading.current;
    if (!step?.handsFree || node === null) return;
    AccessibilityInfo.sendAccessibilityEvent(node, "focus");
  };

  if (status === "loading" || step === null) {
    if (status === "error") return <WizardError onRetry={onRetry} />;
    return (
      <View className="flex-1 items-center justify-center">
        {scheme !== "dark" ? <StatusBar style="light" /> : null}
        <Image
          source={LOGO}
          contentFit="contain"
          style={{ width: ONB.welcome.logo, height: ONB.welcome.logo }}
          accessibilityLabel={copy.chrome.loadingLabel}
          accessibilityIgnoresInvertColors
        />
      </View>
    );
  }
  if (status === "error") return <WizardError onRetry={onRetry} />;

  return (
    <StepHeadingProvider slot={heading}>
      <StepEntrance key={key} entrance={entrance} onEnd={focusHeading}>
        <StepScreen {...step} />
      </StepEntrance>
    </StepHeadingProvider>
  );
}

function WizardError({ onRetry }: { onRetry(): void }) {
  const chrome = useCopy().chrome;
  return (
    <ScreenShell>
      <View className="flex-1 justify-center">
        <StateView
          kind="error"
          heading={chrome.genericErrorState.heading}
          body={chrome.genericErrorState.body}
          action={{ label: chrome.retryCta, onPress: onRetry }}
        />
      </View>
    </ScreenShell>
  );
}

/**
 * One step's arrival (§4.3), read once at mount. A touch-down anywhere on it lands it at once. It takes no touch
 * for `delay.stepGuard` after mount: the screens S2 and S3b draw have buttons the HUD's guard does not cover.
 */
function StepEntrance({ entrance, onEnd, children }: { entrance: Entrance; onEnd(): void; children: ReactNode }) {
  return (
    <ArrivalScope>
      <EntranceView entrance={entrance} onEnd={onEnd}>
        {children}
      </EntranceView>
    </ArrivalScope>
  );
}

function EntranceView({ entrance, onEnd, children }: { entrance: Entrance; onEnd(): void; children: ReactNode }) {
  const [e] = useState(entrance);
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setArmed(true), Motion.delay.stepGuard);
    return () => clearTimeout(timer);
  }, []);
  const p = useSharedValue(e ? 0 : 1);
  useSnapOnTouch([p]);
  const ended = useEffectEvent(onEnd);
  useEffect(() => {
    if (!e) {
      ended();
      return;
    }
    p.set(withDelay(e.delay, withTiming(1, { duration: e.ms, easing: Motion.easing.out })));
    const timer = setTimeout(() => ended(), e.delay + e.ms);
    return () => clearTimeout(timer);
  }, [e, p]);
  const dx = e?.dx ?? 0;
  const dy = e?.dy ?? 0;
  const style = useAnimatedStyle(() => ({
    flex: 1,
    opacity: p.get(),
    transform: [{ translateX: (1 - p.get()) * dx }, { translateY: (1 - p.get()) * dy }],
  }));
  return (
    <Animated.View style={style} pointerEvents={armed ? "auto" : "none"}>
      {children}
    </Animated.View>
  );
}

/** The one switch from a step to its screen (never a component held in a variable). */
function StepScreen(p: StepProps) {
  const at = p.s.side ? null : p.ctx.steps[p.s.i];
  switch (at?.kind ?? "signIn") {
    case "welcome":
      return <WelcomeStep {...p} />;
    case "setup":
      return <SetupStep {...p} />;
    case "intro":
      return <IntroStep {...p} />;
    case "question":
      return <QuestionStep {...p} />;
    case "text":
      return <FreeTextStep {...p} />;
    case "results":
      return <ResultsStep {...p} />;
    case "program":
      return <ProgramStep {...p} />;
    case "account":
      return <AccountSlot {...p} />;
    default:
      return <SignInSlot {...p} />;
  }
}
