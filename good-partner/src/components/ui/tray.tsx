import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { View } from "react-native";
import Animated, {
  LayoutAnimationConfig,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import type { HostTray } from "@/components/onboarding/step-hud";
import { CarrySlot } from "@/components/stage/carry";
import { Motion } from "@/constants/motion";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import type { AppDimension } from "@/utils/sanity/types/app-config";
import { DimensionToken } from "./dimension-token";
import { isBack, popKind, ringIn, ringOn, trayA11yHidden } from "./tray-motion";

/** The scope the tray's sockets are found under (`CarrySlot`): a round's token lands here. */
export const TRAY_SCOPE = "tray";

const ROUND = Motion.table.round;
const LEAVE = Motion.table.trayLeave;
const RING_TIMES = { ring: ROUND.ring, fast: Motion.duration.fast, reduce: Motion.reduce.fade };
/** A socket, and the token in it (§4). */
const SOCKET = 28;
/** The current round's dashed lavender ring. */
const RING = 2.5;

type TrayProps = {
  tray: HostTray;
  /** In config order: socket `i` is round `i`'s dimension. */
  dimensions: AppDimension[];
  /** The quiz is over (the scores card is drawn): the pill fades and lifts away. */
  leaving: boolean;
  /** "{done} of 6 rounds done", filled. */
  a11yLabel: string;
};

/**
 * The quiz's progress as a pill of sockets, one per dimension, beside the back
 * icon (spec §4–5). A socket holds its dimension's token once the player is
 * past that round; the current round's socket wears a dashed lavender ring
 * instead of its track. It shows position, never a score.
 *
 * The wizard writes what it holds (`useTrayWriter`); a round's end lands a
 * token in socket `landing` (`CarrySlot` in `TRAY_SCOPE`), which pops as it
 * shows. The tray only draws.
 */
export function Tray({ tray, dimensions, leaving, a11yLabel }: TrayProps) {
  const reduced = useReduceMotion();

  // Which way the last change went: back moves the ring at once (§6.4).
  const [prev, setPrev] = useState(tray);
  const [back, setBack] = useState(false);
  if (prev.filled !== tray.filled || prev.now !== tray.now || prev.landing !== tray.landing) {
    setBack(isBack(prev, tray));
    setPrev(tray);
  }

  // `leaving`: after the tokens have gone to the score rows, the pill fades and
  // lifts, keeping its room in the row. Reduce Motion: a fade, no lift.
  const gone = useSharedValue(leaving ? 1 : 0);
  useEffect(() => {
    if (!leaving) {
      gone.set(0);
      return;
    }
    gone.set(
      withDelay(
        LEAVE.at,
        withTiming(1, {
          duration: reduced ? Motion.reduce.fade : LEAVE.ms,
          easing: Motion.easing.in,
        }),
      ),
    );
  }, [leaving, reduced, gone]);
  const lift = reduced ? 0 : LEAVE.lift;
  const leaveStyle = useAnimatedStyle(() => ({
    opacity: 1 - gone.get(),
    transform: [{ translateY: -lift * gone.get() }],
  }));

  // Before round 1 there is nothing to say: six empty sockets, hidden. Nor
  // once it is leaving: it fades to nothing but would still be read.
  const hidden = trayA11yHidden(tray) || leaving;

  return (
    // The tray going as a whole (off the quiz) takes its tokens with it at
    // once; only a socket emptying on its own fades its token out.
    <LayoutAnimationConfig skipExiting>
      <Animated.View
        accessible={!hidden}
        accessibilityLabel={hidden ? undefined : a11yLabel}
        accessibilityElementsHidden={hidden}
        importantForAccessibility={hidden ? "no-hide-descendants" : "yes"}
        className="flex-row items-center gap-[6px] rounded-full bg-card p-[5px] dark:bg-card-dark"
        style={leaveStyle}
      >
        {dimensions.map((d, i) => (
          <Socket
            key={d.id}
            index={i}
            dimensionId={d.id}
            sockets={dimensions.length}
            tray={tray}
            back={back}
            reduced={reduced}
          />
        ))}
      </Animated.View>
    </LayoutAnimationConfig>
  );
}

type SocketProps = {
  index: number;
  dimensionId: string;
  sockets: number;
  tray: HostTray;
  back: boolean;
  reduced: boolean;
};

function Socket({ index, dimensionId, sockets, tray, back, reduced }: SocketProps) {
  const filled = index < tray.filled;
  const landing = tray.landing === index;

  // Whether the token landing here has shown: the ring leaves on that frame.
  // A new landing starts unshown.
  const [landed, setLanded] = useState(false);
  const [wasLanding, setWasLanding] = useState(landing);
  if (wasLanding !== landing) {
    setWasLanding(landing);
    setLanded(false);
  }
  const on = ringOn(index, tray, landed);

  // The ring's opacity (the track gives way under it), and the token's pop
  // (scale) or, under Reduce Motion, its fade. At rest on mount: a relaunch
  // lands without pops or fades.
  const ring = useSharedValue(on ? 1 : 0);
  const scale = useSharedValue(1);
  const fade = useSharedValue(1);

  const lastOn = useRef(on);
  useEffect(() => {
    if (lastOn.current === on) return;
    lastOn.current = on;
    if (on) {
      const r = ringIn(index, back, reduced, RING_TIMES);
      ring.set(withDelay(r.delay, withTiming(1, { duration: r.ms, easing: Motion.easing.out })));
    } else {
      ring.set(
        withTiming(0, {
          duration: reduced ? Motion.reduce.fade : ROUND.ring.ms,
          easing: Motion.easing.in,
        }),
      );
    }
  }, [on, index, back, reduced, ring]);

  // A landing poses the token while it is still held hidden, so its first
  // shown frame is the pop's first: from `popFrom`, or from clear under Reduce
  // Motion. A landing called off before it showed puts the token back at rest.
  const posed = useRef(false);
  useLayoutEffect(() => {
    if (landing) {
      posed.current = true;
      if (reduced) fade.set(0);
      else scale.set(ROUND.popFrom);
    } else if (posed.current) {
      posed.current = false;
      fade.set(1);
      scale.set(1);
    }
  }, [landing, reduced, fade, scale]);

  const onShow = () => {
    if (!posed.current) return;
    posed.current = false;
    ring.set(0);
    setLanded(true);
    if (reduced) {
      fade.set(withTiming(1, { duration: Motion.reduce.fade }));
    } else {
      scale.set(withSpring(1, ROUND.pop[popKind(index, sockets)]));
    }
  };

  const trackStyle = useAnimatedStyle(() => ({ opacity: 1 - ring.get() }));
  const ringStyle = useAnimatedStyle(() => ({ opacity: ring.get() }));
  const tokenStyle = useAnimatedStyle(() => ({
    opacity: fade.get(),
    transform: [{ scale: scale.get() }],
  }));

  return (
    <View style={{ width: SOCKET, height: SOCKET }}>
      <Animated.View
        className="absolute inset-0 rounded-full bg-track dark:bg-track-dark"
        style={trackStyle}
      />
      {filled ? (
        // Back: the token fades out of a socket that empties (§6.4).
        <Animated.View
          className="absolute inset-0"
          exiting={FadeOut.duration(reduced ? Motion.reduce.fade : ROUND.back.tokenOut)}
        >
          <CarrySlot
            name={`tok:${dimensionId}`}
            scope={TRAY_SCOPE}
            render={() => <DimensionToken dimensionId={dimensionId} size={SOCKET} />}
            onShow={onShow}
          >
            <Animated.View style={tokenStyle}>
              <DimensionToken dimensionId={dimensionId} size={SOCKET} />
            </Animated.View>
          </CarrySlot>
        </Animated.View>
      ) : null}
      <Animated.View
        pointerEvents="none"
        className="absolute inset-0 rounded-full border-dashed border-action-face dark:border-action-face-dark"
        style={[{ borderWidth: RING }, ringStyle]}
      />
    </View>
  );
}
