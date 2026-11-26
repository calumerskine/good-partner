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
  cancelAnimation,
  makeMutable,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { Motion } from "@/constants/motion";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { Colors } from "@/theme";
import { CardBack } from "@/components/table/card-back";
import { GroundShadow } from "./ground-shadow";
import { disown, hiddenKeys, own, settle, type Owners } from "./carry-owners";

/** A box in the stage's own coordinates. */
export type Rect = { x: number; y: number; w: number; h: number };

/**
 * Where a copy is drawn. `table`: above the table and its overlay, under the
 * HUD. `hud`: above everything, the HUD included (a token landing in the
 * onboarding tray). Only the drawing: whether an end is measured through the
 * camera is the slot's own business (`CarryOffCamera`, `toOffCamera`).
 */
export type CarryLayer = "table" | "hud";

/** The travel's curve: `inOut` (the default) or `out` (a token sent home). */
export type CarryEasing = "inOut" | "out";

export type CarrySpec = {
  /** The real piece where it is now. */
  from: RefObject<View | null>;
  /** Its slot where it is going. Measured where it will be at rest, even mid-pan. */
  to?: RefObject<View | null>;
  /** Or where it is going, already known, in the stage's coordinates: the
   *  flight can start before the destination is mounted. */
  toRect?: Rect;
  /** The `to` slot is outside the camera (the HUD, `CarryOffCamera`): it lands
   *  where it is measured, not where the camera will move it. */
  toOffCamera?: boolean;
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
  /** Where the copy is drawn (default `table`). */
  layer?: CarryLayer;
  /** The travel's curve (default `inOut`); the height stays a sine of raw time. */
  easing?: CarryEasing;
  /** Called once both ends are measured, on the frame the copy appears. */
  onStart?: () => void;
  /** Turns the copy from the first to the second angle (degrees) on the way,
   *  swaying back a little at the top of the arc (`toBridge`'s 9u − 6·air). */
  turn?: readonly [number, number];
  /** The card back's opacity over the copy at the start and the end: [0, 1]
   *  turns a card face down as it goes, crossfading between 35% and 75%. */
  back?: readonly [number, number];
  /** The destination's own copy: the flight keeps its size (no scaling, so no
   *  text is stretched) and cross-fades from `render` to this over the first
   *  `MORPH_BY` of the travel. For a piece that changes shape on the way (the
   *  program card closing up into the overview's header). */
  morph?: () => ReactNode;
};

/** A morphing flight has become its destination this far through the travel. */
const MORPH_BY = 0.35;

type Flight = {
  key: number;
  layer: CarryLayer;
  easing: CarryEasing;
  from: Rect;
  to: Rect;
  ms: number;
  lift: number;
  rim: number;
  turn?: readonly [number, number];
  back?: readonly [number, number];
  render: () => ReactNode;
  morph?: () => ReactNode;
  /** Ends the flight: runs once, however many times it is called. */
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

/** A named piece that can travel: its view, how to draw its copy, and whether
 *  it sits outside the camera (`CarryOffCamera`). */
type Slot = { node: View; render: () => ReactNode; offCamera: boolean };

type CarryCtxValue = {
  /** `at`: the snap count the carry was asked under (`epoch`); if a snap has
   *  happened since, it does not fly. Defaults to now. */
  fly: (spec: CarrySpec, at?: number) => Promise<void>;
  flights: Flight[];
  slots: Map<string, Map<string, Slot>>;
  frames: Map<string, ScopeFrame>;
  /** The slot keys something keeps hidden (derived from the owners). */
  hidden: ReadonlySet<string>;
  setOwners: (update: (o: Owners) => Owners) => void;
  /** A new owner id (`carry-owners.ts`): a later one is younger. */
  owner: () => number;
  /** How many snaps there have been. */
  epoch: () => number;
  /** Resolves after `ms` — or at once on a snap, under Reduce Motion, or when
   *  the stage goes. */
  wait: (ms: number) => Promise<void>;
  snap: () => void;
  /** Each mounted flight's snap: its timings cut and set to their end. */
  snaps: Map<number, () => void>;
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
  const ids = useRef(0);
  // Bumped by every snap (and when the stage goes): a carry asked for before
  // it, still measuring or waiting its turn, does not fly.
  const snapped = useRef(0);
  // The latest `toRest`, read when a measurement comes back — after the render
  // that started the flight, possibly after the camera has begun to move.
  const rest = useRef(toRest);
  useEffect(() => {
    rest.current = toRest;
  });

  // Mutable books, never rendered from. `airborne`: each flight in the air, by
  // key, with its `land`. `snaps`: each mounted `FlightView`'s snap, by key.
  // `waits`: each wait still running (`at`, `apart`), by its timer, with its
  // resolve. The timer runs on Reanimated's clock, as the flights and the
  // moments do, so the dev time-scale slows a stagger with everything else (a
  // `setTimeout` would keep real time and send the tokens early).
  const [airborne] = useState(() => new Map<number, () => void>());
  const [snaps] = useState(() => new Map<number, () => void>());
  const [waits] = useState(() => new Map<SharedValue<number>, () => void>());

  // When the stage goes, nothing still waiting may fly into it.
  useEffect(
    () => () => {
      snapped.current++;
      for (const [timer, resolve] of waits) {
        cancelAnimation(timer);
        resolve();
      }
      waits.clear();
    },
    [waits],
  );

  const fly = async (spec: CarrySpec, at = snapped.current) => {
    if (reduceMotion || at !== snapped.current) return;
    const [origin, a, b] = await Promise.all([
      measure(root),
      measure(spec.from).then((r) => inFrame(r, spec.fromFrame)),
      spec.to ? measure(spec.to).then((r) => inFrame(r, spec.toFrame)) : Promise.resolve(null),
    ]);
    // Snapped while measuring: it lands before it leaves.
    if (at !== snapped.current) return;
    if (!origin || !a || a.w === 0 || a.h === 0) return;
    if (!spec.toRect && !b) return;
    const from = { x: a.x - origin.x, y: a.y - origin.y, w: a.w, h: a.h };
    const measured = b ? { x: b.x - origin.x, y: b.y - origin.y, w: b.w, h: b.h } : null;
    // A slot outside the camera (the HUD) is where it is; one on the table is
    // moved to where the camera will rest.
    const atRest =
      spec.toRect ?? (spec.toOffCamera ? measured! : rest.current(measured!));
    const to = spec.toAdjust ? spec.toAdjust(atRest) : atRest;
    spec.onStart?.();
    await new Promise<void>((resolve) => {
      const key = next.current++;
      let landed = false;
      const land = () => {
        if (landed) return;
        landed = true;
        airborne.delete(key);
        setFlights((all) => all.filter((f) => f.key !== key));
        resolve();
      };
      airborne.set(key, land);
      setFlights((all) => [
        ...all,
        {
          key,
          layer: spec.layer ?? "table",
          easing: spec.easing ?? "inOut",
          from,
          to,
          ms: spec.ms,
          lift: spec.lift ?? DEFAULT_LIFT,
          rim: spec.rim ?? 0,
          turn: spec.turn,
          back: spec.back,
          render: spec.render,
          morph: spec.morph,
          land,
        },
      ]);
    });
  };

  const wait = (ms: number) =>
    reduceMotion || ms <= 0
      ? Promise.resolve()
      : new Promise<void>((resolve) => {
          const timer = makeMutable(0);
          const done = () => {
            waits.delete(timer);
            resolve();
          };
          waits.set(timer, resolve);
          timer.set(
            withDelay(
              ms,
              withTiming(1, { duration: 0 }, (finished) => {
                "worklet";
                // A snap cancels it (`finished` false) and resolves it itself.
                if (finished) scheduleOnRN(done);
              }),
            ),
          );
        });

  // Every flight in the air lands on this frame; a carry still measuring or
  // waiting its turn does not fly (its ends show as if it had landed).
  const snap = () => {
    snapped.current++;
    for (const [timer, resolve] of waits) {
      cancelAnimation(timer);
      resolve();
    }
    waits.clear();
    for (const [key, land] of airborne) {
      snaps.get(key)?.();
      land();
    }
  };

  // Every slot on the stage, by scope then name. Written by the slots' ref
  // callbacks, read when a carry starts: never rendered from.
  const [slots] = useState(() => new Map<string, Map<string, Slot>>());
  const [frames] = useState(() => new Map<string, ScopeFrame>());
  // Who keeps each slot hidden: holds and flights (`carry-owners.ts`).
  const [owners, setOwners] = useState<Owners>(() => new Map());
  const hidden = hiddenKeys(owners);

  return (
    <CarryCtx
      value={{
        fly,
        flights,
        slots,
        frames,
        hidden,
        setOwners,
        owner: () => ++ids.current,
        epoch: () => snapped.current,
        wait,
        snap,
        snaps,
      }}
    >
      {children}
    </CarryCtx>
  );
}

const ScopeCtx = createContext<string>("");
const OffCameraCtx = createContext(false);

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

/**
 * Marks the `CarrySlot`s inside it as outside the camera: the stage's HUD. A
 * flight to one lands where the slot is measured, not where the camera will
 * move it (`toOffCamera`). Its source end needs nothing: a source is measured
 * where it is.
 */
export function CarryOffCamera({ children }: { children: ReactNode }) {
  return <OffCameraCtx value>{children}</OffCameraCtx>;
}

const slotKey = (scope: string, name: string) => `${scope}/${name}`;

/**
 * A piece that can travel to a slot of the same name in another scope
 * (`useCarryBetween`). It hides while its copy is in the air, at both ends,
 * and while a hold is on it (`useCarryHold`). Off a stage it is a plain view.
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
  /** The piece shows again after being hidden, for any reason (a copy has
   *  just landed here, a hold was released, a snap). */
  onShow?: () => void;
  children: ReactNode;
}) {
  const ctx = use(CarryCtx);
  const inherited = use(ScopeCtx);
  const offCamera = use(OffCameraCtx);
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
        named.set(name, { node, render, offCamera });
        return () => {
          if (slots.get(at)?.get(name)?.node === node) slots.get(at)?.delete(name);
        };
      }}
    >
      {children}
    </View>
  );
}

/**
 * Hides slots now, before any carry to them is measured (a filled socket must
 * not flash for the frames a measurement takes). Call it in a layout effect,
 * then carry, then release. The release un-hides only what this hold still
 * owns: a flight that has ended on a key has already cleared the holds placed
 * for it (so a release after `await carryBetween(...)` is a no-op), and a key
 * a flight in the air or a later hold owns stays hidden.
 */
export function useCarryHold(): (
  keys: readonly { scope: string; name: string }[],
) => () => void {
  const ctx = use(CarryCtx);
  return (keys) => {
    if (!ctx) return () => {};
    const id = ctx.owner();
    const held = keys.map((k) => slotKey(k.scope, k.name));
    ctx.setOwners((o) => own(o, held, { id, kind: "hold" }));
    return () => ctx.setOwners((o) => disown(o, held, id));
  };
}

/**
 * Snaps every carry (spec §6 input rule: a touch-down during a move snaps it,
 * flights included). Each flight in the air lands on this frame — its copy set
 * to its end, its `land` run once — and a carry still measuring or waiting its
 * turn (`at`, `apart`) does not fly: its ends show as if it had landed.
 */
export function useCarrySnap(): () => void {
  const ctx = use(CarryCtx);
  return () => ctx?.snap();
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
  /** Cross-fade to the destination slot's own copy at its own size, rather
   *  than scaling the source's (`CarrySpec.morph`). */
  morph?: boolean;
  /** Where the copies are drawn (default `table`). */
  layer?: CarryLayer;
  /** The travel's curve (default `inOut`). */
  easing?: CarryEasing;
  /** A stagger: name *i* (by its place in `names`) leaves `apart · i` ms after
   *  the call, each measured when it leaves. Default 0: all at once. */
  apart?: number;
  /** The first leaves `at` ms after the call (the stagger counts from there).
   *  A wait like the stagger's: a snap before it ends means nothing flies,
   *  and the promise resolves at once. Default 0. */
  at?: number;
  /** On the frame each copy appears (both its ends now hidden): a caller that
   *  must keep the source empty after the landing holds it here, younger than
   *  the flight, so the landing does not clear it (`useCarryHold`). */
  onLeave?: (name: string) => void;
};

/**
 * Carries every named piece found in both scopes; resolves when all have
 * landed. Both ends of each stay hidden while its copy flies; when it lands
 * they show, with any hold placed for it cleared (`useCarryHold`). A slot in
 * the HUD (`CarryOffCamera`) is measured where it is, one on the table where
 * the camera will rest. Under Reduce Motion, nothing flies (and nothing waits).
 */
export function useCarryBetween(): (c: CarryBetween) => Promise<void> {
  const ctx = use(CarryCtx);
  return async (c) => {
    if (!ctx) return;
    const { slots, frames, fly, setOwners, owner, epoch, wait } = ctx;
    const at = epoch();
    const apart = c.apart ?? 0;
    const start = c.at ?? 0;
    const flights = c.names.map(async (name, i) => {
      // Owned from the call, so it clears the holds placed before it.
      const id = owner();
      const delay = start + apart * i;
      if (delay > 0) await wait(delay);
      const a = slots.get(c.from)?.get(name);
      const b = slots.get(c.to)?.get(name);
      if (!a || !b) return;
      const ends = [slotKey(c.from, name), slotKey(c.to, name)];
      // A flight that never leaves (a snap during its wait, a stale epoch)
      // still leaves its source as `onLeave` asks: the hold placed for it is
      // younger than this flight, so the `settle` below keeps it, and the
      // piece is not shown in both places for a frame before the caller's
      // `.then`.
      let left = false;
      try {
        await fly(
          {
            from: { current: a.node },
            to: { current: b.node },
            toOffCamera: b.offCamera,
            fromFrame: frames.get(c.from),
            toFrame: frames.get(c.to),
            ms: c.ms,
            lift: c.lift,
            rim: c.rim,
            toAdjust: c.toAdjust,
            turn: c.turn,
            back: c.back,
            morph: c.morph ? b.render : undefined,
            layer: c.layer,
            easing: c.easing,
            render: a.render,
            onStart: () => {
              left = true;
              setOwners((o) => own(o, ends, { id, kind: "flight" }));
              c.onLeave?.(name);
            },
          },
          at,
        );
      } finally {
        if (!left) c.onLeave?.(name);
        setOwners((o) => settle(o, ends, id));
      }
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
    const mine = slotKey(scope, c.name);
    const anywhere = slotKey("*", c.name);
    const id = ctx.owner();
    await ctx.fly({
      from: { current: slot.node },
      fromFrame: ctx.frames.get(scope),
      toRect: c.to,
      ms: c.ms,
      lift: c.lift,
      turn: c.turn,
      back: c.back,
      render: slot.render,
      onStart: () => ctx.setOwners((o) => own(o, [mine, anywhere], { id, kind: "flight" })),
    });
    ctx.setOwners((o) => settle(o, [anywhere], id));
    setTimeout(() => ctx.setOwners((o) => settle(o, [mine], id)), c.holdMs ?? 0);
  };
}

/**
 * The flights in the air on one layer: `table` where the stage puts its
 * overlay (under the HUD), `hud` over everything.
 */
export function CarryFlights({ layer }: { layer: CarryLayer }) {
  const flights = (use(CarryCtx)?.flights ?? []).filter((f) => f.layer === layer);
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
  const { key, from, to, ms, lift, rim, land, turn, back, easing, morph } = flight;
  // A plain flag for the worklets below (they must not capture the function).
  const morphs = morph !== undefined;
  const snaps = use(CarryCtx)?.snaps;
  // Raw time for the height, eased time for the travel: two timings of one length.
  const q = useSharedValue(0);
  const u = useSharedValue(0);

  useEffect(() => {
    u.set(
      withTiming(1, {
        duration: ms,
        easing: easing === "out" ? Motion.easing.out : Motion.easing.inOut,
      }),
    );
    q.set(
      withTiming(1, { duration: ms, easing: Motion.easing.linear }, (finished) => {
        if (finished) scheduleOnRN(land);
      }),
    );
  }, [q, u, ms, land, easing]);

  // A snap puts the copy at its end on this frame; the provider lands it
  // (a cut timing reports unfinished, so it would not land itself).
  useEffect(() => {
    if (!snaps) return;
    snaps.set(key, () => {
      cancelAnimation(q);
      cancelAnimation(u);
      q.set(1);
      u.set(1);
    });
    return () => {
      snaps.delete(key);
    };
  }, [snaps, key, q, u]);

  // The reference's `carry`: position and size on the travel's curve, height
  // on a sine of raw time, so it is highest at the middle of the flight.
  const air = useDerivedValue(() => Math.sin(Math.PI * q.get()));
  const style = useAnimatedStyle(() => {
    const e = u.get();
    const rz = turn ? turn[0] + (turn[1] - turn[0]) * e - 6 * air.get() : 0;
    return {
      transform: [
        { translateX: (to.x - from.x) * e },
        { translateY: (to.y - from.y) * e - lift * air.get() },
        { scaleX: morphs ? 1 : 1 + (to.w / from.w - 1) * e },
        { scaleY: morphs ? 1 : 1 + (to.h / from.h - 1) * e },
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
  // A morph: the source's copy gives way to the destination's.
  const morphStyle = useAnimatedStyle(() => ({ opacity: Math.min(1, q.get() / MORPH_BY) }));
  const faceStyle = useAnimatedStyle(() => {
    if (morphs) return { opacity: 1 - Math.min(1, q.get() / MORPH_BY) };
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
      {morph ? (
        <Animated.View style={[StyleSheet.absoluteFill, morphStyle]}>{morph()}</Animated.View>
      ) : null}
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
