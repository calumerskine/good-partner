import {
  createContext,
  use,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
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
import { CardBack } from "@/components/table/card-back";
import { GroundShadow } from "./ground-shadow";

/** A box in the stage's own coordinates. */
export type Rect = { x: number; y: number; w: number; h: number };

export type CarrySpec = {
  /** The real piece where it is now. */
  from: RefObject<View | null>;
  /** Its slot where it is going. Measured where it will be at rest, even mid-pan. */
  to?: RefObject<View | null>;
  /** Or where it is going, already known, in the stage's coordinates: the
   *  flight can start before the destination is mounted. */
  toRect?: Rect;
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
  /** The moving layers the two ends sit in (a wizard step mid-pan), if any:
   *  each end is placed by its offset inside its layer, set on the layer's
   *  box at rest (`ScopeFrame`). */
  fromFrame?: ScopeFrame;
  toFrame?: ScopeFrame;
  /** Called once both ends are measured, on the frame the copy appears. */
  onStart?: () => void;
  /** Turns the copy from the first to the second angle (degrees) on the way,
   *  swaying back a little at the top of the arc (`toBridge`'s 9u − 6·air). */
  turn?: readonly [number, number];
  /** The card back's opacity over the copy at the start and the end: [0, 1]
   *  turns a card face down as it goes, crossfading between 35% and 75%. */
  back?: readonly [number, number];
};

type Flight = {
  key: number;
  from: Rect;
  to: Rect;
  ms: number;
  lift: number;
  rim: number;
  turn?: readonly [number, number];
  back?: readonly [number, number];
  render: () => ReactNode;
  land: () => void;
};

/**
 * A layer that moves its whole scope (a wizard step in a pan): its own view,
 * and an untransformed view with the same box at rest.
 *
 * Why: `measureInWindow` sees a Reanimated transform only as it stood at the
 * last React commit, so a slot inside a moving layer measures with a stale
 * offset — sometimes the pan's first frame (a screen away), sometimes none,
 * sometimes part of one. Measured in the same pass, the slot and its layer
 * carry the same stale offset; their difference, laid on the rest box, is
 * where the slot will be when the layer lands.
 */
export type ScopeFrame = {
  moving: RefObject<View | null>;
  rest: RefObject<View | null>;
};

/** A named piece that can travel: its view, and how to draw its copy. */
type Slot = { node: View; render: () => ReactNode };

type CarryCtxValue = {
  fly: CarryApi;
  flights: Flight[];
  slots: Map<string, Map<string, Slot>>;
  frames: Map<string, ScopeFrame>;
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

/** `r` measured inside `frame`'s moving layer, placed on the layer's rest box. */
async function inFrame(r: Rect | null, frame?: ScopeFrame): Promise<Rect | null> {
  if (!r || !frame) return r;
  const [moving, rest] = await Promise.all([measure(frame.moving), measure(frame.rest)]);
  if (!moving || !rest || moving.w === 0 || rest.w === 0) return r;
  const k = moving.w / rest.w;
  return {
    x: rest.x + (r.x - moving.x) / k,
    y: rest.y + (r.y - moving.y) / k,
    w: r.w / k,
    h: r.h / k,
  };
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
    const [origin, a, b] = await Promise.all([
      measure(root),
      measure(spec.from).then((r) => inFrame(r, spec.fromFrame)),
      spec.to ? measure(spec.to).then((r) => inFrame(r, spec.toFrame)) : Promise.resolve(null),
    ]);
    if (!origin || !a || a.w === 0 || a.h === 0) return;
    if (!spec.toRect && !b) return;
    const from = { x: a.x - origin.x, y: a.y - origin.y, w: a.w, h: a.h };
    const atRest = spec.toRect ?? rest.current({ x: b!.x - origin.x, y: b!.y - origin.y, w: b!.w, h: b!.h });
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
          turn: spec.turn,
          back: spec.back,
          render: spec.render,
          land,
        },
      ]);
    });
  };

  // Every slot on the stage, by scope then name. Written by the slots' ref
  // callbacks, read when a carry starts: never rendered from.
  const [slots] = useState(() => new Map<string, Map<string, Slot>>());
  const [frames] = useState(() => new Map<string, ScopeFrame>());
  const [hidden, setHidden] = useState<ReadonlySet<string>>(() => new Set());

  return (
    <CarryCtx value={{ fly, flights, slots, frames, hidden, setHidden }}>{children}</CarryCtx>
  );
}

const ScopeCtx = createContext<string>("");

/**
 * Names the scope the `CarrySlot`s inside it belong to (a wizard step, say).
 * `frame`: the layer that moves the whole scope, if one does (`ScopeFrame`).
 */
export function CarryScope({
  name,
  frame,
  children,
}: {
  name: string;
  frame?: ScopeFrame;
  children: ReactNode;
}) {
  const frames = use(CarryCtx)?.frames;
  useEffect(() => {
    if (!frames || !frame) return;
    frames.set(name, frame);
    return () => {
      if (frames.get(name) === frame) frames.delete(name);
    };
  }, [frames, name, frame]);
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
  style,
  onShow,
  children,
}: {
  name: string;
  /** Overrides the surrounding `CarryScope`. */
  scope?: string;
  /** The copy that flies from here: the piece drawn on its own. */
  render: () => ReactNode;
  /** The slot's own box (a deck lies absolutely over its region). */
  style?: StyleProp<ViewStyle>;
  /** The piece shows again after a flight (a copy has just landed here). */
  onShow?: () => void;
  children: ReactNode;
}) {
  const ctx = use(CarryCtx);
  const inherited = use(ScopeCtx);
  const at = scope ?? inherited;
  const key = slotKey(at, name);
  // `*/name`: a slot of this name anywhere (a destination not yet mounted).
  const hidden = (ctx?.hidden.has(key) || ctx?.hidden.has(slotKey("*", name))) ?? false;
  const slots = ctx?.slots;
  const wasHidden = useRef(hidden);
  useEffect(() => {
    if (wasHidden.current && !hidden) onShow?.();
    wasHidden.current = hidden;
  }, [hidden, onShow]);
  return (
    <View
      style={[style, hidden ? { opacity: 0 } : null]}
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
  turn?: readonly [number, number];
  back?: readonly [number, number];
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
    const { slots, frames, fly, setHidden } = ctx;
    const flights = c.names.flatMap((name) => {
      const a = slots.get(c.from)?.get(name);
      const b = slots.get(c.to)?.get(name);
      if (!a || !b) return [];
      const ends = [slotKey(c.from, name), slotKey(c.to, name)];
      return [
        fly({
          from: { current: a.node },
          to: { current: b.node },
          fromFrame: frames.get(c.from),
          toFrame: frames.get(c.to),
          ms: c.ms,
          lift: c.lift,
          rim: c.rim,
          toAdjust: c.toAdjust,
          turn: c.turn,
          back: c.back,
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

export type CarryOut = {
  /** The slot, in the surrounding scope, whose piece leaves. */
  name: string;
  /** Where it lands, in the stage's coordinates. */
  to: Rect;
  ms: number;
  lift?: number;
  turn?: readonly [number, number];
  back?: readonly [number, number];
  /** How long the piece's own slot stays empty after the landing: its region
   *  may still be leaving the screen. */
  holdMs?: number;
};

/**
 * Sends a piece from this scope to a place already known, at once — without
 * waiting for the destination to mount and be measured (`toBridge`: the
 * program card leaves on the press and the camera follows). Every slot of the
 * same name stays hidden until it lands, so the one that mounts at the
 * destination appears as the copy arrives.
 */
export function useCarryOut(): (c: CarryOut) => Promise<void> {
  const ctx = use(CarryCtx);
  const scope = use(ScopeCtx);
  return async (c) => {
    if (!ctx) return;
    const slot = ctx.slots.get(scope)?.get(c.name);
    if (!slot) return;
    const own = slotKey(scope, c.name);
    const anywhere = slotKey("*", c.name);
    const edit = (add: string[], remove: string[]) =>
      ctx.setHidden((h) => {
        const next = new Set(h);
        for (const k of add) next.add(k);
        for (const k of remove) next.delete(k);
        return next;
      });
    await ctx.fly({
      from: { current: slot.node },
      fromFrame: ctx.frames.get(scope),
      toRect: c.to,
      ms: c.ms,
      lift: c.lift,
      turn: c.turn,
      back: c.back,
      render: slot.render,
      onStart: () => edit([own, anywhere], []),
    });
    edit([], [anywhere]);
    setTimeout(() => edit([], [own]), c.holdMs ?? 0);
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
  const { from, to, ms, lift, rim, land, turn, back } = flight;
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
    const rz = turn ? turn[0] + (turn[1] - turn[0]) * e - 6 * air.get() : 0;
    return {
      transform: [
        { translateX: (to.x - from.x) * e },
        { translateY: (to.y - from.y) * e - lift * air.get() },
        { scaleX: 1 + (to.w / from.w - 1) * e },
        { scaleY: 1 + (to.h / from.h - 1) * e },
        // About the copy's centre, not the corner the travel is measured from.
        { translateX: from.w / 2 },
        { translateY: from.h / 2 },
        { rotate: `${rz}deg` },
        { translateX: -from.w / 2 },
        { translateY: -from.h / 2 },
      ],
    };
  });
  // The face-down side, crossfading in over 35–75% of the travel.
  const backStyle = useAnimatedStyle(() => {
    if (!back) return { opacity: 0 };
    const k = Math.min(1, Math.max(0, (q.get() - 0.35) / 0.4));
    return { opacity: back[0] + (back[1] - back[0]) * k };
  });
  const faceStyle = useAnimatedStyle(() => {
    if (!back) return { opacity: 1 };
    const k = Math.min(1, Math.max(0, (q.get() - 0.35) / 0.4));
    return { opacity: 1 - (back[0] + (back[1] - back[0]) * k) };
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
      <Animated.View style={[StyleSheet.absoluteFill, faceStyle]}>{flight.render()}</Animated.View>
      {back ? (
        <Animated.View style={[StyleSheet.absoluteFill, backStyle]}>
          <CardBack />
        </Animated.View>
      ) : null}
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
