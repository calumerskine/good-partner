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
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { Motion } from "@/constants/motion";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { Colors } from "@/theme";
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
  /** A white ring that grows to this many px as it lands (a token reaching navy). */
  rim?: number;
  /** Moves the measured slot further, after the stage's own correction: a slot
   *  inside something the caller is moving itself (a wizard step mid-pan). */
  toAdjust?: (r: Rect) => Rect;
  /** Called once both ends are measured, on the frame the copy appears. */
  onStart?: () => void;
};

type Flight = {
  key: number;
  from: Rect;
  to: Rect;
  ms: number;
  lift: number;
  rim: number;
  render: () => ReactNode;
  land: () => void;
};

/** A named piece that can travel: its view, and how to draw its copy. */
type Slot = { node: View; render: () => ReactNode };

type CarryCtxValue = {
  fly: CarryApi;
  flights: Flight[];
  slots: Map<string, Map<string, Slot>>;
  hidden: ReadonlySet<string>;
  setHidden: (update: (h: ReadonlySet<string>) => ReadonlySet<string>) => void;
};

type CarryApi = (spec: CarrySpec) => Promise<void>;

const CarryCtx = createContext<CarryCtxValue | null>(null);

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
    const atRest = rest.current({ x: b.x - origin.x, y: b.y - origin.y, w: b.w, h: b.h });
    const to = spec.toAdjust ? spec.toAdjust(atRest) : atRest;
    spec.onStart?.();
    await new Promise<void>((resolve) => {
      const key = next.current++;
      const land = () => {
        setFlights((all) => all.filter((f) => f.key !== key));
        resolve();
      };
      setFlights((all) => [
        ...all,
        {
          key,
          from,
          to,
          ms: spec.ms,
          lift: spec.lift ?? DEFAULT_LIFT,
          rim: spec.rim ?? 0,
          render: spec.render,
          land,
        },
      ]);
    });
  };

  // Every slot on the stage, by scope then name. Written by the slots' ref
  // callbacks, read when a carry starts: never rendered from.
  const [slots] = useState(() => new Map<string, Map<string, Slot>>());
  const [hidden, setHidden] = useState<ReadonlySet<string>>(() => new Set());

  return (
    <CarryCtx value={{ fly, flights, slots, hidden, setHidden }}>{children}</CarryCtx>
  );
}

const ScopeCtx = createContext<string>("");

/** Names the scope the `CarrySlot`s inside it belong to (a wizard step, say). */
export function CarryScope({ name, children }: { name: string; children: ReactNode }) {
  return <ScopeCtx value={name}>{children}</ScopeCtx>;
}

const slotKey = (scope: string, name: string) => `${scope}/${name}`;

/**
 * A piece that can travel to a slot of the same name in another scope
 * (`useCarryBetween`). It hides while its copy is in the air, at both ends.
 * Off a stage it is a plain view.
 */
export function CarrySlot({
  name,
  scope,
  render,
  children,
}: {
  name: string;
  /** Overrides the surrounding `CarryScope`. */
  scope?: string;
  /** The copy that flies from here: the piece drawn on its own. */
  render: () => ReactNode;
  children: ReactNode;
}) {
  const ctx = use(CarryCtx);
  const inherited = use(ScopeCtx);
  const at = scope ?? inherited;
  const key = slotKey(at, name);
  const hidden = ctx?.hidden.has(key) ?? false;
  const slots = ctx?.slots;
  return (
    <View
      style={hidden ? { opacity: 0 } : undefined}
      ref={(node) => {
        if (!slots || !node) return;
        let named = slots.get(at);
        if (!named) {
          named = new Map();
          slots.set(at, named);
        }
        named.set(name, { node, render });
        return () => {
          if (slots.get(at)?.get(name)?.node === node) slots.get(at)?.delete(name);
        };
      }}
    >
      {children}
    </View>
  );
}

export type CarryBetween = {
  /** The scopes: the pieces leave `from` for the slots of the same names in `to`. */
  from: string;
  to: string;
  names: readonly string[];
  ms: number;
  lift?: number;
  rim?: number;
  toAdjust?: (r: Rect) => Rect;
};

/**
 * Carries every named piece found in both scopes, at once; resolves when all
 * have landed. Both ends of each stay hidden while its copy flies. Under
 * Reduce Motion, nothing flies.
 */
export function useCarryBetween(): (c: CarryBetween) => Promise<void> {
  const ctx = use(CarryCtx);
  return async (c) => {
    if (!ctx) return;
    const { slots, fly, setHidden } = ctx;
    const flights = c.names.flatMap((name) => {
      const a = slots.get(c.from)?.get(name);
      const b = slots.get(c.to)?.get(name);
      if (!a || !b) return [];
      const ends = [slotKey(c.from, name), slotKey(c.to, name)];
      return [
        fly({
          from: { current: a.node },
          to: { current: b.node },
          ms: c.ms,
          lift: c.lift,
          rim: c.rim,
          toAdjust: c.toAdjust,
          render: a.render,
          onStart: () =>
            setHidden((h) => {
              const next = new Set(h);
              for (const k of ends) next.add(k);
              return next;
            }),
        }).finally(() =>
          setHidden((h) => {
            const next = new Set(h);
            for (const k of ends) next.delete(k);
            return next;
          }),
        ),
      ];
    });
    await Promise.all(flights);
  };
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
  const { from, to, ms, lift, rim, land } = flight;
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
      {rim > 0 ? <Rim u={u} width={rim} radius={Math.min(from.w, from.h) / 2} /> : null}
    </Animated.View>
  );
}

/** A white ring that grows round the copy as it travels (`carry`'s `rim`). */
function Rim({ u, width, radius }: { u: SharedValue<number>; width: number; radius: number }) {
  const style = useAnimatedStyle(() => {
    const w = width * u.get();
    return { borderWidth: w, top: -w, left: -w, right: -w, bottom: -w, borderRadius: radius + w };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: "absolute", borderColor: Colors.light.navyInk }, style]}
    />
  );
}
