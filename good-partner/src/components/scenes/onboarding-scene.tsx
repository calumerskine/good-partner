import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  BackHandler,
  Keyboard,
  LayoutAnimation,
  Platform,
  View,
  type KeyboardEvent,
} from "react-native";
import type { Session } from "@supabase/supabase-js";
import { useSQLiteContext } from "expo-sqlite";
import { keyboardLift, keyboardPlan } from "@/components/onboarding/keyboard-lift";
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
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { Spacing } from "@/theme";
import { fill } from "@/utils/fill";
import { clearOnboardingState } from "@/utils/sqlite/onboarding";
import type { AppDimension } from "@/utils/sanity/types/app-config";

/**
 * The onboarding HUD: the active step's top row and footer, drawn outside the
 * camera so they stay still while the step under them changes, and the night
 * ground the step asks for. Shared by the scene and the capture gallery, so
 * both draw a step the same way. `dimensions` are the tray's sockets, in
 * config order. `onExit` leaves the wizard (a retake): with it, every paper
 * step's row ends in a close icon, except while a write is on its way. Without
 * it (first-run onboarding, the gallery) there is no way out, and no icon.
 */
export function useOnboardingHud(
  controller: StageController,
  dimensions: AppDimension[],
  onExit?: () => void,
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

  // A step whose footer is loading has a write on its way (the bridge's
  // commit, a retake's last "Continue"): there is no leaving until it lands,
  // or the write lands anyway and its completion moves a player who has gone.
  const busy = step?.footer?.state === "loading";

  // Android's hardware back runs the same handler as the icon, and only when
  // the icon is showing (not during a commit, not on the first step) and the
  // camera is on the wizard: its region can stay mounted under Today for a
  // render. With no back icon, a retake's back leaves it, as the close icon
  // does, except while busy, when the press is swallowed so Android does not
  // leave the app either. Otherwise it falls through to the home scene. A
  // step that publishes its own `onBack` (going back inside the step) is
  // asked first.
  const back = step?.onBack ?? host.back;
  const onWizard = controller.region === "wizard";
  useEffect(() => {
    if (!onWizard || !(showBack || onExit)) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (acceptsPress(Date.now(), armedAt.current, Motion.delay.stepGuard)) {
        if (showBack) back();
        else if (!busy) onExit?.();
      }
      return true;
    });
    return () => sub.remove();
  }, [showBack, onWizard, back, onExit, busy]);

  // Every step on the paper table keeps the row's room, back icon or not: a
  // step that hides its icon while busy (the bridge committing, sign-up
  // pending) or never shows one (the scores) would otherwise shrink the HUD,
  // and every step's content would jump up under it. The close icon goes while
  // busy too, in the same room. Welcome, the night, has no row. 64 = the
  // padding and the 44px icon.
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
        {onExit && !busy ? (
          <>
            <View className="flex-1" />
            <IconButton
              name="x"
              onPress={() => {
                if (!live()) return;
                controller.snap();
                onExit();
              }}
              accessibilityLabel={chrome.closeCta}
              onNavy={night}
            />
          </>
        ) : null}
      </SnapsCarries>
    ) : undefined;

  // The stage footer's own gap, kept inside the touch wrapper.
  const footerRow = step?.footer ? (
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
        // A relabel ("Skip" → "Seal it" → "See what we found") cross-fades;
        // the press is the new label's from the frame it is published.
        labelKey={step.footer.label}
        labelFadeMs={Motion.note.labelFadeMs}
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
  ) : null;

  // Only a step that asks (the note) has its footer ride the keyboard; every
  // other footer is drawn exactly as it was, under the keyboard.
  const footer = step?.footer ? (
    <OnNavyProvider value={night}>
      {keyboardPlan(step.footer.liftWithKeyboard === true).liftFooter ? (
        <KeyboardRoom>{footerRow}</KeyboardRoom>
      ) : (
        footerRow
      )}
    </OnNavyProvider>
  ) : undefined;

  return { host, hud: { top, footer } };
}

/**
 * The footer rides above the keyboard (§6.5; acceptance 11): it grows by as
 * much as the keyboard covers of it (`keyboardLift`), so the stage measures a
 * taller HUD and the step's body shrinks to end above it — a field in the body
 * and the footer under it both stay in sight. The footer is the HUD's, drawn
 * outside the step, so a `KeyboardAvoidingView` in the step cannot move it.
 * Only for a step that asks (`footer.liftWithKeyboard`, the note), whose body
 * then leaves its own keyboard insets off (`keyboardPlan`).
 *
 * It follows the keyboard's own frame events: on iOS the frame about to change,
 * on the keyboard's curve (as `KeyboardAvoidingView` does); on Android the
 * frame once shown. A window that resized for the keyboard leaves nothing to
 * lift. Reduce Motion: the footer goes straight to its place.
 */
function KeyboardRoom({ children }: { children: ReactNode }) {
  const ref = useRef<View>(null);
  const [lift, setLift] = useState(0);
  const liftRef = useRef(0);
  const reduceMotion = useReduceMotion();
  const reduceRef = useRef(reduceMotion);
  useLayoutEffect(() => {
    reduceRef.current = reduceMotion;
  });

  useEffect(() => {
    const ios = Platform.OS === "ios";
    const place = (keyboardTop: number | null, e: KeyboardEvent) => {
      ref.current?.measureInWindow((_x, y, _w, h) => {
        // Where the content ends with no lift: the room's bottom, less its own padding.
        const next = keyboardLift(y + h - liftRef.current, keyboardTop, Spacing.md);
        if (next === liftRef.current) return;
        if (ios && e.duration > 0 && !reduceRef.current) {
          LayoutAnimation.configureNext({
            duration: e.duration,
            update: { duration: e.duration, type: LayoutAnimation.Types.keyboard },
          });
        }
        liftRef.current = next;
        setLift(next);
      });
    };
    const show = Keyboard.addListener(ios ? "keyboardWillChangeFrame" : "keyboardDidShow", (e) =>
      place(e.endCoordinates.screenY, e),
    );
    const hide = Keyboard.addListener(ios ? "keyboardWillHide" : "keyboardDidHide", (e) =>
      place(null, e),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return (
    <View ref={ref} style={{ paddingBottom: lift }}>
      {children}
    </View>
  );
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
  /** A quiz retaken from home. `run` is bumped by each one, so each is a
   *  fresh wizard on the first question. */
  retake?: { run: number; hasProgram: boolean } | null;
  /** Leaves a retake, back to where it was started from. */
  onExit?: () => void;
};

/**
 * The onboarding table: the wizard's region, one screen left of Today on the
 * app's one stage. The bridge → Today hand-off is a cut, not a camera move.
 * The step under the camera reports its HUD (`useStepHud`); this scene draws
 * it in the stage's top row and footer.
 */
export function useOnboardingScene({
  controller,
  dimensions,
  session,
  onComplete,
  retake = null,
  onExit,
}: OnboardingSceneProps): { hud: StageHud; regions: ReactNode } {
  const db = useSQLiteContext();
  // Leaving drops the answers given so far, so none outlive the retake on this
  // device. A failed clear is logged, never in the way of leaving.
  const exit = onExit
    ? () => {
        clearOnboardingState(db).catch((e: unknown) => {
          console.error("[sqlite] Failed to clear onboarding state", e);
        });
        onExit();
      }
    : undefined;
  const { host, hud } = useOnboardingHud(controller, dimensions, exit);
  // The wizard's key is the last retake's run, kept once the retake ends: the
  // retake clears in the same commit that cuts to Today, and a key that fell
  // back to 0 there would remount the wizard for that commit.
  const [run, setRun] = useState(retake?.run ?? 0);
  if (retake && retake.run !== run) setRun(retake.run);
  return {
    hud,
    regions: (
      <StepHudProvider host={host}>
        <Region id="wizard">
          <Wizard
            // A retake is a new wizard: its trail and answers start over.
            key={run}
            dimensions={dimensions}
            session={session}
            onComplete={onComplete}
            retake={retake ? { hasProgram: retake.hasProgram } : undefined}
          />
        </Region>
      </StepHudProvider>
    ),
  };
}
