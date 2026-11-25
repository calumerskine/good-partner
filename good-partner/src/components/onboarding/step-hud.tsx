import { createContext, use, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useSharedValue, type SharedValue } from "react-native-reanimated";
import { ProgressCtx } from "./quiz-progress-context";
import { useStepInert } from "./step-motion";

/**
 * What a step asks of the HUD: the top row (the back icon, the quiz bar), the
 * one footer button, and whether the table is at night. The step decides; the
 * onboarding scene draws it outside the camera, so the chrome stays still
 * while the step under it changes (onboarding flow §2, "persistent chrome").
 *
 * `footer.link` is the one addition to the brief's shape: welcome's "Already
 * have an account? Sign in" sits under its button in the reference footer.
 */
export type StepHud = {
  showBack: boolean;
  showBar: boolean;
  /** The quiz bar is leaving (`table-flow`: the results card is drawn): the
   *  top row keeps its room, so the card lands where the questions did, and
   *  the bar fades and lifts away (`QuizBar` `leaving`). */
  barLeaves?: boolean;
  footer: {
    label: string;
    /** `dimmed` still presses: the step runs its validation (PAT-3). */
    state: "ready" | "dimmed" | "loading";
    onPress: () => void;
    /** The button's press-in haptic. Default `tap`; the bridge's commit is `press`. */
    haptic?: "tap" | "press";
    link?: { label: string; onPress: () => void };
  } | null;
  night: boolean;
};

/** What reaches the scene: the HUD, and which step instance published it. */
export type PublishedHud = StepHud & { owner: string };

/**
 * The scene's side of the contract: the HUD the active step published, the
 * back handler the wizard registered, and the quiz bar's progress (0 to 1).
 */
export type StepHudHost = {
  hud: PublishedHud | null;
  publish: (hud: PublishedHud) => void;
  /** Takes the HUD down only if `owner` still holds it: an outgoing step
   *  leaving after the incoming one has published must not clear it. */
  unpublish: (owner: string) => void;
  /** Runs the wizard's back. A no-op until the wizard registers one. */
  back: () => void;
  setBack: (back: (() => void) | null) => void;
  progress: SharedValue<number>;
};

const HostCtx = createContext<StepHudHost | null>(null);

/** Owned by the onboarding scene, which reads `hud` to draw the stage's HUD. */
export function useStepHudHost(): StepHudHost {
  const [hud, setHud] = useState<PublishedHud | null>(null);
  const backRef = useRef<(() => void) | null>(null);
  const progress = useSharedValue(0);
  return {
    hud,
    publish: setHud,
    unpublish: (owner) => setHud((h) => (h?.owner === owner ? null : h)),
    back: () => backRef.current?.(),
    setBack: (back) => {
      backRef.current = back;
    },
    progress,
  };
}

/** Puts the host (and the quiz bar's progress) in reach of the wizard and its steps. */
export function StepHudProvider({ host, children }: { host: StepHudHost; children: ReactNode }) {
  return (
    <HostCtx value={host}>
      <ProgressCtx value={host.progress}>{children}</ProgressCtx>
    </HostCtx>
  );
}

/**
 * A step reports its HUD. Called unconditionally, before any early return.
 *
 * Only the HUD's values are compared, so a step re-rendering with a fresh
 * `onPress` closure does not re-publish (which would re-render the scene, the
 * wizard and the step again): the press goes through a ref that always holds
 * the latest handler. Layout effects, so the HUD is in place on the step's
 * first painted frame, and the outgoing step's `null` lands in the same commit
 * as the incoming step's HUD.
 */
export function useStepHud(hud: StepHud): void {
  const host = use(HostCtx);
  // An outgoing step on the table (mid-throw, mid-pan) is drawn but is not the
  // wizard's any more: it publishes nothing.
  const inert = useStepInert();
  const publish = inert ? undefined : host?.publish;
  const unpublish = host?.unpublish;
  // One per step instance: the wizard keys each step, so a new step is a new
  // owner, and the scene can tell a new step from a step updating its HUD.
  const owner = useId();
  const pressRef = useRef<(() => void) | undefined>(undefined);
  const linkRef = useRef<(() => void) | undefined>(undefined);

  useLayoutEffect(() => {
    pressRef.current = hud.footer?.onPress;
    linkRef.current = hud.footer?.link?.onPress;
  });

  const { showBack, showBar, night, footer } = hud;
  const barLeaves = hud.barLeaves === true;
  const hasFooter = footer !== null;
  const label = footer?.label;
  const state = footer?.state;
  const haptic = footer?.haptic;
  const linkLabel = footer?.link?.label;

  useLayoutEffect(() => {
    if (!publish) return;
    publish({
      owner,
      showBack,
      showBar,
      barLeaves,
      night,
      footer:
        hasFooter && label !== undefined && state !== undefined
          ? {
              label,
              state,
              haptic,
              onPress: () => pressRef.current?.(),
              link:
                linkLabel !== undefined
                  ? { label: linkLabel, onPress: () => linkRef.current?.() }
                  : undefined,
            }
          : null,
    });
  }, [publish, owner, showBack, showBar, barLeaves, night, hasFooter, label, state, haptic, linkLabel]);

  useLayoutEffect(() => {
    if (!unpublish) return;
    return () => unpublish(owner);
  }, [unpublish, owner]);
}

/** The wizard registers its back handler with the host the scene owns. */
export function useRegisterBack(back: () => void): void {
  const host = use(HostCtx);
  const setBack = host?.setBack;
  const backRef = useRef(back);
  useLayoutEffect(() => {
    backRef.current = back;
  });
  useLayoutEffect(() => {
    if (!setBack) return;
    setBack(() => backRef.current());
    return () => setBack(null);
  }, [setBack]);
}
