import {
  createContext,
  use,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { Motion } from "@/constants/motion";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { GroundShadow } from "./ground-shadow";

/** A box in the stage's own coordinates. */
export type Rect = { x: number; y: number; w: number; h: number };

export type CarrySpec = {
  /** The real piece where it is now. */
  from: RefObject<View | null>;
  /** Its slot where it is going. Measured where it will be at rest, even mid-pan. */
  to: RefObject<View | null>;
  ms: number;
  /** How high it rises at the middle of the flight, in px (the reference's default, 14). */
  lift?: number;
  /** The copy that flies: drawn at the `from` box's size, scaled to the `to` box. */
  render: () => ReactNode;
};

type Flight = { key: number; from: Rect; to: Rect; ms: number; lift: number; render: () => ReactNode; land: () => void };

type CarryApi = (spec: CarrySpec) => Promise<void>;

const CarryCtx = createContext<{ fly: CarryApi; flights: Flight[] } | null>(null);

const DEFAULT_LIFT = 14;

function measure(ref: RefObject<View | null>): Promise<Rect | null> {
  return new Promise((resolve) => {
    const node = ref.current;
    if (!node) {
      resolve(null);
      return;
    }
    node.measureInWindow((x, y, w, h) => resolve({ x, y, w, h }));
  });
}

/**
 * Carried objects (spec §9 "The world": objects that exist in two places
 * travel instead of being redrawn). `useCarry()` measures the piece and its
 * slot, flies one copy through the stage's overlay on an ease-in-out arc that
 * rises `lift` at its middle — its shadow separating as it goes — and resolves
 * when it lands. While the promise is pending the caller keeps **both** real
 * views at opacity 0, so the piece is never in two places at once; on resolve
 * it shows the one in the slot.
 *
 * Under Reduce Motion nothing flies: it resolves at once.
 */
export function useCarry(): CarryApi {
  const ctx = use(CarryCtx);
  return (spec) => (ctx ? ctx.fly(spec) : Promise.resolve());
}

/**
 * Provides `useCarry` to the stage. `root` is the stage's own view (flights
 * are placed in its coordinates); `toRest` moves a box measured in a region
 * that the camera is still moving to where it will be when the camera lands.
 */
export function CarryProvider({
  root,
  toRest,
  children,
}: {
  root: RefObject<View | null>;
  toRest: (r: Rect) => Rect;
  children: ReactNode;
}) {
  const reduceMotion = useReduceMotion();
  const [flights, setFlights] = useState<Flight[]>([]);
  const next = useRef(0);
  // The latest `toRest`, read when a measurement comes back — after the render
  // that started the flight, possibly after the camera has begun to move.
  const rest = useRef(toRest);
  useEffect(() => {
    rest.current = toRest;
  });

  const fly: CarryApi = async (spec) => {
    if (reduceMotion) return;
    const [origin, a, b] = await Promise.all([measure(root), measure(spec.from), measure(spec.to)]);
    if (!origin || !a || !b || a.w === 0 || a.h === 0) return;
    const from = { x: a.x - origin.x, y: a.y - origin.y, w: a.w, h: a.h };
    const to = rest.current({ x: b.x - origin.x, y: b.y - origin.y, w: b.w, h: b.h });
    await new Promise<void>((resolve) => {
      const key = next.current++;
      const land = () => {
        setFlights((all) => all.filter((f) => f.key !== key));
        resolve();
      };
      setFlights((all) => [
        ...all,
        { key, from, to, ms: spec.ms, lift: spec.lift ?? DEFAULT_LIFT, render: spec.render, land },
      ]);
    });
  };

  return <CarryCtx value={{ fly, flights }}>{children}</CarryCtx>;
}

/** The flights in the air, drawn where the stage puts its overlay. */
export function CarryFlights() {
  const flights = use(CarryCtx)?.flights ?? [];
  if (flights.length === 0) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {flights.map((f) => (
        <FlightView key={f.key} flight={f} />
      ))}
    </View>
  );
}

function FlightView({ flight }: { flight: Flight }) {
  const { from, to, ms, lift, land } = flight;
  // Raw time for the height, eased time for the travel: two timings of one length.
  const q = useSharedValue(0);
  const u = useSharedValue(0);

  useEffect(() => {
    u.set(withTiming(1, { duration: ms, easing: Motion.easing.inOut }));
    q.set(
      withTiming(1, { duration: ms, easing: Motion.easing.linear }, (finished) => {
        if (finished) scheduleOnRN(land);
      }),
    );
  }, [q, u, ms, land]);

  // The reference's `carry`: position and size on ease-in-out, height on a
  // sine of raw time, so it is highest at the middle of the flight.
  const air = useDerivedValue(() => Math.sin(Math.PI * q.get()));
  const style = useAnimatedStyle(() => {
    const e = u.get();
    return {
      transform: [
        { translateX: (to.x - from.x) * e },
        { translateY: (to.y - from.y) * e - lift * air.get() },
        { scaleX: 1 + (to.w / from.w - 1) * e },
        { scaleY: 1 + (to.h / from.h - 1) * e },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          left: from.x,
          top: from.y,
          width: from.w,
          height: from.h,
          transformOrigin: "0 0",
        },
        style,
      ]}
    >
      <GroundShadow lift={air} width={from.w} height={from.h} rest={0} peak={0.28} />
      {flight.render()}
    </Animated.View>
  );
}
