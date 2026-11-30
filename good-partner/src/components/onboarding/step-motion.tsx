import { createContext, use, useEffect, useRef, useState, type ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { RiseSettled } from "@/components/animation";
import { CarryScope, type ScopeFrame } from "@/components/stage/carry";
import { bezierAt } from "@/components/table/deal-pose";
import { Motion } from "@/constants/motion";
import { panOffset, type LayerMove } from "./step-transition";

/**
 * What a step on the onboarding table is doing right now (`table-flow`): at
 * rest, or the outgoing or incoming half of a move, on the wizard's one clock
 * `t`. The step's own pieces read it — a question card throws or draws itself
 * — and the layer around the step moves the rest (a fade, a pan, night).
 *
 * `arrival` is how this step came on: `advance` (a forward move), `back`, or
 * `jump` (hydration, sign-in, a restart) — the bridge deals day 1 only on an
 * advance.
 */
export type StepMotion = {
  role: "rest" | "in" | "out";
  move: LayerMove;
  /** 1 forward, -1 back. */
  dir: 1 | -1;
  t: SharedValue<number>;
  /**
   * Which move this step belongs to (`run`), and the move the clock `t` was last
   * reset for (`armed`). While they differ, `t` still holds the previous move's
   * end, so a pose drawn from it would show one frame at rest: whatever starts
   * away from rest on `t` stays unseen until they match (`StepLayer` for a pan
   * and the night's return; a question card for its own pose). Absent where no
   * move owns the clock (the check-in, the gallery): no gate.
   */
  clock?: { run: number; armed: SharedValue<number> };
  /** Reduce Motion: every move is the cut, the incoming step fades in. */
  reduced: boolean;
  arrival: "advance" | "back" | "jump";
  /** Both ends of this pan hold the program's deck: the wizard draws one, still,
   *  over the moving table, and the steps' own stay hidden (`ScreenShell`). */
  deckHeld?: boolean;
  /**
   * Whether a pick may land now (§6 input rule). A touch-down during a move
   * snaps it; if the incoming card was not yet past halfway (`takesPick` in
   * `step-transition.ts`, `Motion.table.turn.live`) that touch only snaps, and
   * this returns false once for it. A later touch decides afresh.
   */
  takesPick: () => boolean;
  /**
   * This move is the note to the scores with a sealed note (§6.6,
   * `noteExchanges`): the outgoing note's envelope flies into its deck instead
   * of the card being thrown, and the incoming scores' deck gives as it takes
   * it. Under Reduce Motion the outgoing note fades out as the scores fade in.
   */
  exchange?: boolean;
};

/** Off the wizard (the gallery) every pick lands. */
export function stepTakesPick(motion: StepMotion | null): boolean {
  return motion === null || motion.takesPick();
}

const StepMotionCtx = createContext<StepMotion | null>(null);

/** The step's part in the move under way; null off the wizard (the gallery). */
export function useStepMotion(): StepMotion | null {
  return use(StepMotionCtx);
}

/** An outgoing step is drawn but no longer the wizard's: it drives no HUD. */
export function useStepInert(): boolean {
  return use(StepMotionCtx)?.role === "out";
}

/** Whether the step is at rest: no move is carrying it on or off. */
export function useStepSettled(): boolean {
  const m = use(StepMotionCtx);
  return m === null || m.role === "rest";
}

const B = Motion.bezier;
const N = Motion.table.night;

/**
 * One step on the onboarding table, with its part in the move. The outgoing
 * step takes no touches and is hidden from the screen reader. Whole-step
 * moves are drawn here; a card's throw and draw are the card's own
 * (`QuestionCard`), so its deck stays put.
 */
export function StepLayer({
  motion,
  scope,
  children,
}: {
  motion: StepMotion;
  /** The step's carry scope: what travels between two steps is found by it. */
  scope: string;
  children: ReactNode;
}) {
  const { width } = useWindowDimensions();
  const { t, move, role, dir, reduced, clock } = motion;
  // Plain captures for the worklet below: the move's number and the clock's tag.
  const run = clock?.run;
  const armed = clock?.armed;
  // Reduce Motion's Fade: the incoming step fades in over `reduce.fade`.
  const fadeIn = useSharedValue(reduced && role === "in" ? 0 : 1);
  useEffect(() => {
    if (reduced && role === "in") {
      fadeIn.set(withTiming(1, { duration: Motion.reduce.fade }));
    }
  }, [reduced, role, fadeIn]);
  // ...and the outgoing one is cut, except the sealed note in the exchange:
  // its envelope fades out as the scores fade in (§6.8).
  const fadesOut = reduced && role === "out" && motion.exchange === true;
  const fadeOut = useSharedValue(1);
  useEffect(() => {
    fadeOut.set(fadesOut ? withTiming(0, { duration: Motion.reduce.fade }) : 1);
  }, [fadesOut, fadeOut]);

  const style = useAnimatedStyle(() => {
    const now = t.get();
    if (role === "rest") return { opacity: 1, transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }] };
    if (reduced) {
      // The cut: the outgoing step is gone, the incoming one fades in.
      return {
        opacity: role === "out" ? (fadesOut ? fadeOut.get() : 0) : fadeIn.get(),
        transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }],
      };
    }
    // The incoming step's clock is stale until it is reset for its own move: it
    // still holds the last move's end, which the render's first style and the UI
    // thread's frames before the reset arrives would draw. Only the moves that
    // start the layer away from rest read `t` for it (`pan`, `night-in`), so only
    // they hide the layer until the clock is its own. Every other incoming move
    // leaves the layer at rest whatever `t` holds, and a card's own pose is its
    // own to gate; hiding those would blank a step that should already be seen.
    const stale = role === "in" && armed !== undefined && armed.get() !== run;
    let opacity = 1;
    let x = 0;
    let y = 0;
    let scale = 1;
    switch (move) {
      case "fade": {
        const q = Math.min(1, now / Motion.duration.fast);
        opacity = 1 - bezierAt(B.in, q);
        break;
      }
      case "pan": {
        const ms = Motion.camera.pan.ms;
        const q = Math.min(1, Math.max(0, now / ms));
        const u = bezierAt(B.inOut, q);
        // The view pulls out a little at the middle of the move, as the camera does.
        scale = 1 - Motion.camera.pan.pull * 4 * q * (1 - q);
        x = panOffset(role, dir, u, width) * scale;
        if (stale) opacity = 0;
        break;
      }
      case "night-out": {
        const q = bezierAt(B.in, Math.min(1, now / Motion.duration.fast));
        opacity = 1 - q;
        y = N.exitY * q;
        break;
      }
      case "night-leave": {
        const q = bezierAt(B.in, Math.min(1, now / Motion.duration.fast));
        opacity = 1 - q;
        x = N.exitX * q;
        break;
      }
      case "night-in": {
        const q = bezierAt(B.out, Math.min(1, Math.max(0, (now - N.returnAt) / Motion.duration.base)));
        opacity = q;
        x = -Motion.distance.slide * (1 - q);
        if (stale) opacity = 0;
        break;
      }
      default:
        break;
    }
    return { opacity, transform: [{ translateX: x }, { translateY: y }, { scale }] };
  });

  // The layer and its box at rest, for what is carried out of or into it
  // mid-move (`ScopeFrame`).
  const moving = useRef<View>(null);
  const rest = useRef<View>(null);
  const [frame] = useState<ScopeFrame>(() => ({ moving, rest }));
  // Arriving by pan, the step is already on the table: the camera brings it
  // into view, so its content does not rise as well (`table-flow`).
  const panIn = role === "in" && move === "pan" && !reduced;

  const out = role === "out";
  return (
    <>
      <View ref={rest} collapsable={false} pointerEvents="none" style={StyleSheet.absoluteFill} />
      <Animated.View
        ref={moving}
        pointerEvents={out ? "none" : "auto"}
        accessibilityElementsHidden={out}
        importantForAccessibility={out ? "no-hide-descendants" : "auto"}
        style={[StyleSheet.absoluteFill, style]}
      >
        <StepMotionCtx value={motion}>
          <CarryScope name={scope} frame={frame}>
            <RiseSettled settled={panIn}>{children}</RiseSettled>
          </CarryScope>
        </StepMotionCtx>
      </Animated.View>
    </>
  );
}
