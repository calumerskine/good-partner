import {
  createContext,
  use,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  StyleSheet,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from "react-native";
import Animated, {
  cancelAnimation,
  interpolate,
  interpolateColor,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Motion } from "@/constants/motion";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { Colors } from "@/theme";
import { CarryFlights, CarryOffCamera, CarryProvider, type Rect } from "./carry";
import {
  cameraAt,
  panAt,
  pullOutAt,
  worldTransform,
  type Camera,
  type Cell,
  type Size,
} from "./camera";

/**
 * The one stage (spec §10 A). The app is a tabletop seen from above; every
 * screen is a region of it at a fixed cell, and going somewhere is a camera
 * move, not a route. Layers, bottom to top:
 *
 *   ground   — the table's colour: canvas by day, navy at night.
 *   world    — every region, at its cell, under one camera transform.
 *   overlay  — above the world and outside the camera: carried objects, sheets,
 *              the paywall gate.
 *   HUD      — the top row, the footer button and the tab bar. Outside the
 *              camera, never moves with it, and owns the safe-area insets.
 *   HUD flights — carried objects bound for the HUD or leaving it (a token
 *              into the onboarding tray), above everything.
 *
 * The app mounts exactly one stage, for its whole life: onboarding and home
 * are scenes on the same table (the wizard one screen left of Today), so a
 * hand-off between them is a camera move, not a remount (spec §10 A, C).
 *
 * Its seam is `go(region, move)`. A `pan` or a `drop` animates the camera on
 * `Motion.easing.inOut`, pulling out a little at the middle of the move
 * (`panAt`); a `cut` — and every move under Reduce Motion — jumps. While a
 * move is in flight the region being left stays mounted (`leaving`) so both
 * ends are on screen; it takes no touches and is hidden from the screen
 * reader. `pull-out` is the finale's: out over the table and back in.
 */

export type RegionId = "wizard" | "today" | "board" | "profile" | "next";

/** Where each region sits on the table, in screens. */
export const CELLS: Record<RegionId, Cell> = {
  wizard: { col: -1, row: 0 },
  today: { col: 0, row: 0 },
  board: { col: 0, row: 1 },
  profile: { col: 1, row: 0 },
  // Above Today: the next program is a pan up, the opposite move from the
  // finished program's board below.
  next: { col: 0, row: -1 },
};

/**
 * The table's extent, in screens: the smallest box holding every cell. The
 * world view is exactly this box, so every region lies inside its parent's
 * bounds — Android does not deliver a touch to a child outside its parent.
 */
const cols = Object.values(CELLS).map((c) => c.col);
const rows = Object.values(CELLS).map((c) => c.row);
export const WORLD = {
  col: Math.min(...cols),
  row: Math.min(...rows),
  cols: Math.max(...cols) - Math.min(...cols) + 1,
  rows: Math.max(...rows) - Math.min(...rows) + 1,
};

/** How far below its place the tab bar starts when it rises (and ends when it drops): past the screen's edge. */
const TAB_RISE = 140;

/** The reference's footer bottom padding (`.hud-foot`), a floor where there is no home indicator. */
const FOOTER_FLOOR = 22;

/**
 * The HUD's top row under the safe area: 16 above, the 44 pt back icon, 4
 * below. A region under a floating top row (`topFloats`) clears it by this.
 */
export const HUD_ROW = 64;

export type Move =
  | { kind: "cut" }
  | { kind: "pan"; ms: number; pull: number }
  | { kind: "drop" }
  /**
   * The finale's camera (`celebrate-program`): right out over the table to the
   * point between `via` and the target, then in on the target. Plays even when
   * the camera already rests on the target (day 20 arrives from the week).
   */
  | { kind: "pull-out"; via: RegionId };

export type StageController = {
  region: RegionId;
  /** The region the camera is moving away from, while a move is in flight. */
  leaving: RegionId | null;
  /** Counts the moves that have landed — a region focuses its heading on each. */
  arrivals: number;
  go(to: RegionId, move?: Move): void;
  /** Ends any move in flight at its destination. A HUD press calls this first. */
  snap(): void;
  /** Where the camera is going (or resting) — ahead of `region` inside a handler. */
  destination: SharedValue<RegionId>;
  camera: {
    x: SharedValue<number>;
    y: SharedValue<number>;
    k: SharedValue<number>;
  };
  /** The move in flight, 0..1 eased; 1 at rest. The HUD reads it to step aside. */
  progress: SharedValue<number>;
  /**
   * A moment's own nudge of the whole table, on top of the camera: `dip` px
   * down (the commit's contact, spec §9 rule 3 — once, 3px), and a `lean` —
   * a zoom of `k` about the screen point at height `y` (the cascade leans
   * 4.5% toward the week track). Written by the moment's clip; 0 and 1 at
   * rest. Never under Reduce Motion.
   */
  dip: SharedValue<number>;
  lean: { k: SharedValue<number>; y: SharedValue<number> };
  /** 0 = day (canvas ground), 1 = night (navy ground). */
  night: SharedValue<number>;
  setNight(on: boolean, ms?: number): void;
  /** The stage's measured size. Written by `Stage`; read by `go` to place the camera. */
  size: SharedValue<Size>;
};

/** How long a move takes and how far it pulls out; null is a cut. */
function moveShape(move: Move): { ms: number; pull: number } | null {
  switch (move.kind) {
    case "pan":
      return { ms: move.ms, pull: move.pull };
    case "drop":
      return Motion.camera.drop;
    case "pull-out":
      return { ms: Motion.camera.pullOut.out + Motion.camera.pullOut.in, pull: 0 };
    case "cut":
      return null;
  }
}

/**
 * The app's one controller. `initial` is read once — the camera starts at rest
 * on that region, so the first frame is already the right one.
 */
export function useStageController(initial: RegionId): StageController {
  const win = useWindowDimensions();
  const reduceMotion = useReduceMotion();
  const [region, setRegion] = useState<RegionId>(initial);
  const [leaving, setLeaving] = useState<RegionId | null>(null);
  const [arrivals, setArrivals] = useState(0);
  const [start] = useState(() =>
    cameraAt(CELLS[initial], { w: win.width, h: win.height }),
  );
  const size = useSharedValue<Size>({ w: win.width, h: win.height });
  const x = useSharedValue(start.x);
  const y = useSharedValue(start.y);
  const k = useSharedValue(start.k);
  const night = useSharedValue(0);
  const nightTarget = useSharedValue(0);
  // Where the camera is going, not where the render that made this closure
  // thought it was: `go(a)` then `snap()` in one handler must stay on `a`.
  const destination = useSharedValue<RegionId>(initial);
  // The move in flight: `progress` runs 0..1 (already eased) and the reaction
  // below writes the camera from it. `moving` gates the reaction, so a cut
  // that lands mid-move is never overwritten by a late frame of the move.
  const progress = useSharedValue(1);
  const dip = useSharedValue(0);
  const leanK = useSharedValue(1);
  const leanY = useSharedValue(0);
  const moving = useSharedValue(false);
  const from = useSharedValue<Camera>(start);
  const to = useSharedValue<Camera>(start);
  const pull = useSharedValue(0);
  /** A pull-out's `via` camera; null for a pan or a drop. */
  const via = useSharedValue<Camera | null>(null);

  useAnimatedReaction(
    () => progress.get(),
    (u) => {
      if (!moving.get()) return;
      const v = via.get();
      const c =
        v === null
          ? panAt(from.get(), to.get(), u, pull.get())
          : pullOutAt(from.get(), v, to.get(), u, Motion.camera.pullOut, Motion.bezier.inOut);
      x.set(c.x);
      y.set(c.y);
      k.set(c.k);
    },
  );

  const cutTo = (target: RegionId) => {
    moving.set(false);
    cancelAnimation(progress);
    progress.set(1);
    const c = cameraAt(CELLS[target], size.get());
    cancelAnimation(x);
    cancelAnimation(y);
    cancelAnimation(k);
    x.set(c.x);
    y.set(c.y);
    k.set(c.k);
  };

  const land = (target: RegionId) => {
    // A newer move has taken over: it lands on its own.
    if (destination.get() !== target) return;
    moving.set(false);
    setLeaving(null);
    setArrivals((n) => n + 1);
  };

  return {
    region,
    leaving,
    arrivals,
    go(target, move = { kind: "cut" }) {
      const was = destination.get();
      destination.set(target);
      const shape = moveShape(move);
      const pullOut = move.kind === "pull-out";
      if (shape === null || reduceMotion || (was === target && !pullOut)) {
        cutTo(target);
        setLeaving(null);
        setRegion(target);
        setArrivals((n) => n + 1);
        return;
      }
      // From wherever the camera is now — a move begun mid-move starts there.
      from.set({ x: x.get(), y: y.get(), k: k.get() });
      to.set(cameraAt(CELLS[target], size.get()));
      pull.set(shape.pull);
      via.set(pullOut ? cameraAt(CELLS[move.via], size.get()) : null);
      cancelAnimation(progress);
      progress.set(0);
      moving.set(true);
      progress.set(
        withTiming(
          1,
          // A pull-out eases each of its two legs itself: linear time here.
          { duration: shape.ms, easing: pullOut ? Motion.easing.linear : Motion.easing.inOut },
          (finished) => {
            if (finished) scheduleOnRN(land, target);
          },
        ),
      );
      // A pull-out onto the region it rests on leaves nothing behind.
      setLeaving(was === target ? null : was);
      setRegion(target);
    },
    snap() {
      const wasMoving = moving.get();
      cutTo(destination.get());
      cancelAnimation(night);
      night.set(nightTarget.get());
      if (wasMoving) {
        setLeaving(null);
        setArrivals((n) => n + 1);
      }
    },
    destination,
    camera: { x, y, k },
    progress,
    dip,
    lean: { k: leanK, y: leanY },
    night,
    setNight(on, ms = 0) {
      const target = on ? 1 : 0;
      nightTarget.set(target);
      cancelAnimation(night);
      // Reduce Motion: Snap — the same end state, no fade.
      if (ms > 0 && !reduceMotion) {
        night.set(
          withTiming(target, { duration: ms, easing: Motion.easing.inOut }),
        );
      } else {
        night.set(target);
      }
    },
    size,
  };
}

type StageContext = {
  controller: StageController;
  size: Size;
  /** How much of the screen the HUD covers, top and bottom, safe area included. */
  hud: { top: number; bottom: number };
  /**
   * The bottom inset the move's destination will have once it lands: less than
   * `hud.bottom` while the tab bar drops away (`tabsAway`), else the same.
   */
  bottomAfter: number;
  setCovers: (update: (n: number) => number) => void;
  setModals: (update: (n: number) => number) => void;
  /** Modals drawn inside a region (a region sheet): counted apart, they do not hide the world. */
  setRegionModals: (update: (n: number) => number) => void;
  /** Either counter above zero: some sheet or full screen is up. */
  modalOpen: boolean;
};

const StageCtx = createContext<StageContext | null>(null);

/** @internal — the region a component is drawn in; `Region` provides it. */
export const RegionIdCtx = createContext<RegionId | null>(null);

function useStageContext(): StageContext {
  const ctx = use(StageCtx);
  if (!ctx) throw new Error("useStage must be used inside a <Stage>");
  return ctx;
}

/** The stage's controller, or null off a stage (the gallery's bare screens). */
export function useOptionalStage(): StageController | null {
  return use(StageCtx)?.controller ?? null;
}

/** The controller of the stage this component is on. */
export function useStage(): StageController {
  return useStageContext().controller;
}

/** @internal — `Region` places itself with these. */
export function useStageLayout(): { controller: StageController; size: Size } {
  const { controller, size } = useStageContext();
  return { controller, size };
}

/**
 * What a region's content must clear: the HUD's height at the top and the
 * bottom, safe area included. The HUD owns the insets, so a region pads by
 * these instead of reading the safe area itself.
 */
export function useHudInsets(): { top: number; bottom: number } {
  const { controller, hud, bottomAfter } = useStageContext();
  const region = use(RegionIdCtx);
  // The region a move is landing on is padded for the HUD it will have, so
  // nothing in it shifts on the frame the tab bar goes.
  const live =
    region !== null && region === controller.region ? { top: hud.top, bottom: bottomAfter } : null;
  // Every other region keeps the room it last had on stage, so the one left
  // behind never changes size off screen. The next-program screen unmounts
  // the tab bar once the pan up lands: Today's scroll view grew by its height,
  // and a short scroll clamped to the top while the player was away.
  const [held, setHeld] = useState(live ?? hud);
  if (live && (live.top !== held.top || live.bottom !== held.bottom)) setHeld(live);
  if (live) return live;
  return region === null ? hud : held;
}

/**
 * An overlay that draws a full-screen modal of its own (the kept-day sheet)
 * takes the HUD away while it is up, so the tab bar does not sit on top of the
 * modal's own controls. The celebrations draw their Continue in the HUD
 * instead, and the scene hands the stage no tab bar while one plays.
 */
export function useCoverHud(covered: boolean): void {
  // Off a stage (the capture gallery's bare screens) there is no HUD to cover.
  const setCovers = use(StageCtx)?.setCovers;
  useEffect(() => {
    if (!covered || !setCovers) return;
    setCovers((n) => n + 1);
    return () => setCovers((n) => n - 1);
  }, [covered, setCovers]);
}

/**
 * An overlay that is modal (the kept-day sheet) takes the world out of the
 * screen reader while it is up. iOS honours the sheet's own
 * `accessibilityViewIsModal`; Android has no such flag, so without this
 * TalkBack could swipe from the sheet onto Today behind the scrim.
 */
export function useModalOverlay(open: boolean): void {
  const ctx = use(StageCtx);
  // Inside a region the modal is part of the world: hiding the world would hide
  // it too, so it counts apart and only `useModalOpen` sees it. Its own
  // `accessibilityViewIsModal` isolates it on iOS.
  const inRegion = use(RegionIdCtx) !== null;
  const set = inRegion ? ctx?.setRegionModals : ctx?.setModals;
  useEffect(() => {
    if (!open || !set) return;
    set((n) => n + 1);
    return () => set((n) => n - 1);
  }, [open, set]);
}

/** Whether any modal is up on this stage: a sheet in the overlay or in a region,
 *  or a full screen. False off a stage. */
export function useModalOpen(): boolean {
  return use(StageCtx)?.modalOpen ?? false;
}

/**
 * What a scene hands the stage: its HUD (top row, footer, tab bar) and its
 * overlay (sheets, the paywall gate) — everything outside the camera.
 */
export type StageHud = {
  top?: ReactNode;
  /**
   * The top row floats over the regions instead of making room in them: the
   * board's back icon, which comes and goes with the camera. Today and
   * Profile, on screen under it while the camera pans, keep their room, so
   * nothing on them moves; the region it belongs to clears it itself
   * (`HUD_ROW`).
   */
  topFloats?: boolean;
  footer?: ReactNode;
  /**
   * The region the footer belongs to. A camera move away from it fades the
   * footer out (and it takes no touches); a move onto it fades it in late —
   * the footer steps aside while the table moves (spec §9, Today ↔ Profile).
   */
  footerRegion?: RegionId;
  tabs?: ReactNode;
  /**
   * The move in flight lands on a region with no tab bar. The bar drops below
   * the screen's edge as the move starts (the rise, backwards), takes no
   * touches, and the region arriving is padded as if it were already gone. The
   * scene keeps passing `tabs` until the camera lands, then stops.
   */
  tabsAway?: boolean;
  /**
   * The tab bar rises as it appears even though the camera cut (Today arriving
   * from onboarding): a move in flight is otherwise what makes it rise. It
   * rises last, after Today's blocks have started (`table.tabArriveAt`).
   */
  tabsArrive?: boolean;
  overlay?: ReactNode;
};

type StageProps = StageHud & {
  controller: StageController;
  children: ReactNode;
};

export function Stage({
  controller,
  top,
  topFloats = false,
  footer,
  footerRegion,
  tabs,
  tabsAway = false,
  tabsArrive = false,
  overlay,
  children,
}: StageProps) {
  const win = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const [size, setSize] = useState<Size>({ w: win.width, h: win.height });
  const [topHeight, setTopHeight] = useState(0);
  const [bottomHeight, setBottomHeight] = useState(0);
  const [tabsHeight, setTabsHeight] = useState(0);
  const [covers, setCovers] = useState(0);
  const [modals, setModals] = useState(0);
  const [regionModals, setRegionModals] = useState(0);
  const root = useRef<View>(null);
  const reduceMotion = useReduceMotion();

  const { camera, night, size: sizeValue, progress, dip, lean } = controller;
  const footerLeaving =
    footerRegion != null && controller.leaving === footerRegion;
  const footerArriving =
    footerRegion != null &&
    controller.leaving !== null &&
    controller.region === footerRegion;
  const day = Colors[scheme].canvas;
  const navy = Colors[scheme].navy;

  const groundStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(night.get(), [0, 1], [day, navy]),
  }));
  // The pinned footer's rule (the lab's `.r1phone .foot`): the border token by day, gone into the ground at night
  // (`.stagephone .foot { border-top: 0 }`).
  const rule = Colors[scheme].border;
  const footRuleStyle = useAnimatedStyle(() => ({
    borderTopColor: interpolateColor(night.get(), [0, 1], [rule, navy]),
  }));

  const worldStyle = useAnimatedStyle(() => {
    const s = sizeValue.get();
    const cam = worldTransform(
      { x: camera.x.get(), y: camera.y.get(), k: camera.k.get() },
      s,
    );
    // A moment's lean: a zoom of `k` about (screen centre, `y`) on top of the
    // camera — screen' = (screen - focus) * k + focus — then its dip.
    const lk = lean.k.get();
    const fx = s.w / 2;
    const fy = lean.y.get();
    const t = {
      translateX: (cam.translateX - fx) * lk + fx,
      translateY: (cam.translateY - fy) * lk + fy + dip.get(),
      scale: cam.scale * lk,
    };
    // `worldTransform` scales about the world's origin; RN scales this view
    // about its own centre, so shift by the difference.
    const cx = (WORLD.col + WORLD.cols / 2) * s.w;
    const cy = (WORLD.row + WORLD.rows / 2) * s.h;
    return {
      transform: [
        { translateX: t.translateX - cx * (1 - t.scale) },
        { translateY: t.translateY - cy * (1 - t.scale) },
        { scale: t.scale },
      ],
    };
  });

  // The footer steps aside for a move: out over the first 40%, in over the last.
  const footerStyle = useAnimatedStyle(() => {
    const u = progress.get();
    const opacity = footerLeaving
      ? interpolate(u, [0, 0.4], [1, 0], "clamp")
      : footerArriving
        ? interpolate(u, [0.6, 1], [0, 1], "clamp")
        : 1;
    return {
      opacity,
      transform: [{ translateY: (1 - opacity) * Motion.distance.nudge }],
    };
  });

  // A box measured on the table now, moved to where it will be once the camera
  // has landed: back to world space through the current camera, then out
  // through the destination's camera at rest.
  const toRest = (r: Rect): Rect => {
    const s = sizeValue.get();
    const k = camera.k.get();
    const at = cameraAt(CELLS[controller.destination.get()], s);
    const wx = (r.x - s.w / 2) / k + camera.x.get();
    const wy = (r.y - s.h / 2) / k + camera.y.get();
    return {
      x: wx - at.x + s.w / 2,
      y: wy - at.y + s.h / 2,
      w: r.w / k,
      h: r.h / k,
    };
  };

  const onLayout = (e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    if (w === size.w && h === size.h) return;
    setSize({ w, h });
    sizeValue.set({ w, h });
    // Re-seat the camera on the region it rests on, at the new size.
    const c = cameraAt(CELLS[controller.region], { w, h });
    camera.x.set(c.x);
    camera.y.set(c.y);
    camera.k.set(c.k);
  };

  // The tab bar rises when it arrives with a move (`table.tabRiseAt` in), or
  // when the scene says it arrives (`tabsArrive`: Today fresh from onboarding,
  // which cuts), last, with the fifth of Today's rising blocks
  // (`table.tabArriveAt`); either over `duration.slow`. Anywhere else — a
  // launch onto Today, a celebration ending — it is simply there.
  //
  // It drops when a move takes it away (`tabsAway`, the pan up to the next
  // program): from the move's start, down past the screen's edge over
  // `duration.base` on ease-in — inside the shortest pan, as the footer steps
  // aside above it — and the scene unmounts it once the camera has landed. A
  // move turned back before it lands brings it back up. Under Reduce Motion
  // every move is a cut, so it is never away: it is simply gone on landing.
  const hasTabs = tabs != null;
  const hadTabs = useRef(hasTabs);
  const wasAway = useRef(tabsAway);
  const tabsRise = useSharedValue(1);
  const moving = controller.leaving !== null;
  useLayoutEffect(() => {
    if (hasTabs && !hadTabs.current) {
      cancelAnimation(tabsRise);
      if (tabsAway) {
        // Handed over already on its way out: it never shows.
        tabsRise.set(0);
      } else if ((moving || tabsArrive) && !reduceMotion) {
        tabsRise.set(0);
        tabsRise.set(
          withDelay(
            tabsArrive ? Motion.table.tabArriveAt : Motion.table.tabRiseAt,
            withTiming(1, { duration: Motion.duration.slow, easing: Motion.easing.out }),
          ),
        );
      } else {
        // Dropped away last time it went: back in place.
        tabsRise.set(1);
      }
    } else if (hasTabs && tabsAway !== wasAway.current) {
      cancelAnimation(tabsRise);
      const target = tabsAway ? 0 : 1;
      if (reduceMotion) {
        tabsRise.set(target);
      } else {
        tabsRise.set(
          withTiming(target, {
            duration: Motion.duration.base,
            easing: tabsAway ? Motion.easing.in : Motion.easing.out,
          }),
        );
      }
    }
    hadTabs.current = hasTabs;
    wasAway.current = tabsAway;
  }, [hasTabs, tabsAway, tabsArrive, moving, reduceMotion, tabsRise]);
  const tabsStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - tabsRise.get()) * TAB_RISE }],
  }));

  const covered = covers > 0;
  const hasTop = top != null;
  const hasBottom = footer != null || tabs != null;
  const showTop = !covered && hasTop;
  const showBottom = !covered && hasBottom;
  // The insets follow what the HUD holds, not whether it is drawn this frame: a
  // sheet or a celebration covering the HUD must not shrink the region under it
  // (its scroll would clamp and jump). The last measured height stands in
  // while the HUD is hidden.
  const hud = {
    top: Math.max(insets.top, hasTop && !topFloats ? topHeight : 0),
    bottom: Math.max(insets.bottom, hasBottom ? bottomHeight : 0),
  };
  // Without the tab bar that is dropping away: what the HUD will hold once the
  // camera lands, so the region arriving does not change its padding then.
  const away = tabsAway && tabs != null;
  const bottomAfter = away
    ? Math.max(insets.bottom, bottomHeight - tabsHeight)
    : hud.bottom;

  return (
    <StageCtx
      value={{
        controller,
        size,
        hud,
        bottomAfter,
        setCovers,
        setModals,
        setRegionModals,
        modalOpen: modals > 0 || regionModals > 0,
      }}
    >
      <CarryProvider root={root} toRest={toRest}>
        <View ref={root} className="flex-1 overflow-hidden" onLayout={onLayout}>
          <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, groundStyle]}
          />
          <Animated.View
            accessibilityElementsHidden={modals > 0}
            importantForAccessibility={
              modals > 0 ? "no-hide-descendants" : "auto"
            }
            style={[
              {
                position: "absolute",
                left: WORLD.col * size.w,
                top: WORLD.row * size.h,
                width: WORLD.cols * size.w,
                height: WORLD.rows * size.h,
              },
              worldStyle,
            ]}
          >
            {children}
          </Animated.View>
          {overlay != null ? (
            <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
              {overlay}
            </View>
          ) : null}
          {/* Carried objects fly above the table and its overlay, under the HUD. */}
          <CarryFlights layer="table" />
          {showTop ? (
            <View
              pointerEvents="box-none"
              className="absolute left-0 right-0 top-0"
              style={{ paddingTop: insets.top }}
              onLayout={(e) => setTopHeight(e.nativeEvent.layout.height)}
            >
              {/* The HUD is outside the camera: a slot in it is where it is measured. */}
              <CarryOffCamera>{top}</CarryOffCamera>
            </View>
          ) : null}
          {showBottom ? (
            <View
              pointerEvents="box-none"
              className="absolute bottom-0 left-0 right-0"
              onLayout={(e) => setBottomHeight(e.nativeEvent.layout.height)}
            >
              {footer != null ? (
                // The footer sits on the ground, so at night it is navy too.
                <Animated.View
                  pointerEvents={footerLeaving ? "none" : "auto"}
                  className={
                    // The lab's `.r1phone .foot`: a 2 rule on top, 10 under it.
                    tabs != null
                      ? "gap-[8px] border-t-2 px-[20px] pb-[14px] pt-[10px]"
                      : "gap-[8px] border-t-2 px-[20px] pt-[10px]"
                  }
                  style={[
                    tabs != null
                      ? null
                      : {
                          paddingBottom: Math.max(insets.bottom, FOOTER_FLOOR),
                        },
                    // Leaving, it is lifted out of the HUD's layout (sat just
                    // above the tab bar), so the region arriving is padded for
                    // the HUD it will have, not the one fading out.
                    footerLeaving
                      ? {
                          position: "absolute",
                          left: 0,
                          right: 0,
                          bottom: "100%",
                        }
                      : null,
                    groundStyle,
                    footRuleStyle,
                    footerStyle,
                  ]}
                >
                  <CarryOffCamera>{footer}</CarryOffCamera>
                </Animated.View>
              ) : null}
              {tabs != null ? (
                <Animated.View
                  pointerEvents={away ? "none" : "auto"}
                  accessibilityElementsHidden={away}
                  importantForAccessibility={away ? "no-hide-descendants" : "auto"}
                  onLayout={(e) => setTabsHeight(e.nativeEvent.layout.height)}
                  style={tabsStyle}
                >
                  <CarryOffCamera>{tabs}</CarryOffCamera>
                </Animated.View>
              ) : null}
            </View>
          ) : null}
          {/* Carried objects bound for (or leaving) the HUD fly over all of it. */}
          <CarryFlights layer="hud" />
        </View>
      </CarryProvider>
    </StageCtx>
  );
}
